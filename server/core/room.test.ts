import { serialize } from 'node:v8'
import { beforeEach, describe, expect, it } from 'vitest'
import { HISTORY_SIZE, MESSAGE_MAX_BYTES, PING, PONG, ROOM_CAPACITY, type ChatLine, type PeerState, type ServerMessage } from '../../src/realtime/protocol.ts'
import { ARRIVAL_RATE, CHAT_RATE, COMEBACK_COST, FRAME_RATE, MOVE_RATE, VISITOR_CHAT_RATE } from './rate-limit.ts'
import { encode, HELLO_TIMEOUT_MS, Room, SILENCE_TIMEOUT_MS, VISITOR_SEATS, type Effect, type Seat } from './room.ts'

/**
 * A server without a network. Connections are names; it does what the room asks for and remembers
 * what each of them was told and why it was closed.
 */
class FakeServer {
  now = 1_000_000
  history: readonly ChatLine[] = []
  readonly inbox = new Map<string, (ServerMessage | typeof PONG)[]>()
  readonly closed = new Map<string, number>()
  readonly heard = new Map<string, number>()
  room: Room<string>
  private ids = 0

  constructor() {
    this.room = this.makeRoom()
  }

  private makeRoom = () => new Room<string>({ history: this.history, makeId: () => `id-${++this.ids}` })

  run(effects: Effect<string>[]): void {
    for (const effect of effects) {
      if (effect.type === 'send') for (const name of effect.to) this.inbox.get(name)?.push(effect.message)
      else if (effect.type === 'close') this.closed.set(effect.connection, effect.code)
      else this.history = effect.lines
    }
  }

  /** Opens a connection that has not said anything yet. Each comes from an address of its own unless told otherwise. */
  open(name: string, address = name): void {
    this.inbox.set(name, [])
    this.room.connect(name, address, this.now)
  }

  say(name: string, message: object | string | null): void {
    this.heard.set(name, this.now)
    this.run(this.room.receive(name, typeof message === 'object' && message !== null ? JSON.stringify(message) : message, this.now))
  }

  /** Opens a connection and says hello on it. */
  join(name: string, { address = name, ...hello }: { address?: string; nickname?: string; scarf?: string; hat?: string; key?: string; p?: number[] } = {}): void {
    this.open(name, address)
    this.say(name, { t: 'hello', nickname: name, scarf: 'green', hat: 'crown', p: [0, 3, 0], r: 0, ...hello })
  }

  hangUp(name: string): void {
    this.run(this.room.leave(name))
  }

  sweep(): void {
    this.run(this.room.sweep(this.now, (name) => this.heard.get(name)))
  }

  /** Unloads the room and builds it again from what a server keeps, the way Cloudflare does with a quiet one. */
  sleepAndWake(): void {
    const seats = [...this.inbox.keys()].map((name) => [name, this.room.seatOf(name)] as const)
    this.room = this.makeRoom()
    for (const [name, seat] of seats) if (seat) this.room.restore(name, structuredClone(seat))
  }

  /** What a connection was told, of one kind. */
  told<T extends ServerMessage['t']>(name: string, t: T): Extract<ServerMessage, { t: T }>[] {
    return (this.inbox.get(name) ?? []).filter((message): message is Extract<ServerMessage, { t: T }> => message !== PONG && message.t === t)
  }

  welcome(name: string) {
    return this.told(name, 'welcome')[0]
  }
}

const move = (x: number, m = 1) => ({ t: 'move', p: [x, 3, 0], r: 0, m })
const chat = (text: string) => ({ t: 'chat', text })
const KEY = 'a-tab-key-0123456789'

let server: FakeServer
beforeEach(() => {
  server = new FakeServer()
})

