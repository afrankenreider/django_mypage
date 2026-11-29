//! Portfolio Monte Carlo engine for the site's simulator demo.
//!
//! Each path starts at a wealth of 1 and, every step, draws one correlated
//! normal shock per asset, turns it into a lognormal asset return, and
//! grows the portfolio by the weighted sum of those returns (the weights
//! are restored every step). At each checkpoint the path's log wealth is
//! counted into a fixed set of histogram bins, so percentile bands over
//! time cost the same memory at a thousand paths or a million.
//!
//! `frontend/src/utils/monteCarlo.ts` is a line-for-line TypeScript copy:
//! the same generator, the same normal transform, the same order of
//! floating-point operations. The demo runs both and compares them.
//!
//! The crate has no dependencies and no wasm-bindgen. The browser talks to
//! it through a few `extern "C"` functions and the module's linear memory.

/// The most assets a portfolio may hold.
pub const MAX_ASSETS: usize = 8;

/// SplitMix32, used only to expand a 32-bit seed into generator state.
fn splitmix32(state: &mut u32) -> u32 {
    *state = state.wrapping_add(0x9e37_79b9);
    let mut z = *state;
    z = (z ^ (z >> 16)).wrapping_mul(0x85eb_ca6b);
    z = (z ^ (z >> 13)).wrapping_mul(0xc2b2_ae35);
    z ^ (z >> 16)
}

/// xoshiro128** by Blackman and Vigna: 32-bit words only, so the
/// TypeScript copy runs it without BigInt.
pub struct Rng {
    s: [u32; 4],
}

impl Rng {
    pub fn new(seed: u32) -> Self {
        let mut state = seed;
        let s = [
            splitmix32(&mut state),
            splitmix32(&mut state),
            splitmix32(&mut state),
            splitmix32(&mut state),
        ];
        Self::from_state(s)
    }

    pub fn from_state(s: [u32; 4]) -> Self {
        Rng { s }
    }

    pub fn next_u32(&mut self) -> u32 {
        let s = &mut self.s;
        let result = s[1].wrapping_mul(5).rotate_left(7).wrapping_mul(9);
        let t = s[1] << 9;
        s[2] ^= s[0];
        s[3] ^= s[1];
        s[1] ^= s[2];
        s[0] ^= s[3];
        s[2] ^= t;
        s[3] = s[3].rotate_left(11);
        result
    }

    /// Uniform in [0, 1) with 53 random bits.
    pub fn uniform(&mut self) -> f64 {
        let a = (self.next_u32() >> 5) as f64;
        let b = (self.next_u32() >> 6) as f64;
        (a * 67_108_864.0 + b) / 9_007_199_254_740_992.0
    }
}

/// Standard normal draws by Marsaglia's polar method: two per accepted
/// pair of uniforms, the second kept for the next call. Same distribution
/// as Box-Muller without the sine and cosine.
pub struct Normal {
    rng: Rng,
    spare: f64,
    has_spare: bool,
}

impl Normal {
    pub fn new(seed: u32) -> Self {
        Normal {
            rng: Rng::new(seed),
            spare: 0.0,
            has_spare: false,
        }
    }

    pub fn draw(&mut self) -> f64 {
        if self.has_spare {
            self.has_spare = false;
            return self.spare;
        }
        loop {
            let u = 2.0 * self.rng.uniform() - 1.0;
            let v = 2.0 * self.rng.uniform() - 1.0;
            let s = u * u + v * v;
            if s > 0.0 && s < 1.0 {
                let factor = (-2.0 * s.ln() / s).sqrt();
                self.spare = v * factor;
                self.has_spare = true;
                return u * factor;
            }
        }
    }
}

/// Everything a run needs, with per-step terms already worked out by the
/// caller so both engines start from identical numbers.
pub struct Params<'a> {
    /// Steps in the whole horizon.
    pub steps: u32,
    /// Steps between checkpoints; `steps` must be a multiple of it.
    pub every: u32,
    /// Per asset, per step: (mu - sigma^2 / 2) * dt.
    pub drift: &'a [f64],
    /// Per asset, per step: sigma * sqrt(dt).
    pub vol: &'a [f64],
    /// Portfolio weights, non-negative, summing to 1.
    pub weights: &'a [f64],
    /// Lower-triangular Cholesky factor of the correlation matrix, row-major.
    pub chol: &'a [f64],
    /// Histogram of ln(wealth): `bins` equal bins over [lo, hi). Values
    /// outside fall into the end bins.
    pub bins: u32,
    pub lo: f64,
    pub hi: f64,
}

