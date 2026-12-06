import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react';
import { t } from '../../i18n/index.ts';

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: ReactNode;
  /** Mensaje bajo el campo; con él el campo lleva `aria-invalid` y apunta al mensaje. */
  error?: string | undefined;
}

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div className="err" id={id} role="alert">
      <AlertTriangle size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function TextField({ label, hint, error, ...input }: FieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input {...input} id={id} className="in" aria-invalid={error ? true : undefined} aria-describedby={describedBy} />
      {error ? <ErrorText id={`${id}-err`}>{error}</ErrorText> : null}
      {hint ? (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function PasswordField({ label, hint, error, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input
          {...input}
          id={id}
          type={visible ? 'text' : 'password'}
          className="in"
          autoCapitalize="none"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="ib"
          aria-label={t(visible ? 'common.hidePassword' : 'common.showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {error ? <ErrorText id={`${id}-err`}>{error}</ErrorText> : null}
      {hint ? (
        <div className="hint" id={`${id}-hint`}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}
