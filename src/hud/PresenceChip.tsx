import { Users, WifiOff } from 'lucide-react'
import { useRoomStore } from '@/realtime/store'

/** How many people are in the world right now, or why the visitor is on their own. */
export function PresenceChip() {
  const status = useRoomStore((state) => state.status)
  const others = useRoomStore((state) => Object.keys(state.peers).length)
  if (status === 'idle') return null

  const online = status === 'online'
  const alone = status === 'offline' || status === 'full' || status === 'crowded'
  const text = {
    connecting: '함께하는 월드에 연결 중…',
    online: others === 0 ? '지금은 나 혼자 있어요' : `${others + 1}명이 함께 있어요`,
    offline: '연결이 끊겨 혼자 둘러보는 중',
    full: '방이 가득 차 혼자 둘러보는 중',
    crowded: '접속이 몰려 잠시 혼자 둘러보는 중',
  }[status]

  return (
    <p role="status" className="flex shrink-0 items-center gap-1.5 rounded-full border bg-card/80 px-3 py-1 text-xs whitespace-nowrap shadow backdrop-blur">
      {alone ? (
        <WifiOff className="size-3.5 text-muted-foreground" aria-hidden />
      ) : (
        <Users className={online ? 'size-3.5 text-emerald-400' : 'size-3.5 text-muted-foreground'} aria-hidden />
      )}
      {text}
    </p>
  )
}
