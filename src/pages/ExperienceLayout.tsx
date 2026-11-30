import { Outlet } from 'react-router'
import { useAmbientSound } from '@/audio/useAmbientSound'

/** Wraps the world and every place inside it, so the background sound carries across them. */
export default function ExperienceLayout() {
  useAmbientSound()
  return <Outlet />
}
