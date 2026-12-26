import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { IncomingHttpHeaders } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants } from 'node:zlib'

/** What goes back to the browser. */
export interface Answer {
  status: number
  headers: Record<string, string>
  body?: string | Uint8Array
}

interface StoredFile {
  content: Buffer
  headers: Record<string, string>
  /** The content made smaller, once somebody has asked for it. */
  compressed?: Promise<Buffer>
}

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
/** Models, pictures and fonts are compressed as they are. */
const COMPRESSIBLE = new Set(['.css', '.html', '.js', '.svg', '.txt'])
/** Instructions for Cloudflare that end up among the built files. */
const NOT_SERVED = new Set(['/_headers', '/.assetsignore'])

const compress = promisify(brotliCompress)

/**
 * The built site, which Cloudflare's asset handling serves on the other side. All of it (about 14 MB)
 * is read into memory at the start: a request can only ever name a file that is in this list, and a
 * new build replaces the site when the server is restarted, never halfway.
 */
export class StaticFiles {
  private readonly files = new Map<string, StoredFile>()

  constructor(folder: string) {
    const paths = readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
    const everywhere = parseHeaderRules(readFileSync(join(folder, '_headers'), 'utf8'))
    for (const path of paths) {
      const url = `/${relative(folder, path).split(sep).join('/')}`
      if (NOT_SERVED.has(url)) continue
      const content = readFileSync(path)
      this.files.set(url, {
        content,
        headers: {
          ...everywhere,
          'Content-Type': TYPES[extname(url)] ?? 'application/octet-stream',
          // Vite puts a hash of the content in these names, so what they stand for never changes.
          'Cache-Control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
          // Weak, because it stands for the compressed file as well.
          ETag: `W/"${createHash('sha256').update(content).digest('base64url').slice(0, 22)}"`,
        },
      })
    }
    if (!this.files.has('/index.html')) throw new Error(`There is no site in ${folder}`)
  }

  async answer(method: string | undefined, path: string, asked: IncomingHttpHeaders): Promise<Answer> {
    if (method !== 'GET' && method !== 'HEAD') return { status: 405, headers: { Allow: 'GET, HEAD' } }
    // Pages exist only in the browser's router: whatever does not look like a file is index.html.
    const file = this.files.get(path) ?? (extname(path) === '' ? this.files.get('/index.html') : undefined)
    if (!file) return { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'Not found' }

    const known = asked['if-none-match']?.split(',').map((tag) => tag.trim())
    if (known?.includes(file.headers.ETag ?? '')) return { status: 304, headers: file.headers }

    if (!COMPRESSIBLE.has(extname(path) || '.html')) return { status: 200, headers: file.headers, body: file.content }
    const headers = { ...file.headers, Vary: 'Accept-Encoding' }
    if (!/\bbr\b/.test(String(asked['accept-encoding']))) return { status: 200, headers, body: file.content }
    // Done once per file, on a thread of its own. Level 9 is a fraction of a second for the largest one.
    file.compressed ??= compress(file.content, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })
    return { status: 200, headers: { ...headers, 'Content-Encoding': 'br' }, body: await file.compressed }
  }
}

/**
 * The headers in Cloudflare's `_headers` file, so that both servers send the same ones. Only the
 * rule for everything is used; another one would be dropped silently, so it is an error instead.
 */
export function parseHeaderRules(text: string): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const content = line.trim()
    if (content === '' || content.startsWith('#')) continue
    if (!/^\s/.test(line)) {
      if (content !== '/*') throw new Error(`Only the "/*" rule of _headers is understood, not "${content}"`)
      continue
    }
    const colon = content.indexOf(':')
    headers[content.slice(0, colon)] = content.slice(colon + 1).trim()
  }
  return headers
}
