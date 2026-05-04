import { useState } from 'react'

interface Props {
  on_switch_to_signup: () => void
  on_forgot_password: () => void
  on_success: (session: { access_token: string; refresh_token: string; expires_at?: number; user: { email: string } }) => void
  on_back: () => void
}

export default function LoginForm({ on_switch_to_signup, on_forgot_password, on_success, on_back }: Props) {
  const [email_or_username, setEmailOrUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername: email_or_username, password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Login failed'); return }
      on_success(data.session)
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <button className="btn btn-ghost" onClick={on_back} style={{ marginLeft: '-0.5rem', marginBottom: 'var(--sp-4)' }}>← Back</button>
        <h1>Log in</h1>
        <form className="auth-form" onSubmit={handle_submit}>
          <div className="field">
            <label htmlFor="emailOrUsername">Email or username</label>
            <input
              id="emailOrUsername"
              type="text"
              value={email_or_username}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="username"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <div className="auth-footer">
          <p className="auth-footer-link">
            <button className="link-btn" onClick={on_forgot_password}>Forgot password?</button>
          </p>
          <p className="auth-footer-link">
            Don't have an account?{' '}
            <button className="link-btn" onClick={on_switch_to_signup}>Sign up</button>
          </p>
        </div>
      </div>
    </div>
  )
}
