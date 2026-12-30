"use client";

import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { AlertCircle } from "lucide-react";

/** Meel field shell — stone label + error slot (reference .sf > label). */
export function Field({
  label,
  error,
  hint,
  required,
  id,
  children,
  className,
}: {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={twMerge(clsx("w-full", className))}>
      {label && (
        <label htmlFor={id} className="mfield-label">
          {label}
          {required && <span className="text-meel-rose"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-tiny text-ink-faint">{hint}</p>}
      {error && (
        <p className="mfield-error" role="alert">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => (
    <Field label={label} error={error} hint={hint} id={id ?? props.name}>
      <input
        ref={ref}
        id={id ?? props.name}
        aria-invalid={!!error}
        className={twMerge(clsx("mfield", error && "border-meel-rose/60", className))}
        {...props}
      />
    </Field>
  ),
);
Input.displayName = "Input";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, className, id, children, ...props }, ref) => (
    <Field label={label} error={error} hint={hint} id={id ?? props.name}>
      <select
        ref={ref}
        id={id ?? props.name}
        aria-invalid={!!error}
        className={twMerge(clsx("mfield appearance-none bg-paper-card", error && "border-meel-rose/60", className))}
        {...props}
      >
        {children}
      </select>
    </Field>
  ),
);
Select.displayName = "Select";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, ...props }, ref) => (
    <Field label={label} error={error} hint={hint} id={id ?? props.name}>
      <textarea
        ref={ref}
        id={id ?? props.name}
        rows={4}
        aria-invalid={!!error}
        className={twMerge(clsx("mfield resize-none", error && "border-meel-rose/60", className))}
        {...props}
      />
    </Field>
  ),
);
Textarea.displayName = "Textarea";

/**
 * City combobox over a datalist — locations come from the synced open-data
 * inventory via useGeo(). Renders as a Meel stone field.
 */
export function CityInput({
  label,
  error,
  id,
  listId,
  options = [],
  ...props
}: InputProps & { listId?: string; options?: string[] }) {
  const effectiveListId = listId ?? `dl-${id ?? props.name ?? "city"}`;
  return (
    <div className="relative">
      <Input
        label={label}
        error={error}
        id={id}
        list={options.length ? effectiveListId : undefined}
        autoComplete="off"
        {...props}
      />
      {options.length > 0 && (
        <datalist id={effectiveListId}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </div>
  );
}
