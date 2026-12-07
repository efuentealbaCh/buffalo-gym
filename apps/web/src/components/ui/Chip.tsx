import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

/** Filtro alternable (`aria-pressed`): el estado se dice con el atributo y con el check, no solo con el color. */
export function Chip({ pressed, className, children, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> & { pressed: boolean }) {
  return (
    <button type="button" {...rest} className={clsx('chip', pressed && 'on', className)} aria-pressed={pressed}>
      {children}
    </button>
  );
}
