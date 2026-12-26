// A first line of defence for a public chat with no accounts: the most common swear words are
// starred out. It is deliberately small and easy to get around; length and rate limits do the rest.

const BLOCKED = ['시발', '씨발', '씨바', 'ㅅㅂ', '병신', 'ㅂㅅ', '지랄', '개새끼', '좆', '존나', 'fuck', 'shit', 'bitch'] as const

const PATTERN = new RegExp(BLOCKED.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi')

export function maskProfanity(text: string): string {
  return text.replace(PATTERN, (match) => '*'.repeat([...match].length))
}
