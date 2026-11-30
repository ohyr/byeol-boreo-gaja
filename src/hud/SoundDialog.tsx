import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { useSessionStore } from '@/store/session'
import { useUiStore } from '@/store/ui'

/** Background sound level and mute. The setting is remembered between visits. */
export function SoundDialog() {
  const open = useUiStore((state) => state.soundOpen)
  const setSoundOpen = useUiStore((state) => state.setSoundOpen)
  const volume = useSessionStore((session) => session.volume)
  const muted = useSessionStore((session) => session.muted)
  const setVolume = useSessionStore((session) => session.setVolume)
  const setMuted = useSessionStore((session) => session.setMuted)
  const percent = Math.round(volume * 100)

  return (
    <Dialog open={open} onOpenChange={setSoundOpen}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">소리 설정</DialogTitle>
          <DialogDescription>배경음의 크기를 조절해요.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon-lg"
            aria-pressed={muted}
            aria-label={muted ? '소리 켜기' : '소리 끄기'}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
          <Slider
            aria-label="배경음 크기"
            value={[percent]}
            max={100}
            step={5}
            disabled={muted}
            onValueChange={(values) => setVolume((values[0] ?? 0) / 100)}
          />
          <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">{muted ? '끔' : `${percent}%`}</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
