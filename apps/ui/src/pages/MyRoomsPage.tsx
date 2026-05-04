import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { SkeletonRow } from '../components/ui/Skeleton'
import type { Session } from '../App'

interface Room {
  id: string
  code: string
  created_at: string
  joined_at: string
}

interface Props {
  session: Session
  on_enter_room: (code: string) => void
  on_login_click: () => void
  on_logout: () => void
}

export default function MyRoomsPage({ session, on_enter_room, on_login_click, on_logout }: Props) {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [leaving, setLeaving] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/rooms/me', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) { setError('Failed to load rooms'); return }
        setRooms(data.rooms)
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false))
  }, [session.access_token])

  async function handle_leave(code: string) {
    setLeaving(code)
    try {
      const res = await fetch(`/api/rooms/${code}/leave`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (!data.success) { setError('Failed to leave room'); return }
      setRooms((prev) => prev.filter((r) => r.code !== code))
    } catch {
      setError('Could not connect to server')
    } finally {
      setLeaving(null)
    }
  }

  return (
    <div className="page">
      <Navbar on_login_click={on_login_click} user_email={session.user_email} on_logout={on_logout} />
      <main className="page-main">
        <h1>My Rooms</h1>

        {error && <p className="error">{error}</p>}

        <div className="section">
          {loading ? (
            <ul className="list">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </ul>
          ) : rooms.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No rooms yet</p>
              <p className="empty-state-sub">You haven't joined any rooms.</p>
            </div>
          ) : (
            <ul className="list">
              {rooms.map((room) => (
                <li key={room.id} className="list-row">
                  <div className="list-row-info">
                    <span className="list-row-title" style={{ letterSpacing: '0.05em' }}>{room.code}</span>
                    <span className="list-row-meta">Joined {new Date(room.joined_at).toLocaleDateString()}</span>
                  </div>
                  <div className="list-row-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => on_enter_room(room.code)}>Enter</button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handle_leave(room.code)}
                      disabled={leaving === room.code}
                    >
                      {leaving === room.code ? 'Leaving…' : 'Leave'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
