import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import type { ThemeName } from '@funny-chat/shared';
import { api } from '../../lib/api';
import { Button } from '../../components/Button';
import { useSessionStore } from '../../store/session';
import { useUIStore } from '../../store/ui';

const themes: ThemeName[] = ['light', 'dark', 'candy', 'ocean', 'sunset'];
const avatars = ['emoji:🙂', 'emoji:😎', 'emoji:🥳', 'emoji:🌊', 'emoji:🍭', 'emoji:✨'];

export function ProfileModal() {
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);
  const open = useUIStore((state) => state.isProfileOpen);
  const setOpen = useUIStore((state) => state.setProfileOpen);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? 'emoji:🙂');
  const [theme, setTheme] = useState<ThemeName>(user?.theme ?? 'candy');
  const mutation = useMutation({
    mutationFn: api.updateProfile,
    onSuccess: ({ user }) => {
      setUser(user);
      setOpen(false);
    },
  });
  if (!open || !user) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate({ displayName, bio, avatarUrl, theme });
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/30 p-4">
      <form onSubmit={submit} className="soft-panel w-full max-w-md rounded-[1.5rem] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black">Profile & theme</h2>
          <button type="button" aria-label="Close" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={() => setOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="mb-4 flex gap-2">
          {avatars.map((avatar) => (
            <button key={avatar} type="button" className={`grid h-11 w-11 place-items-center rounded-xl border ${avatarUrl === avatar ? 'border-[var(--primary)]' : 'border-[var(--line)]'}`} onClick={() => setAvatarUrl(avatar)}>
              {avatar.replace('emoji:', '')}
            </button>
          ))}
        </div>
        <input className="mb-3 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        <textarea className="mb-3 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short bio" />
        <div className="mb-4 grid grid-cols-5 gap-2">
          {themes.map((item) => (
            <button key={item} type="button" className={`rounded-xl border px-2 py-2 text-xs font-bold capitalize ${theme === item ? 'border-[var(--primary)]' : 'border-[var(--line)]'}`} onClick={() => setTheme(item)}>
              {item}
            </button>
          ))}
        </div>
        <Button className="w-full">Save profile</Button>
      </form>
    </div>
  );
}
