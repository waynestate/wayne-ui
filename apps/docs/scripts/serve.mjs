#!/usr/bin/env node
/**
 * A static server for the built site.
 *
 * `vitepress preview` exists and is fine for looking at a build by hand, but it
 * does two things that make it a poor fixture for the accessibility gate: it
 * caches the directory listing at startup, so a rebuild while it is running is
 * served as 404s, and it drops connections partway through a few hundred
 * requests. Both failures look like accessibility violations, because a page
 * that did not load has no title, no lang and no main landmark.
 *
 * This reads from disk per request and has no dependencies.
 *
 *   node scripts/serve.mjs [port]
 *
 * Port 4190. apps/a11y serves the example applications from 4173 upward and
 * apps/site previews on 4180, so this sits clear of both. Two suites fighting
 * over one port is a confusing way to fail.
 *
 * It serves the build under /docs, which is where it is deployed, and it
 * resolves a URL exactly the way Apache would with `DirectoryIndex index.html`
 * and nothing else: a real file, or a directory holding an index. There is
 * deliberately no extensionless fallback and no history fallback. Those would
 * make a page resolve here that 404s on Citadel, which is the failure this
 * fixture exists to catch rather than hide.
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)))
const ROOT = join(DOCS, '.vitepress', 'dist')
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 4190)

if (!existsSync(ROOT)) {
  console.error('No build to serve. Run `pnpm --filter @waynestate/wayne-ui-docs build` first.')
  process.exit(1)
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const isFile = (path) => existsSync(path) && statSync(path).isFile()
const isDir = (path) => existsSync(path) && statSync(path).isDirectory()

/** Where the build is mounted, and what `base` in the VitePress config says. */
const BASE = '/docs'

/**
 * Apache with DirectoryIndex, and nothing more.
 *
 * A real file, or a directory holding index.html. `/tokens` is
 * tokens/index.html on disk because scripts/fold-clean-urls.mjs put it there,
 * so no extension guessing is needed and none is done: guessing here would
 * paper over a page that had not been folded, and the deploy has no rewrite to
 * paper over it with.
 */
function resolve(pathname) {
  if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) return null

  // normalize collapses `..`, and the prefix check is what stops a request
  // reaching outside dist.
  const target = normalize(join(ROOT, decodeURIComponent(pathname.slice(BASE.length))))
  if (!target.startsWith(ROOT)) return null

  if (isFile(target)) return target
  if (isDir(target) && isFile(join(target, 'index.html'))) return join(target, 'index.html')
  return null
}

/**
 * Send a file, surviving the client hanging up mid-response.
 *
 * A browser that navigates away, or a test that finishes early, destroys the
 * socket while the file is still streaming. The read stream then emits EPIPE,
 * and an unhandled `error` on a stream takes the whole process down. Over a few
 * hundred requests that is a certainty rather than a risk, and the symptom is
 * ERR_CONNECTION_REFUSED on every later test.
 */
function send(res, file, status = 200) {
  res.writeHead(status, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    // No caching, so a rebuild is picked up without anyone remembering to
    // hard-reload. This server is for testing and local review only.
    'cache-control': 'no-store',
  })

  const stream = createReadStream(file)
  stream.on('error', () => res.destroy())
  res.on('close', () => stream.destroy())
  stream.pipe(res)
}

const server = createServer((req, res) => {
  req.on('error', () => res.destroy())
  res.on('error', () => {})

  const { pathname, search } = new URL(req.url, 'http://localhost')

  // mod_dir redirects a directory request that has no trailing slash before it
  // serves the index. Reproduced here so a test sees the same two steps and the
  // same final URL that a reader typing the address will.
  const asDir = normalize(join(ROOT, decodeURIComponent(pathname.slice(BASE.length))))
  if (
    pathname.startsWith(`${BASE}/`) &&
    !pathname.endsWith('/') &&
    asDir.startsWith(ROOT) &&
    isDir(asDir)
  ) {
    res.writeHead(301, { location: `${pathname}/${search}` })
    return res.end()
  }

  const file = resolve(pathname)

  if (!file) {
    const notFound = join(ROOT, '404.html')
    if (isFile(notFound)) return send(res, notFound, 404)
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    return res.end('Not found')
  }

  send(res, file)
})

server.on('clientError', (error, socket) => {
  if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n')
})

// Long test runs open and close a lot of sockets. Without this the process can
// sit on half-closed connections until it runs out of handles.
server.keepAliveTimeout = 5000
server.headersTimeout = 10_000

server.listen(PORT, '127.0.0.1', () => {
  console.log(`docs: serving .vitepress/dist at http://127.0.0.1:${PORT}${BASE}/`)
})
