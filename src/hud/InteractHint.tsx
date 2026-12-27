import { NPC_BY_ID } from '@/scenes/world/world-data'
import { isPaused, useUiStore } from '@/store/ui'
import { KeyPrompt } from './KeyPrompt'

/**
 * "Press E to talk" prompt while the player stands next to an NPC. It steps aside while a chat line is being
 * typed on a phone, or it would lie over the message box.
 */
export function InteractHint() {
  const nearNpc = useUiStore((state) => state.nearNpc)
  const paused = useUiStore(isPaused)
  const chatTyping = useUiStore((state) => state.chatTyping)
  const openDialog = useUiStore((state) => state.openDialog)
  const npc = nearNpc ? NPC_BY_ID[nearNpc] : null

  return (
    <KeyPrompt active={npc !== null && !paused && !chatTyping} onActivate={() => nearNpc && openDialog(nearNpc)}>
      {npc && (
        <>
          <strong className="font-semibold">{npc.name}</strong>에게 말 걸기
          {/* Left out on a narrow phone, where the longer prompt would lie over the stick. The dialog names the place. */}
          <span className="text-muted-foreground max-sm:hidden"> · {npc.place}</span>
        </>
      )}
    </KeyPrompt>
  )
}
