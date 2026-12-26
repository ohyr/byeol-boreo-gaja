/** A row as SQLite hands it over, for the kinds of values used here. */
export type Row = Record<string, string | number>

/**
 * Runs one SQL statement and returns its rows. Cloudflare and Node each come with their own SQLite;
 * each server wraps its own in this, so the tables and queries are written once.
 */
export type Sql = <R extends Row>(statement: string, ...values: (string | number)[]) => R[]
