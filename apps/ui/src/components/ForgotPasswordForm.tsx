import { useState } from 'react'

interface Props {
  on_back: () => void
}

type State = 'form' | 'sent'

export default function ForgotPasswordForm({ on_back }: Props) {
  const [email_or_username, setEmailOrUsername] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [state, setState] = useState<State>('form')

  async function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername: email_or_username }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Something went wrong'); return }
      setState('sent')
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  if (state === 'sent') {
    return (
      <div className="auth-layout">
        <div className="auth-card">
          <h1>Check your email</h1>
          <p className="auth-hint">We sent a password reset link. Click it to set a new password.</p>
          <div className="auth-footer">
            <button className="btn btn-ghost" onClick={on_back}>← Back to login</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <button className="btn btn-ghost" onClick={on_back} style={{ marginLeft: '-0.5rem', marginBottom: 'var(--sp-4)' }}>← Back</button>
        <h1>Reset password</h1>
        <p className="auth-hint">Enter your email or username and we'll send a reset link.</p>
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
              autoFocus
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      </div>
    </div>
  )
}
