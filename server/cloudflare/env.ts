import type { FlagBoard } from './flag-board.ts'
import type { WorldRoom } from './world-room.ts'

/** What the Worker is given (see wrangler.jsonc). */
export interface Env {
  WORLD_ROOM: DurableObjectNamespace<WorldRoom>
  FLAG_BOARD: DurableObjectNamespace<FlagBoard>
  /** Which deploy this is. */
  VERSION: WorkerVersionMetadata
}
