import type { FlagBoard } from './flag-board'
import type { WorldRoom } from './world-room'

/** What the Worker is given (see wrangler.jsonc). */
export interface Env {
  WORLD_ROOM: DurableObjectNamespace<WorldRoom>
  FLAG_BOARD: DurableObjectNamespace<FlagBoard>
}
