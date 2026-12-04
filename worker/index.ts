// The Worker in front of the static site. Pages, models and images are served by Cloudflare's
// asset handling without running this at all; only /api/* reaches it (see wrangler.jsonc).

import type { Env } from './env'
import { FlagBoard } from './flag-board'
import { WorldRoom } from './world-room'

export { FlagBoard, WorldRoom }

/** A request from a page on another site: someone borrowing the room, or planting flags, from their own app. */
function isForeign(request: Request, url: URL): boolean {
  const origin = request.headers.get('Origin')
  if (!origin) return false
  try {
    return new URL(origin).host !== url.host
  } catch {
    return true
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/room') {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only', { status: 426 })
      if (isForeign(request, url)) return new Response('Forbidden', { status: 403 })
      // One room for the whole town. More rooms would be more names here.
      return env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName('world')).fetch(request)
    }
    if (url.pathname === '/api/flags') {
      if (request.method === 'POST' && isForeign(request, url)) return new Response('Forbidden', { status: 403 })
      // One field of flags, on the one moon.
      return env.FLAG_BOARD.get(env.FLAG_BOARD.idFromName('moon')).fetch(request)
    }
    return new Response('Not found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