describe('coming in', () => {
  it('welcomes a newcomer with who is there, and tells the others', () => {
    server.join('a', { nickname: '첫째', scarf: 'blue', p: [4, 3, -60] })
    server.join('b', { nickname: '둘째' })
    expect(server.welcome('b')).toMatchObject({ nickname: '둘째', renamed: false, history: [], peers: [{ nickname: '첫째', scarf: 'blue', p: [4, 3, -60] }] })
    expect(server.told('a', 'join')).toMatchObject([{ peer: { id: server.welcome('b')?.id, nickname: '둘째' } }])
    expect(server.told('b', 'join')).toEqual([])
  })

  it('says nothing about a connection that has not said hello, and tells it nothing', () => {
    server.join('a')
    server.open('silent')
    server.join('b')
    server.say('a', chat('안녕'))
    expect(server.inbox.get('silent')).toEqual([])
    server.hangUp('silent')
    expect(server.told('a', 'join')).toHaveLength(1)
    expect(server.told('a', 'leave')).toEqual([])
  })

  it('numbers a name that is taken, and stars out a rude one', () => {
    server.join('a', { nickname: '별지기' })
    server.join('b', { nickname: '별지기' })
    server.join('c', { nickname: '시발' })
    expect(server.welcome('b')).toMatchObject({ nickname: '별지기 #2', renamed: true })
    expect(server.welcome('c')).toMatchObject({ nickname: '**', renamed: false })
  })

  it('takes as many people as fit, and tells the next one that the room is full', () => {
    for (let i = 0; i < ROOM_CAPACITY; i++) server.join(`p${i}`)
    server.join('late')
    expect(server.told('late', 'full')).toEqual([{ t: 'full', why: 'room' }])
    expect(server.closed.get('late')).toBe(1013)
    expect(server.told('p0', 'join')).toHaveLength(ROOM_CAPACITY - 1)
    // A place that comes free can be taken, though not by asking again on a connection that was refused.
    server.hangUp('p1')
    server.say('late', { t: 'hello', nickname: 'late' })
    expect(server.welcome('late')).toBeUndefined()
    server.join('later')
    expect(server.welcome('later')).toBeDefined()
  })

  it('does not hold it against anyone that they kept asking while the room was full', () => {
    for (let i = 0; i < ROOM_CAPACITY; i++) server.join(`p${i}`)
    for (let i = 0; i < ARRIVAL_RATE.burst * 2; i++) server.join(`try${i}`, { address: 'patient' })
    server.hangUp('p1')
    server.join('at last', { address: 'patient' })
    expect(server.welcome('at last')).toBeDefined()
  })

  it('gives one address only so many places, even while it may still arrive', () => {
    expect(ARRIVAL_RATE.burst).toBeGreaterThan(VISITOR_SEATS)
    for (let i = 0; i < VISITOR_SEATS; i++) server.join(`home${i}`, { address: 'home' })
    server.join('one-too-many', { address: 'home' })
    expect(server.told('one-too-many', 'full')).toEqual([{ t: 'full', why: 'visitor' }])
    server.join('neighbour', { address: 'next door' })
    expect(server.welcome('neighbour')).toBeDefined()
    server.hangUp('home0')
    server.join('another', { address: 'home' })
    expect(server.welcome('another')).toBeDefined()
  })

  it('turns away an address that comes and goes too often, until some time has passed', () => {
    server.join('watcher')
    const hop = (name: string) => {
      server.join(name, { address: 'hopper' })
      server.hangUp(name)
      return server.welcome(name) !== undefined
    }
    for (let i = 0; i < ARRIVAL_RATE.burst; i++) expect(hop(`hop${i}`)).toBe(true)
    expect(hop('again')).toBe(false)
    expect(server.told('again', 'full')).toEqual([{ t: 'full', why: 'visitor' }])
    expect(server.told('watcher', 'join')).toHaveLength(ARRIVAL_RATE.burst)
    server.now += 1000 / ARRIVAL_RATE.perSecond
    expect(hop('later')).toBe(true)
  })
})

