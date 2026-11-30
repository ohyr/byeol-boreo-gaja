/** What a visitor has done so far on the way in. */
export interface EntryProgress {
  nickname: string
  scarf: string | null
}

export type EntryStep = 'character' | 'world'

/**
 * Where to send someone who opens a step of the entry flow they are not ready for
 * (a bookmarked /world with no nickname, say). Null means they may stay.
 */
export function entryRedirect(step: EntryStep, progress: EntryProgress): '/' | '/character' | null {
  if (progress.nickname === '') return '/'
  if (step === 'world' && progress.scarf === null) return '/character'
  return null
}

/** True once the whole entry flow has been completed, so the landing page can offer "continue". */
export function canContinue(progress: EntryProgress): boolean {
  return progress.nickname !== '' && progress.scarf !== null
}
