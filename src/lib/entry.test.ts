import { describe, expect, it } from 'vitest'
import { canContinue, entryRedirect } from './entry'

describe('entryRedirect', () => {
  it('sends visitors without a nickname to the front door', () => {
    expect(entryRedirect('character', { nickname: '', scarf: null })).toBe('/')
    expect(entryRedirect('world', { nickname: '', scarf: 'blue' })).toBe('/')
  })

  it('sends visitors without a character to the character page', () => {
    expect(entryRedirect('world', { nickname: '별지기', scarf: null })).toBe('/character')
  })

  it('lets everyone else through', () => {
    expect(entryRedirect('character', { nickname: '별지기', scarf: null })).toBeNull()
    expect(entryRedirect('world', { nickname: '별지기', scarf: 'blue' })).toBeNull()
  })
})

describe('canContinue', () => {
  it('needs both a nickname and a character', () => {
    expect(canContinue({ nickname: '별지기', scarf: 'blue' })).toBe(true)
    expect(canContinue({ nickname: '별지기', scarf: null })).toBe(false)
    expect(canContinue({ nickname: '', scarf: 'blue' })).toBe(false)
  })
})
