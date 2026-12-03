// Talks to a running room server the way browsers do and checks what comes back: joining, moving,
// chatting, the rate limits and the room filling up. It needs the dev server (`pnpm dev`) and fills
// the room for a moment, so run it against your own machine, not a deployed site:
//
//   pnpm check:room [host:port]
const BASE = process.argv[2] ?? 'localhost:5173'
const URL_WS = `ws://${BASE}/api/room`
let failures = 0
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); if (!ok) failures++ }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function client(label) {
  const ws = new WebSocket(URL_WS)
  const inbox = []
  const raw = []
  let closed = null
  ws.addEventListener('message', (e) => { raw.push(e.data); if (e.data !== 'pong') inbox.push(JSON.parse(e.data)) })
  ws.addEventListener('close', (e) => { closed = { code: e.code, reason: e.reason } })
  const opened = new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', () => rej(new Error(label + ' failed to connect'))) })
  const wait = async (pred, ms = 2000) => { const end = Date.now() + ms; while (Date.now() < end) { const hit = inbox.find(pred); if (hit) return hit; await sleep(20) } return null }
  return { ws, inbox, raw, opened, wait, send: (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m)), get closed() { return closed }, close: () => ws.close(1000, 'bye') }
}

const http = async (path, init) => (await fetch(`http://${BASE}${path}`, init)).status
check('GET /api/room without upgrade is refused', (await http('/api/room')) === 426)
check('unknown /api path is 404', (await http('/api/nope')) === 404)
check('/world serves the app', (await http('/world', { headers: { 'Sec-Fetch-Mode': 'navigate' } })) === 200)

const a = client('a'); await a.opened
a.send({ t: 'hello', nickname: '  첫째\n별지기 ', scarf: 'blue', hat: 'witch', p: [4, 3, -60], r: 1.5 })
const welcomeA = await a.wait((m) => m.t === 'welcome')
check('A is welcomed with an id', !!welcomeA && typeof welcomeA.id === 'string' && welcomeA.id.length === 8, JSON.stringify(welcomeA)?.slice(0, 160))
const before = welcomeA?.peers.length ?? 0

const b = client('b'); await b.opened
b.send({ t: 'move', p: [1, 1, 1], r: 0, m: 1 }) // before hello: must be ignored
b.send({ t: 'hello', nickname: '둘째', scarf: 'nope', hat: 'nope', p: [10, 3, -20], r: 0.25 })
const welcomeB = await b.wait((m) => m.t === 'welcome')
const seenA = welcomeB?.peers.find((p) => p.id === welcomeA.id)
check('B sees A with tidy nickname, scarf, hat and position', seenA?.nickname === '첫째 별지기' && seenA.scarf === 'blue' && seenA.hat === 'witch' && seenA.p.join() === '4,3,-60' && seenA.r === 1.5, JSON.stringify(seenA))
const joinB = await a.wait((m) => m.t === 'join' && m.peer.id === welcomeB.id)
check('A is told B joined, with default scarf and hat and B\'s position', joinB?.peer.scarf === 'yellow' && joinB.peer.hat === 'crown' && joinB.peer.p.join() === '10,3,-20', JSON.stringify(joinB))
check('a move before hello was not relayed', !a.inbox.some((m) => m.t === 'move'))

