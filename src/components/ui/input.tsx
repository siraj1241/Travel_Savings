"use client";

import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { AlertCircle } from "lucide-react";

interface FieldShellProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  id?: string;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, error, hint, required, id, children, className }: FieldShellProps) {
  return (
    <div className={twMerge(clsx("w-full", className))}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      {error && (
        <p className="field-error" role="alert">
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
        className={twMerge(clsx("input-base", error && "border-red-400 focus:border-red-500 focus:ring-red-100", className))}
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
        className={twMerge(
          clsx("input-base appearance-none bg-slate-50", error && "border-red-400 focus:border-red-500 focus:ring-red-100", className),
        )}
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
        aria-invalid={!!error}
        rows={4}
        className={twMerge(clsx("input-base resize-none", error && "border-red-400 focus:border-red-500 focus:ring-red-100", className))}
        {...props}
      />
    </Field>
  ),
);
Textarea.displayName = "Textarea";

/** Searchable combobox over the datalist — city/airport pickers. */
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
        role={options.length ? "combobox" : undefined}
        aria-expanded={options.length ? false : undefined}
        aria-controls={options.length ? effectiveListId : undefined}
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
