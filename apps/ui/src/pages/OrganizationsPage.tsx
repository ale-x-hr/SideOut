import { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import Badge from '../components/ui/Badge'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonRow } from '../components/ui/Skeleton'
import type { Session, Organization } from '../App'

interface Props {
  session: Session
  on_select_org: (org: Organization) => void
  on_login_click: () => void
  on_logout: () => void
}

export default function OrganizationsPage({ session, on_select_org, on_login_click, on_logout }: Props) {
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/organizations/me', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.success) { setError('Failed to load organizations'); return }
        setOrgs(data.organizations)
      })
      .catch(() => setError('Could not connect to server'))
      .finally(() => setLoading(false))
  }, [session.access_token])

  return (
    <PageLayout on_login_click={on_login_click} user_email={session.user_email} on_logout={on_logout}>
      <main className="page-main">
        <div className="page-header">
          <div className="page-header-content">
            {loading
              ? <div className="skeleton skeleton-heading" />
              : <h1 className="page-title">My Organizations</h1>
            }
          </div>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="section">
          {loading ? (
            <ul className="list">
              <SkeletonRow has_action={false} />
              <SkeletonRow has_action={false} />
              <SkeletonRow has_action={false} />
            </ul>
          ) : orgs.length === 0 ? (
            <EmptyState
              title="No organizations yet"
              subtitle="You haven't joined any organizations."
            />
          ) : (
            <ul className="list">
              {orgs.map((org) => (
                <li key={org.id} className="list-row clickable" onClick={() => on_select_org(org)}>
                  <div className="list-row-info">
                    <span className="list-row-title">{org.org_name}</span>
                    <span className="list-row-meta">{org.org_code}</span>
                  </div>
                  <div className="list-row-actions">
                    {org.is_admin && <Badge variant="open">Admin</Badge>}
                    <span className="list-row-chevron">›</span>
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
