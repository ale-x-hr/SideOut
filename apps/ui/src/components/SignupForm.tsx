import { useState } from 'react'
import DetailsStep from './signup/DetailsStep'
import VerifyStep from './signup/VerifyStep'
import NameStep from './signup/NameStep'
import UsernameStep from './signup/UsernameStep'

type Step = 'email' | 'verify' | 'name' | 'username' | 'done'

interface Props {
  on_switch_to_login: () => void
  initial_access_token?: string
}

export default function SignupForm({ on_switch_to_login, initial_access_token }: Props) {
  const [step, setStep] = useState<Step>(initial_access_token ? 'name' : 'email')
  const [email, setEmail] = useState('')
  const [access_token, setAccessToken] = useState(initial_access_token ?? '')
  const [first_name, setFirstName] = useState('')
  const [last_name, setLastName] = useState('')

  const step_number = { email: 1, verify: 2, name: 3, username: 4, done: 4 }[step]

  if (step === 'done') {
    return (
      <div className="auth-layout">
        <div className="auth-card">
          <h1>You're all set</h1>
          <p className="auth-hint">Welcome to SideOut, {first_name}.</p>
          <div className="auth-footer">
            <button className="btn btn-primary btn-full" onClick={on_switch_to_login}>Go to login</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="step-indicator">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className={`step-dot ${n === step_number ? 'active' : n < step_number ? 'done' : ''}`} />
          ))}
        </div>

        {step === 'email' && (
          <DetailsStep on_next={(e) => { setEmail(e); setStep('verify') }} />
        )}
        {step === 'verify' && (
          <VerifyStep email={email} on_back={() => setStep('email')} />
        )}
        {step === 'name' && (
          <NameStep
            on_next={(fn, ln) => { setFirstName(fn); setLastName(ln); setStep('username') }}
            on_back={initial_access_token ? undefined : () => setStep('verify')}
          />
        )}
        {step === 'username' && (
          <UsernameStep
            access_token={access_token}
            first_name={first_name}
            last_name={last_name}
            on_done={() => setStep('done')}
            on_back={() => setStep('name')}
          />
        )}

        <div className="auth-footer">
          <p className="auth-footer-link">
            Already have an account?{' '}
            <button className="link-btn" onClick={on_switch_to_login}>Log in</button>
          </p>
        </div>
      </div>
    </div>
  )
}
