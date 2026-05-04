import { useEffect, useState } from 'react'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'

interface TeamMember {
  user_name: string
  first_name: string
  last_name: string
  is_self: boolean
}

interface TeamDetail {
  id: number
  team_name: string
  invite_only: boolean
  is_ready: boolean
  created_at: string
  member_count: number
  is_member: boolean
  members: TeamMember[]
}

interface Props {
  team_id: number
  room_status: string
  access_token: string
  on_back: () => void
  on_membership_change: (team_id: number, is_member: boolean, member_count: number) => void
}

export default function TeamPage({ team_id, room_status, access_token, on_back, on_membership_change }: Props) {
  const [team, setTeam] = useState<TeamDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [acting, setActing] = useState(false)
  const [action_error, setActionError] = useState('')

  const can_act = room_status === 'open'

  useEffect(() => {
    fetch(`/api/teams/${team_id}`, {
      headers: { Authorization: `Bearer ${access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) { setError(data.error || 'Failed to load team'); return }
        setTeam(data.team)
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false))
  }, [team_id, access_token])

  async function handle_join() {
    setActing(true)
    setActionError('')
    try {
      const res = await fetch(`/api/teams/${team_id}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access_token}` },
      })
      const data = await res.json()
      if (!data.success) { setActionError(data.error || 'Failed to join team'); return }
      setTeam((prev) => prev
        ? { ...prev, is_member: true, member_count: data.member_count, members: [...prev.members, { user_name: '', first_name: 'You', last_name: '', is_self: true }] }
        : prev
      )
      on_membership_change(team_id, true, data.member_count)
    } catch {
      setActionError('Could not connect to server')
    } finally {
      setActing(false)
    }
  }

  async function handle_leave() {
    setActing(true)
    setActionError('')
    try {
      const res = await fetch(`/api/teams/${team_id}/leave`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access_token}` },
      })
      const data = await res.json()
      if (!data.success) { setActionError(data.error || 'Failed to leave team'); return }
      setTeam((prev) => prev
        ? { ...prev, is_member: false, member_count: data.member_count, members: prev.members.filter((m) => !m.is_self) }
        : prev
      )
      on_membership_change(team_id, false, data.member_count)
    } catch {
      setActionError('Could not connect to server')
    } finally {
      setActing(false)
    }
  }

  if (error) {
    return (
      <main className="page-main">
        <div className="page-header">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
        </div>
        <p className="error">{error}</p>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="page-main">
        <div className="page-header">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
          <div className="page-header-content">
            <div className="skeleton skeleton-heading" style={{ width: '10rem' }} />
            <div className="skeleton skeleton-meta" style={{ width: '6rem' }} />
          </div>
        </div>
        <div className="section">
          <ul className="list">
            <SkeletonRow has_action={false} />
            <SkeletonRow has_action={false} />
            <SkeletonRow has_action={false} />
          </ul>
        </div>
      </main>
    )
  }

  if (!team) return null

  return (
    <main className="page-main">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={on_back}>← Back</button>
        <div className="page-header-content">
          <h1 className="page-title">
            {team.team_name}
            {team.invite_only && <Badge variant="default">Invite only</Badge>}
            {team.is_ready && <Badge variant="open">Ready</Badge>}
          </h1>
          <p className="page-meta">
            {team.member_count} member{team.member_count !== 1 ? 's' : ''}
            {' · '}Created {new Date(team.created_at).toLocaleString()}
          </p>
        </div>
      </div>

      {can_act && (
        <div>
          {team.is_member ? (
            <button className="btn btn-danger btn-sm" onClick={handle_leave} disabled={acting}>
              {acting ? 'Leaving…' : 'Leave team'}
            </button>
          ) : !team.invite_only ? (
            <button className="btn btn-primary btn-sm" onClick={handle_join} disabled={acting}>
              {acting ? 'Joining…' : 'Join team'}
            </button>
          ) : (
            <Badge variant="default">Invite only</Badge>
          )}
          {action_error && <p className="error" style={{ marginTop: 'var(--sp-2)' }}>{action_error}</p>}
        </div>
      )}

      <div className="section">
        <h2 className="section-title">Members</h2>
        {team.members.length === 0 ? (
          <EmptyState title="No members yet" />
        ) : (
          <ul className="list">
            {team.members.map((m, i) => (
              <li key={m.user_name || i} className="list-row">
                <div className="list-row-info">
                  <span className="list-row-title">
                    {m.first_name} {m.last_name}
                    {m.is_self && <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}> (you)</span>}
                  </span>
                  {m.user_name && <span className="list-row-meta">@{m.user_name}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
