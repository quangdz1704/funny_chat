import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { LogIn } from 'lucide-react';
import { api } from '../../lib/api';
import { useSessionStore } from '../../store/session';
import { Button } from '../../components/Button';
import { AuthShell } from './AuthShell';

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useSessionStore((state) => state.setSession);
  const [email, setEmail] = useState('mika@funnychat.dev');
  const [password, setPassword] = useState('password123');
  const mutation = useMutation({
    mutationFn: api.login,
    onSuccess: (data) => {
      setSession(data.user, data.tokens);
      navigate('/');
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate({ email, password });
  }

  return (
    <AuthShell>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm font-semibold">
          Email
          <input className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]" value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]" value={password} onChange={(e) => setPassword(e.target.value)} type="password" />
        </label>
        {mutation.error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{mutation.error.message}</p> : null}
        <Button className="w-full" disabled={mutation.isPending}>
          <LogIn size={18} /> Login
        </Button>
        <button type="button" className="w-full rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--text)]" onClick={() => alert('Google OAuth endpoint is scaffolded; set GOOGLE_CLIENT_ID and wire provider popup for production.')}>
          Continue with Google
        </button>
        <p className="text-center text-sm text-[var(--muted)]">
          New here? <Link className="font-semibold text-[var(--primary)]" to="/register">Create account</Link>
        </p>
      </form>
    </AuthShell>
  );
}
