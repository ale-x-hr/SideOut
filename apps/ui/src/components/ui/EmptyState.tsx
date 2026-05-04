interface Props {
  title: string
  subtitle?: string
}

export default function EmptyState({ title, subtitle }: Props) {
  return (
    <div className="empty-state">
      <p className="empty-state-title">{title}</p>
      {subtitle && <p className="empty-state-sub">{subtitle}</p>}
    </div>
  )
}
