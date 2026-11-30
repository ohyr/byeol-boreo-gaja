import { describe, expect, it } from 'vitest'
import { ZODIAC } from '@/data/zodiac'
import { DAYS_IN_MONTH, dateKeyOf, formatDateKey, readingFor, signForBirthday } from './horoscope'

describe('signForBirthday', () => {
  it('assigns every day of the year to exactly one sign', () => {
    const counts = new Map<string, number>()
    DAYS_IN_MONTH.forEach((days, index) => {
      for (let day = 1; day <= days; day++) {
        const sign = signForBirthday(index + 1, day)
        expect(sign, `${index + 1}/${day}`).not.toBeNull()
        counts.set(sign!.id, (counts.get(sign!.id) ?? 0) + 1)
      }
    })
    expect(counts.size).toBe(12)
    expect([...counts.values()].reduce((sum, count) => sum + count, 0)).toBe(366)
  })

  it('handles the edges of each range', () => {
    expect(signForBirthday(1, 19)?.id).toBe('capricorn')
    expect(signForBirthday(1, 20)?.id).toBe('aquarius')
    expect(signForBirthday(12, 24)?.id).toBe('sagittarius')
    expect(signForBirthday(12, 25)?.id).toBe('capricorn')
    expect(signForBirthday(12, 31)?.id).toBe('capricorn')
    expect(signForBirthday(8, 22)?.id).toBe('leo')
    expect(signForBirthday(8, 23)?.id).toBe('virgo')
  })

  it('rejects dates that do not exist', () => {
    expect(signForBirthday(2, 30)).toBeNull()
    expect(signForBirthday(13, 1)).toBeNull()
    expect(signForBirthday(4, 31)).toBeNull()
    expect(signForBirthday(5, 0)).toBeNull()
  })
})

describe('readingFor', () => {
  it('is the same for everyone on the same day', () => {
    expect(readingFor('leo', '2026-11-30')).toEqual(readingFor('leo', '2026-11-30'))
  })

  it('changes with the day and with the sign', () => {
    const days = new Set(Array.from({ length: 30 }, (_, i) => readingFor('leo', `2026-11-${String(i + 1).padStart(2, '0')}`).overall))
    expect(days.size).toBeGreaterThan(5)
    const signs = new Set(ZODIAC.map((sign) => JSON.stringify(readingFor(sign.id, '2026-11-30'))))
    expect(signs.size).toBeGreaterThan(8)
  })

  it('stays within range', () => {
    for (const sign of ZODIAC) {
      for (let day = 1; day <= 28; day++) {
        const reading = readingFor(sign.id, `2027-02-${String(day).padStart(2, '0')}`)
        expect(reading.stars).toBeGreaterThanOrEqual(2)
        expect(reading.stars).toBeLessThanOrEqual(5)
        expect(reading.luckyNumber).toBeGreaterThanOrEqual(1)
        expect(reading.luckyNumber).toBeLessThanOrEqual(9)
        expect(reading.overall.length).toBeGreaterThan(0)
        expect(reading.advice.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('date keys', () => {
  it('uses the local calendar day', () => {
    expect(dateKeyOf(new Date(2026, 10, 30, 23, 59))).toBe('2026-11-30')
    expect(dateKeyOf(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01')
  })

  it('formats for display', () => {
    expect(formatDateKey('2026-11-30')).toBe('2026년 11월 30일')
    expect(formatDateKey('2027-01-05')).toBe('2027년 1월 5일')
  })
})