// Someone asking for a name that is in use gets a number after it, and is told so.
const twin = client('twin'); await twin.opened
twin.send({ t: 'hello', nickname: '둘째', scarf: 'red', p: [2, 3, 2], r: 0, key: 'twin-key-0123456789abcdef' })
const welcomeTwin = await twin.wait((m) => m.t === 'welcome')
check('a second 둘째 is renamed and told so', welcomeTwin?.nickname === '둘째 #2' && welcomeTwin.renamed === true, JSON.stringify({ nickname: welcomeTwin?.nickname, renamed: welcomeTwin?.renamed }))
check('the first 둘째 keeps the name', welcomeB?.nickname === '둘째' && welcomeB.renamed === false)
const joinTwin = await a.wait((m) => m.t === 'join' && m.peer.id === welcomeTwin.id)
check('the others see the numbered name', joinTwin?.peer.nickname === '둘째 #2', JSON.stringify(joinTwin?.peer.nickname))
check('the key is not passed on', !JSON.stringify(joinTwin).includes('twin-key'))
// The same tab coming back (same key) takes its old place: same name, and the old one is gone.
const twinAgain = client('twinAgain'); await twinAgain.opened
twinAgain.send({ t: 'hello', nickname: '둘째', scarf: 'red', p: [2, 3, 2], r: 0, key: 'twin-key-0123456789abcdef' })
const welcomeAgain = await twinAgain.wait((m) => m.t === 'welcome')
const leftTwin = await a.wait((m) => m.t === 'leave' && m.id === welcomeTwin.id)
check('coming back with the same key replaces the old connection', !!leftTwin && welcomeAgain?.nickname === '둘째 #2' && !welcomeAgain.peers.some((p) => p.id === welcomeTwin.id), JSON.stringify({ nickname: welcomeAgain?.nickname, left: !!leftTwin }))
await sleep(100)
check('the replaced connection was closed', twin.closed?.code === 1000, JSON.stringify(twin.closed))
twinAgain.close(); await a.wait((m) => m.t === 'leave' && m.id === welcomeAgain.id)

a.send({ t: 'move', p: [5.123456, 3, -61], r: 7, m: 2 })
const moveA = await b.wait((m) => m.t === 'move' && m.id === welcomeA.id)
check('B receives A\'s move, rounded and normalised', moveA?.p.join() === '5.12,3,-61' && moveA.m === 2 && Math.abs(moveA.r) <= Math.PI, JSON.stringify(moveA))
check('A does not get its own move back', !a.inbox.some((m) => m.t === 'move'))

a.send('garbage'); a.send({ t: 'move', p: [1, 2], r: 0, m: 0 }); a.send({ t: 'chat', text: 'x'.repeat(5000) })
a.send({ t: 'chat', text: '  안녕하세요 시발  ' })
const lineB = await b.wait((m) => m.t === 'chat')
const lineA = await a.wait((m) => m.t === 'chat')
check('chat reaches both, cleaned and masked', lineB?.line.text === '안녕하세요 **' && lineA?.line.text === '안녕하세요 **' && lineB.line.nickname === '첫째 별지기' && lineB.line.id === welcomeA.id, JSON.stringify(lineB))

for (let i = 0; i < 6; i++) a.send({ t: 'chat', text: `도배 ${i}` })
const slow = await a.wait((m) => m.t === 'slow')
await sleep(200)
const flood = b.inbox.filter((m) => m.t === 'chat' && m.line.text.startsWith('도배')).length
check('chat is rate limited', !!slow && flood === 3, `relayed ${flood} of 6`)

a.send('ping'); await sleep(300)
check('heartbeat is answered', a.raw.includes('pong'))

// A fast mover: 300 reports at once; only a burst's worth may pass.
const movesBefore = b.inbox.filter((m) => m.t === 'move').length
for (let i = 0; i < 300; i++) a.send({ t: 'move', p: [i, 3, 0], r: 0, m: 1 })
await sleep(500)
const relayed = b.inbox.filter((m) => m.t === 'move').length - movesBefore
check('moves are rate limited', relayed >= 25 && relayed <= 60, `relayed ${relayed} of 300`)

b.close()
const leave = await a.wait((m) => m.t === 'leave' && m.id === welcomeB.id)
check('A is told B left', !!leave)

