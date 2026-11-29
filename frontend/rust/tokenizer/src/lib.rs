//! Byte-level byte pair encoding (BPE), the tokenizer family behind GPT-2
//! and its successors, small enough to read.
//!
//! Text is first split into chunks so merges never cross a word boundary:
//! a run of letters, digits, or other symbols, each taking one leading
//! space with it, or a run of whitespace. This is a simplified version of
//! GPT-2's split; it has no special cases for contractions.
//!
//! Training starts from the 256 byte values and repeatedly merges the most
//! frequent adjacent pair of tokens into a new token, until it has made
//! the requested number of merges or no pair occurs twice. Ties go to the
//! pair with the smallest token ids, so training is deterministic.
//!
//! Encoding applies the learned merges in the order they were learned:
//! within each chunk it keeps merging the adjacent pair with the earliest
//! merge, until none is left.
//!
//! No dependencies and no wasm-bindgen: the browser calls the `tk_*`
//! functions and exchanges bytes through the module's memory.

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap, HashSet};
use std::hash::{BuildHasherDefault, Hasher};

/// Token ids below this are raw bytes; merge `n` creates token `BYTES + n`.
pub const BYTES: u32 = 256;

/// A small multiplicative hasher (the FxHash scheme). Faster and smaller
/// than SipHash, and it needs no random seed, which wasm32 does not have.
#[derive(Default)]
struct FxHasher(u64);

impl Hasher for FxHasher {
    fn finish(&self) -> u64 {
        self.0
    }

    fn write(&mut self, bytes: &[u8]) {
        for &byte in bytes {
            self.write_u64(byte as u64);
        }
    }

    fn write_u32(&mut self, value: u32) {
        self.write_u64(value as u64);
    }

    fn write_u64(&mut self, value: u64) {
        self.0 = (self.0.rotate_left(5) ^ value).wrapping_mul(0x51_7c_c1_b7_27_22_0a_95);
    }

    fn write_usize(&mut self, value: usize) {
        self.write_u64(value as u64);
    }
}

type FxMap<K, V> = HashMap<K, V, BuildHasherDefault<FxHasher>>;
type FxSet<K> = HashSet<K, BuildHasherDefault<FxHasher>>;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Class {
    Letter,
    Digit,
    Space,
    Other,
}

fn class(c: char) -> Class {
    if c.is_alphabetic() {
        Class::Letter
    } else if c.is_numeric() {
        Class::Digit
    } else if c.is_whitespace() {
        Class::Space
    } else {
        Class::Other
    }
}

/// Split text into chunks (as byte slices) that merges may not cross.
pub fn pretokenize(text: &str) -> Vec<&str> {
    let chars: Vec<(usize, char)> = text.char_indices().collect();
    let end_of = |index: usize| chars.get(index).map_or(text.len(), |&(offset, _)| offset);
    let mut chunks = Vec::new();
    let mut i = 0;
    while i < chars.len() {
        let start = i;
        let (_, c) = chars[i];
        let leading_space =
            c == ' ' && i + 1 < chars.len() && class(chars[i + 1].1) != Class::Space;
        if leading_space {
            i += 1;
        }
        let kind = class(chars[i].1);
        if kind == Class::Space {
            // A whitespace run, leaving its last space for the word after it.
            while i < chars.len() && class(chars[i].1) == Class::Space {
                i += 1;
            }
            if i < chars.len() && i - start > 1 && chars[i - 1].1 == ' ' {
                i -= 1;
            }
        } else {
            while i < chars.len() && class(chars[i].1) == kind {
                i += 1;
            }
        }
        chunks.push(&text[end_of(start)..end_of(i)]);
    }
    chunks
}

/// One learned merge: `left` and `right` become token `BYTES + rank`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Merge {
    pub left: u32,
    pub right: u32,
    /// How often the pair occurred in the training text when it was merged.
    pub count: u32,
}

/// Replace every non-overlapping `left, right` in `ids`, left to right.
fn apply(ids: &mut Vec<u32>, left: u32, right: u32, token: u32) {
    let mut out = 0;
    let mut i = 0;
    while i < ids.len() {
        if i + 1 < ids.len() && ids[i] == left && ids[i + 1] == right {
            ids[out] = token;
            i += 2;
        } else {
            ids[out] = ids[i];
            i += 1;
        }
        out += 1;
    }
    ids.truncate(out);
}