/// Run `terminal.len()` paths. Writes each path's final wealth (starting
/// from 1) into `terminal` and adds its checkpoint bins into `counts`,
/// which holds `steps / every` rows of `bins` counts.
pub fn simulate(params: &Params, seed: u32, terminal: &mut [f64], counts: &mut [u32]) {
    let k = params.weights.len();
    let bins = params.bins as usize;
    let scale = params.bins as f64 / (params.hi - params.lo);
    let mut normal = Normal::new(seed);
    let mut z = [0.0f64; MAX_ASSETS];

    for slot in terminal.iter_mut() {
        let mut wealth = 1.0f64;
        for step in 1..=params.steps {
            for value in z.iter_mut().take(k) {
                *value = normal.draw();
            }
            let mut growth = 0.0;
            for i in 0..k {
                let mut shock = 0.0;
                for (j, value) in z.iter().enumerate().take(i + 1) {
                    shock += params.chol[i * k + j] * value;
                }
                growth += params.weights[i] * (params.drift[i] + params.vol[i] * shock).exp();
            }
            wealth *= growth;

            if step.is_multiple_of(params.every) {
                let row = (step / params.every - 1) as usize;
                let position = ((wealth.ln() - params.lo) * scale).floor();
                let bin = if position < 0.0 {
                    0
                } else if position >= bins as f64 {
                    bins - 1
                } else {
                    position as usize
                };
                counts[row * bins + bin] += 1;
            }
        }
        *slot = wealth;
    }
}

// The WebAssembly interface: buffers live in the module's memory, and
// JavaScript reads and writes them through views on that memory.

