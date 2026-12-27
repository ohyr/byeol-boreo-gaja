import { ArrowUp } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { jumpPress, stickIntent } from '@/scenes/shared/controls'
import { releaseTouchInput, touchInput } from '@/scenes/shared/touch-input'
import { useUiStore } from '@/store/ui'
import { ControlsHint } from './ControlsHint'

/** How far the knob travels from the centre, in pixels. */
const TRAVEL = 46

/** Virtual stick for walking: push further to go faster, all the way to run. */
function Joystick() {
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const pointer = useRef<number | null>(null)
  const centre = useRef({ x: 0, y: 0 })

  useEffect(() => releaseTouchInput, [])

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const dx = event.clientX - centre.current.x
    const dy = event.clientY - centre.current.y
    const length = Math.hypot(dx, dy)
    const clamp = length > TRAVEL ? TRAVEL / length : 1
    setKnob({ x: dx * clamp, y: dy * clamp })
    touchInput.move = stickIntent(dx, dy, TRAVEL)
  }

  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointer.current) return
    pointer.current = null
    setKnob({ x: 0, y: 0 })
    touchInput.move = { x: 0, z: 0 }
  }

  return (
    <div
      role="group"
      aria-label="이동 조이스틱"
      className="pointer-events-auto relative size-32 shrink-0 touch-none rounded-full border-2 border-white/25 bg-card/50 shadow-lg backdrop-blur select-none"
      onPointerDown={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        centre.current = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        pointer.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        follow(event)
      }}
      onPointerMove={(event) => {
        if (event.pointerId === pointer.current) follow(event)
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        aria-hidden
        className="absolute top-1/2 left-1/2 size-14 rounded-full bg-primary shadow-md"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  )
}

function JumpButton() {
  useEffect(() => releaseTouchInput, [])

  const set = (jump: boolean) => () => {
    touchInput.jump = jump
    // Remembered for a moment, so a tap quicker than a frame still jumps.
    if (jump) jumpPress.at = performance.now()
  }

  return (
    <button
      type="button"
      aria-label="점프"
      className="pointer-events-auto flex size-16 touch-none items-center justify-center rounded-full border-2 border-white/25 bg-card/60 text-foreground shadow-lg backdrop-blur select-none active:bg-primary active:text-primary-foreground"
      onPointerDown={set(true)}
      onPointerUp={set(false)}
      onPointerCancel={set(false)}
      onPointerLeave={set(false)}
    >
      <ArrowUp className="size-7" />
    </button>
  )
}

/**
 * Bottom-left corner of every 3D scene: the key guide with a keyboard, a stick on touch screens.
 * The stick steps aside while a chat line is being typed, when the phone keyboard covers it anyway.
 */
export function MoveControls() {
  const coarse = useCoarsePointer()
  const chatTyping = useUiStore((state) => state.chatTyping)
  if (!coarse) return <ControlsHint />
  return chatTyping ? null : <Joystick />
}

/** Jump button for touch screens; nothing with a keyboard, where the space bar does it. */
export function TouchJump() {
  const coarse = useCoarsePointer()
  const chatTyping = useUiStore((state) => state.chatTyping)
  return coarse && !chatTyping ? <JumpButton /> : null
}
