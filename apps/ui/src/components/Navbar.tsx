interface Props {
  on_login_click: () => void
  user_email?: string
  on_logout?: () => void
  on_my_rooms?: () => void
}

export default function Navbar({ on_login_click, user_email, on_logout, on_my_rooms }: Props) {
  return (
    <nav className="navbar">
      <span className="navbar-logo">SideOut</span>
      <div className="navbar-actions">
        {user_email ? (
          <>
            {on_my_rooms && (
              <button className="btn btn-ghost btn-sm" onClick={on_my_rooms}>My Rooms</button>
            )}
            <span className="navbar-email">{user_email}</span>
            <button className="btn btn-secondary btn-sm" onClick={on_logout}>Log out</button>
          </>
        ) : (
          <button className="btn btn-secondary btn-sm" onClick={on_login_click}>Log in</button>
        )}
      </div>
    </nav>
  )
}
