#!/usr/bin/env node
/**
 * Serve the built site the way Apache will.
 *
 * `vite preview` serves the Vite dev conventions, not the deployment's. This
 * serves apps/site/citadel/public exactly as a document root: a request for a
 * directory gets its index.html, a missing file gets a 404 rather than a
 * fallback, and nothing is rewritten. If a link only works under `vite
 * preview`, it is broken, and this is where that shows up.
 *
 *   node scripts/serve.mjs [port]
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..', 'citadel', 'public')
const PORT = Number(process.argv[2] ?? 4180)

if (!existsSync(ROOT)) {
  throw new Error(`No document root at ${ROOT}. Run: pnpm --filter @waynestate/wayne-ui-site build`)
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
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
}

createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost')
  // normalize collapses `..` before the prefix check, so a traversal attempt
  // resolves outside ROOT and is rejected rather than served.
  let path = join(ROOT, normalize(decodeURIComponent(url.pathname)))

  if (!path.startsWith(ROOT)) {
    response.writeHead(403).end('Forbidden')
    return
  }

  if (existsSync(path) && statSync(path).isDirectory()) {
    path = join(path, 'index.html')
  }

  if (!existsSync(path)) {
    response.writeHead(404, { 'content-type': 'text/plain' }).end(`404 ${url.pathname}`)
    return
  }

  response.writeHead(200, {
    'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  })
  createReadStream(path).pipe(response)
}).listen(PORT, () => {
  console.log(`site: serving ${ROOT} at http://localhost:${PORT}/`)
})
