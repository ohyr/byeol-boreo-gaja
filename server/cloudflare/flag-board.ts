import { DurableObject } from 'cloudflare:workers'
import type { Flag, PlantRequest } from '../../src/lib/flags.ts'
import { FlagField, type PlantOutcome } from '../core/flag-field.ts'
import type { Env } from './env.ts'
import { sqlOf } from './platform.ts'

/**
 * The field of flags on the moon (server/core/flag-field.ts), in one Durable Object that the Worker
 * calls directly.
 */
export class FlagBoard extends DurableObject<Env> {
  private readonly field: FlagField

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.field = new FlagField(sqlOf(ctx.storage))
  }

  list(): Flag[] {
    return this.field.list()
  }

  plant(address: string, plant: PlantRequest): Promise<PlantOutcome> {
    return this.field.plant(address, plant)
  }
}
