import { useState } from 'react'

interface Props {
  on_next: (first_name: string, last_name: string) => void
  on_back?: () => void
}

export default function NameStep({ on_next, on_back }: Props) {
  const [first_name, setFirstName] = useState('')
  const [last_name, setLastName] = useState('')

  function handle_submit(e: React.FormEvent) {
    e.preventDefault()
    on_next(first_name.trim(), last_name.trim())
  }

  return (
    <>
      <h1>What's your name?</h1>
      <p className="auth-hint">This is how you'll appear to others.</p>
      <form className="auth-form" onSubmit={handle_submit}>
        <div className="field">
          <label htmlFor="firstName">First name</label>
          <input
            id="firstName"
            type="text"
            value={first_name}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Alex"
            required
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="lastName">Last name</label>
          <input
            id="lastName"
            type="text"
            value={last_name}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Smith"
            required
          />
        </div>
        <button type="submit" className="btn btn-primary btn-full">Continue</button>
      </form>
      {on_back && (
        <div className="auth-footer">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
        </div>
      )}
    </>
  )
}
