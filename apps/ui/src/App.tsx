import { useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage'
import LoginForm from './components/LoginForm'
import SignupForm from './components/SignupForm'
import ForgotPasswordForm from './components/ForgotPasswordForm'
import ResetPasswordForm from './components/ResetPasswordForm'
import OrganizationsPage from './pages/OrganizationsPage'
import OrgRoomsPage from './pages/OrgRoomsPage'
import OrgMembersPage from './pages/OrgMembersPage'
import RoomPage from './pages/RoomPage'

type View = 'landing' | 'login' | 'signup' | 'forgot-password' | 'reset-password' | 'organizations' | 'org-rooms' | 'org-members' | 'room'

export type Session = {
  access_token: string
  refresh_token: string
  user_email: string
  expires_at: number // unix seconds
}

export type Organization = {
  id: string
  org_name: string
  org_code: string
  created_at?: string
  is_admin: boolean
}

const SESSION_KEY = 'so_session'

function load_session(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s: Session = JSON.parse(raw)
    // treat expired sessions as if they don't exist
    if (s.expires_at && Date.now() / 1000 >= s.expires_at) return null
    return s
  } catch {
    return null
  }
}

function save_session(s: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s))
}

function clear_session() {
  localStorage.removeItem(SESSION_KEY)
}

export default function App() {
  const [session, setSession] = useState<Session | null>(load_session)
  const [view, setView] = useState<View>(load_session() ? 'organizations' : 'landing')
  const [room_code, setRoomCode] = useState('')
  const [selected_org, setSelectedOrg] = useState<Organization | null>(null)
  const [magic_link_token, setMagicLinkToken] = useState<string | undefined>()
  const [recovery_token, setRecoveryToken] = useState<string | undefined>()

  useEffect(() => {
    // supabase puts the token in the url hash after magic link / recovery clicks
    const params = new URLSearchParams(window.location.hash.substring(1))
    const access_token = params.get('access_token')
    const type = params.get('type')

    if (!access_token) return

    // clean the token out of the url so it doesn't linger
    window.history.replaceState(null, '', window.location.pathname)

    if (type === 'signup') {
      setMagicLinkToken(access_token)
      setView('signup')
    } else if (type === 'recovery') {
      setRecoveryToken(access_token)
      setView('reset-password')
    }
  }, [])

  function handle_login_success(s: { access_token: string; refresh_token: string; expires_at?: number; user: { email: string } }) {
    const stored: Session = {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      user_email: s.user.email,
      expires_at: s.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    }
    save_session(stored)
    setSession(stored)
    setView('organizations')
  }

  async function refresh_session(s: Session) {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token }),
      })
      const data = await res.json()
      if (!data.success) { handle_logout(); return }
      handle_login_success({ ...data.session, user: { email: s.user_email } })
    } catch {
      handle_logout()
    }
  }

  useEffect(() => {
    if (!session) return
    const ms_until_expiry = session.expires_at * 1000 - Date.now()
    // refresh a minute early so we don't get cut off mid-request
    const delay = Math.max(ms_until_expiry - 60_000, 0)
    const timer = setTimeout(() => refresh_session(session), delay)
    return () => clearTimeout(timer)
  }, [session])

  async function handle_logout() {
    if (session) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
      } catch {}
    }
    clear_session()
    setSession(null)
    setView('landing')
  }

  function enter_room(code: string) {
    setRoomCode(code)
    setView('room')
  }

  function select_org(org: Organization) {
    setSelectedOrg(org)
    setView('org-rooms')
  }

  if (view === 'reset-password' && recovery_token) {
    return <ResetPasswordForm recovery_token={recovery_token} on_done={() => setView('login')} />
  }

  if (view === 'forgot-password') {
    return <ForgotPasswordForm on_back={() => setView('login')} />
  }

  if (view === 'login') {
    return (
      <LoginForm
        on_switch_to_signup={() => setView('signup')}
        on_forgot_password={() => setView('forgot-password')}
        on_success={handle_login_success}
        on_back={() => setView('landing')}
      />
    )
  }

  if (view === 'signup') {
    return <SignupForm on_switch_to_login={() => setView('login')} initial_access_token={magic_link_token} />
  }

  if (view === 'room' && session) {
    return (
      <RoomPage
        code={room_code}
        access_token={session.access_token}
        on_back={() => setView(selected_org ? 'org-rooms' : 'organizations')}
        on_login_click={() => setView('login')}
      />
    )
  }

  if (view === 'org-members' && session && selected_org) {
    return (
      <OrgMembersPage
        session={session}
        org={selected_org}
        on_back={() => setView('org-rooms')}
        on_login_click={() => setView('login')}
        on_logout={handle_logout}
      />
    )
  }

  if (view === 'org-rooms' && session && selected_org) {
    return (
      <OrgRoomsPage
        session={session}
        org={selected_org}
        on_enter_room={enter_room}
        on_back={() => setView('organizations')}
        on_view_members={() => setView('org-members')}
        on_login_click={() => setView('login')}
        on_logout={handle_logout}
      />
    )
  }

  if (view === 'organizations' && session) {
    return (
      <OrganizationsPage
        session={session}
        on_select_org={select_org}
        on_login_click={() => setView('login')}
        on_logout={handle_logout}
      />
    )
  }

  return (
    <LandingPage
      session={session}
      on_enter_room={enter_room}
      on_login_click={() => setView('login')}
      on_logout={handle_logout}
      on_my_rooms={() => setView('organizations')}
    />
  )
}
