import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openRoom, type RoomConnection, type RoomStatus } from './connection'
import { PING, PONG, type ClientMessage, type ServerMessage } from './protocol'

/** Stands in for the browser's WebSocket: the test plays the server. */
class FakeSocket extends EventTarget {
  static readonly OPEN = 1
  static all: FakeSocket[] = []
  static get last(): FakeSocket {
    const socket = FakeSocket.all.at(-1)
    if (!socket) throw new Error('No connection was made')
    return socket
  }
  readyState = 0
  readonly sent: string[] = []

  constructor() {
    super()
    FakeSocket.all.push(this)
  }

  send(data: string): void {
    this.sent.push(data)
  }

  close(): void {
    if (this.readyState === 3) return
    this.readyState = 3
    this.dispatchEvent(new Event('close'))
  }

  accept(): void {
    this.readyState = 1
    this.dispatchEvent(new Event('open'))
  }

  hear(message: ServerMessage | typeof PONG): void {
    this.dispatchEvent(new MessageEvent('message', { data: message === PONG ? PONG : JSON.stringify(message) }))
  }
}

const welcome: ServerMessage = { t: 'welcome', id: 'me', nickname: '별지기', renamed: false, peers: [], history: [] }
const hello: Extract<ClientMessage, { t: 'hello' }> = { t: 'hello', nickname: '별지기', scarf: 'blue', hat: 'crown', p: [0, 3, 0], r: 0 }
const someone: ServerMessage = { t: 'leave', id: 'someone' }
const move: ClientMessage = { t: 'move', p: [1, 3, 1], r: 0, m: 1 }
const chat: ClientMessage = { t: 'chat', text: '안녕' }

let page: EventTarget & { visibilityState: string }
let statuses: RoomStatus[]
let messages: ServerMessage[]
let room: RoomConnection
/** Where the player is. */
let position: [number, number, number]

/** Dials and gets in. */
function enter(): FakeSocket {
  vi.advanceTimersByTime(0)
  FakeSocket.last.accept()
  FakeSocket.last.hear(welcome)
  return FakeSocket.last
}

