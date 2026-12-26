// The Worker in front of the static site. Pages, models and images are served by Cloudflare's
// asset handling without running this at all; only /api/* reaches it (see wrangler.jsonc).

import { FLAGS_ENDPOINT } from '../../src/lib/flags.ts'
import { ROOM_ENDPOINT } from '../../src/realtime/protocol.ts'
import { answerFlags, isForeign } from '../core/api.ts'
import type { Env } from './env.ts'
import { FlagBoard } from './flag-board.ts'
import { visitorOf } from './platform.ts'
import { WorldRoom } from './world-room.ts'

export { FlagBoard, WorldRoom }

export default {
  async fetch(request, env) {
    const { pathname, host } = new URL(request.url)
    if (pathname === ROOM_ENDPOINT) {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only', { status: 426 })
      if (isForeign(request.headers.get('Origin'), host)) return new Response('Forbidden', { status: 403 })
      // One room for the whole town. More rooms would be more names here.
      return env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName('world')).fetch(request)
    }
    if (pathname === FLAGS_ENDPOINT) {
      // One field of flags, on the one moon.
      const flags = env.FLAG_BOARD.get(env.FLAG_BOARD.idFromName('moon'))
      return answerFlags(request, { flags, host, address: visitorOf(request) })
    }
    return new Response('Not found', { status: 404 })
  },
} satisfies ExportedHandler<Env>
