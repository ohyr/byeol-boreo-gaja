import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { PageBoundary } from '@/components/PageBoundary'
import { useKeyboardFit } from '@/hooks/useKeyboardFit'
import { entryRedirect, type EntryStep } from '@/lib/entry'
import ExperienceLayout from '@/pages/ExperienceLayout'
import LandingPage from '@/pages/LandingPage'
import NotFoundPage from '@/pages/NotFoundPage'
import { useSessionStore } from '@/store/session'

// The 3D pages bring three.js (and the world, the physics engine) with them, so the landing page
// loads without either.
const CharacterPage = lazy(() => import('@/pages/CharacterPage'))
const WorldPage = lazy(() => import('@/pages/WorldPage'))
const ObservatoryPage = lazy(() => import('@/pages/ObservatoryPage'))
const PanoramaPage = lazy(() => import('@/pages/PanoramaPage'))
const StellariumPage = lazy(() => import('@/pages/StellariumPage'))
const HoroscopePage = lazy(() => import('@/pages/HoroscopePage'))
const LibraryPage = lazy(() => import('@/pages/LibraryPage'))
const MuseumPage = lazy(() => import('@/pages/MuseumPage'))
const GalleryPage = lazy(() => import('@/pages/GalleryPage'))
const SpaceshipPage = lazy(() => import('@/pages/SpaceshipPage'))
const MoonPage = lazy(() => import('@/pages/MoonPage'))
const WorldMapPage = lazy(() => import('@/pages/WorldMapPage'))
const CreditsPage = lazy(() => import('@/pages/CreditsPage'))
const SpacePage = lazy(() => import('@/pages/SpacePage'))
// Development only: the production build drops the import together with the branch.
const AvatarLabPage = import.meta.env.DEV ? lazy(() => import('@/pages/dev/AvatarLabPage')) : null

/** Sends visitors back to the step they still owe before showing `step`. */
function EntryGuard({ step, children }: { step: EntryStep; children: ReactNode }) {
  const nickname = useSessionStore((session) => session.nickname)
  const scarf = useSessionStore((session) => session.scarf)
  const redirect = entryRedirect(step, { nickname, scarf })
  return redirect ? <Navigate to={redirect} replace /> : children
}

function PageFallback() {
  return (
    <div role="status" className="flex h-full items-center justify-center text-sm text-muted-foreground">
      불러오는 중…
    </div>
  )
}

export default function App() {
  useKeyboardFit()
  return (
    <BrowserRouter>
      <PageBoundary>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/credits" element={<CreditsPage />} />
            <Route
              path="/character"
              element={
                <EntryGuard step="character">
                  <CharacterPage />
                </EntryGuard>
              }
            />
            {/* The world and the places inside it: all need a nickname and a character. */}
            <Route
              element={
                <EntryGuard step="world">
                  <ExperienceLayout />
                </EntryGuard>
              }
            >
              <Route path="/world" element={<WorldPage />} />
              <Route path="/worldmap" element={<WorldMapPage />} />
              <Route path="/observatory" element={<ObservatoryPage />} />
              <Route path="/observatory/panorama" element={<PanoramaPage />} />
              <Route path="/observatory/stellarium" element={<StellariumPage />} />
              <Route path="/horoscope" element={<HoroscopePage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/museum" element={<MuseumPage />} />
              <Route path="/museum/gallery" element={<GalleryPage />} />
              <Route path="/museum/space" element={<SpacePage />} />
              <Route path="/spaceship" element={<SpaceshipPage />} />
              <Route path="/moon" element={<MoonPage />} />
            </Route>
            {AvatarLabPage && <Route path="/dev/avatar" element={<AvatarLabPage />} />}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </PageBoundary>
    </BrowserRouter>
  )
}
