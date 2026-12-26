import type { ChatLine } from '../../src/realtime/protocol.ts'
import type { Sql } from './sql.ts'

/** The last lines are written down at most this often, however much is said. */
const SAVE_EVERY_MS = 5_000

/**
 * Keeps the last lines of chat in storage, so that they are still there after the room was unloaded
 * or the server restarted.
 *
 * They are one row, rewritten as a whole. A row per line would cost two or three row writes for
 * every line said, and on Cloudflare a talkative room could use up the account's daily allowance.
 */
export class ChatHistory {
  private readonly sql: Sql
  private unsaved: readonly ChatLine[] | null = null
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(sql: Sql) {
    this.sql = sql
    sql('CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY CHECK (id = 1), lines TEXT NOT NULL)')
  }

  /** The lines as they were last saved, oldest first. */
  load(): ChatLine[] {
    const [row] = this.sql<{ lines: string }>('SELECT lines FROM history')
    return row ? (JSON.parse(row.lines) as ChatLine[]) : []
  }

  /** Saves `lines` within SAVE_EVERY_MS, or whatever they have become by then. */
  saveSoon(lines: readonly ChatLine[]): void {
    this.unsaved = lines
    this.timer ??= setTimeout(() => this.save(), SAVE_EVERY_MS)
  }

  /** Saves what is waiting to be saved, now. */
  save(): void {
    if (this.timer !== undefined) clearTimeout(this.timer)
    this.timer = undefined
    if (!this.unsaved) return
    try {
      this.sql('INSERT INTO history (id, lines) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET lines = excluded.lines', JSON.stringify(this.unsaved))
      this.unsaved = null
    } catch (error) {
      // A full disk, a locked file or a used up quota costs some history, not the conversation. The next line tries again.
      console.error('The last lines of chat could not be saved:', error)
    }
  }
}
