import { describe, expect, it } from 'vitest'
import { BOOK_CATEGORIES, BOOKS, booksIn } from './library'

describe('library', () => {
  it('keeps the 31 topics of the original, shelf by shelf', () => {
    expect(BOOKS).toHaveLength(31)
    expect(booksIn('constellation')).toHaveLength(12)
    expect(booksIn('planet')).toHaveLength(9)
    expect(booksIn('astronaut')).toHaveLength(5)
    expect(booksIn('common-sense')).toHaveLength(5)
  })

  it('has unique ids and something to read in every book', () => {
    expect(new Set(BOOKS.map((book) => book.id)).size).toBe(BOOKS.length)
    for (const book of BOOKS) {
      expect(book.title.length).toBeGreaterThan(0)
      expect(book.tagline.length).toBeGreaterThan(0)
      expect(book.body.length).toBeGreaterThan(0)
    }
  })

  it('puts every book on a shelf that exists', () => {
    const shelves = new Set(BOOK_CATEGORIES.map((category) => category.id))
    for (const book of BOOKS) expect(shelves.has(book.category)).toBe(true)
  })
})
