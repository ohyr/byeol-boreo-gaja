// The Node server: `pnpm build`, then `pnpm serve`. Settings are listed in docs/development.md.

import { existsSync } from 'node:fs'
import { isVulnerable, readConfig } from './config.ts'
import { TownServer } from './server.ts'

const config = readConfig(process.env)
if (!existsSync(config.siteFolder)) {
  console.error(`There is no site in ${config.siteFolder} yet. Run \`pnpm build\` first.`)
  process.exit(1)
}
if (isVulnerable(process.versions.node)) {
  console.error(`Node ${process.versions.node} can be taken over by anyone who sends it JSON (CVE-2026-143945). Update it to 26.15.1 or later.`)
  // As long as only this machine can reach the server, that is nobody. Any of these means others can.
  if (config.host !== '127.0.0.1' || config.clientIpHeader || config.publicHost) process.exit(1)
}

const server = new TownServer(config)
const address = await server.listen()

// How process managers, Ctrl+C and a terminal window that is closed ask for an end.
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) {
  process.on(signal, () => {
    console.log('Shutting down')
    // Ended here rather than left to run out: Node stops listening for signals a moment before it is
    // gone, and one more of them in that moment would kill it.
    void server.close().then(() => process.exit())
  })
}
console.log(`Listening on ${address}`)
