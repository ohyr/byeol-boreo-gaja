import { Component, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'

/**
 * What a visitor sees when a page, or a model or texture in it, could not be loaded. Left alone, React
 * takes the whole app off the screen, which is a white page to whoever loses their connection for a
 * moment, or has had the site open since before a deploy: the files it still asks for are gone.
 */
export function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return <Boundary path={pathname}>{children}</Boundary>
}

interface BoundaryProps {
  path: string
  children: ReactNode
}

interface BoundaryState {
  failed: boolean
}

class Boundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidUpdate(previousProps: BoundaryProps, previous: BoundaryState) {
    // Going elsewhere, back for example, is worth another try. Not in the step that failed, though,
    // which changes the path as well.
    if (previous.failed && previousProps.path !== this.props.path) this.setState({ failed: false })
  }

  render() {
    return this.state.failed ? <LoadFailure /> : this.props.children
  }
}

/**
 * Leaves this page for a newly loaded one, here or elsewhere on the site. Another try within this one
 * would not do: React and Safari both remember that the file failed.
 */
async function startOver(leave: () => void) {
  // Safari remembers it even across the reload when a <link rel="modulepreload"> had asked for the file,
  // and Vite writes those for every page. Asking for it in another way is what makes Safari forget.
  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]')
  await Promise.allSettled([...links].map((link) => fetch(link.href, { signal: AbortSignal.timeout(3000) })))
  leave()
}

/** Some browsers draw nothing in 3D: a policy forbids it, or graphics acceleration is switched off. This asks as three.js does. */
const canDraw = () => document.createElement('canvas').getContext('webgl2') !== null

function LoadFailure() {
  usePageTitle('불러오지 못했어요')
  const [drawable] = useState(canDraw)
  return (
    <main className="relative flex h-full flex-col items-center justify-center gap-4 overflow-hidden text-center">
      <Starfield />
      <div role="alert" className="relative z-10 flex flex-col items-center gap-4 px-6">
        <h1 className="text-3xl font-extrabold text-primary">여기를 불러오지 못했어요</h1>
        <p className="text-sm break-keep text-muted-foreground">
          {drawable
            ? '연결이 잠깐 끊겼거나, 그사이 새 버전이 나온 것 같아요.'
            : '이 브라우저에서 3D 화면(WebGL)이 꺼져 있는 것 같아요. 그래픽 가속 설정을 켜거나, 다른 브라우저로 열어 주세요.'}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => void startOver(() => window.location.reload())}>
            다시 불러오기
          </Button>
          <Button variant="secondary" size="lg" onClick={() => void startOver(() => window.location.assign('/'))}>
            처음으로 돌아가기
          </Button>
        </div>
      </div>
    </main>
  )
}
