import type { ReactNode } from 'react'
import Navbar from './Navbar'

interface Props {
  on_login_click: () => void
  user_email?: string
  on_logout?: () => void
  on_my_rooms?: () => void
  children: ReactNode
}

export default function PageLayout({ on_login_click, user_email, on_logout, on_my_rooms, children }: Props) {
  return (
    <div className="page">
      <Navbar
        on_login_click={on_login_click}
        user_email={user_email}
        on_logout={on_logout}
        on_my_rooms={on_my_rooms}
      />
      {children}
    </div>
  )
}
