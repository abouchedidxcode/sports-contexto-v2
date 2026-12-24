import type { ReactElement } from "react";

export function LoginForm({ denied }: { denied: boolean }): ReactElement {
  return (
    <main className="ad-login">
      <h1>Admin</h1>
      <form method="post" action="/api/admin/login">
        <label htmlFor="admin-token">Admin token</label>
        <input id="admin-token" name="token" type="password" autoComplete="current-password" required maxLength={512} />
        <button type="submit">Sign in</button>
        {denied ? <p role="alert" className="ad-note">That token was not accepted.</p> : null}
      </form>
    </main>
  );
}
