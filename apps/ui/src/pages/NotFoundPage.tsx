import Navbar from '../components/Navbar'

interface Props {
  on_back: () => void
  on_login_click?: () => void
  message?: string
}

export default function NotFoundPage({ on_back, on_login_click, message }: Props) {
  return (
    <div className="page">
      {on_login_click && <Navbar on_login_click={on_login_click} />}
      <div className="not-found">
        <p className="not-found-code">404</p>
        <h1 className="not-found-title">Page not found</h1>
        <p className="not-found-sub">{message ?? "The page you're looking for doesn't exist."}</p>
        <button className="btn btn-secondary" onClick={on_back}>Go home</button>
      </div>
    </div>
  )
}
