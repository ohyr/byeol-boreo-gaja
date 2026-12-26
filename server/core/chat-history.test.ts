import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatLine } from '../../src/realtime/protocol.ts'
import { ChatHistory } from './chat-history.ts'
import { openDatabase } from '../node/database.ts'
import type { Sql } from './sql.ts'

const line = (text: string): ChatLine => ({ id: 'a', nickname: '별지기', text, at: 1 })

describe('ChatHistory', () => {
  let sql: Sql
  /** Every write, so the tests can count them. */
  let writes: string[]
  beforeEach(() => {
    vi.useFakeTimers()
    const memory = openDatabase(':memory:').sql
    writes = []
    sql = (statement, ...values) => {
      if (statement.startsWith('INSERT')) writes.push(statement)
      return memory(statement, ...values)
    }
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('has nothing at first', () => {
    expect(new ChatHistory(sql).load()).toEqual([])
  })

  it('writes the lines down a moment later, once however much is said meanwhile', () => {
    const history = new ChatHistory(sql)
    const lines: ChatLine[] = []
    for (let i = 0; i < 40; i++) {
      lines.push(line(`${i}`))
      history.saveSoon([...lines])
      vi.advanceTimersByTime(100)
    }
    expect(writes).toHaveLength(0)
    vi.advanceTimersByTime(60_000)
    expect(writes).toHaveLength(1)
    expect(new ChatHistory(sql).load()).toEqual(lines)
  })

  it('goes on saving what is said later', () => {
    const history = new ChatHistory(sql)
    history.saveSoon([line('하나')])
    vi.advanceTimersByTime(60_000)
    history.saveSoon([line('둘')])
    vi.advanceTimersByTime(60_000)
    expect(writes).toHaveLength(2)
    expect(new ChatHistory(sql).load()).toEqual([line('둘')])
  })

  it('carries on when saving fails, and tries again with the next line', () => {
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {})
    let broken = true
    const history = new ChatHistory((statement, ...values) => {
      if (broken && statement.startsWith('INSERT')) throw new Error('database is locked')
      return sql(statement, ...values)
    })
    history.saveSoon([line('하나')])
    vi.advanceTimersByTime(60_000)
    expect(complaint).toHaveBeenCalledOnce()
    broken = false
    history.saveSoon([line('하나'), line('둘')])
    vi.advanceTimersByTime(60_000)
    expect(new ChatHistory(sql).load()).toEqual([line('하나'), line('둘')])
    complaint.mockRestore()
  })

  it('can save at once, for a server that is about to stop', () => {
    const history = new ChatHistory(sql)
    history.saveSoon([line('잠깐')])
    history.save()
    expect(new ChatHistory(sql).load()).toEqual([line('잠깐')])
    vi.advanceTimersByTime(60_000)
    expect(writes).toHaveLength(1)
  })
})
