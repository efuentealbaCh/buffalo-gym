import { type InputHTMLAttributes, type ReactNode, useId } from 'react';
import { ErrorText } from './Field.tsx';

export function Checkbox({ children, error, ...input }: Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & { children: ReactNode; error?: string | undefined }) {
  const id = useId();
  return (
    <div>
      <label className="check">
        <input {...input} type="checkbox" id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined} />
        <span>{children}</span>
      </label>
      {error ? <ErrorText id={`${id}-err`}>{error}</ErrorText> : null}
    </div>
  );
}
