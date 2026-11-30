import { ControlsHint } from './ControlsHint'
import { InteractHint } from './InteractHint'
import { LoadingOverlay } from './LoadingOverlay'
import { NpcDialog } from './NpcDialog'

/** Everything drawn on top of the 3D scene. The layer itself lets pointer events through to the canvas. */
export function Hud() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4">
        <header>
          <p className="text-xl font-extrabold tracking-tight text-primary drop-shadow">별 보러 가자</p>
          <p className="text-xs text-foreground/70">느낌표가 떠 있는 주민에게 말을 걸어 보세요</p>
        </header>
        <footer className="flex items-end justify-between gap-4">
          <ControlsHint />
          <div className="absolute inset-x-0 bottom-6 flex justify-center">
            <InteractHint />
          </div>
        </footer>
      </div>
      <NpcDialog />
      <LoadingOverlay />
    </>
  )
}
