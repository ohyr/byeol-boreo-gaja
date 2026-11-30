import { Link } from 'react-router'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('길을 잃었어요')
  return (
    <main className="relative flex h-full flex-col items-center justify-center gap-4 overflow-hidden text-center">
      <Starfield />
      <div className="relative z-10 flex flex-col items-center gap-4 px-6">
        <h1 className="text-3xl font-extrabold text-primary">길을 잃었어요</h1>
        <p className="text-sm text-muted-foreground">찾는 곳이 이 우주에는 없는 것 같아요.</p>
        <Button size="lg" asChild>
          <Link to="/">처음으로 돌아가기</Link>
        </Button>
      </div>
    </main>
  )
}
