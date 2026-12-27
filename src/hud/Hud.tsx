import { cn } from '@/lib/utils'
import { useRoomStore } from '@/realtime/store'
import { useSessionStore } from '@/store/session'
import { useUiStore } from '@/store/ui'
import { ChatPanel } from './ChatPanel'
import { GuideDialog } from './GuideDialog'
import { InteractHint } from './InteractHint'
import { LoadingOverlay } from './LoadingOverlay'
import { NpcDialog } from './NpcDialog'
import { PresenceChip } from './PresenceChip'
import { SoundDialog } from './SoundDialog'
import { MoveControls, TouchJump } from './TouchControls'
import { WorldMenu } from './WorldMenu'

/** Greets the visitor once the world is on screen, then fades away by itself (CSS only). */
function WelcomeToast() {
  const nickname = useSessionStore((session) => session.nickname)
  const sceneReady = useUiStore((state) => state.sceneReady)
  const welcomed = useUiStore((state) => state.welcomed)
  const setWelcomed = useUiStore((state) => state.setWelcomed)
  if (!sceneReady || welcomed) return null

  return (
    <p
      role="status"
      className="animate-toast rounded-full border bg-card/90 px-5 py-2 text-sm shadow-lg backdrop-blur"
      onAnimationEnd={() => setWelcomed(true)}
    >
      <strong className="font-semibold text-primary">{nickname}</strong> 님! 별보러가자와 함께 즐거운 우주 여행 되세요!
    </p>
  )
}

/** Everything drawn on top of the 3D scene. The layer itself lets pointer events through to the canvas. */
export function Hud() {
  const nickname = useSessionStore((session) => session.nickname)
  // In the room the name may carry a number (someone else had it first): show what the others see.
  const roomName = useRoomStore((room) => room.selfName)
  const chatTyping = useUiStore((state) => state.chatTyping)

  return (
    <>
      {/* Above the keyboard of a phone held sideways there is room for a line or two: the message box takes it, and
          the header steps aside. */}
      <div className={cn('hud-safe pointer-events-none absolute inset-0 z-10 flex flex-col justify-between', chatTyping && 'low:justify-end low:pb-0')}>
        <header className={cn('flex items-start justify-between gap-4', chatTyping && 'low:hidden')}>
          {/* With a phone held sideways this corner is needed for what people say, which stacks up from below. */}
          <div className="min-w-0 pointer-coarse:low:invisible">
            <p className="text-xl font-extrabold tracking-tight text-primary drop-shadow">별 보러 가자</p>
            <p className="text-xs text-foreground/70">느낌표가 떠 있는 주민에게 말을 걸어 보세요</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <p className="max-w-[45vw] truncate rounded-full border bg-card/80 px-3 py-1 text-xs font-medium shadow backdrop-blur">{roomName ?? nickname}</p>
            <PresenceChip />
          </div>
        </header>
        <div className="absolute inset-x-0 top-24 flex justify-center px-4">
          <WelcomeToast />
        </div>
        {/* Short of height, this grows upwards: the stick and the menu stay where they are, on the screen. */}
        <footer className="flex min-h-0 items-end justify-between gap-4">
          <div className="flex max-h-full min-w-0 flex-col items-start justify-end gap-3">
            <ChatPanel />
            <MoveControls />
          </div>
          <div className="absolute inset-x-0 bottom-6 flex justify-center">
            <InteractHint />
          </div>
          <div className="flex flex-col items-end gap-3">
            <TouchJump />
            <div className="pointer-events-auto">
              <WorldMenu />
            </div>
          </div>
        </footer>
      </div>
      <NpcDialog />
      <GuideDialog />
      <SoundDialog />
      <LoadingOverlay />
    </>
  )
}
