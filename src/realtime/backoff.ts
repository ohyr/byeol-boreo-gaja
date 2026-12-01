/**
 * How long to wait before the nth reconnection attempt (counting from 0): about 1 s, 2 s, 4 s and
 * so on up to 15 s. The wait is spread ±25% so that a server coming back up is not met by every
 * browser in the same instant.
 */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(15_000, 1000 * 2 ** Math.min(Math.max(attempt, 0), 10))
  return Math.round(base * (0.75 + random() * 0.5))
}
