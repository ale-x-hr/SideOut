type Variant = 'open' | 'draft' | 'closed' | 'archived' | 'default' | 'joined'

interface Props {
  variant?: Variant
  children: React.ReactNode
}

export default function Badge({ variant = 'default', children }: Props) {
  return <span className={`badge badge-${variant}`}>{children}</span>
}
