import { useProgress } from '@react-three/drei'
import { FACT_OF_THE_VISIT } from '@/data/space-facts'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/store/ui'

/** Covers the scene until it has actually mounted (assets in, physics engine started), then fades away. */
export function LoadingOverlay() {
  const { progress } = useProgress()
  const loading = !useUiStore((state) => state.sceneReady)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!loading}
      className={cn(
        'absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background transition-opacity duration-700',
        loading ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <p className="text-4xl font-extrabold tracking-tight text-primary">별 보러 가자</p>
      <div className="h-1.5 w-56 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>
      <p className="text-sm text-muted-foreground">
        {/* Files can all be in while the physics engine is still starting; "100%" would look stuck. */}
        {progress < 100 ? `불러오는 중… ${Math.round(progress)}%` : '거의 다 됐어요…'}
      </p>
      <p className="max-w-sm px-6 text-center text-sm text-foreground/80">
        <span className="mr-1.5 font-semibold text-primary">알고 있나요?</span>
        {FACT_OF_THE_VISIT}
      </p>
    </div>
  )
}
