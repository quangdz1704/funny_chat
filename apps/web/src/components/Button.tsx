import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { clsx } from 'clsx';

export function Button({ className, children, ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        'bg-[var(--primary)] text-white shadow-inset3d hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
