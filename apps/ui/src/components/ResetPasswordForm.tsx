import { useState } from 'react'

interface Props {
  recovery_token: string
  on_done: () => void
}

type State = 'form' | 'done'

export default function ResetPasswordForm({ recovery_token, on_done }: Props) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [state, setState] = useState<State>('form')

  async function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match'); return }
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${recovery_token}` },
        body: JSON.stringify({ newPassword: password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Something went wrong'); return }
      setState('done')
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  if (state === 'done') {
    return (
      <div className="auth-layout">
        <div className="auth-card">
          <h1>Password updated</h1>
          <p className="auth-hint">Your password has been changed. You can now log in.</p>
          <div className="auth-footer">
            <button className="btn btn-primary btn-full" onClick={on_done}>Go to login</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <h1>Set new password</h1>
        <p className="auth-hint">Choose a password at least 8 characters long.</p>
        <form className="auth-form" onSubmit={handle_submit}>
          <div className="field">
            <label htmlFor="password">New password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              minLength={8}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm new password</label>
            <input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  )
}
