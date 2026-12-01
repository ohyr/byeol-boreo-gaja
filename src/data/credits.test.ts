import { describe, expect, it } from 'vitest'
import { CREDITS } from './credits'

const items = CREDITS.flatMap((group) => group.items)

describe('credits', () => {
  it('names everything once', () => {
    expect(new Set(items.map((item) => item.name)).size).toBe(items.length)
  })

  it('links only to https pages', () => {
    for (const item of items) if (item.url) expect(item.url.startsWith('https://')).toBe(true)
  })

  it('gives author, licence and source for every Creative Commons work, as those licences require', () => {
    const creativeCommons = items.filter((item) => item.license?.startsWith('CC '))
    expect(creativeCommons.length).toBeGreaterThanOrEqual(5)
    for (const item of creativeCommons) {
      expect(item.by, item.name).toBeTruthy()
      expect(item.url, item.name).toBeTruthy()
    }
  })

  it('credits the original team', () => {
    expect(CREDITS[0]?.title).toBe('원작')
    expect(CREDITS[0]?.items[0]?.by).toContain('별보러가자 팀')
  })
})
