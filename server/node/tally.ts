/** Counts how many of something each visitor has at the moment. */
export class Tally {
  private readonly counts = new Map<string, number>()

  of(visitor: string): number {
    return this.counts.get(visitor) ?? 0
  }

  add(visitor: string): void {
    this.counts.set(visitor, this.of(visitor) + 1)
  }

  remove(visitor: string): void {
    const left = this.of(visitor) - 1
    if (left > 0) this.counts.set(visitor, left)
    else this.counts.delete(visitor)
  }
}
