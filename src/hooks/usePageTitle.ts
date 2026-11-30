import { useEffect } from 'react'

const SITE = '별 보러 가자'

/** Names the page in the browser tab (and for screen readers) while it is shown. */
export function usePageTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
    return () => {
      document.title = SITE
    }
  }, [title])
}