describe('coming back with the same key', () => {
  it('takes the old place over without the others noticing anything but the new position', () => {
    server.join('a')
    server.join('tab', { nickname: '별지기', key: KEY })
    const id = server.welcome('tab')?.id
    server.join('other', { nickname: '별지기' })
    server.hangUp('other')
    const before = server.inbox.get('a')?.length ?? 0

    server.join('tab again', { nickname: '별지기', key: KEY, p: [9, 3, 9], address: 'another network' })
    expect(server.welcome('tab again')).toMatchObject({ id, nickname: '별지기', renamed: false })
    expect(server.welcome('tab again')?.peers.map((peer) => peer.nickname)).toEqual(['a'])
    expect(server.closed.get('tab')).toBe(1000)
    expect(server.inbox.get('a')?.slice(before)).toEqual([{ t: 'move', id, p: [9, 3, 9], r: 0, m: 0 }])
    // The old connection's own end comes later, and changes nothing.
    server.hangUp('tab')
    expect(server.told('a', 'leave')).toHaveLength(1)
  })

  it('works in a full room, and for an address that has used up its arrivals', () => {
    for (let i = 0; i < ARRIVAL_RATE.burst; i++) {
      server.join(`hop${i}`, { address: 'home', key: `${KEY}-${i}` })
      if (i > 0) server.hangUp(`hop${i}`)
    }
    for (let i = 1; i < ROOM_CAPACITY; i++) server.join(`p${i}`)
    server.join('back', { address: 'home', nickname: 'hop0', key: `${KEY}-0` })
    expect(server.welcome('back')).toMatchObject({ nickname: 'hop0' })
    expect(server.told('back', 'full')).toEqual([])
  })

  it('brings the allowances along, so reconnecting never earns new ones', () => {
    server.join('a')
    server.join('tab', { key: KEY, nickname: '별지기' })
    for (let i = 0; i < CHAT_RATE.burst; i++) server.say('tab', chat(`${i}`))
    for (let i = 0; i < MOVE_RATE.burst; i++) server.say('tab', move(i))
    server.join('tab again', { key: KEY, nickname: '별지기', address: 'another network' })
    const moves = server.told('a', 'move').length
    server.say('tab again', chat('하나 더'))
    server.say('tab again', move(1))
    expect(server.told('tab again', 'slow')).toHaveLength(1)
    expect(server.told('tab again', 'chat')).toEqual([])
    expect(server.told('a', 'move')).toHaveLength(moves)
  })

  it('still counts for the network it was first taken from, so that two cannot fill the room by handing places to each other', () => {
    for (let i = 0; i < VISITOR_SEATS; i++) server.join(`tab${i}`, { address: 'home', key: `${KEY}-${i}` })
    for (let i = 0; i < VISITOR_SEATS; i++) server.join(`phone${i}`, { address: 'mobile', nickname: `tab${i}`, key: `${KEY}-${i}` })
    expect(server.welcome(`phone${VISITOR_SEATS - 1}`)).toBeDefined()
    server.join('seventh', { address: 'home' })
    expect(server.told('seventh', 'full')).toEqual([{ t: 'full', why: 'visitor' }])
    server.join('first', { address: 'mobile' })
    expect(server.welcome('first')).toBeDefined()
  })

  it('is not taken for silent because its old connection was', () => {
    server.join('tab', { nickname: '별지기', key: KEY })
    server.now += SILENCE_TIMEOUT_MS + 1
    server.join('tab again', { nickname: '별지기', key: KEY })
    // Cloudflare knows only when it last answered a heartbeat, and there was none on the new connection yet.
    server.heard.clear()
    server.sweep()
    expect(server.closed.has('tab again')).toBe(false)
  })

  it('never tells anyone the key', () => {
    server.join('a')
    server.join('tab', { nickname: '별지기', key: KEY })
    server.join('tab again', { nickname: '별지기', key: KEY })
    server.join('tab in red', { nickname: '별지기', key: KEY, scarf: 'red' })
    server.join('b')
    expect(JSON.stringify([...server.inbox.values()])).not.toContain(KEY)
  })

  it('is cut off when it is done over and over, since everyone hears about each time', () => {
    const often = FRAME_RATE.burst / COMEBACK_COST
    server.join('a')
    for (let i = 0; i <= often + 5; i++) server.join(`tab${i}`, { nickname: '별지기', key: KEY })
    expect(server.told('a', 'move')).toHaveLength(often)
    expect(server.closed.get(`tab${often + 5}`)).toBe(1008)
    // The last one that got through keeps the place.
    expect(server.closed.has(`tab${often}`)).toBe(false)
    expect(server.told('a', 'leave')).toEqual([])
  })

  it.each([{ nickname: '달지기' }, { scarf: 'red' }, { hat: 'witch' }])('shows the old one leaving and a new one coming when it has changed (%o)', (change) => {
    server.join('a')
    server.join('tab', { nickname: '별지기', key: KEY })
    server.join('tab again', { nickname: '별지기', key: KEY, ...change })
    expect(server.closed.get('tab')).toBe(1000)
    expect(server.told('a', 'leave')).toEqual([{ t: 'leave', id: server.welcome('tab')?.id }])
    expect(server.told('a', 'join').at(-1)).toMatchObject({ peer: { nickname: '별지기', scarf: 'green', hat: 'crown', ...change } })
  })

  it('may change its look even when its visitor has no place left', () => {
    for (let i = 0; i < VISITOR_SEATS; i++) server.join(`tab${i}`, { address: 'home', key: `${KEY}-${i}` })
    server.join('tab0 in red', { nickname: 'tab0', address: 'home', key: `${KEY}-0`, scarf: 'red' })
    expect(server.welcome('tab0 in red')).toBeDefined()
  })

  it('leaves the old place alone when the new one is refused', () => {
    server.join('a')
    server.join('tab', { address: 'home', key: KEY })
    for (let i = 1; i < ARRIVAL_RATE.burst; i++) {
      server.join(`hop${i}`, { address: 'home' })
      server.hangUp(`hop${i}`)
    }
    const told = server.inbox.get('a')?.length
    server.join('tab again', { address: 'home', key: KEY, scarf: 'red' })
    expect(server.told('tab again', 'full')).toEqual([{ t: 'full', why: 'visitor' }])
    expect(server.closed.has('tab')).toBe(false)
    expect(server.inbox.get('a')).toHaveLength(told ?? 0)
  })
})

