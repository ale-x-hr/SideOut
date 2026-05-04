import { useState } from 'react'
import PageLayout from '../components/PageLayout'
import type { Session } from '../App'

interface Props {
  session: Session | null
  on_enter_room: (code: string) => void
  on_login_click: () => void
  on_logout: () => void
  on_my_rooms: () => void
}

export default function LandingPage({ session, on_enter_room, on_login_click, on_logout, on_my_rooms }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function handle_input(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.toUpperCase()
    let result = ''
    // enforce the AAA000 format as they type — first 3 chars must be letters, last 3 digits
    for (let i = 0; i < raw.length && result.length < 6; i++) {
      const ch = raw[i]
      if (result.length < 3) { if (/[A-Z]/.test(ch)) result += ch }
      else { if (/[0-9]/.test(ch)) result += ch }
    }
    setCode(result)
    setError('')
  }

  function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    if (code.length !== 6) { setError('Enter a full 6-character code'); return }
    if (!session) { on_login_click(); return }
    on_enter_room(code)
  }

  return (
    <PageLayout
      on_login_click={on_login_click}
      user_email={session?.user_email}
      on_logout={on_logout}
      on_my_rooms={session ? on_my_rooms : undefined}
    >
      <div className="landing-hero">
        <h1 className="landing-title">Join a room</h1>
        <p className="landing-subtitle">Enter the 6-character room code to get started.</p>
        <form className="code-form" onSubmit={handle_submit}>
          <input
            className="code-input"
            type="text"
            value={code}
            onChange={handle_input}
            placeholder="ABC123"
            maxLength={6}
            spellCheck={false}
            autoComplete="off"
            autoFocus
          />
          {error && <p className="error">{error}</p>}
          {!session && code.length === 6 && (
            <p className="code-hint">You must be logged in to join.</p>
          )}
          <button type="submit" className="btn btn-primary btn-full" disabled={code.length !== 6}>
            {session ? 'Join' : 'Log in to join'}
          </button>
        </form>
      </div>
    </PageLayout>
  )
}
