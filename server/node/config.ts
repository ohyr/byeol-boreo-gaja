import { resolve } from 'node:path'

export interface Config {
  /** Address to listen on. */
  host: string
  port: number
  /** The built site: what `pnpm build` leaves in dist/client. */
  siteFolder: string
  /** SQLite file with the flags and the last lines of chat, or `:memory:` to keep nothing. */
  databaseFile: string
  /** The host visitors reach the site at, for when a proxy in front does not pass the Host header on. */
  publicHost: string | null
  /**
   * The header (in lower case) in which the proxy in front says where a request came from. A visitor
   * who can reach the server without going through that proxy could write anything in it.
   */
  clientIpHeader: string | null
}

const PROJECT = resolve(import.meta.dirname, '../..')

/**
 * Whether a version of Node can be taken over by whoever gets it to read their JSON, which is what
 * this server does with every message: https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability
 */
export function isVulnerable(version: string): boolean {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number)
  return major === 26 && (minor < 15 || (minor === 15 && patch < 1))
}

/** Reads the settings from the environment (listed in docs/development.md). */
export function readConfig(env: NodeJS.ProcessEnv): Config {
  // Settings that are there but empty count as not set.
  const port = Number(env.PORT || 8080)
  const database = env.DATABASE_FILE || 'data/town.sqlite'
  if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error(`PORT is not a port number: ${env.PORT}`)
  return {
    // Only this machine unless told otherwise, so that trying the server out opens nothing to a network.
    host: env.HOST || '127.0.0.1',
    port,
    siteFolder: resolve(PROJECT, env.SITE_FOLDER || 'dist/client'),
    databaseFile: database === ':memory:' ? database : resolve(PROJECT, database),
    publicHost: env.PUBLIC_HOST || null,
    clientIpHeader: env.CLIENT_IP_HEADER?.toLowerCase() || null,
  }
}
