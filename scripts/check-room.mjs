// Talks to a running server the way browsers do, over real connections, and checks what comes back:
// coming in, moving, chatting, planting flags, and everything the server is meant to refuse.
//
//   pnpm check:room [host:port]
//
// Both servers have to pass it. Start one of them first:
//
//   pnpm dev                                      the Cloudflare one, at localhost:5173
//   CLIENT_IP_HEADER=cf-connecting-ip pnpm serve  the Node one, at 127.0.0.1:8080
//
// It fills the room for a moment, plants up to ten "점검" flags and takes about half a minute. Run it
// against your own machine, never a deployed site.

import { randomBytes, randomInt } from 'node:crypto'
import { connect } from 'node:net'

const BASE = process.argv[2] ?? 'localhost:5173'
const ROOM = '/api/room'
const FLAGS = '/api/flags'

let failures = 0
function check(what, ok, detail) {
  if (!ok) failures++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail === undefined ? '' : ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`)
}
const note = (text) => console.log(`     ${text}`)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const times = (count, make) => Array.from({ length: count }, (_, i) => make(i))
/** Waits until something is so, though not for ever. How long things take depends on the machine. */
async function until(so, ms = 3000) {
  for (const end = Date.now() + ms; !so() && Date.now() < end; await sleep(10));
}

// ---------------------------------------------------------------------------------------------
// Visitors
//
// Everything here comes from one machine, but the limits count by address. So each visitor claims
// one of its own in the header Cloudflare would put it in; `pnpm dev` passes that on, and the Node
// server believes it when it is started as above. The addresses are from ranges nobody has, and
// different every time, so that one run does not use up the next one's allowances.

let serial = randomInt(2 ** 17)
function newAddress() {
  serial = (serial + 1) % 2 ** 17
  return `198.${18 + (serial >> 16)}.${(serial >> 8) & 255}.${serial & 255}`
}

/** A browser tab: a connection that remembers everything it hears. */
async function openTab(address = newAddress()) {
  const socket = new WebSocket(`ws://${BASE}${ROOM}`, { headers: { 'CF-Connecting-IP': address } })
  const tab = {
    socket,
    heard: [],
    pongs: 0,
    closed: null,
    say: (message) => socket.send(typeof message === 'string' ? message : JSON.stringify(message)),
    hangUp: () => socket.close(1000, 'bye'),
    all: (t) => tab.heard.filter((message) => message.t === t),
    /** The first message that fits, waiting for it if need be. Null if it does not come. */
    async wait(fits, ms = 2000) {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(10)) {
        const found = tab.heard.find(fits)
        if (found) return found
      }
      return null
    },
    async waitForClose(ms = 2000) {
      for (const end = Date.now() + ms; Date.now() < end && !tab.closed; await sleep(10));
      return tab.closed?.code ?? null
    },
  }
  socket.addEventListener('message', ({ data }) => (data === 'pong' ? tab.pongs++ : tab.heard.push(JSON.parse(data))))
  socket.addEventListener('close', ({ code, reason }) => (tab.closed = { code, reason }))
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve)
    socket.addEventListener('error', () => reject(new Error(`Could not connect to ${BASE}`)))
  })
  return tab
}

const hello = (nickname, rest) => ({ t: 'hello', nickname, scarf: 'green', hat: 'crown', p: [0, 3, 0], r: 0, ...rest })
const walk = (x) => ({ t: 'move', p: [x, 3, 0], r: 0, m: 1 })
const line = (text) => ({ t: 'chat', text })

/** Opens a tab and says hello on it. `welcome` is null if it was turned away; then `full` says why. */
async function enter(nickname, { address, ...rest } = {}) {
  const tab = await openTab(address)
  tab.say(hello(nickname, rest))
  const answer = await tab.wait((message) => message.t === 'welcome' || message.t === 'full')
  return Object.assign(tab, { nickname, welcome: answer?.t === 'welcome' ? answer : null, full: answer?.t === 'full' ? answer.why : null, id: answer?.id })
}