/// Reserve room for `len` f64 values and return its address.
#[no_mangle]
pub extern "C" fn mc_alloc_f64(len: u32) -> *mut f64 {
    let mut buffer = vec![0.0f64; len as usize];
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

/// Reserve room for `len` u32 values, zeroed, and return its address.
#[no_mangle]
pub extern "C" fn mc_alloc_u32(len: u32) -> *mut u32 {
    let mut buffer = vec![0u32; len as usize];
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

/// Release a buffer from `mc_alloc_f64`.
///
/// # Safety
/// `pointer` and `len` must come from one earlier `mc_alloc_f64` call, and
/// the buffer must not be used afterwards.
#[no_mangle]
pub unsafe extern "C" fn mc_free_f64(pointer: *mut f64, len: u32) {
    drop(Vec::from_raw_parts(pointer, len as usize, len as usize));
}

/// Release a buffer from `mc_alloc_u32`.
///
/// # Safety
/// `pointer` and `len` must come from one earlier `mc_alloc_u32` call, and
/// the buffer must not be used afterwards.
#[no_mangle]
pub unsafe extern "C" fn mc_free_u32(pointer: *mut u32, len: u32) {
    drop(Vec::from_raw_parts(pointer, len as usize, len as usize));
}

/// Run a simulation over buffers the caller allocated in module memory.
/// Returns 0 on success, or 1 when the arguments are out of range.
///
/// # Safety
/// Each pointer must address at least the number of values its comment
/// gives: `drift`, `vol`, `weights`: `assets`; `chol`: `assets * assets`;
/// `terminal`: `paths`; `counts`: `(steps / every) * bins`, zeroed.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn mc_simulate(
    assets: u32,
    steps: u32,
    every: u32,
    bins: u32,
    lo: f64,
    hi: f64,
    drift: *const f64,
    vol: *const f64,
    weights: *const f64,
    chol: *const f64,
    paths: u32,
    seed: u32,
    terminal: *mut f64,
    counts: *mut u32,
) -> u32 {
    let k = assets as usize;
    if k == 0
        || k > MAX_ASSETS
        || every == 0
        || !steps.is_multiple_of(every)
        || bins == 0
        || hi <= lo
    {
        return 1;
    }
    let params = Params {
        steps,
        every,
        drift: std::slice::from_raw_parts(drift, k),
        vol: std::slice::from_raw_parts(vol, k),
        weights: std::slice::from_raw_parts(weights, k),
        chol: std::slice::from_raw_parts(chol, k * k),
        bins,
        lo,
        hi,
    };
    let terminal = std::slice::from_raw_parts_mut(terminal, paths as usize);
    let counts = std::slice::from_raw_parts_mut(counts, (steps / every * bins) as usize);
    simulate(&params, seed, terminal, counts);
    0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn one_asset(mu: f64, sigma: f64, steps_per_year: u32, years: u32) -> (Vec<f64>, Vec<f64>) {
        let dt = 1.0 / steps_per_year as f64;
        let _ = years;
        (
            vec![(mu - sigma * sigma / 2.0) * dt],
            vec![sigma * dt.sqrt()],
        )
    }

    #[test]
    fn xoshiro_matches_the_reference_outputs() {
        // From the reference implementation, state {1, 2, 3, 4}.
        let mut rng = Rng::from_state([1, 2, 3, 4]);
        let first: Vec<u32> = (0..4).map(|_| rng.next_u32()).collect();
        assert_eq!(first, vec![11520, 0, 5_927_040, 70_819_200]);
    }

    #[test]
    fn uniforms_stay_in_range() {
        let mut rng = Rng::new(42);
        for _ in 0..100_000 {
            let u = rng.uniform();
            assert!((0.0..1.0).contains(&u));
        }
    }

    #[test]
    fn normals_have_mean_zero_and_unit_variance() {
        let mut normal = Normal::new(7);
        let n = 400_000;
        let draws: Vec<f64> = (0..n).map(|_| normal.draw()).collect();
        let mean = draws.iter().sum::<f64>() / n as f64;
        let variance = draws.iter().map(|x| (x - mean).powi(2)).sum::<f64>() / n as f64;
        assert!(mean.abs() < 0.01, "mean {mean}");
        assert!((variance - 1.0).abs() < 0.01, "variance {variance}");
    }

    #[test]
    fn zero_volatility_grows_deterministically() {
        let (drift, _) = one_asset(0.05, 0.0, 12, 10);
        let vol = vec![0.0];
        let params = Params {
            steps: 120,
            every: 12,
            drift: &drift,
            vol: &vol,
            weights: &[1.0],
            chol: &[1.0],
            bins: 64,
            lo: -1.0,
            hi: 1.0,
        };
        let mut terminal = vec![0.0; 50];
        let mut counts = vec![0u32; 10 * 64];
        simulate(&params, 3, &mut terminal, &mut counts);
        for value in &terminal {
            assert!((value - (0.5f64).exp()).abs() < 1e-12, "{value}");
        }
        // Every path lands in the same bin at each checkpoint.
        for row in counts.chunks(64) {
            assert_eq!(row.iter().filter(|&&c| c > 0).count(), 1);
            assert_eq!(row.iter().sum::<u32>(), 50);
        }
    }

    #[test]
    fn mean_terminal_wealth_matches_exp_mu_t() {
        let (drift, vol) = one_asset(0.06, 0.2, 12, 1);
        let params = Params {
            steps: 12,
            every: 12,
            drift: &drift,
            vol: &vol,
            weights: &[1.0],
            chol: &[1.0],
            bins: 128,
            lo: -2.0,
            hi: 2.0,
        };
        let paths = 200_000;
        let mut terminal = vec![0.0; paths];
        let mut counts = vec![0u32; 128];
        simulate(&params, 11, &mut terminal, &mut counts);
        let mean = terminal.iter().sum::<f64>() / paths as f64;
        let expected = 0.06f64.exp();
        assert!(
            (mean / expected - 1.0).abs() < 0.003,
            "mean {mean} vs {expected}"
        );
        assert_eq!(counts.iter().sum::<u32>(), paths as u32);
    }

    #[test]
    fn correlated_shocks_follow_the_cholesky_factor() {
        // Two assets, correlation 0.6: chol = [[1, 0], [0.6, 0.8]].
        let rho: f64 = 0.6;
        let chol = [1.0, 0.0, rho, (1.0 - rho * rho).sqrt()];
        let mut normal = Normal::new(5);
        let n = 200_000;
        let (mut sxy, mut sxx, mut syy) = (0.0, 0.0, 0.0);
        for _ in 0..n {
            let (z0, z1) = (normal.draw(), normal.draw());
            let x = chol[0] * z0;
            let y = chol[2] * z0 + chol[3] * z1;
            sxy += x * y;
            sxx += x * x;
            syy += y * y;
        }
        let sample = sxy / (sxx * syy).sqrt();
        assert!((sample - rho).abs() < 0.01, "correlation {sample}");
    }

    #[test]
    fn simulate_rejects_bad_arguments() {
        let mut terminal = [0.0; 1];
        let mut counts = [0u32; 4];
        let values = [0.0; 1];
        let code = unsafe {
            mc_simulate(
                1,
                10,
                3,
                4,
                0.0,
                1.0,
                values.as_ptr(),
                values.as_ptr(),
                values.as_ptr(),
                values.as_ptr(),
                1,
                1,
                terminal.as_mut_ptr(),
                counts.as_mut_ptr(),
            )
        };
        assert_eq!(code, 1, "10 steps are not a multiple of 3");
    }
}
