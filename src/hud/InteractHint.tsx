import { NPC_BY_ID } from '@/scenes/world/world-data'
import { isPaused, useUiStore } from '@/store/ui'
import { KeyPrompt } from './KeyPrompt'

/** "Press E to talk" prompt while the player stands next to an NPC. */
export function InteractHint() {
  const nearNpc = useUiStore((state) => state.nearNpc)
  const paused = useUiStore(isPaused)
  const openDialog = useUiStore((state) => state.openDialog)
  const npc = nearNpc ? NPC_BY_ID[nearNpc] : null

  return (
    <KeyPrompt active={npc !== null && !paused} onActivate={() => nearNpc && openDialog(nearNpc)}>
      {npc && (
        <>
          <strong className="font-semibold">{npc.name}</strong>에게 말 걸기
          <span className="text-muted-foreground"> · {npc.place}</span>
        </>
      )}
    </KeyPrompt>
  )
}
