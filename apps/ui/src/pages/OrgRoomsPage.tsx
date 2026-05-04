import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import type { Session, Organization } from '../App'

interface Room {
  id: string
  code: string
  title: string | null
  status: string
  created_at: string
  joined_at?: string
  reg_start?: string | null
}

interface Props {
  session: Session
  org: Organization
  on_enter_room: (code: string) => void
  on_back: () => void
  on_view_members: () => void
  on_login_click: () => void
  on_logout: () => void
}

export default function OrgRoomsPage({ session, org, on_enter_room, on_back, on_view_members, on_login_click, on_logout }: Props) {
  const [rooms, setRooms] = useState<Room[]>([])
  const [is_admin, setIsAdmin] = useState(org.is_admin)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modal, setModal] = useState(false)
  const [new_title, setNewTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [create_error, setCreateError] = useState('')

  useEffect(() => {
    // the api auto-joins open orgs and returns is_admin so we can show the right view
    fetch(`/api/organizations/${org.org_code}/rooms`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) { setError('Failed to load rooms'); return }
        setRooms(data.rooms)
        if (typeof data.is_admin === 'boolean') setIsAdmin(data.is_admin)
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false))
  }, [session.access_token, org.org_code])

  async function handle_create(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setCreateError('')
    try {
      const res = await fetch(`/api/organizations/${org.org_code}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: new_title || undefined }),
      })
      const data = await res.json()
      if (!data.success) { setCreateError(data.error || 'Failed to create room'); return }
      setRooms((prev) => [data.room, ...prev])
      setModal(false)
      setNewTitle('')
    } catch {
      setCreateError('Could not connect to server')
    } finally {
      setCreating(false)
    }
  }

  return (
    <PageLayout on_login_click={on_login_click} user_email={session.user_email} on_logout={on_logout}>
      <main className="page-main">
        <div className="page-header">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
          <div className="page-header-content">
            {loading ? (
              <>
                <div className="skeleton skeleton-heading" />
                <div className="skeleton skeleton-meta" style={{ width: '5rem' }} />
              </>
            ) : (
              <>
                <h1 className="page-title">{org.org_name}</h1>
                <p className="page-meta">{org.org_code}</p>
              </>
            )}
          </div>
          <div className="page-header-actions">
            <button className="btn btn-ghost btn-sm" onClick={on_view_members}>Members</button>
            {is_admin && (
              <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}>+ New room</button>
            )}
          </div>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="section">
          {loading ? (
            <ul className="list">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </ul>
          ) : rooms.length === 0 ? (
            <EmptyState
              title="No rooms yet"
              subtitle={is_admin ? 'Create your first room with the button above.' : 'No rooms available in this organization.'}
            />
          ) : (
            <ul className="list">
              {rooms.map((room) => (
                <li key={room.id} className="list-row">
                  <div className="list-row-info">
                    <span className="list-row-title" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
                      {room.code}
                    </span>
                    {room.title && <span className="list-row-subtitle">{room.title}</span>}
                    {room.joined_at && (
                      <span className="list-row-meta">Joined {new Date(room.joined_at).toLocaleDateString()}</span>
                    )}
                  </div>
                  <div className="list-row-actions">
                    <Badge variant={room.status as any}>{room.status}</Badge>
                    <button className="btn btn-secondary btn-sm" onClick={() => on_enter_room(room.code)}>
                      Enter
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New room</h2>
            <form className="modal-form" onSubmit={handle_create}>
              <div className="field">
                <label htmlFor="room_title">Title <span style={{ textTransform: 'none', fontWeight: 400, opacity: 0.5 }}>(optional)</span></label>
                <input
                  id="room_title"
                  type="text"
                  value={new_title}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Spring Qualifier 2025"
                  autoFocus
                />
              </div>
              {create_error && <p className="error">{create_error}</p>}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => { setModal(false); setNewTitle('') }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageLayout>
  )
}