/// Each distinct chunk of `text` as byte tokens, with how often it occurs,
/// in first-seen order.
fn words_of(text: &str) -> Vec<(Vec<u32>, u32)> {
    let mut index: FxMap<&str, usize> = FxMap::default();
    let mut words: Vec<(Vec<u32>, u32)> = Vec::new();
    for chunk in pretokenize(text) {
        match index.get(chunk) {
            Some(&at) => words[at].1 += 1,
            None => {
                index.insert(chunk, words.len());
                words.push((chunk.bytes().map(u32::from).collect(), 1));
            }
        }
    }
    words
}

type Pair = (u32, u32);

/// Learn up to `max_merges` merges from `text`.
///
/// Pair counts are kept up to date as merges happen instead of recounted:
/// a merge only revisits the words that contain the merged pair. A max-heap
/// ordered by count, then by the smallest pair, picks the next merge;
/// entries whose count has since changed are skipped when they surface.
/// The result is the same as recounting every pair before each merge.
pub fn train(text: &str, max_merges: usize) -> Vec<Merge> {
    let mut words = words_of(text);
    let mut counts: FxMap<Pair, u32> = FxMap::default();
    let mut holders: FxMap<Pair, FxSet<usize>> = FxMap::default();
    for (at, (ids, weight)) in words.iter().enumerate() {
        for pair in ids.windows(2) {
            let key = (pair[0], pair[1]);
            *counts.entry(key).or_insert(0) += weight;
            holders.entry(key).or_default().insert(at);
        }
    }
    let mut heap: BinaryHeap<(u32, Reverse<Pair>)> = counts
        .iter()
        .map(|(&pair, &count)| (count, Reverse(pair)))
        .collect();

    let mut merges = Vec::with_capacity(max_merges);
    let mut touched: FxSet<Pair> = FxSet::default();
    while merges.len() < max_merges {
        let Some((count, Reverse(pair))) = heap.pop() else {
            break;
        };
        if counts.get(&pair).copied().unwrap_or(0) != count {
            continue;
        }
        if count < 2 {
            break;
        }
        let token = BYTES + merges.len() as u32;
        let mut affected: Vec<usize> = holders
            .remove(&pair)
            .unwrap_or_default()
            .into_iter()
            .collect();
        affected.sort_unstable();
        touched.clear();
        for at in affected {
            let (ids, weight) = &mut words[at];
            if !ids.windows(2).any(|w| (w[0], w[1]) == pair) {
                continue;
            }
            for w in ids.windows(2) {
                let key = (w[0], w[1]);
                if let Some(value) = counts.get_mut(&key) {
                    *value -= *weight;
                }
                touched.insert(key);
            }
            apply(ids, pair.0, pair.1, token);
            for w in ids.windows(2) {
                let key = (w[0], w[1]);
                *counts.entry(key).or_insert(0) += *weight;
                holders.entry(key).or_default().insert(at);
                touched.insert(key);
            }
        }
        for key in &touched {
            let value = counts.get(key).copied().unwrap_or(0);
            if value > 0 {
                heap.push((value, Reverse(*key)));
            }
        }
        merges.push(Merge {
            left: pair.0,
            right: pair.1,
            count,
        });
    }
    merges
}

/// Encode `text` with the first `merges.len()` merges, given as pairs.
pub fn encode(text: &str, merges: &[(u32, u32)]) -> Vec<u32> {
    let rank: FxMap<(u32, u32), u32> = merges
        .iter()
        .enumerate()
        .map(|(position, &pair)| (pair, position as u32))
        .collect();
    let mut cache: FxMap<&str, Vec<u32>> = FxMap::default();
    let mut out = Vec::with_capacity(text.len());
    for chunk in pretokenize(text) {
        if let Some(ids) = cache.get(chunk) {
            out.extend_from_slice(ids);
            continue;
        }
        let mut ids: Vec<u32> = chunk.bytes().map(u32::from).collect();
        loop {
            let next = ids
                .windows(2)
                .filter_map(|pair| {
                    rank.get(&(pair[0], pair[1]))
                        .map(|&r| (r, pair[0], pair[1]))
                })
                .min();
            let Some((r, left, right)) = next else { break };
            apply(&mut ids, left, right, BYTES + r);
        }
        out.extend_from_slice(&ids);
        cache.insert(chunk, ids);
    }
    out
}

