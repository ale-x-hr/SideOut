import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import type { Session, Organization } from '../App'

interface Member {
  id: string
  first_name: string
  last_name: string
  user_name: string
  is_admin: boolean
  is_creator: boolean
  is_self: boolean
  joined_at: string
}

interface Props {
  session: Session
  org: Organization
  on_back: () => void
  on_login_click: () => void
  on_logout: () => void
}

export default function OrgMembersPage({ session, org, on_back, on_login_click, on_logout }: Props) {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [action_error, setActionError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/organizations/${org.org_code}/members`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) { setError('Failed to load members'); return }
        setMembers(data.members)
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false))
  }, [session.access_token, org.org_code])

  async function toggle_admin(member: Member) {
    setBusy(member.id)
    setActionError('')
    try {
      const res = await fetch(`/api/organizations/${org.org_code}/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ is_admin: !member.is_admin }),
      })
      const data = await res.json()
      if (!data.success) { setActionError(data.error || 'Action failed'); return }
      setMembers((prev) => prev.map((m) => m.id === member.id ? { ...m, is_admin: !m.is_admin } : m))
    } catch {
      setActionError('Could not connect to server')
    } finally {
      setBusy(null)
    }
  }

  async function kick(member: Member) {
    if (!confirm(`Remove ${member.first_name} ${member.last_name} from this organization?`)) return
    setBusy(member.id)
    setActionError('')
    try {
      const res = await fetch(`/api/organizations/${org.org_code}/members/${member.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (!data.success) { setActionError(data.error || 'Action failed'); return }
      setMembers((prev) => prev.filter((m) => m.id !== member.id))
    } catch {
      setActionError('Could not connect to server')
    } finally {
      setBusy(null)
    }
  }

  const display_name = (m: Member) =>
    [m.first_name, m.last_name].filter(Boolean).join(' ') || m.user_name

  return (
    <PageLayout on_login_click={on_login_click} user_email={session.user_email} on_logout={on_logout}>
      <main className="page-main">
        <div className="page-header">
          <button className="btn btn-ghost" onClick={on_back}>← Back</button>
          <div className="page-header-content">
            <h1 className="page-title">{org.org_name} — Members</h1>
            <p className="page-meta">{org.org_code}</p>
          </div>
        </div>

        {error && <p className="error">{error}</p>}
        {action_error && <p className="error">{action_error}</p>}

        <div className="section">
          {loading ? (
            <ul className="list">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </ul>
          ) : members.length === 0 ? (
            <EmptyState title="No members found" />
          ) : (
            <ul className="list">
              {members.map((member) => (
                <li key={member.id} className="list-row">
                  <div className="list-row-info">
                    <span className="list-row-title">
                      {display_name(member)}
                      {member.is_self && (
                        <span style={{ opacity: 0.4, fontWeight: 400, fontSize: 'var(--text-sm)', marginLeft: '0.5rem' }}>
                          (you)
                        </span>
                      )}
                    </span>
                    {member.user_name && (
                      <span className="list-row-meta">@{member.user_name}</span>
                    )}
                    <span className="list-row-meta">
                      Joined {new Date(member.joined_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="list-row-actions">
                    {member.is_creator && <Badge variant="default">Creator</Badge>}
                    {member.is_admin && !member.is_creator && <Badge variant="open">Admin</Badge>}
                    {org.is_admin && !member.is_creator && !member.is_self && (
                      <>
                        <button
                          className="btn btn-ghost btn-sm"
                          disabled={busy === member.id}
                          onClick={() => toggle_admin(member)}
                          title={member.is_admin ? 'Remove admin' : 'Make admin'}
                        >
                          {busy === member.id ? '…' : member.is_admin ? 'Demote' : 'Make admin'}
                        </button>
                        {!member.is_admin && (
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--color-error, #c0392b)' }}
                            disabled={busy === member.id}
                            onClick={() => kick(member)}
                          >
                            Remove
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </PageLayout>
  )
}
