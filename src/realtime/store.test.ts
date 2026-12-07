import { beforeEach, describe, expect, it } from 'vitest'
import { reconnectDelay } from './backoff'
import type { ChatLine, PeerState } from './protocol'
import { CHAT_LOG_SIZE, useRoomStore } from './store'

const peer = (id: string, nickname: string): PeerState => ({ id, nickname, scarf: 'blue', hat: 'witch', p: [0, 3, 0], r: 0, m: 0 })
const line = (id: string, text: string): ChatLine => ({ id, nickname: id === 'me' ? '나' : '남', text, at: 1 })
const room = () => useRoomStore.getState()

describe('room store', () => {
  beforeEach(() => {
    room().reset()
    room().setStatus('online')
    room().receive({ t: 'welcome', id: 'me', nickname: '나', renamed: false, peers: [peer('a', '첫째')], history: [line('a', '어서 와요')] })
  })

  it('starts from what the welcome says', () => {
    expect(room().selfId).toBe('me')
    expect(Object.keys(room().peers)).toEqual(['a'])
    expect(room().entries.map((entry) => entry.text)).toEqual(['어서 와요'])
    expect(room().unread).toBe(0)
  })

  it('adds and removes people, with a note in the chat', () => {
    room().receive({ t: 'join', peer: peer('b', '둘째') })
    expect(Object.keys(room().peers)).toEqual(['a', 'b'])
    room().receive({ t: 'leave', id: 'a' })
    expect(Object.keys(room().peers)).toEqual(['b'])
    expect(room().entries.slice(-2)).toMatchObject([
      { kind: 'notice', text: '둘째 님이 들어왔어요' },
      { kind: 'notice', text: '첫째 님이 나갔어요' },
    ])
  })

  it('ignores a departure of someone it never saw', () => {
    const before = room().entries
    room().receive({ t: 'leave', id: 'ghost' })
    expect(room().entries).toBe(before)
  })

  it('counts lines from others as unread, not the visitor\'s own', () => {
    room().receive({ t: 'chat', line: line('a', '안녕') })
    room().receive({ t: 'chat', line: line('me', '안녕하세요') })
    expect(room().unread).toBe(1)
    room().markRead()
    expect(room().unread).toBe(0)
  })

  it('keeps the last line each person said live for their bubble, not the history', () => {
    expect(room().bubbles).toEqual({})
    room().receive({ t: 'chat', line: line('a', '안녕') })
    room().receive({ t: 'chat', line: line('me', '반가워요') })
    const first = room().bubbles.a
    expect(first?.text).toBe('안녕')
    expect(room().bubbles.me?.text).toBe('반가워요')
    // The same words again are a new line, and pop up again.
    room().receive({ t: 'chat', line: line('a', '안녕') })
    expect(room().bubbles.a?.key).not.toBe(first?.key)
    room().receive({ t: 'leave', id: 'a' })
    expect(Object.keys(room().bubbles)).toEqual(['me'])
    room().setStatus('offline')
    expect(room().bubbles).toEqual({})
  })

  it('keeps the log to a fixed length', () => {
    for (let i = 0; i < CHAT_LOG_SIZE + 15; i++) room().receive({ t: 'chat', line: line('a', `${i}`) })
    expect(room().entries).toHaveLength(CHAT_LOG_SIZE)
    expect(room().entries.at(-1)?.text).toBe(`${CHAT_LOG_SIZE + 14}`)
  })

  it('gives every entry its own key', () => {
    for (let i = 0; i < 5; i++) room().receive({ t: 'chat', line: line('a', 'ㅋㅋ') })
    const keys = room().entries.map((entry) => entry.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('forgets who was there when the connection drops, but keeps the chat', () => {
    room().setStatus('offline')
    expect(room().peers).toEqual({})
    expect(room().selfId).toBeNull()
    expect(room().entries).toHaveLength(1)
  })

  it('replaces the log on reconnection instead of repeating it', () => {
    room().receive({ t: 'chat', line: line('a', '둘') })
    room().setStatus('offline')
    room().setStatus('online')
    room().receive({ t: 'welcome', id: 'me2', nickname: '나', renamed: false, peers: [], history: [line('a', '어서 와요'), line('a', '둘')] })
    expect(room().entries.map((entry) => entry.text)).toEqual(['어서 와요', '둘'])
  })

  it('warns when the server says to slow down', () => {
    room().receive({ t: 'slow' })
    expect(room().entries.at(-1)?.kind).toBe('notice')
  })
})

describe('reconnectDelay', () => {
  it('doubles from a second up to fifteen', () => {
    const steady = () => 0.5
    expect([0, 1, 2, 3, 4, 9, 50].map((attempt) => reconnectDelay(attempt, steady))).toEqual([1000, 2000, 4000, 8000, 15000, 15000, 15000])
  })

  it('spreads the wait by a quarter either way', () => {
    expect(reconnectDelay(1, () => 0)).toBe(1500)
    expect(reconnectDelay(1, () => 1)).toBe(2500)
  })

  it('says so when the room had to add a number to the name', () => {
    room().receive({ t: 'welcome', id: 'me3', nickname: '나 #2', renamed: true, peers: [peer('a', '나')], history: [line('a', '어서 와요')] })
    expect(room().entries.map((entry) => entry.kind)).toEqual(['chat', 'notice'])
    expect(room().entries.at(-1)?.text).toContain('나 #2')
    // The name the others see is kept for the HUD, and forgotten once out of the room.
    expect(room().selfName).toBe('나 #2')
    room().setStatus('offline')
    expect(room().selfName).toBeNull()
  })
})
