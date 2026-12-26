import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Row, Sql } from '../core/sql.ts'

export interface Database {
  sql: Sql
  close: () => void
}

/** Opens a SQLite file, making it if there is none yet. `:memory:` lasts as long as it is open, which is what the tests use. */
export function openDatabase(file: string): Database {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  // When another program (a backup, the sqlite3 shell) is just writing to the file, a statement fails
  // at once. Waiting would hold up the whole room, because everything here runs on one thread.
  const database = new DatabaseSync(file)
  // With a write-ahead log the file stays whole when the process dies halfway; at worst the last moment is missing.
  database.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL')
  return {
    sql: <R extends Row>(statement: string, ...values: (string | number)[]) => database.prepare(statement).all(...values) as R[],
    close: () => database.close(),
  }
}
