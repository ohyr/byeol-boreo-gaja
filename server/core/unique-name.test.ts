import { describe, expect, it } from 'vitest'
import { NICKNAME_MAX_LENGTH } from '../../src/lib/nickname.ts'
import { uniqueNickname } from './unique-name.ts'

describe('uniqueNickname', () => {
  it('keeps a name nobody else has', () => {
    expect(uniqueNickname('별지기', [])).toBe('별지기')
    expect(uniqueNickname('별지기', ['달지기', '별지기 #2'])).toBe('별지기')
  })

  it('adds the lowest free number to a name that is taken', () => {
    expect(uniqueNickname('별지기', ['별지기'])).toBe('별지기 #2')
    expect(uniqueNickname('별지기', ['별지기', '별지기 #2'])).toBe('별지기 #3')
    expect(uniqueNickname('별지기', ['별지기', '별지기 #3'])).toBe('별지기 #2')
  })

  it('shortens a long name so the number still fits', () => {
    const long = '가'.repeat(NICKNAME_MAX_LENGTH)
    const renamed = uniqueNickname(long, [long])
    expect([...renamed]).toHaveLength(NICKNAME_MAX_LENGTH)
    expect(renamed.endsWith(' #2')).toBe(true)
  })

  it('never hands out a name that is in use, however full the room is', () => {
    const taken = ['별지기']
    for (let i = 0; i < 30; i++) {
      const name = uniqueNickname('별지기', taken)
      expect(taken).not.toContain(name)
      expect([...name].length).toBeLessThanOrEqual(NICKNAME_MAX_LENGTH)
      taken.push(name)
    }
  })
})
