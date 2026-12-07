/** How long the bubble of a chat line stays up, in seconds: longer lines get longer to read. */
export function bubbleDuration(text: string): number {
  return Math.min(9, 3.5 + Array.from(text).length * 0.09)
}

const POP = 0.15
const FADE = 0.6

/** How a bubble looks `age` seconds after it appeared: it pops up, holds, and fades out at the end. */
export function bubbleLook(age: number, duration: number): { opacity: number; scale: number } {
  if (age < 0 || age >= duration) return { opacity: 0, scale: 1 }
  const opacity = Math.min(1, age / POP, (duration - age) / FADE)
  const popped = Math.min(1, age / POP)
  return { opacity, scale: 0.8 + 0.2 * (1 - (1 - popped) ** 3) }
}
