import type { InputHTMLAttributes } from "react";
import { useId } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, id, error, hint, className = "", ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = error || hint ? `${inputId}-desc` : undefined;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-ink" htmlFor={inputId}>
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={messageId}
        className={`block w-full rounded-xl border bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70 ${
          error
            ? "border-rose-500 focus:border-rose-500 focus:ring-rose-100"
            : "border-line focus:border-teal-500 focus:ring-teal-100"
        } ${className}`}
      />
      {error ? (
        <p id={messageId} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-xs text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
