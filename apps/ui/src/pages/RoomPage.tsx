import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import PageLayout from '../components/PageLayout'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import NotFoundPage from './NotFoundPage'
import TeamPage from './TeamPage'

type RoomStatus = 'draft' | 'open' | 'closed' | 'archived'

interface Team {
  id: number
  team_name: string
  invite_only: boolean
  is_ready: boolean
  member_count: number
  is_member: boolean
}

interface Room {
  id: string
  code: string
  created_at: string
  status: RoomStatus
  reg_start: string | null
}

interface Props {
  code: string
  access_token: string
  on_back: () => void
  on_login_click: () => void
}

const STATUS_LABEL: Record<RoomStatus, string> = {
  draft: 'Draft', open: 'Open', closed: 'Closed', archived: 'Archived',
}

export default function RoomPage({ code, access_token, on_back, on_login_click }: Props) {
  const [room, setRoom] = useState<Room | null>(null)
  const [is_member, setIsMember] = useState(false)
  const [is_admin, setIsAdmin] = useState(false)
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [teams_loading, setTeamsLoading] = useState(true)
  const [not_found, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [teams_error, setTeamsError] = useState('')
  const [status_loading, setStatusLoading] = useState(false)
  const [modal, setModal] = useState(false)
  const [team_name, setTeamName] = useState('')
  const [invite_only, setInviteOnly] = useState(false)
  const [creating, setCreating] = useState(false)
  const [create_error, setCreateError] = useState('')
  const [joining, setJoining] = useState<number | null>(null)
  const [join_error, setJoinError] = useState('')
  const [selected_team_id, setSelectedTeamId] = useState<number | null>(null)
  const socket_ref = useRef<Socket | null>(null)

  const can_act = room?.status === 'open' && is_member

  useEffect(() => {
    fetch(`/api/rooms/${code}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success || !data.room) { setNotFound(true); return }
        setRoom(data.room)
        setIsMember(data.is_member)
        setIsAdmin(data.is_admin === true)
        setLoading(false)

        // socket lives for as long as this room is open in the ui
        const socket = io('/', { path: '/socket.io', transports: ['websocket'] })
        socket_ref.current = socket
        socket.emit('join-room', code)

        return fetch(`/api/teams/room/${code}`, {
          headers: { Authorization: `Bearer ${access_token}` },
        })
      })
      .then((r) => r?.json())
      .then((data) => {
        if (data && !data.success) { setTeamsError('Failed to load teams'); return }
        if (data) setTeams(data.teams)
        setTeamsLoading(false)
      })
      .catch(() => { setError('Could not connect to server'); setLoading(false) })

    return () => { socket_ref.current?.disconnect() }
  }, [code, access_token])

  function handle_membership_change(team_id: number, joined: boolean, member_count: number) {
    setTeams((prev) => prev.map((t) => t.id === team_id ? { ...t, is_member: joined, member_count } : t))
  }

  async function handle_status_change(new_status: string) {
    if (!room) return
    setStatusLoading(true)
    try {
      const res = await fetch(`/api/rooms/${room.code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
        body: JSON.stringify({ status: new_status }),
      })
      const data = await res.json()
      if (data.success) setRoom((prev) => prev ? { ...prev, status: data.room.status } : prev)
    } catch {}
    finally { setStatusLoading(false) }
  }

  async function handle_create(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setCreateError('')
    try {
      const res = await fetch(`/api/teams/room/${code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
        body: JSON.stringify({ team_name, invite_only }),
      })
      const data = await res.json()
      if (!data.success) { setCreateError(data.error || 'Failed to create team'); return }
      setTeams((prev) => [...prev, data.team])
      setModal(false)
      setTeamName('')
      setInviteOnly(false)
    } catch {
      setCreateError('Could not connect to server')
    } finally {
      setCreating(false)
    }
  }

  async function handle_join(team_id: number) {
    setJoining(team_id)
    setJoinError('')
    try {
      const res = await fetch(`/api/teams/${team_id}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access_token}` },
      })
      const data = await res.json()
      if (!data.success) { setJoinError(data.error || 'Failed to join team'); return }
      setTeams((prev) =>
        prev.map((t) => t.id === team_id ? { ...t, is_member: true, member_count: data.member_count } : t)
      )
    } catch {
      setJoinError('Could not connect to server')
    } finally {
      setJoining(null)
    }
  }

  if (not_found) {
    return (
      <NotFoundPage
        on_back={on_back}
        on_login_click={on_login_click}
        message="This room doesn't exist or you don't have access."
      />
    )
  }

  if (selected_team_id !== null && room) {
    return (
      <PageLayout on_login_click={on_login_click}>
        <TeamPage
          team_id={selected_team_id}
          room_status={room.status}
          access_token={access_token}
          on_back={() => setSelectedTeamId(null)}
          on_membership_change={handle_membership_change}
        />
      </PageLayout>
    )
  }

  if (error) {
    return (
      <PageLayout on_login_click={on_login_click}>
        <main className="page-main">
          <div className="page-header">
            <button className="btn btn-ghost" onClick={on_back}>← Back</button>
          </div>
          <p className="error">{error}</p>
        </main>
      </PageLayout>
    )
  }

  if (loading) {
    return (
      <PageLayout on_login_click={on_login_click}>
        <main className="page-main">
          <div className="page-header">
            <button className="btn btn-ghost" onClick={on_back}>← Back</button>
            <div className="page-header-content">
              <div className="skeleton skeleton-heading" style={{ width: '8rem' }} />
              <div className="skeleton skeleton-meta" style={{ width: '12rem' }} />
            </div>
          </div>
          <div className="section">
            <ul className="list">
              <SkeletonRow />
              <SkeletonRow />
            </ul>
          </div>
        </main>
      </PageLayout>
    )
  }

  if (!room) return null

  return (
    <PageLayout on_login_click={on_login_click}>
      <main className="page-main">
        <div className="page-header">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
          <div className="page-header-content">
            <h1 className="page-title" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }}>
              {room.code}
              <Badge variant={room.status}>{STATUS_LABEL[room.status]}</Badge>
            </h1>
            <p className="page-meta">Created {new Date(room.created_at).toLocaleString()}</p>
          </div>
          {is_admin && (
            <div className="page-header-actions">
              {room.status === 'draft' && (
                <button className="btn btn-primary btn-sm" disabled={status_loading} onClick={() => handle_status_change('open')}>
                  Open
                </button>
              )}
              {room.status === 'open' && (
                <button className="btn btn-secondary btn-sm" disabled={status_loading} onClick={() => handle_status_change('closed')}>
                  Close
                </button>
              )}
              {(room.status === 'draft' || room.status === 'closed') && (
                <button className="btn btn-ghost btn-sm" disabled={status_loading} onClick={() => handle_status_change('archived')}>
                  Archive
                </button>
              )}
            </div>
          )}
        </div>

        {room.status === 'draft' && (
          <div className="notice">
            <p className="notice-title">This room is not open yet</p>
            {room.reg_start && (
              <p className="notice-sub">Registration opens {new Date(room.reg_start).toLocaleString()}</p>
            )}
          </div>
        )}

        {(room.status === 'closed' || room.status === 'archived') && !is_member && (
          <div className="notice">
            <p className="notice-title">
              {room.status === 'archived' ? 'This room has been archived' : 'This room is closed'}
            </p>
            <p className="notice-sub">Registration is no longer available.</p>
          </div>
        )}

        {room.status !== 'draft' && (
          <div className="section">
            <div className="section-header">
              <h2 className="section-title">
                Teams
                {(room.status === 'closed' || room.status === 'archived') && (
                  <span className="section-title-suffix">
                    {' '}· {room.status === 'archived' ? 'Archived' : 'Locked'}
                  </span>
                )}
              </h2>
              {can_act && (
                <button className="btn btn-secondary btn-sm" onClick={() => setModal(true)}>+ New team</button>
              )}
            </div>

            {teams_error && <p className="error">{teams_error}</p>}
            {join_error && <p className="error">{join_error}</p>}

            {teams_loading ? (
              <ul className="list">
                <SkeletonRow />
                <SkeletonRow />
              </ul>
            ) : teams.length === 0 ? (
              <EmptyState
                title={can_act ? 'No teams yet — be the first to create one' : 'No teams yet'}
              />
            ) : (
              <ul className="list">
                {teams.map((team) => (
                  <li
                    key={team.id}
                    className="list-row clickable"
                    onClick={() => setSelectedTeamId(team.id)}
                  >
                    <div className="list-row-info">
                      <span className="list-row-title">{team.team_name}</span>
                      <span className="list-row-meta">
                        {team.member_count} member{team.member_count !== 1 ? 's' : ''}
                        {team.invite_only && ' · Invite only'}
                        {team.is_ready && ' · Ready'}
                      </span>
                    </div>
                    <div className="list-row-actions" onClick={(e) => e.stopPropagation()}>
                      {team.is_member ? (
                        <Badge variant="joined">Joined</Badge>
                      ) : can_act && !team.invite_only ? (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handle_join(team.id)}
                          disabled={joining === team.id}
                        >
                          {joining === team.id ? 'Joining…' : 'Join'}
                        </button>
                      ) : team.invite_only ? (
                        <Badge variant="default">Invite only</Badge>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </main>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New team</h2>
            <form className="modal-form" onSubmit={handle_create}>
              <div className="field">
                <label htmlFor="team_name">Team name</label>
                <input
                  id="team_name"
                  type="text"
                  value={team_name}
                  onChange={(e) => setTeamName(e.target.value)}
                  required
                  autoFocus
                  placeholder="e.g. The Underdogs"
                />
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={invite_only}
                  onChange={(e) => setInviteOnly(e.target.checked)}
                />
                Invite only
              </label>
              {create_error && <p className="error">{create_error}</p>}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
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
