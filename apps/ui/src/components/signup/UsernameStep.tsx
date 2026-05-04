import { useEffect, useState } from 'react'

interface Props {
  access_token: string
  first_name: string
  last_name: string
  on_done: () => void
  on_back: () => void
}

type Availability = 'idle' | 'checking' | 'available' | 'taken'

export default function UsernameStep({ access_token, first_name, last_name, on_done, on_back }: Props) {
  const [username, setUsername] = useState('')
  const [availability, setAvailability] = useState<Availability>('idle')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (username.length < 3) { setAvailability('idle'); return }
    setAvailability('checking')
    // debounce so we don't hit the api on every keystroke
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/signup/check-username?username=${encodeURIComponent(username)}`)
        const data = await res.json()
        setAvailability(data.available ? 'available' : 'taken')
      } catch {
        setAvailability('idle')
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [username])

  async function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    if (availability !== 'available') return
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/signup/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
        body: JSON.stringify({ firstName: first_name, lastName: last_name, username }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Something went wrong'); return }
      on_done()
    } catch {
      setError('Could not connect to server')
    } finally {
      setLoading(false)
    }
  }

  const availability_label =
    availability === 'checking'  ? 'Checking…' :
    availability === 'available' ? '✓ Available' :
    availability === 'taken'     ? '✗ Already taken' : ''

  const availability_class =
    availability === 'available' ? 'hint-ok' :
    availability === 'taken'     ? 'hint-err' : 'hint-muted'

  return (
    <>
      <h1>Pick a username</h1>
      <p className="auth-hint">Your unique handle on SideOut.</p>
      <form className="auth-form" onSubmit={handle_submit}>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="alex_smith"
            required
            minLength={3}
            autoFocus
          />
          {availability_label && (
            <span className={`field-hint ${availability_class}`}>{availability_label}</span>
          )}
        </div>
        {error && <p className="error">{error}</p>}
        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={loading || availability !== 'available'}
        >
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <div className="auth-footer">
        <button className="btn btn-ghost" onClick={on_back}>← Back</button>
      </div>
    </>
  )
}
