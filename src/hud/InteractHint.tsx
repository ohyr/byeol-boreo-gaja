import { useEffect } from 'react'
import { NPC_BY_ID } from '@/scenes/world/world-data'
import { useUiStore } from '@/store/ui'

/** "Press E to talk" prompt while the player stands next to an NPC. */
export function InteractHint() {
  const nearNpc = useUiStore((state) => state.nearNpc)
  const dialogOpen = useUiStore((state) => state.dialogNpc !== null)
  const openDialog = useUiStore((state) => state.openDialog)
  const active = nearNpc !== null && !dialogOpen

  useEffect(() => {
    if (!active || nearNpc === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat) return
      event.preventDefault()
      openDialog(nearNpc)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, nearNpc, openDialog])

  if (!active || nearNpc === null) return null
  const npc = NPC_BY_ID[nearNpc]

  return (
    <div className="flex items-center gap-2 rounded-full border bg-card/90 px-4 py-2 text-sm shadow-lg backdrop-blur">
      <kbd className="rounded-md bg-primary px-2 py-0.5 font-sans text-xs font-bold text-primary-foreground">E</kbd>
      <span>
        <strong className="font-semibold">{npc.name}</strong>에게 말 걸기
        <span className="text-muted-foreground"> · {npc.place}</span>
      </span>
    </div>
  )
}