describe('moving and talking', () => {
  beforeEach(() => {
    server.join('a')
    server.join('b')
  })

  it('passes a move on to everyone else, and shows it to people who arrive later', () => {
    server.say('a', { t: 'move', p: [5.123456, 3, -61], r: 7, m: 2 })
    expect(server.told('b', 'move')).toMatchObject([{ id: server.welcome('a')?.id, p: [5.12, 3, -61], m: 2 }])
    expect(server.told('a', 'move')).toEqual([])
    server.join('c')
    expect(server.welcome('c')?.peers.find((peer) => peer.nickname === 'a')).toMatchObject({ p: [5.12, 3, -61], m: 2 })
  })

  it('drops moves that come faster than anybody walks', () => {
    for (let i = 0; i < 100; i++) server.say('a', move(i))
    expect(server.told('b', 'move')).toHaveLength(MOVE_RATE.burst)
    expect(server.closed.has('a')).toBe(false)
  })

  it('always passes on where somebody has stopped, even at the end of a walk that arrives all at once', () => {
    for (let i = 0; i < 200; i++) server.say('a', move(i))
    server.say('a', move(200, 0))
    expect(server.told('b', 'move').at(-1)).toMatchObject({ p: [200, 3, 0], m: 0 })
    server.join('c')
    expect(server.welcome('c')?.peers.find((peer) => peer.nickname === 'a')).toMatchObject({ p: [200, 3, 0], m: 0 })
  })

  it('keeps somebody whose network stalled while they were jumping on the spot', () => {
    // To the room that is standing still, over and over. A browser lets 25 seconds of it pile up.
    for (let i = 0; i < 250; i++) server.say('a', { t: 'move', p: [0, 3 + (i % 5), 0], r: 0, m: 0 })
    server.say('a', move(0, 0))
    expect(server.closed.has('a')).toBe(false)
    expect(server.told('b', 'move').at(-1)).toMatchObject({ p: [0, 3, 0] })
  })

  it('does not pass on one stop after the other without end', () => {
    for (let i = 0; i < FRAME_RATE.burst; i++) server.say('a', move(i, 0))
    expect(server.told('b', 'move').length).toBeLessThanOrEqual(MOVE_RATE.burst + FRAME_RATE.burst / 2)
  })

  it('passes chat on to everyone, the speaker included, starred out', () => {
    server.say('a', chat('  안녕하세요 시발  '))
    for (const name of ['a', 'b']) {
      expect(server.told(name, 'chat')).toEqual([{ t: 'chat', line: { id: server.welcome('a')?.id, nickname: 'a', text: '안녕하세요 **', at: server.now } }])
    }
  })

  it('tells someone who talks too fast, and passes nothing on', () => {
    for (let i = 0; i < CHAT_RATE.burst + 2; i++) server.say('a', chat(`${i}`))
    expect(server.told('b', 'chat')).toHaveLength(CHAT_RATE.burst)
    expect(server.told('a', 'slow')).toHaveLength(2)
  })

  it("counts one address's tabs together", () => {
    for (let tab = 0; tab < 3; tab++) server.join(`tab${tab}`, { address: 'home' })
    for (let tab = 0; tab < 3; tab++) for (let i = 0; i < CHAT_RATE.burst; i++) server.say(`tab${tab}`, chat(`${tab} ${i}`))
    expect(server.told('b', 'chat')).toHaveLength(VISITOR_CHAT_RATE.burst)
  })
})

