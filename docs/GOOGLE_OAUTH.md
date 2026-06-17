# Google OAuth Setup

This project currently has the Google OAuth API contract scaffolded at `POST /api/auth/google`, but the real provider verification flow is not wired yet. Use this guide to create credentials correctly, then follow the implementation checklist at the end.

Official references:

- Google OAuth web server flow: https://developers.google.com/identity/protocols/oauth2/web-server
- Verify Google ID tokens server-side: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token

## 1. Choose The Local OAuth Shape

For FunnyChat 3D, the simplest local setup is:

- Frontend starts Google Sign-In and receives a Google `idToken`.
- Frontend posts `{ idToken }` to `POST /api/auth/google`.
- Backend verifies the ID token audience against `GOOGLE_CLIENT_ID`.
- Backend finds or creates a FunnyChat user.
- Backend returns FunnyChat access/refresh tokens, same shape as email login.

This avoids exposing Google client secrets in the browser. `GOOGLE_CLIENT_SECRET` is only needed if you later implement the full authorization-code exchange on the backend.

## 2. Create A Google Cloud Project

1. Open Google Cloud Console: https://console.cloud.google.com/
2. Create or select a project, for example `FunnyChat 3D Local`.
3. Open **APIs & Services**.
4. Open **OAuth consent screen**.
5. Choose **External** for normal Gmail test accounts, or **Internal** only if you are in a Google Workspace org.
6. Fill required app fields:
   - App name: `FunnyChat 3D`
   - User support email: your email
   - Developer contact information: your email
7. For local development, add your own Google account under **Test users** if the app is still in testing mode.

## 3. Create OAuth Client Credentials

1. Go to **APIs & Services** -> **Credentials**.
2. Click **Create Credentials** -> **OAuth client ID**.
3. Application type: **Web application**.
4. Name: `FunnyChat 3D Web Local`.
5. Add authorized JavaScript origins:

```txt
http://localhost:5173
```

6. Add authorized redirect URIs:

```txt
http://localhost:5173/oauth/callback
```

Google requires redirect URIs to match exactly. A mismatch in protocol, port, path, or trailing slash can produce `redirect_uri_mismatch`.

7. Copy the generated **Client ID** and **Client secret**.

## 4. Configure `.env`

Copy `.env.example` to `.env`, then fill:

```bash
GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5173/oauth/callback
```

Security notes:

- Do not commit `.env`.
- Do not expose `GOOGLE_CLIENT_SECRET` to frontend code.
- Frontend may receive `VITE_GOOGLE_CLIENT_ID` in a future implementation because client IDs are public identifiers, but secrets are never public.

## 5. Current Code Status

Current backend route:

```txt
POST /api/auth/google
```

Current payload contract:

```json
{
  "idToken": "google-id-token"
}
```

Current behavior:

- If `GOOGLE_CLIENT_ID` is missing, the server returns `GOOGLE_OAUTH_NOT_CONFIGURED`.
- If `GOOGLE_CLIENT_ID` exists, the server currently returns `GOOGLE_OAUTH_TODO`.

That is intentional scaffold behavior until token verification and user linking are implemented.

## 6. Backend Implementation Checklist

Recommended package:

```bash
npm install google-auth-library -w @funny-chat/server
```

Implementation target: `apps/server/src/services/auth.service.ts`

1. Import `OAuth2Client` from `google-auth-library`.
2. Create a client with `GOOGLE_CLIENT_ID`.
3. Verify the incoming `idToken`.
4. Check the verified token audience equals `GOOGLE_CLIENT_ID`.
5. Read Google profile fields from the payload:
   - `sub` -> stable Google account ID
   - `email`
   - `email_verified`
   - `name`
   - `picture`
6. Reject unverified emails unless you intentionally support them.
7. Find user by `googleId`, otherwise by email.
8. If an email user exists, link `googleId` to that user.
9. If no user exists, create one with `googleId`, email, display name, avatar.
10. Return the same `AuthResponse` as email login:

```ts
{
  user,
  tokens: {
    accessToken,
    refreshToken
  }
}
```

## 7. Frontend Implementation Checklist

Recommended path:

- Load Google Identity Services on the login page.
- Initialize it with the Web client ID.
- On credential callback, send the returned credential as `idToken`.
- Call `POST /api/auth/google`.
- Store the returned FunnyChat tokens through the existing session store.

Possible frontend env:

```bash
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Do not add `VITE_GOOGLE_CLIENT_SECRET`.

## 8. Local Test Checklist

1. Start infrastructure:

```bash
docker compose up -d
```

2. Start app:

```bash
npm run dev
```

3. Open:

```txt
http://localhost:5173/login
```

4. Click **Continue with Google** after the frontend button is wired.
5. Choose a Google account that is listed as a test user.
6. Confirm backend creates or links a user.
7. Confirm `/auth/me` works with the returned FunnyChat access token.
8. Confirm Socket.IO connects because it uses the FunnyChat JWT, not the Google token.

## 9. Common Errors

`redirect_uri_mismatch`

- The redirect URI in Google Console does not exactly match the app URL.
- For local Vite, use `http://localhost:5173/oauth/callback`.

`origin_mismatch`

- Add `http://localhost:5173` to authorized JavaScript origins.

`GOOGLE_OAUTH_NOT_CONFIGURED`

- `GOOGLE_CLIENT_ID` is missing from `.env`.
- Restart the server after editing `.env`.

`GOOGLE_OAUTH_TODO`

- Credentials are configured, but backend token verification is not implemented yet.

`invalid audience`

- The token was issued for a different client ID.
- Ensure frontend and backend use the same Google Web client ID.

`email not verified`

- The Google account email is not verified.
- For a chat app, reject it by default.
