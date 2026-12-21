export type SegmentedOption = { key: string; label: string };

export type SegmentedControlProps = {
  options: readonly SegmentedOption[];
  value: string;
  onChange: (key: string) => void;
  label?: string;
};

export function SegmentedControl({ options, value, onChange, label }: SegmentedControlProps) {
  return (
    <div className="wd-seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="tab"
          aria-selected={o.key === value}
          className={`wd-seg__item${o.key === value ? ' wd-seg__item--on' : ''}`}
          onClick={() => onChange(o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
