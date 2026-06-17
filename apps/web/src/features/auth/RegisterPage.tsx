import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { useSessionStore } from '../../store/session';
import { Button } from '../../components/Button';
import { AuthShell } from './AuthShell';

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useSessionStore((state) => state.setSession);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const mutation = useMutation({
    mutationFn: api.register,
    onSuccess: (data) => {
      setSession(data.user, data.tokens);
      navigate('/');
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate({ displayName, email, password });
  }

  return (
    <AuthShell>
      <form className="space-y-4" onSubmit={submit}>
        <input className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        <input className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
        <input className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} type="password" />
        {mutation.error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{mutation.error.message}</p> : null}
        <Button className="w-full" disabled={mutation.isPending}>
          <Sparkles size={18} /> Create account
        </Button>
        <p className="text-center text-sm text-[var(--muted)]">
          Already have an account? <Link className="font-semibold text-[var(--primary)]" to="/login">Login</Link>
        </p>
      </form>
    </AuthShell>
  );
}