beforeEach(() => {
  vi.useFakeTimers()
  // Halfway: no spread on the pauses between attempts.
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  vi.stubGlobal('document', page)
  vi.stubGlobal('WebSocket', FakeSocket)
  FakeSocket.all = []
  statuses = []
  messages = []
  position = hello.p
  room = openRoom({
    url: 'ws://town.example/api/room',
    hello: () => ({ ...hello, p: position }),
    onMessage: (message) => messages.push(message),
    onStatus: (status) => statuses.push(status),
  })
})
afterEach(() => {
  room.close()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('openRoom', () => {
  it('says hello first, and sends nothing else until it is welcomed', () => {
    vi.advanceTimersByTime(0)
    const socket = FakeSocket.last
    expect(room.send(move)).toBe(false)
    socket.accept()
    expect(room.send(move)).toBe(false)
    expect(socket.sent).toEqual([JSON.stringify(hello)])
    socket.hear(welcome)
    expect(room.send(move)).toBe(true)
    expect(statuses).toEqual(['connecting', 'online'])
  })

  it('hands on what it hears, but keeps the heartbeat to itself', () => {
    const socket = enter()
    socket.hear(PONG)
    socket.hear(someone)
    expect(messages).toEqual([welcome, someone])
  })

  it('gives up on a dial that leads nowhere', () => {
    vi.advanceTimersByTime(0)
    const silent = FakeSocket.last
    vi.advanceTimersByTime(20_000)
    expect(silent.readyState).toBe(3)
    expect(statuses).toEqual(['connecting', 'offline'])
    vi.advanceTimersByTime(1000)
    // This one opens, but there is no welcome.
    expect(FakeSocket.all).toHaveLength(2)
    FakeSocket.last.accept()
    vi.advanceTimersByTime(20_000)
    expect(FakeSocket.last.readyState).toBe(3)
    vi.advanceTimersByTime(2000)
    expect(FakeSocket.all).toHaveLength(3)
  })

  it.each([
    ['room', 'full'],
    ['visitor', 'crowded'],
  ] as const)('hangs up when there is no place (%s), and asks again only half a minute later', (why, status) => {
    vi.advanceTimersByTime(0)
    FakeSocket.last.accept()
    FakeSocket.last.hear({ t: 'full', why })
    expect(FakeSocket.last.readyState).toBe(3)
    expect(statuses.at(-1)).toBe(status)
    vi.advanceTimersByTime(29_999)
    expect(FakeSocket.all).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(FakeSocket.all).toHaveLength(2)
    // Once there was a place, losing it is an ordinary loss again.
    enter().close()
    expect(statuses.slice(-2)).toEqual(['online', 'offline'])
    vi.advanceTimersByTime(1000)
    expect(FakeSocket.all).toHaveLength(3)
  })

  it('comes back after losing the connection, waiting longer each time', () => {
    enter().close()
    expect(statuses.at(-1)).toBe('offline')
    for (const pause of [1000, 2000, 4000, 8000, 15_000, 15_000]) {
      const dialled = FakeSocket.all.length
      vi.advanceTimersByTime(pause - 1)
      expect(FakeSocket.all).toHaveLength(dialled)
      vi.advanceTimersByTime(1)
      expect(FakeSocket.all).toHaveLength(dialled + 1)
      FakeSocket.last.close()
    }
    // Being welcomed starts the count over.
    vi.advanceTimersByTime(15_000)
    enter().close()
    position = [40, 3, -8]
    vi.advanceTimersByTime(1000)
    FakeSocket.last.accept()
    // It says where the player is by now, not where they were.
    expect(FakeSocket.last.sent).toEqual([JSON.stringify({ ...hello, p: position })])
  })

  it('does not pile up moves while the network has stalled', () => {
    const socket = enter()
    vi.advanceTimersByTime(25_000)
    expect(room.send(move)).toBe(true)
    vi.advanceTimersByTime(1)
    expect(room.send(move)).toBe(false)
    // A line somebody typed is still worth sending late.
    expect(room.send(chat)).toBe(true)
    socket.hear(PONG)
    expect(room.send(move)).toBe(true)
  })

  it('keeps a heartbeat going, and gives up on a connection that has gone quiet for good', () => {
    const silent = enter()
    vi.advanceTimersByTime(60_000)
    expect(silent.sent.filter((data) => data === PING)).toHaveLength(3)
    expect(statuses.at(-1)).toBe('online')
    vi.advanceTimersByTime(20_000)
    expect(statuses.at(-1)).toBe('offline')
    expect(silent.readyState).toBe(3)
    // Nothing is left of it but the wait before the next attempt, and what it still says is not heard.
    expect(vi.getTimerCount()).toBe(1)
    silent.hear(welcome)
    expect(statuses.at(-1)).toBe('offline')
    expect(messages).toHaveLength(1)
    enter()
    vi.advanceTimersByTime(15_000)
    expect(FakeSocket.all).toHaveLength(2)
  })

  it('checks on the connection, or dials at once, when the visitor comes back to the tab', () => {
    const socket = enter()
    const turnTo = (visibilityState: string) => Object.assign(page, { visibilityState }).dispatchEvent(new Event('visibilitychange'))
    turnTo('hidden')
    expect(socket.sent).not.toContain(PING)
    turnTo('visible')
    expect(socket.sent.at(-1)).toBe(PING)
    socket.close()
    turnTo('visible')
    expect(FakeSocket.all).toHaveLength(2)
    // The attempt that was waiting its turn has been made now.
    vi.advanceTimersByTime(1000)
    expect(FakeSocket.all).toHaveLength(2)
  })

  it('stays gone once it is closed', () => {
    enter()
    room.close()
    vi.advanceTimersByTime(120_000)
    expect(FakeSocket.all).toHaveLength(1)
    expect(room.send(chat)).toBe(false)
  })
})