/**
 * Asks for a connection by hand: shows the HTTP status of a refusal, and can be ruder than any
 * browser. `pnpm dev` hangs up on a refused one without passing the status on, which counts as 0.
 */
function dial({ address = newAddress(), origin } = {}) {
  const [host, port] = BASE.split(':')
  return new Promise((resolve, reject) => {
    const socket = connect(Number(port), host)
    socket.once('error', reject)
    socket.once('data', (data) => resolve({ socket, status: Number(String(data).split(' ')[1]) }))
    socket.once('close', () => resolve({ socket, status: 0 }))
    const key = randomBytes(16).toString('base64')
    const headers = [`Host: ${BASE}`, 'Connection: Upgrade', 'Upgrade: websocket', 'Sec-WebSocket-Version: 13', `Sec-WebSocket-Key: ${key}`, `CF-Connecting-IP: ${address}`]
    if (origin) headers.push(`Origin: ${origin}`)
    socket.write(`GET ${ROOM} HTTP/1.1\r\n${headers.join('\r\n')}\r\n\r\n`)
  })
}

/** A text message as it goes over the wire from a browser: one masked frame. */
function frame(message) {
  const payload = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message))
  const mask = randomBytes(4)
  const length = payload.length < 126 ? [payload.length] : [126, payload.length >> 8, payload.length & 255]
  length[0] |= 0x80
  return Buffer.concat([Buffer.from([0x81, ...length]), mask, payload.map((byte, i) => byte ^ mask[i % 4])])
}

// ---------------------------------------------------------------------------------------------
console.log(`Checking the server at ${BASE}\n`)
for (const end = Date.now() + 15_000; !(await fetch(`http://${BASE}${FLAGS}`).catch(() => null)); await sleep(200)) {
  if (Date.now() < end) continue
  console.error('Nothing answers there. Start a server first (see the top of this file).')
  process.exit(1)
}

// --- Plain HTTP
const status = (path, init) => fetch(`http://${BASE}${path}`, init).then((response) => response.status)
check('the app answers at any page', (await status('/world', { headers: { 'Sec-Fetch-Mode': 'navigate' } })) === 200)
check('the room answers only WebSockets', (await status(ROOM)) === 426)
check('nothing else is under /api', (await status('/api/nope')) === 404)
const foreign = await dial({ origin: 'https://example.com' })
check('a page on another site cannot open the room', [403, 0].includes(foreign.status), foreign.status)
foreign.socket.destroy()

