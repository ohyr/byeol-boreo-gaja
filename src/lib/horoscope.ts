import { ZODIAC, type ZodiacId, type ZodiacSign } from '@/data/zodiac'

// The 2022 version scraped a portal's daily horoscope every night. This one writes its own: a
// reading is put together from the pools below, seeded by the date and the sign, so everybody
// sees the same reading for a sign on a given day and it changes at midnight.

const OVERALL = [
  '구름이 걷힌 밤하늘처럼 생각이 맑아지는 날이에요. 미뤄 둔 일을 꺼내 보기 좋아요.',
  '작은 별 하나가 길잡이가 되듯, 사소한 한마디가 큰 힌트가 되는 하루예요.',
  '오늘은 달처럼 차분하게 움직일수록 일이 잘 풀려요. 서두르지 않아도 괜찮아요.',
  '유성처럼 반짝 떠오르는 아이디어가 있어요. 잊기 전에 꼭 적어 두세요.',
  '익숙한 별자리도 계절마다 자리가 달라지듯, 늘 하던 일을 다르게 해 볼 때예요.',
  '멀리 있는 별빛이 뒤늦게 도착하듯, 예전에 해 둔 노력이 오늘 돌아와요.',
  '주변 사람의 궤도에 귀를 기울여 보세요. 함께 돌 때 더 멀리 갈 수 있어요.',
  '새벽이 오기 직전이 가장 어두운 법이에요. 조금만 더 버티면 반가운 소식이 있어요.',
  '오늘의 당신은 초신성처럼 눈에 띄어요. 하고 싶던 말을 꺼내기에 좋은 날이에요.',
  '은하수처럼 느긋하게 흐르는 하루예요. 계획을 줄이고 여유를 챙겨 보세요.',
  '행성이 제 궤도를 지키듯 기본을 지키면 좋은 결과가 따라오는 날이에요.',
  '낯선 별을 발견하는 기분으로 새로운 사람과 이야기를 나눠 보세요.',
  '망원경의 초점을 맞추듯 한 가지에 집중하면 놀랄 만큼 진도가 나가요.',
  '보름달처럼 마음이 넉넉해지는 날이에요. 먼저 건넨 인사가 좋은 인연이 돼요.',
  '일식도 잠깐이면 지나가요. 오늘의 작은 실수는 금세 잊혀질 테니 너무 마음 쓰지 마세요.',
  '별똥별에 소원을 빌듯 가볍게 시작한 일이 생각보다 크게 자라나는 하루예요.',
] as const

const ADVICE = [
  '잠들기 전 창밖 하늘을 1분만 올려다보세요.',
  '고마운 사람에게 짧은 메시지를 보내 보세요.',
  '오늘 할 일 중 가장 작은 것부터 끝내 보세요.',
  '따뜻한 차 한 잔으로 속도를 늦춰 보세요.',
  '책상 위를 5분만 정리하면 생각도 같이 정리돼요.',
  '평소와 다른 길로 걸어 보세요.',
  '결정은 내일 아침으로 미뤄도 좋아요.',
  '물을 한 컵 더 마셔 보세요.',
  '하고 싶은 말을 한 번 적어 본 뒤에 전해 보세요.',
  '10분 일찍 잠자리에 들어 보세요.',
  '좋아하는 노래를 한 곡 끝까지 들어 보세요.',
  '오늘 있었던 좋은 일 하나를 적어 두세요.',
] as const

const LUCKY_OBJECTS = [
  '달',
  '금성',
  '화성',
  '목성',
  '토성',
  '북극성',
  '시리우스',
  '베가',
  '안드로메다은하',
  '플레이아데스성단',
  '오리온대성운',
  '은하수',
] as const

const LUCKY_COLORS = ['새벽 남색', '노을 주황', '별빛 노랑', '성운 보라', '오로라 초록', '달빛 은색', '혜성 하늘색', '화성 붉은색'] as const

export interface Reading {
  /** 2 to 5 stars. */
  stars: number
  overall: string
  advice: string
  luckyObject: string
  luckyColor: string
  luckyNumber: number
}

/** FNV-1a: turns the seed text into a 32-bit number. */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

/** mulberry32: a small seeded generator, good enough to shuffle a few lists. */
function generator(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] as T
}

/** `dateKey` is a local calendar day such as "2026-11-30". */
export function readingFor(sign: ZodiacId, dateKey: string): Reading {
  const random = generator(hash(`${dateKey}:${sign}`))
  return {
    stars: 2 + Math.floor(random() * 4),
    overall: pick(OVERALL, random),
    advice: pick(ADVICE, random),
    luckyObject: pick(LUCKY_OBJECTS, random),
    luckyColor: pick(LUCKY_COLORS, random),
    luckyNumber: 1 + Math.floor(random() * 9),
  }
}

/** The visitor's own calendar day, not UTC: the reading should change at their midnight. */
export function dateKeyOf(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function formatDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  return `${year}년 ${month}월 ${day}일`
}

/** Days in each month, counting 29 for February so leap-day birthdays can be entered. */
export const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

/** The sign for a birthday, or null if the date does not exist. */
export function signForBirthday(month: number, day: number): ZodiacSign | null {
  const days = DAYS_IN_MONTH[month - 1]
  if (days === undefined || !Number.isInteger(day) || day < 1 || day > days) return null
  const value = month * 100 + day
  for (const sign of ZODIAC) {
    const from = sign.from[0] * 100 + sign.from[1]
    const to = sign.to[0] * 100 + sign.to[1]
    // Capricorn wraps around the new year.
    const inside = from <= to ? value >= from && value <= to : value >= from || value <= to
    if (inside) return sign
  }
  return null
}
