import { describe, expect, it } from 'vitest'
import { CREDITS } from './credits'
import { PICTURES } from './gallery'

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

  it('lists every gallery picture that carries a credit', () => {
    const gallery = CREDITS.find((group) => group.title === '갤러리의 천체 사진')
    const credited = PICTURES.filter((picture) => picture.credit)
    expect(gallery?.items.length).toBe(credited.length)
    // The author named under the picture is the one named on the credits page.
    for (const picture of credited) {
      expect(
        gallery?.items.some((item) => item.by !== undefined && picture.credit?.includes(item.by)),
        picture.id,
      ).toBe(true)
    }
  })

  it('credits the original team', () => {
    expect(CREDITS[0]?.title).toBe('원작')
    expect(CREDITS[0]?.items[0]?.by).toBe('별보러가자 팀')
    expect(CREDITS[0]?.items[0]?.url).toBe('https://github.com/ohyr/byeolboleogaja')
  })
})
