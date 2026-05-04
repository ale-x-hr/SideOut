interface Props {
  email: string
  on_back: () => void
}

export default function VerifyStep({ email, on_back }: Props) {
  return (
    <>
      <h1>Check your email</h1>
      <p className="auth-hint">
        We sent a magic link to <strong>{email}</strong>.<br />
        Click it to continue signing up.
      </p>
      <p className="auth-hint" style={{ marginTop: 'var(--sp-2)', fontSize: 'var(--text-xs)', color: 'var(--color-text-subtle)' }}>
        You can close this tab and open the link on any device.
      </p>
      <div className="auth-footer">
        <button className="btn btn-ghost" onClick={on_back}>← Use a different email</button>
      </div>
    </>
  )
}
