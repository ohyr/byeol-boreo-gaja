import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { playerPosition } from '@/scenes/world/player-state'
import { NPC_BY_ID, type NpcDef } from '@/scenes/world/world-data'
import { useUiStore } from '@/store/ui'

function NpcDialogBody({ npc }: { npc: NpcDef }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const last = step === npc.lines.length - 1

  const enter = () => {
    if (!npc.route) return
    const ui = useUiStore.getState()
    ui.setReturnPoint([playerPosition.x, playerPosition.y, playerPosition.z])
    ui.closeDialog()
    navigate(npc.route)
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-xl">
          {npc.name}
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">{npc.place}</span>
        </DialogTitle>
        <DialogDescription className="min-h-20 text-base leading-relaxed text-foreground">{npc.lines[step]}</DialogDescription>
      </DialogHeader>
      <div className="flex justify-center gap-1.5" aria-hidden>
        {npc.lines.map((line, index) => (
          <span key={line} className={cn('size-1.5 rounded-full', index === step ? 'bg-primary' : 'bg-secondary')} />
        ))}
      </div>
      {last && !npc.route && (
        <p className="text-center text-xs text-muted-foreground">{npc.place} 내부는 아직 준비 중이에요. 곧 열릴 예정이에요.</p>
      )}
      <DialogFooter className="sm:justify-between">
        <Button variant="outline" size="lg" disabled={step === 0} onClick={() => setStep(step - 1)}>
          이전
        </Button>
        {last ? (
          <Button size="lg" disabled={!npc.route} onClick={enter}>
            {npc.route ? '입장하기' : '입장하기 (준비 중)'}
          </Button>
        ) : (
          <Button size="lg" onClick={() => setStep(step + 1)}>
            다음
          </Button>
        )}
      </DialogFooter>
    </DialogContent>
  )
}

/** What an NPC says about its building, one line at a time. */
export function NpcDialog() {
  const dialogNpc = useUiStore((state) => state.dialogNpc)
  const closeDialog = useUiStore((state) => state.closeDialog)
  const npc = dialogNpc ? NPC_BY_ID[dialogNpc] : null

  return (
    <Dialog open={npc !== null} onOpenChange={(open) => !open && closeDialog()}>
      {/* Keyed by NPC so each conversation starts from the first line. */}
      {npc && <NpcDialogBody key={npc.id} npc={npc} />}
    </Dialog>
  )
}
