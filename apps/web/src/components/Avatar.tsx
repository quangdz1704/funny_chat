import { clsx } from 'clsx';

export function Avatar({ value, className }: { value?: string; className?: string }) {
  const isEmoji = value?.startsWith('emoji:');
  return (
    <div
      className={clsx(
        'grid aspect-square place-items-center overflow-hidden rounded-2xl border border-white/60 bg-[var(--surface-2)] shadow-inset3d',
        className ?? 'h-11 w-11',
      )}
    >
      {isEmoji ? <span className="text-2xl">{value?.replace('emoji:', '')}</span> : <img src={value} alt="" className="h-full w-full object-cover" loading="lazy" />}
    </div>
  );
}
