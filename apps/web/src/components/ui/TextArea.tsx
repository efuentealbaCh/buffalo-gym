import { type TextareaHTMLAttributes, useId } from 'react';
import { ErrorText } from './Field.tsx';

export function TextAreaField({ label, hint, error, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & { label: string; hint?: string; error?: string | undefined }) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea {...rest} id={id} className="in area" aria-invalid={error ? true : undefined} aria-describedby={describedBy} />
      {error ? <ErrorText id={`${id}-err`}>{error}</ErrorText> : null}
      {hint ? (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}
