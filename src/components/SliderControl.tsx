"use client";

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  hint?: string;
}

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  hint,
}: SliderControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono text-accent-glow tabular-nums">
          {step >= 1 ? Math.round(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1 appearance-none rounded-full bg-surface-border accent-accent cursor-pointer"
      />
      {hint && <p className="text-[10px] text-zinc-600 leading-tight">{hint}</p>}
    </div>
  );
}