describe('what the room remembers', () => {
  it('shows newcomers the newest lines, oldest first, however much was said', () => {
    for (let i = 0; i < 15; i++) server.join(`p${i}`)
    for (let i = 0; i < HISTORY_SIZE + 10; i++) server.say(`p${i % 15}`, chat(`줄 ${i}`))
    server.join('late')
    const texts = server.welcome('late')?.history.map((line) => line.text)
    expect(texts).toHaveLength(HISTORY_SIZE)
    expect(texts?.[0]).toBe('줄 10')
    expect(texts?.at(-1)).toBe(`줄 ${HISTORY_SIZE + 9}`)
    expect(server.history.map((line) => line.text)).toEqual(texts)
  })

  it('does not show lines older than a day', () => {
    server.join('a')
    server.say('a', chat('어제'))
    server.now += 23 * 60 * 60 * 1000
    server.say('a', chat('오늘'))
    server.now += 2 * 60 * 60 * 1000
    server.join('b')
    expect(server.welcome('b')?.history.map((line) => line.text)).toEqual(['오늘'])
  })
})

describe('connections that misbehave', () => {
  it.each([
    ['something other than hello first', move(1), 1008],
    ['junk first', 'junk', 1008],
    ['a binary message', null, 1003],
    ['a message that is too long', 'x'.repeat(MESSAGE_MAX_BYTES + 1), 1009],
  ])('closes one that sends %s', (_what, message, code) => {
    server.open('a')
    server.say('a', message)
    expect(server.closed.get('a')).toBe(code)
  })

  it('ignores a bad message from someone who is in, but not a stream of them', () => {
    server.join('a')
    server.join('b')
    server.say('a', 'junk')
    server.say('a', { t: 'move', p: [1, 2], r: 0, m: 0 })
    server.say('a', { t: 'hello', nickname: '다른 이름' })
    expect(server.closed.has('a')).toBe(false)
    for (let i = 0; i < 60; i++) server.say('a', 'junk')
    expect(server.closed.get('a')).toBe(1008)
    expect(server.told('b', 'leave')).toHaveLength(1)
  })

  it('closes one that sends far more than a browser, whatever it is', () => {
    for (const [name, message] of [['mover', move(1)], ['pinger', PING]] as const) {
      server.join(name)
      for (let i = 0; i < FRAME_RATE.burst + 1; i++) server.say(name, message)
      expect(server.closed.get(name)).toBe(1008)
    }
  })

  it('hears nothing more from one it has closed', () => {
    server.join('a')
    server.join('b')
    server.say('b', null)
    const told = server.inbox.get('a')?.length
    server.say('b', move(1))
    server.say('b', chat('아직 있어요'))
    server.say('b', { t: 'hello', nickname: '유령' })
    server.hangUp('b')
    expect(server.inbox.get('a')).toHaveLength(told ?? 0)
  })

  it('lets go of ones that never say hello, and of tabs that have gone silent', () => {
    server.join('here')
    server.join('gone')
    server.open('stalled')
    server.now += HELLO_TIMEOUT_MS + 1
    server.sweep()
    expect([...server.closed]).toEqual([['stalled', 1001]])
    server.say('here', PING)
    server.now += SILENCE_TIMEOUT_MS
    server.sweep()
    expect(server.closed.get('gone')).toBe(1001)
    expect(server.closed.has('here')).toBe(false)
    expect(server.told('here', 'leave')).toHaveLength(1)
  })

  it('does not remember visitors forever', () => {
    for (let i = 0; i < 5; i++) {
      server.join(`passer-by ${i}`)
      server.hangUp(`passer-by ${i}`)
    }
    server.now += 60 * 60 * 1000
    server.join('here')
    server.sweep()
    expect(server.room['visitors'].size).toBe(1)
  })

  it('answers heartbeats, where the server passes them on', () => {
    server.join('a')
    server.say('a', PING)
    expect(server.inbox.get('a')?.at(-1)).toBe(PONG)
    expect(encode(PONG)).toBe('pong')
  })
})

