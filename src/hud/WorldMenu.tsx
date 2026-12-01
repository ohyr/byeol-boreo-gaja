import { BookOpen, Heart, LogOut, Map, Menu, Palette, Volume2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSessionStore } from '@/store/session'
import { useUiStore } from '@/store/ui'

/** The round button in the corner: guide, sound, character, exit. */
export function WorldMenu() {
  const navigate = useNavigate()
  const setGuideOpen = useUiStore((state) => state.setGuideOpen)
  const setSoundOpen = useUiStore((state) => state.setSoundOpen)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon-lg" className="size-12 rounded-full shadow-lg" aria-label="메뉴">
          <Menu className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" className="min-w-44">
        <DropdownMenuItem onSelect={() => navigate('/worldmap')}>
          <Map /> 장소 바로가기
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setGuideOpen(true)}>
          <BookOpen /> 가이드 보기
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setSoundOpen(true)}>
          <Volume2 /> 소리 설정
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/character')}>
          <Palette /> 캐릭터 바꾸기
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/credits')}>
          <Heart /> 크레딧
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            useSessionStore.getState().leave()
            useUiStore.getState().setReturnPoint(null)
            useUiStore.getState().setWelcomed(false)
            navigate('/')
          }}
        >
          <LogOut /> 종료하기
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
