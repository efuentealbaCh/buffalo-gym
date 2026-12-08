import clsx from 'clsx';
import type { ButtonHTMLAttributes, MouseEvent, Ref } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger' | 'dangerOutline';
export type ButtonSize = 'l' | 'm' | 's';

const VARIANT: Record<ButtonVariant, string> = {
  primary: '',
  secondary: 'sec',
  text: 'txt',
  danger: 'danger',
  dangerOutline: 'dangero',
};

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Rueda a la izquierda y `aria-busy`; no acepta más toques. */
  busy?: boolean;
  /** Se marca `aria-disabled` (sigue enfocable); quien lo usa muestra el motivo en texto visible. */
  disabled?: boolean;
}

/** Los botones no se desactivan por validación pendiente, sino por falta de red o permisos (sistema de diseño §8.4). */
export function Button({ variant = 'primary', size = 'l', busy = false, disabled = false, className, children, onClick, type = 'button', ...rest }: ButtonProps) {
  const blocked = busy || disabled;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (blocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...rest}
      type={type}
      className={clsx('btn', VARIANT[variant], size !== 'l' && size, className)}
      aria-disabled={disabled || undefined}
      aria-busy={busy || undefined}
      onClick={handleClick}
    >
      <span className="spin" aria-hidden="true" />
      {children}
    </button>
  );
}