// --- Flags: three per visitor and ten for the whole field in ten minutes
const FIELD = 10
const plant = (address, body = JSON.stringify({ nickname: '점검', message: '점검 깃발' }), headers = {}) =>
  status(FLAGS, { method: 'POST', body, duplex: 'half', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': address, ...headers } })
const tooLong = JSON.stringify({ nickname: '점검', message: 'x'.repeat(2000) })
check('a page on another site cannot plant a flag', (await plant(newAddress(), undefined, { Origin: 'https://example.com' })) === 403)
check('an oversized flag is refused', (await plant(newAddress(), tooLong)) === 413)
check('...also when it does not say how long it is', (await plant(newAddress(), new Blob([tooLong]).stream())) === 413)

const recent = (await (await fetch(`http://${BASE}${FLAGS}`)).json()).flags.filter((flag) => Date.now() - Date.parse(flag.plantedAt) < 10 * 60_000)
const free = FIELD - recent.length
const planter = newAddress()
const planted = (results) => results.filter((result) => result === 201).length
const together = await Promise.all(times(6, () => plant(planter)))
if (free >= 3) check('of six flags at once from one visitor, three are planted', planted(together) === 3 && together.filter((result) => result === 429).length === 3, together.join(' '))
else note(`(the field has taken ${recent.length} flags in the last ten minutes: the limit per visitor is not checked)`)
const others = []
for (let i = 0; i < FIELD; i++) others.push(await plant(newAddress()))
check('the whole field takes ten, then sends everyone away', planted(others) === Math.max(0, free - 3) && others.at(-1) === 503, `${recent.length} before, then ${planted(together)} and ${others.join(' ')}`)

// --- Coming in
const a = await enter('  첫째\n별지기 ', { scarf: 'blue', hat: 'witch', p: [4, 3, -60], r: 1.5 })
if (!a.welcome) {
  console.error('The room is full. Close some tabs first.')
  process.exit(1)
}
const before = a.welcome.peers.length
if (before) note(`(${before} others are in the room already)`)
const b = await enter('둘째', { scarf: 'nope', hat: 'nope', p: [10, 3, -20] })
const seen = b.welcome.peers.find((peer) => peer.id === a.id)
check('a newcomer sees who is there', seen?.nickname === '첫째 별지기' && seen.scarf === 'blue' && seen.hat === 'witch' && seen.p.join() === '4,3,-60' && seen.r === 1.5, seen)
const arrival = await a.wait((message) => message.t === 'join' && message.peer.id === b.id)
check('the others see the newcomer, where they stand', arrival?.peer.nickname === '둘째' && arrival.peer.scarf === 'yellow' && arrival.peer.hat === 'crown' && arrival.peer.p.join() === '10,3,-20', arrival?.peer)

const mute = await openTab()
mute.say(walk(1))
check('a connection that does not start with hello is closed', (await mute.waitForClose()) === 1008, mute.closed)

const key = `check-${randomBytes(12).toString('hex')}`
const twin = await enter('둘째', { key })
check('a name that is taken gets a number, and its owner is told', twin.welcome?.nickname === '둘째 #2' && twin.welcome.renamed === true && b.welcome.renamed === false, twin.welcome?.nickname)
await a.wait((message) => message.t === 'join' && message.peer.id === twin.id)
check('the key a tab comes back with is not passed on', !JSON.stringify(a.heard).includes(key))
const twinAgain = await enter('둘째', { key, p: [7, 3, 7] })
const jump = await a.wait((message) => message.t === 'move' && message.id === twin.id)
check('the same tab coming back goes on where it was', twinAgain.id === twin.id && twinAgain.welcome.nickname === '둘째 #2' && !twinAgain.welcome.peers.some((peer) => peer.id === twin.id) && jump?.p.join() === '7,3,7', { id: twinAgain.id, nickname: twinAgain.welcome?.nickname })
check('...and its old connection is closed', (await twin.waitForClose()) === 1000, twin.closed)
await sleep(200)
check('...without the others hearing that it left or came', !a.all('leave').some((message) => message.id === twin.id) && a.all('join').filter((message) => message.peer.id === twin.id).length === 1)
twinAgain.hangUp()
check('the others hear when it leaves for good', !!(await a.wait((message) => message.t === 'leave' && message.id === twin.id)))
check('...and its goodbye is answered', (await twinAgain.waitForClose()) === 1000, twinAgain.closed)

// --- Moving and talking
a.say({ t: 'move', p: [5.123456, 3, -61], r: 7, m: 2 })
const step = await b.wait((message) => message.t === 'move' && message.id === a.id)
check('a move reaches the others, rounded and tidied', step?.p.join() === '5.12,3,-61' && step.m === 2 && Math.abs(step.r) <= Math.PI, step)
a.say('garbage')
a.say({ t: 'move', p: [1, 2], r: 0, m: 0 })
a.say(line('  안녕하세요 시발  '))
const said = [await a.wait((message) => message.t === 'chat'), await b.wait((message) => message.t === 'chat')]
check('a line reaches everyone, tidied and starred out', said.every((message) => message?.line.text === '안녕하세요 **' && message.line.nickname === '첫째 별지기' && message.line.id === a.id), said[0]?.line)
check('nobody hears their own moves, and a malformed message is only ignored', a.all('move').every((message) => message.id !== a.id) && a.closed === null)
a.say('ping')
await until(() => a.pongs > 0)
check('a heartbeat is answered', a.pongs === 1)

for (let i = 0; i < 6; i++) a.say(line(`도배 ${i}`))
const slow = await a.wait((message) => message.t === 'slow')
const spam = () => b.all('chat').filter((message) => message.line.text.startsWith('도배')).length
await until(() => spam() >= 3)
await sleep(200)
check('someone who talks too fast is told so', !!slow && spam() >= 3 && spam() < 6, `${spam()} of 6 lines passed on`)
const steps = b.all('move').length
const passed = () => b.all('move').length - steps
for (let i = 0; i < 300; i++) a.say(walk(i))
await until(() => passed() >= 25)
await sleep(300)
check('of a burst of moves only so many are passed on', passed() >= 25 && passed() <= 60, `${passed()} of 300`)

const loud = await enter('큰목소리')
loud.say(line('x'.repeat(5000)))
const binary = await enter('이진수')
binary.socket.send(new Uint8Array([1, 2, 3]))
check('an oversized message closes the connection', (await loud.waitForClose()) === 1009, loud.closed)
check('so does a binary one', (await binary.waitForClose()) === 1003, binary.closed)

// --- Connections that do not behave
const flooder = await enter('넘침')
for (let i = 0; i < 2000; i++) flooder.say(walk(i % 50))
const junker = await enter('잡음')
for (let i = 0; i < 100; i++) junker.say('junk')
check('a flood of messages closes the connection', (await flooder.waitForClose()) === 1008, flooder.closed)
check('...and a stream of junk does so sooner', (await junker.waitForClose()) === 1008, junker.closed)
check('...after only a burst of it was passed on', b.all('move').filter((message) => message.id === flooder.id).length <= 60)

const rude = await dial()
rude.socket.write(frame(hello('무례한이')))
const rudeArrival = await b.wait((message) => message.t === 'join' && message.peer.nickname === '무례한이')
rude.socket.write(frame('x'.repeat(2000)))
const rudeLeft = await b.wait((message) => message.t === 'leave' && message.id === rudeArrival?.peer.id)
rude.socket.write(Buffer.concat([frame(line('아직 있어요')), frame(hello('무례한이'))]))
await sleep(300)
check('one that ignores being closed is not heard any more', !!rudeLeft && !b.all('chat').some((message) => message.line.text === '아직 있어요') && b.all('join').filter((message) => message.peer.nickname === '무례한이').length === 1)
rude.socket.destroy()

// --- What one visitor (one address) can take
const network = `2001:db8:${randomInt(65_536).toString(16)}:${randomInt(65_535).toString(16)}`
const family = await Promise.all(times(6, (i) => enter(`가족${i}`, { address: `${network}::${i + 1}` })))
const seventh = await enter('가족6', { address: `${network}::7` })
check('one visitor holds at most six places, an IPv6 /64 counting as one', family.every((tab) => tab.welcome) && seventh.full === 'visitor' && (await seventh.waitForClose()) === 1013, seventh.closed)
const neighbour = await enter('이웃')
check('...while others still find one', !!neighbour.welcome)
for (const tab of family.slice(0, 3)) for (let i = 0; i < 4; i++) tab.say(line(`가족 ${i}`))
const chorus = () => b.all('chat').filter((message) => message.line.text.startsWith('가족')).length
await until(() => chorus() >= 8)
await sleep(300)
check("one visitor's tabs together talk no faster than allowed", chorus() >= 8 && chorus() <= 10, `${chorus()} of 12 lines passed on`)
for (const tab of [...family, neighbour]) tab.hangUp()

const lurker = newAddress()
const lurkers = await Promise.all(times(32, () => dial({ address: lurker })))
const oneMore = await dial({ address: lurker })
check('one visitor keeps at most 32 connections open', lurkers.every((each) => each.status === 101) && [429, 0].includes(oneMore.status), oneMore.status)
for (const each of [...lurkers, oneMore]) each.socket.destroy()
let another = oneMore
for (const end = Date.now() + 3000; another.status !== 101 && Date.now() < end; await sleep(100)) {
  another = await dial({ address: lurker })
  another.socket.destroy()
}
check('...and may open new ones once those are gone', another.status === 101, another.status)

const hopper = newAddress()
const hops = []
for (let i = 0; i < 11; i++) {
  const tab = await enter(`들락날락${i}`, { address: hopper })
  hops.push(tab.welcome ? 'in' : tab.full)
  tab.hangUp()
  if (tab.welcome) await b.wait((message) => message.t === 'leave' && message.id === tab.id)
}
check('one visitor comes in ten times in a row, not eleven', hops.join() === [...times(10, () => 'in'), 'visitor'].join(), hops.join(' '))

// --- A full room
b.hangUp()
check('the others hear when someone leaves', !!(await a.wait((message) => message.t === 'leave' && message.id === b.id)))
const crowd = []
for (let i = before + 1; i < 20; i++) crowd.push(await enter(`손님${i}`))
const late = await enter('늦은손님')
check('the room takes twenty, and tells the next one so', crowd.every((tab) => tab.welcome) && late.full === 'room' && (await late.waitForClose()) === 1013, late.closed)
check('nobody hears about someone who did not fit', !a.all('join').some((message) => message.peer.nickname === '늦은손님'))
for (let i = 0; i < 4; i++) for (const tab of crowd) tab.say(line(`${tab.nickname}의 ${i}번째 말`))
await until(() => a.all('chat').filter((message) => message.line.text.includes('번째 말')).length >= crowd.length * 4)
const goer = crowd.pop()
goer?.hangUp()
await a.wait((message) => message.t === 'leave' && message.id === goer?.id)
const reader = await enter('읽는이')
const texts = (lines) => lines.map(({ line }) => line.text)
const newest = texts(a.all('chat')).slice(-50)
check('a newcomer reads the last fifty lines, in order', newest.length === 50 && reader.welcome?.history.map((each) => each.text).join() === newest.join(), `${reader.welcome?.history.length} lines, from "${reader.welcome?.history[0]?.text}" to "${reader.welcome?.history.at(-1)?.text}"`)
for (const tab of [a, reader, ...crowd]) tab.hangUp()
await Promise.all([a, reader, ...crowd].map((tab) => tab.waitForClose()))
await sleep(500)

// --- A quiet room. Cloudflare unloads it from memory while its connections stay open, and everything
// has to be put together again once something happens.
const watcher = await enter('지켜보는이', { p: [1, 3, 1] })
check('after everyone has left the room is empty again', watcher.welcome?.peers.length === before, `${watcher.welcome?.peers.length} others`)
const walker = await enter('걷는이')
const leaver = await enter('떠나는이')
walker.say(line('자기 전 한마디'))
const QUIET_SECONDS = 20
note(`… leaving the room alone for ${QUIET_SECONDS} seconds`)
await sleep(QUIET_SECONDS * 1000)
leaver.hangUp()
check('someone leaving a sleeping room is noticed', !!(await watcher.wait((message) => message.t === 'leave' && message.id === leaver.id)))
walker.say({ t: 'move', p: [9, 3, 9], r: 1, m: 1 })
walker.say(line('아직 있어요'))
const [stillWalks, stillTalks] = [await watcher.wait((message) => message.t === 'move' && message.id === walker.id), await watcher.wait((message) => message.t === 'chat' && message.line.text === '아직 있어요')]
check('the others go on as if nothing had happened', !!stillWalks && stillTalks?.line.nickname === '걷는이')
const latecomer = await enter('늦게온이')
const present = latecomer.welcome?.peers.map((peer) => `${peer.nickname}@${peer.p.join()}`) ?? []
check('a newcomer sees who is really there, each once', present.length === before + 2 && present.includes('걷는이@9,3,9') && present.includes('지켜보는이@1,3,1'), present.join(' '))
check('...and reads what was said before the room fell asleep', texts(latecomer.welcome?.history.map((each) => ({ line: each })) ?? []).slice(-2).join() === '자기 전 한마디,아직 있어요')
if (free >= 3) check('the limit on flags has not started over meanwhile', [429, 503].includes(await plant(planter)))
for (const tab of [watcher, walker, latecomer]) tab.hangUp()
await sleep(300)

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
