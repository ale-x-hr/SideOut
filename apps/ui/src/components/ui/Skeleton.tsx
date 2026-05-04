export default function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />
}

export function SkeletonRow({ has_action = true }: { has_action?: boolean }) {
  return (
    <li className="skeleton-row">
      <div className="skeleton-row-info">
        <Skeleton className="skeleton-title" />
        <Skeleton className="skeleton-meta" />
      </div>
      {has_action && <Skeleton className="skeleton-btn" />}
    </li>
  )
}
