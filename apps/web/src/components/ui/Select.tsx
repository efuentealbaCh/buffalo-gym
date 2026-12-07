import { type ReactNode, type SelectHTMLAttributes, useId } from 'react';
import { ErrorText } from './Field.tsx';

export function SelectField({ label, error, children, ...rest }: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & { label: string; error?: string | undefined; children: ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select {...rest} id={id} className="in" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined}>
        {children}
      </select>
      {error ? <ErrorText id={`${id}-err`}>{error}</ErrorText> : null}
    </div>
  );
}
