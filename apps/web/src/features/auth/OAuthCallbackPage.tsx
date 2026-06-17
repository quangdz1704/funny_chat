import { Link } from 'react-router-dom';
import { AuthShell } from './AuthShell';

export function OAuthCallbackPage() {
  return (
    <AuthShell>
      <div className="space-y-3">
        <h2 className="text-lg font-bold">Google OAuth callback</h2>
        <p className="text-sm text-[var(--muted)]">The backend contract exists. Add a Google provider client flow when credentials are configured.</p>
        <Link className="font-semibold text-[var(--primary)]" to="/login">Back to login</Link>
      </div>
    </AuthShell>
  );
}