describe('a room that was unloaded while its connections stayed open', () => {
  it('carries on where it was, allowances included', () => {
    server.join('a', { key: KEY })
    server.join('b')
    server.say('a', chat('자기 전에'))
    for (let i = 1; i < CHAT_RATE.burst; i++) server.say('a', chat(`${i}`))
    server.sleepAndWake()
    server.say('a', chat('너무 빨라'))
    expect(server.told('a', 'slow')).toHaveLength(1)
    server.join('c')
    expect(server.welcome('c')?.peers.map((peer) => peer.nickname)).toEqual(['a', 'b'])
    expect(server.welcome('c')?.history[0]?.text).toBe('자기 전에')
    server.hangUp('a')
    expect(server.told('b', 'leave')).toHaveLength(1)
  })

  it('needs far less than the 16,384 bytes a Cloudflare socket can carry', () => {
    server.join('a', { nickname: '🐰'.repeat(16), key: 'k'.repeat(64), address: 'ffff:ffff:ffff:ffff::/64', p: [-799.99, -199.99, -799.99] })
    server.say('a', { t: 'move', p: [-799.99, -199.99, -799.99], r: -3.141, m: 2 })
    expect(serialize(server.room.seatOf('a') as Seat).byteLength).toBeLessThan(1024)
  })
})

/** Small and repeatable: the same seed always plays out the same way. */
function randomNumbers(seed: number): (below: number) => number {
  let state = seed
  return (below) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648
    return Math.floor((state / 2_147_483_648) * below)
  }
}

describe('whatever happens', () => {
  /** The people a browser would show, going only by what it has been told (see src/realtime/store.ts). */
  function seenBy(name: string): Map<string, PeerState> {
    const seen = new Map<string, PeerState>()
    for (const message of server.inbox.get(name) ?? []) {
      if (message === PONG) continue
      if (message.t === 'welcome') for (const peer of message.peers) seen.set(peer.id, peer)
      if (message.t === 'join') seen.set(message.peer.id, message.peer)
      if (message.t === 'leave') expect(seen.delete(message.id)).toBe(true)
      if (message.t === 'move') {
        const peer = seen.get(message.id)
        expect(peer).toBeDefined()
        if (peer) seen.set(message.id, { ...peer, p: message.p, r: message.r, m: message.m })
      }
    }
    return seen
  }

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('everyone in the room sees exactly who else is there (random run %i)', (seed) => {
    const random = randomNumbers(seed)
    const open: string[] = []
    for (let step = 0; step < 400; step++) {
      server.now += random(3000)
      const name = open[random(open.length)]
      const what = random(100)
      if (what < 30 || name === undefined) {
        // Someone arrives: a new tab, or one of a few that keep coming back, sometimes looking different.
        const tab = random(12)
        const next = `c${step}`
        server.join(next, { address: `home${random(5)}`, nickname: `손님${tab % 7}`, key: `${KEY}-${tab}`, scarf: random(10) === 0 ? 'red' : 'blue' })
        open.push(next)
      } else if (what < 75) server.say(name, move(random(700)))
      else if (what < 85) server.say(name, chat(`${step}`))
      else if (what < 88) server.say(name, 'junk')
      else if (what < 90) server.say(name, null)
      else if (what < 97) {
        server.hangUp(name)
        open.splice(open.indexOf(name), 1)
      } else if (what < 98) server.sleepAndWake()
      else server.sweep()

      const inside = open.filter((each) => server.room.seatOf(each)?.peer)
      expect(inside.length).toBeLessThanOrEqual(ROOM_CAPACITY)
      const homes = inside.map((each) => server.room.seatOf(each)?.address)
      for (const home of homes) expect(homes.filter((each) => each === home).length).toBeLessThanOrEqual(VISITOR_SEATS)
      const names = inside.map((each) => server.room.seatOf(each)?.peer?.nickname)
      expect(new Set(names).size).toBe(names.length)
      if (step % 20 > 0) continue
      for (const each of inside) {
        const others = inside.flatMap((other) => (other === each ? [] : (server.room.seatOf(other)?.peer ?? [])))
        const byId = (a: PeerState, b: PeerState) => a.id.localeCompare(b.id)
        expect([...seenBy(each).values()].sort(byId)).toEqual(others.sort(byId))
      }
    }
  })
})
