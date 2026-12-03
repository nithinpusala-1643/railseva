import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { AlertCircle } from 'lucide-react';

interface FieldProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, error, hint, required, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      {label ? (
        <label className="label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="ml-0.5 text-saffron-600">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="error-text flex items-center gap-1">
          <AlertCircle className="h-3 w-3" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className="hint-text">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function Input({ error, className = '', ...rest }: InputProps) {
  return <input className={`input ${error ? 'input-error' : ''} ${className}`} aria-invalid={error || undefined} {...rest} />;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
}

export function Select({ error, options, placeholder, className = '', ...rest }: SelectProps) {
  return (
    <select className={`input ${error ? 'input-error' : ''} ${className}`} aria-invalid={error || undefined} {...rest}>
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function Textarea({ error, className = '', ...rest }: TextareaProps) {
  return (
    <textarea
      className={`input min-h-[110px] resize-y ${error ? 'input-error' : ''} ${className}`}
      aria-invalid={error || undefined}
      {...rest}
    />
  );
}
