interface SegmentedProps<T extends string | number> {
  label: string
  values: T[]
  value: T
  onChange: (value: T) => void
  name?: (value: T) => string
  disabled?: boolean
}

/**
 * A labeled row of mutually exclusive buttons in the demos' segmented
 * style (.demo-tabs, compacted by .dag-segmented). Each button reports its
 * state with aria-pressed.
 */
export default function Segmented<T extends string | number>({
  label,
  values,
  value,
  onChange,
  name = String,
  disabled = false,
}: SegmentedProps<T>) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0">{label}</span>
      <div className="demo-tabs dag-segmented" role="group" aria-label={label}>
        {values.map((option) => (
          <button
            key={option}
            type="button"
            className="demo-tab"
            aria-pressed={value === option}
            disabled={disabled}
            onClick={() => onChange(option)}
          >
            {name(option)}
          </button>
        ))}
      </div>
    </div>
  )
}
