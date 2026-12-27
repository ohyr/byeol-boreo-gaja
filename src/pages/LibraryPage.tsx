import { useState } from 'react'
import { PlaceHeader } from '@/components/PlaceHeader'
import { Starfield } from '@/components/Starfield'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BOOK_CATEGORIES, booksIn, type Book, type BookCategoryId } from '@/data/library'
import { cn } from '@/lib/utils'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Four shelves of short reads about the sky. */
export default function LibraryPage() {
  usePageTitle('도서관')
  const [shelf, setShelf] = useState<BookCategoryId>('constellation')
  const [reading, setReading] = useState<Book | null>(null)
  const category = BOOK_CATEGORIES.find((entry) => entry.id === shelf) ?? BOOK_CATEGORIES[0]
  const books = booksIn(shelf)

  return (
    <main className="relative h-full overflow-y-auto">
      <Starfield />
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-6 page-safe">
        <PlaceHeader title="도서관" subtitle="관심 있는 책을 골라 읽어 보세요. 도서관에서는 조용히!" />

        <div role="tablist" aria-label="책장" className="flex flex-wrap gap-2">
          {BOOK_CATEGORIES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`shelf-tab-${entry.id}`}
              aria-selected={shelf === entry.id}
              aria-controls="shelf-panel"
              onClick={() => setShelf(entry.id)}
              className={cn(
                'rounded-full border px-4 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                shelf === entry.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card/80 text-foreground hover:bg-accent',
              )}
            >
              {entry.label}
              <span className="ml-1.5 text-xs font-normal opacity-70">{booksIn(entry.id).length}</span>
            </button>
          ))}
        </div>

        <ul
          id="shelf-panel"
          role="tabpanel"
          aria-labelledby={`shelf-tab-${shelf}`}
          className="grid grid-cols-2 gap-5 rounded-2xl border bg-card/60 p-5 pb-6 backdrop-blur sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
        >
          {books.map((book) => (
            <li key={book.id}>
              <button
                type="button"
                onClick={() => setReading(book)}
                className={cn(
                  'group relative flex aspect-3/4 w-full flex-col justify-between overflow-hidden rounded-r-lg rounded-l-sm bg-linear-to-br p-4 text-left text-white shadow-lg',
                  'transition-transform outline-none hover:-translate-y-1.5 focus-visible:-translate-y-1.5 focus-visible:ring-3 focus-visible:ring-ring',
                  category?.cover,
                )}
              >
                {/* spine */}
                <span aria-hidden className="absolute inset-y-0 left-0 w-2.5 bg-black/25" />
                <span className="pl-2 text-lg leading-snug font-extrabold break-keep">{book.title}</span>
                <span className="pl-2 text-xs leading-snug break-keep text-white/85">{book.tagline}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Dialog open={reading !== null} onOpenChange={(open) => !open && setReading(null)}>
        {reading && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-2xl">{reading.title}</DialogTitle>
              <DialogDescription>{reading.tagline}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 text-base leading-relaxed break-keep">
              {reading.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <DialogFooter className="sm:justify-center">
              <Button size="lg" className="px-8" onClick={() => setReading(null)}>
                책 덮기
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </main>
  )
}
