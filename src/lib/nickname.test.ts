import { describe, expect, it } from 'vitest'
import { isValidNickname, NICKNAME_MAX_LENGTH, normalizeNickname, randomNickname } from './nickname'

describe('randomNickname', () => {
  it('offers one of the 2022 animals, without a number of its own', () => {
    expect(randomNickname(() => 0)).toBe('익명의 곰돌이')
    expect(randomNickname(() => 0.999999)).toBe('익명의 호모사피엔스')
  })

  it('always fits the length limit', () => {
    for (let i = 0; i < 200; i++) expect(isValidNickname(randomNickname())).toBe(true)
  })
})

describe('normalizeNickname', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeNickname('  별   보는\t사람 ')).toBe('별 보는 사람')
  })
})

describe('isValidNickname', () => {
  it('rejects empty and whitespace-only names', () => {
    expect(isValidNickname('')).toBe(false)
    expect(isValidNickname('   ')).toBe(false)
  })

  it('counts characters, not UTF-16 units', () => {
    expect(isValidNickname('가'.repeat(NICKNAME_MAX_LENGTH))).toBe(true)
    expect(isValidNickname('가'.repeat(NICKNAME_MAX_LENGTH + 1))).toBe(false)
    expect(isValidNickname('🌙'.repeat(NICKNAME_MAX_LENGTH))).toBe(true)
  })
})