/// The bytes behind each token id, for the first `merges.len()` merges.
pub fn vocabulary(merges: &[(u32, u32)]) -> Vec<Vec<u8>> {
    let mut vocab: Vec<Vec<u8>> = (0..=255u8).map(|byte| vec![byte]).collect();
    for &(left, right) in merges {
        let mut bytes = vocab[left as usize].clone();
        bytes.extend_from_slice(&vocab[right as usize]);
        vocab.push(bytes);
    }
    vocab
}

// The WebAssembly interface: buffers live in the module's memory, and
// JavaScript reads and writes them through views on that memory.

/// Reserve `len` bytes, zeroed, and return their address.
#[no_mangle]
pub extern "C" fn tk_alloc_u8(len: u32) -> *mut u8 {
    let mut buffer = vec![0u8; len as usize];
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

/// Reserve room for `len` u32 values, zeroed, and return its address.
#[no_mangle]
pub extern "C" fn tk_alloc_u32(len: u32) -> *mut u32 {
    let mut buffer = vec![0u32; len as usize];
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

/// Release a buffer from `tk_alloc_u8`.
///
/// # Safety
/// `pointer` and `len` must come from one earlier `tk_alloc_u8` call, and
/// the buffer must not be used afterwards.
#[no_mangle]
pub unsafe extern "C" fn tk_free_u8(pointer: *mut u8, len: u32) {
    drop(Vec::from_raw_parts(pointer, len as usize, len as usize));
}

/// Release a buffer from `tk_alloc_u32`.
///
/// # Safety
/// `pointer` and `len` must come from one earlier `tk_alloc_u32` call, and
/// the buffer must not be used afterwards.
#[no_mangle]
pub unsafe extern "C" fn tk_free_u32(pointer: *mut u32, len: u32) {
    drop(Vec::from_raw_parts(pointer, len as usize, len as usize));
}

/// Train on UTF-8 text and write each merge as `left, right, count` into
/// `out`. Returns the number of merges made, or `u32::MAX` when the text is
/// not valid UTF-8.
///
/// # Safety
/// `text` must address `text_len` bytes and `out` `3 * max_merges` u32 values.
#[no_mangle]
pub unsafe extern "C" fn tk_train(
    text: *const u8,
    text_len: u32,
    max_merges: u32,
    out: *mut u32,
) -> u32 {
    let bytes = std::slice::from_raw_parts(text, text_len as usize);
    let Ok(text) = std::str::from_utf8(bytes) else {
        return u32::MAX;
    };
    let merges = train(text, max_merges as usize);
    let out = std::slice::from_raw_parts_mut(out, 3 * max_merges as usize);
    for (slot, merge) in out.chunks_exact_mut(3).zip(&merges) {
        slot.copy_from_slice(&[merge.left, merge.right, merge.count]);
    }
    merges.len() as u32
}

/// Encode UTF-8 text with `merge_count` merges, given as `left, right`
/// pairs, and write the token ids into `out`. Returns the number of tokens,
/// or `u32::MAX` when the text is not valid UTF-8. Encoding never produces
/// more tokens than the text has bytes.
///
/// # Safety
/// `text` must address `text_len` bytes, `merges` `2 * merge_count` u32
/// values, and `out` `text_len` u32 values.
#[no_mangle]
pub unsafe extern "C" fn tk_encode(
    text: *const u8,
    text_len: u32,
    merges: *const u32,
    merge_count: u32,
    out: *mut u32,
) -> u32 {
    let bytes = std::slice::from_raw_parts(text, text_len as usize);
    let Ok(text) = std::str::from_utf8(bytes) else {
        return u32::MAX;
    };
    let flat = std::slice::from_raw_parts(merges, 2 * merge_count as usize);
    let pairs: Vec<(u32, u32)> = flat
        .chunks_exact(2)
        .map(|pair| (pair[0], pair[1]))
        .collect();
    let ids = encode(text, &pairs);
    std::slice::from_raw_parts_mut(out, ids.len()).copy_from_slice(&ids);
    ids.len() as u32
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The plain version: recount every pair before each merge. The fast
    /// trainer has to give exactly the same merges.
    fn train_naive(text: &str, max_merges: usize) -> Vec<Merge> {
        let mut words = words_of(text);
        let mut merges = Vec::new();
        let mut counts: FxMap<Pair, u32> = FxMap::default();
        while merges.len() < max_merges {
            counts.clear();
            for (ids, weight) in &words {
                for pair in ids.windows(2) {
                    *counts.entry((pair[0], pair[1])).or_insert(0) += weight;
                }
            }
            let best = counts
                .iter()
                .max_by(|a, b| a.1.cmp(b.1).then_with(|| b.0.cmp(a.0)));
            let Some((&(left, right), &count)) = best else {
                break;
            };
            if count < 2 {
                break;
            }
            let token = BYTES + merges.len() as u32;
            for (ids, _) in words.iter_mut() {
                apply(ids, left, right, token);
            }
            merges.push(Merge { left, right, count });
        }
        merges
    }

    /// Deterministic pseudo-text: words drawn from a skewed vocabulary with
    /// punctuation, numbers, and some multi-byte characters.
    fn synthetic(seed: u64, words: usize) -> String {
        let vocabulary = [
            "the",
            "of",
            "and",
            "to",
            "a",
            "in",
            "for",
            "is",
            "on",
            "that",
            "by",
            "this",
            "with",
            "finance",
            "platform",
            "analytics",
            "report",
            "data",
            "team",
            "merge",
            "token",
            "naïve",
            "café",
            "Zürich",
            "東京",
            "2026",
            "3.14",
            "--",
            "(",
            ")",
            ",",
            ".",
        ];
        let mut state = seed;
        let mut out = String::new();
        for _ in 0..words {
            state = state
                .wrapping_mul(6364136223846793005)
                .wrapping_add(1442695040888963407);
            let roll = (state >> 33) as usize;
            // Squaring skews the draw toward the front of the list, like real text.
            let pick = (roll % vocabulary.len()) * (roll % vocabulary.len()) / vocabulary.len();
            out.push_str(vocabulary[pick]);
            out.push(if roll.is_multiple_of(17) { '\n' } else { ' ' });
        }
        out
    }

    #[test]
    fn fast_training_matches_the_plain_version() {
        for (seed, words, merges) in [(1, 2_000, 300), (2, 20_000, 1_500), (3, 400, 50)] {
            let text = synthetic(seed, words);
            assert_eq!(
                train(&text, merges),
                train_naive(&text, merges),
                "seed {seed}"
            );
        }
        assert_eq!(train(SAMPLE, 500), train_naive(SAMPLE, 500));
    }

    /// Run with TOKENIZER_CORPUS=path cargo test --release -- --ignored
    #[test]
    #[ignore]
    fn fast_training_matches_the_plain_version_on_a_corpus() {
        let path = std::env::var("TOKENIZER_CORPUS").expect("set TOKENIZER_CORPUS");
        let text = std::fs::read_to_string(path).expect("read corpus");
        let merges: usize =
            std::env::var("TOKENIZER_MERGES").map_or(2_000, |value| value.parse().expect("number"));
        let start = std::time::Instant::now();
        let fast = train(&text, merges);
        let fast_time = start.elapsed();
        let start = std::time::Instant::now();
        let plain = train_naive(&text, merges);
        eprintln!(
            "{} merges: fast {:?}, plain {:?}",
            fast.len(),
            fast_time,
            start.elapsed()
        );
        assert_eq!(fast, plain);
    }

    fn pairs(merges: &[Merge]) -> Vec<(u32, u32)> {
        merges
            .iter()
            .map(|merge| (merge.left, merge.right))
            .collect()
    }

    fn decode(ids: &[u32], merges: &[(u32, u32)]) -> Vec<u8> {
        let vocab = vocabulary(merges);
        ids.iter()
            .flat_map(|&id| vocab[id as usize].clone())
            .collect()
    }

    const SAMPLE: &str = "I lead a team of architects and software engineers building an \
        enterprise analytics platform for global finance. The team develops the frontend \
        and backend applications, the infrastructure as code, and the internal AI harness. \
        Before that I built Earthmoving Mission Control and ran the team behind its reports.";

    #[test]
    fn pretokenize_keeps_one_leading_space_per_word() {
        assert_eq!(
            pretokenize("Hello world, it's 2026!"),
            vec!["Hello", " world", ",", " it", "'", "s", " 2026", "!"]
        );
    }

    #[test]
    fn pretokenize_leaves_the_last_space_of_a_run_for_the_next_word() {
        assert_eq!(
            pretokenize("a   b\n\nc"),
            vec!["a", "  ", " b", "\n\n", "c"]
        );
        assert_eq!(pretokenize("  "), vec!["  "]);
        assert_eq!(pretokenize("end "), vec!["end", " "]);
    }

    #[test]
    fn pretokenize_covers_every_byte() {
        let text = "Tabs\tand  spaces, naïve café, 東京 3.14 -- done.\n";
        assert_eq!(pretokenize(text).concat(), text);
    }

    #[test]
    fn first_merge_is_the_most_frequent_pair() {
        let merges = train("ab ab ab cd", 1);
        assert_eq!(
            merges,
            vec![Merge {
                left: b'a' as u32,
                right: b'b' as u32,
                count: 3
            }]
        );
    }

    #[test]
    fn ties_go_to_the_smallest_pair() {
        // In "xyab xyab", (x, y), (y, a), and (a, b) each occur twice; (a, b)
        // has the smallest ids. The space only pairs with x once.
        let merges = train("xyab xyab", 1);
        assert_eq!(
            (merges[0].left, merges[0].right),
            (b'a' as u32, b'b' as u32)
        );
    }

    #[test]
    fn training_stops_when_no_pair_repeats() {
        let merges = train("abcdef", 100);
        assert!(merges.is_empty());
    }

    #[test]
    fn merge_counts_never_increase() {
        let merges = train(SAMPLE, 200);
        assert!(merges.len() > 20);
        assert!(merges.windows(2).all(|pair| pair[0].count >= pair[1].count));
    }

    #[test]
    fn encoding_round_trips_any_text() {
        let merges = pairs(&train(SAMPLE, 150));
        for text in [
            SAMPLE,
            "naïve café",
            "東京 and Zürich",
            "  odd   spacing\t\n",
            "",
        ] {
            let ids = encode(text, &merges);
            assert_eq!(decode(&ids, &merges), text.as_bytes(), "{text}");
            assert!(ids.len() <= text.len());
        }
    }

    #[test]
    fn no_merges_means_one_token_per_byte() {
        let ids = encode("東京", &[]);
        assert_eq!(ids.len(), 6);
        assert!(ids.iter().all(|&id| id < BYTES));
    }

    #[test]
    fn encoding_the_training_text_matches_what_training_built() {
        let merges = train(SAMPLE, 300);
        let pairs = pairs(&merges);
        // Each merge's count is the number of tokens it removed from the text.
        let removed: u32 = merges.iter().map(|merge| merge.count).sum();
        let tokens = encode(SAMPLE, &pairs).len() as u32;
        assert_eq!(tokens, SAMPLE.len() as u32 - removed);
    }

    #[test]
    fn more_merges_never_mean_more_tokens() {
        let merges = pairs(&train(SAMPLE, 300));
        let mut last = usize::MAX;
        for n in (0..=merges.len()).step_by(10) {
            let tokens = encode(SAMPLE, &merges[..n]).len();
            assert!(
                tokens <= last,
                "{n} merges gave {tokens} tokens, more than {last}"
            );
            last = tokens;
        }
    }

    #[test]
    fn invalid_utf8_is_rejected() {
        let bytes = [0xff, 0xfe];
        let mut out = [0u32; 3];
        let made = unsafe { tk_train(bytes.as_ptr(), 2, 1, out.as_mut_ptr()) };
        assert_eq!(made, u32::MAX);
    }
}
