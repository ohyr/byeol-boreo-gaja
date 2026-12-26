import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let folder: string
let town: ChildProcessWithoutNullStreams | undefined
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'town-'))
  writeFileSync(join(folder, 'index.html'), '<!doctype html>')
  writeFileSync(join(folder, '_headers'), '')
})
afterEach(() => {
  // So that a test that fails halfway leaves nothing running.
  town?.kill('SIGKILL')
  rmSync(folder, { recursive: true })
})

/** Starts the server as `pnpm serve` does: a process of its own, in which Node reads the TypeScript itself. */
function run(settings: Record<string, string>) {
  const started = spawn(process.execPath, [join(import.meta.dirname, 'main.ts')], {
    env: { ...process.env, HOST: '', PORT: '0', DATABASE_FILE: ':memory:', PUBLIC_HOST: '', CLIENT_IP_HEADER: '', ...settings },
  })
  town = started
  let said = ''
  started.stdout.on('data', (data: Buffer) => (said += data.toString()))
  started.stderr.on('data', (data: Buffer) => (said += data.toString()))
  const ended = new Promise((resolve) => started.on('exit', (code, signal) => resolve(code ?? signal)))
  return { kill: (signal: NodeJS.Signals) => started.kill(signal), said: () => said, ended }
}

it('serves until it is asked to stop, and then stops cleanly', async () => {
  const { kill, said, ended } = run({ SITE_FOLDER: folder })
  await vi.waitFor(() => expect(said()).toContain('Listening on http://127.0.0.1:'), 5000)
  const origin = /http:\S+/.exec(said())?.[0] ?? ''
  expect(await (await fetch(origin)).text()).toBe('<!doctype html>')
  // More than one of these arrive when somebody presses Ctrl+C and a process manager gets impatient.
  kill('SIGINT')
  kill('SIGTERM')
  expect(await ended).toBe(0)
})

it('says what to do when there is no site yet', async () => {
  const { said, ended } = run({ SITE_FOLDER: join(folder, 'missing') })
  expect(await ended).toBe(1)
  expect(said()).toContain('pnpm build')
})
