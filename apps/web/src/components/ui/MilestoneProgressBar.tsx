interface MilestoneProgressBarProps {
  label: string;
  achieved: number;
  total: number;
  percentage: number;
  icon?: string;
}

export function MilestoneProgressBar({
  label,
  achieved,
  total,
  percentage,
  icon,
}: MilestoneProgressBarProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-medium text-gray-700">
          {icon && <span>{icon}</span>}
          {label}
        </span>
        <span className="font-semibold text-gray-600">
          {achieved}/{total} ({percentage}%)
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full transition-all duration-300 ${
            percentage === 100 ? "bg-emerald-500" : "bg-teal-600"
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}
