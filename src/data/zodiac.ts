export type ZodiacId =
  | 'aquarius'
  | 'pisces'
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'

export interface ZodiacSign {
  id: ZodiacId
  name: string
  /** Astrological glyph, forced to text presentation so it takes the surrounding colour. */
  symbol: string
  /** First and last birthday of the sign, as [month, day]. */
  from: readonly [number, number]
  to: readonly [number, number]
  /** Brightest star of the constellation the sign is named after. */
  brightestStar: string
}

// Order and date ranges are those of the 2022 version.
export const ZODIAC: readonly ZodiacSign[] = [
  { id: 'aquarius', name: '물병자리', symbol: '♒︎', from: [1, 20], to: [2, 18], brightestStar: '사달수드' },
  { id: 'pisces', name: '물고기자리', symbol: '♓︎', from: [2, 19], to: [3, 20], brightestStar: '알페르그' },
  { id: 'aries', name: '양자리', symbol: '♈︎', from: [3, 21], to: [4, 19], brightestStar: '하말' },
  { id: 'taurus', name: '황소자리', symbol: '♉︎', from: [4, 20], to: [5, 20], brightestStar: '알데바란' },
  { id: 'gemini', name: '쌍둥이자리', symbol: '♊︎', from: [5, 21], to: [6, 21], brightestStar: '폴룩스' },
  { id: 'cancer', name: '게자리', symbol: '♋︎', from: [6, 22], to: [7, 22], brightestStar: '알타르프' },
  { id: 'leo', name: '사자자리', symbol: '♌︎', from: [7, 23], to: [8, 22], brightestStar: '레굴루스' },
  { id: 'virgo', name: '처녀자리', symbol: '♍︎', from: [8, 23], to: [9, 23], brightestStar: '스피카' },
  { id: 'libra', name: '천칭자리', symbol: '♎︎', from: [9, 24], to: [10, 22], brightestStar: '주벤에샤마리' },
  { id: 'scorpio', name: '전갈자리', symbol: '♏︎', from: [10, 23], to: [11, 22], brightestStar: '안타레스' },
  { id: 'sagittarius', name: '사수자리', symbol: '♐︎', from: [11, 23], to: [12, 24], brightestStar: '카우스 아우스트랄리스' },
  { id: 'capricorn', name: '염소자리', symbol: '♑︎', from: [12, 25], to: [1, 19], brightestStar: '데네브 알게디' },
]

export function formatRange(sign: ZodiacSign): string {
  return `${sign.from[0]}월 ${sign.from[1]}일 ~ ${sign.to[0]}월 ${sign.to[1]}일`
}
