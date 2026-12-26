// The two things the shared rules need from Cloudflare.

import { addressKey } from '../core/address.ts'
import type { Row, Sql } from '../core/sql.ts'

/** Whose request this is. Cloudflare sets the header itself, so a browser cannot claim to be someone else. */
export const visitorOf = (request: Request): string => addressKey(request.headers.get('CF-Connecting-IP'))

/** A Durable Object's own SQLite, as the shared code uses it. */
export const sqlOf =
  (storage: DurableObjectStorage): Sql =>
  <R extends Row>(statement: string, ...values: (string | number)[]) =>
    storage.sql.exec<R>(statement, ...values).toArray()
