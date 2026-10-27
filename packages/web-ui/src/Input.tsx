import { useId, type InputHTMLAttributes } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

export function Input({ label, error, className = "", id, ...rest }: InputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-err` : undefined}
        className={`rounded-ui border border-line bg-surface px-3 py-2 text-sm text-ink ${className}`}
        {...rest}
      />
      {error && (
        <p id={`${inputId}-err`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
