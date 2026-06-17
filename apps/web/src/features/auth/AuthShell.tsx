import type { PropsWithChildren } from 'react';
import { motion } from 'framer-motion';

export function AuthShell({ children }: PropsWithChildren) {
  return (
    <main className="grid min-h-screen place-items-center overflow-hidden bg-[var(--bg)] p-4">
      <div className="absolute left-[8%] top-[12%] h-28 w-28 rounded-[2rem] bg-[var(--accent)] opacity-45 blur-sm" />
      <div className="absolute bottom-[10%] right-[10%] h-36 w-36 rounded-[2.5rem] bg-[var(--primary)] opacity-25 blur-sm" />
      <motion.section
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="soft-panel w-full max-w-md rounded-[1.75rem] p-6"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-14 w-14 animate-floaty place-items-center rounded-2xl bg-[var(--surface-2)] text-3xl shadow-inset3d">
            🫧
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-normal">FunnyChat 3D</h1>
            <p className="text-sm text-[var(--muted)]">Soft realtime chat for playful teams.</p>
          </div>
        </div>
        {children}
      </motion.section>
    </main>
  );
}
