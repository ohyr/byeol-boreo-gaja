import { describe, expect, it } from 'vitest'
import { wrapText } from './wrap-text'

// Every character is 1 wide, a space included.
const measure = (line: string) => Array.from(line).length

describe('wrapText', () => {
  it('keeps a short line whole', () => {
    expect(wrapText('안녕하세요', measure, 10, 3)).toEqual(['안녕하세요'])
  })

  it('breaks between words', () => {
    expect(wrapText('별 보러 가자 오늘 밤에', measure, 7, 3)).toEqual(['별 보러 가자', '오늘 밤에'])
  })

  it('breaks inside a word that is wider than a line', () => {
    expect(wrapText('ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ', measure, 4, 3)).toEqual(['ㅋㅋㅋㅋ', 'ㅋㅋㅋㅋ', 'ㅋㅋ'])
  })

  it('ends the last line kept in an ellipsis when there is more', () => {
    const lines = wrapText('가나다라 마바사아 자차카타 파하', measure, 4, 2)
    expect(lines).toEqual(['가나다라', '마바사…'])
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(4)
  })

  it('never splits an emoji', () => {
    expect(wrapText('🌙🌙🌙', measure, 2, 3)).toEqual(['🌙🌙', '🌙'])
  })

  it('gives one empty line for empty text', () => {
    expect(wrapText('   ', measure, 5, 3)).toEqual([''])
  })
})
