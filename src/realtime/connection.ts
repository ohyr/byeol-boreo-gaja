import { reconnectDelay } from './backoff'
import { parseServerMessage, PING, PONG, type ClientMessage, type FullReason, type ServerMessage } from './protocol'

/**
 * connecting: first attempt · online: in the room · offline: lost it, retrying · full: no place
 * free, retrying slowly · crowded: no place free for this visitor, because too many (or too often)
 * have come in from the same address; retrying slowly.
 */
export type RoomStatus = 'connecting' | 'online' | 'offline' | 'full' | 'crowded'

/** A connection that has not been welcomed by its first heartbeat is given up: a browser alone would wait for minutes. */
const HEARTBEAT_MS = 20_000
/**
 * A heartbeat is overdue once nothing has been heard for this long. The network has probably
 * stalled, so where the player walks meanwhile is not queued up: it would all arrive at once later,
 * when nobody needs it any more.
 */
const STALLED_AFTER_MS = 25_000
/** No word from the server for this long (three missed heartbeats) means the connection is dead. */
const DEAD_AFTER_MS = 65_000
const FULL_RETRY_MS = 30_000

export interface RoomConnectionOptions {
  url: string
  /** Asked for on every (re)connection, so it carries where the player is at that moment. */
  hello: () => Extract<ClientMessage, { t: 'hello' }>
  onMessage: (message: ServerMessage) => void
  onStatus: (status: RoomStatus) => void
}

export interface RoomConnection {
  /** False when there is nobody to send to, or a move would only pile up; the message is simply dropped. */
  send: (message: ClientMessage) => boolean
  close: () => void
}

/**
 * A connection to the room that looks after itself: it introduces the player, keeps a heartbeat
 * going, and reconnects with growing pauses when the network or the server goes away. The world
 * works without it, so nothing here ever throws at the caller.
 */
export function openRoom({ url, hello, onMessage, onStatus }: RoomConnectionOptions): RoomConnection {
  let socket: WebSocket | null = null
  let joined = false
  let closed = false
  let refused: FullReason | null = null
  let attempt = 0
  let heard = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined

  /** The connection is gone (or never came up): tidy away and try again later. */
  const lost = (ws: WebSocket) => {
    if (socket !== ws) return
    socket = null
    joined = false
    clearInterval(heartbeat)
    if (closed) return
    if (refused) onStatus(refused === 'visitor' ? 'crowded' : 'full')
    else onStatus('offline')
    retry = setTimeout(connect, refused ? FULL_RETRY_MS : reconnectDelay(attempt++))
  }

  function connect() {
    retry = undefined
    if (closed) return
    refused = null
    let ws: WebSocket
    try {
      ws = new WebSocket(url)
    } catch {
      // Blocked outright (a strict content policy, say): the visitor explores alone.
      onStatus('offline')
      return
    }
    socket = ws
    heartbeat = setInterval(() => {
      if (!joined || Date.now() - heard > DEAD_AFTER_MS) {
        lost(ws)
        ws.close()
      } else {
        ws.send(PING)
      }
    }, HEARTBEAT_MS)

    ws.addEventListener('open', () => ws.send(JSON.stringify(hello())))

    ws.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (socket !== ws) return
      heard = Date.now()
      if (event.data === PONG) return
      const message = parseServerMessage(event.data)
      if (!message) return
      if (message.t === 'welcome') {
        joined = true
        attempt = 0
        onStatus('online')
      }
      if (message.t === 'full') {
        refused = message.why
        // The server closes the connection straight after saying so. Closing it from this side too
        // means a close that goes missing on the way never leaves the tab waiting.
        ws.close()
      }
      onMessage(message)
    })

    ws.addEventListener('close', () => lost(ws))
  }

  // Coming back to the tab (or waking a phone) is a good moment to stop waiting and try at once. If
  // the connection held, a heartbeat makes up for the ones the browser held back in the background.
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return
    if (retry !== undefined) {
      clearTimeout(retry)
      connect()
    } else if (socket?.readyState === WebSocket.OPEN) {
      socket.send(PING)
    }
  }
  document.addEventListener('visibilitychange', onVisible)

  onStatus('connecting')
  // One tick later, so a mount that is undone at once (React's development double-mount) never dials.
  retry = setTimeout(connect, 0)

  return {
    send(message) {
      if (!socket || !joined || socket.readyState !== WebSocket.OPEN) return false
      if (message.t === 'move' && Date.now() - heard > STALLED_AFTER_MS) return false
      socket.send(JSON.stringify(message))
      return true
    },
    close() {
      closed = true
      clearTimeout(retry)
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', onVisible)
      socket?.close(1000, 'left the world')
      socket = null
      joined = false
    },
  }
}
