export interface ProgressBarProps {
  value: number;
  label?: string;
  tone?: "teal" | "emerald" | "amber";
  className?: string;
}

const toneClasses = {
  teal: "[&::-webkit-progress-value]:bg-teal-600 [&::-moz-progress-bar]:bg-teal-600",
  emerald: "[&::-webkit-progress-value]:bg-emerald-500 [&::-moz-progress-bar]:bg-emerald-500",
  amber: "[&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500",
};

export function ProgressBar({
  value,
  label = "Progress",
  tone = "teal",
  className = "",
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <progress
      aria-label={label}
      max={100}
      value={Math.round(clamped)}
      className={`block h-2.5 w-full appearance-none overflow-hidden rounded-full bg-surface-muted [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300 [&::-moz-progress-bar]:rounded-full ${toneClasses[tone]} ${className}`}
    />
  );
}
