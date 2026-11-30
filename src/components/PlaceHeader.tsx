import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

interface PlaceHeaderProps {
  title: string
  subtitle?: string
  /** Where the back button leads; the world by default. */
  backTo?: string
  backLabel?: string
  /** Extra buttons on the right. */
  children?: ReactNode
}

/** Title bar shared by the places you walk into from the world. */
export function PlaceHeader({ title, subtitle, backTo = '/world', backLabel = '월드로 돌아가기', children }: PlaceHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-primary">{title}</h1>
        {subtitle && <p className="text-sm text-foreground/75">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        <Button variant="secondary" size="lg" asChild>
          <Link to={backTo}>
            <ArrowLeft /> {backLabel}
          </Link>
        </Button>
      </div>
    </header>
  )
}