const c = client('c'); await c.opened
c.send({ t: 'hello', nickname: '셋째', scarf: 'red', p: [0, 3, 0], r: 0 })
const welcomeC = await c.wait((m) => m.t === 'welcome')
check('a newcomer gets recent chat, oldest first', welcomeC?.history.length >= 4 && welcomeC.history.at(-1).text.startsWith('도배') && welcomeC.history.every((l, i, all) => i === 0 || all[i - 1].at <= l.at), `${welcomeC?.history.length} lines`)
check('a newcomer sees A but not B', welcomeC?.peers.some((p) => p.id === welcomeA.id) && !welcomeC.peers.some((p) => p.id === welcomeB.id))
check('A\'s last known position is the one it reported', welcomeC?.peers.find((p) => p.id === welcomeA.id)?.p[0] > 5)

// Fill the room.
const crowd = []
const room = 20
const already = before + 2 // A and C, plus whoever was there
for (let i = already; i < room; i++) { const x = client('x' + i); await x.opened; x.send({ t: 'hello', nickname: `손님${i}`, scarf: 'green', p: [i, 3, 0], r: 0 }); crowd.push(x) }
await Promise.all(crowd.map((x) => x.wait((m) => m.t === 'welcome')))
check('the room fills up to capacity', crowd.every((x) => x.inbox.some((m) => m.t === 'welcome')), `${crowd.length} more joined`)
const late = client('late'); await late.opened
late.send({ t: 'hello', nickname: '늦은손님', scarf: 'green', p: [0, 3, 0], r: 0 })
const full = await late.wait((m) => m.t === 'full')
await sleep(300)
check('one more is told the room is full and disconnected', !!full && late.closed?.code === 1013, JSON.stringify(late.closed))
check('nobody was told about the one who did not fit', !a.inbox.some((m) => m.t === 'join' && m.peer.nickname === '늦은손님'))

for (const x of [a, c, ...crowd]) x.close()
await sleep(500)
const d = client('d'); await d.opened
d.send({ t: 'hello', nickname: '마지막', scarf: 'green', p: [0, 3, 0], r: 0 })
const welcomeD = await d.wait((m) => m.t === 'welcome')
check('after everyone leaves the room is empty again', welcomeD?.peers.length === before, `${welcomeD?.peers.length} peers`)
d.close()
await sleep(200)

// An idle room is unloaded from memory while its connections stay open (hibernation). Someone
// leaving then wakes it up with a connection it no longer has in memory: they must still be announced.
const IDLE_SECONDS = 20
console.log(`     … leaving the room idle for ${IDLE_SECONDS} s`)
const join = async (nickname) => {
  const x = client(nickname); await x.opened
  x.send({ t: 'hello', nickname, scarf: 'white', p: [1, 3, 1], r: 0 })
  return { ...x, id: (await x.wait((m) => m.t === 'welcome'))?.id }
}
const watcher = await join('지켜보는이')
const leaver = await join('떠나는이')
const walker = await join('걷는이')
await sleep(IDLE_SECONDS * 1000)
leaver.close()
check('a departure from a sleeping room is announced', !!(await watcher.wait((m) => m.t === 'leave' && m.id === leaver.id)))
walker.send({ t: 'move', p: [9, 3, 9], r: 1, m: 1 })
walker.send({ t: 'chat', text: '아직 있어요' })
const awakeMove = await watcher.wait((m) => m.t === 'move' && m.id === walker.id)
const awakeChat = await watcher.wait((m) => m.t === 'chat' && m.line.id === walker.id)
check('the others carry on after the room wakes up', !!awakeMove && awakeChat?.line.nickname === '걷는이')
const newcomer = await join('늦게온이')
const there = newcomer.inbox.find((m) => m.t === 'welcome')?.peers.map((p) => `${p.nickname}@${p.p.join(',')}`) ?? []
check('a newcomer sees who is really there', there.includes('걷는이@9,3,9') && there.includes('지켜보는이@1,3,1') && !there.some((p) => p.startsWith('떠나는이')), there.join(' '))
for (const x of [watcher, walker, newcomer]) x.close()
await sleep(300)
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
