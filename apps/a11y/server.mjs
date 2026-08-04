#!/usr/bin/env node
/**
 * Static file server for the example apps.
 *
 * Deliberately dependency-free. The point of the static-html example is that it
 * needs no build step and no network access beyond its own folder, and a harness
 * that pulled in a dev server with a bundler attached would be testing something
 * other than what ships.
 *
 *   node server.mjs --root <dir> [--port <n>] [--spa]
 *
 * The PHP example is not served from here. It is executed by `php -S`, started
 * by the same webServer block in playwright.config.mjs.
 */
import { createServer } from 'node:http'
import { createReadStream, statSync, existsSync } from 'node:fs'
import { join, normalize, extname, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
}

/**
 * A 404 for a stylesheet or a font is the kind of failure that makes an
 * accessibility suite pass for the wrong reason. An unstyled page has no
 * contrast problems, no overflow and nothing clipped. Misses are logged, and
 * tests/harness.spec.mjs asserts that no page produces any.
 */
export function createStaticServer(root, { spa = false } = {}) {
  const base = resolve(root)

  return createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    let path = decodeURIComponent(url.pathname)
    if (path.endsWith('/')) path += 'index.html'

    // normalize() collapses `..` before it can escape the root.
    let file = join(base, normalize(path).replace(/^(\.\.[/\\])+/, ''))
    if (!file.startsWith(base)) {
      res.writeHead(403).end('Forbidden')
      return
    }

    if (!existsSync(file)) {
      // A single-page application owns its own routes: /catalog is a route, not
      // a missing file, and the browser has to be handed the shell for it.
      // Requests that look like assets are still 404s, or a missing stylesheet
      // would be answered with HTML and the page would render unstyled.
      if (spa && !extname(path)) {
        file = join(base, 'index.html')
      } else {
        process.stderr.write(`static: 404 ${path}\n`)
        res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
        return
      }
    }

    const stat = statSync(file)
    if (stat.isDirectory()) {
      res.writeHead(301, { location: `${path}/` }).end()
      return
    }

    res.writeHead(200, {
      'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': stat.size,
      'cache-control': 'no-store',
    })
    createReadStream(file).pipe(res)
  })
}

const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (invokedDirectly) {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`)
    return i === -1 ? fallback : process.argv[i + 1]
  }
  const root = resolve(arg('root', HERE))
  const port = Number(arg('port', 4173))
  const spa = process.argv.includes('--spa')

  if (!existsSync(root)) {
    process.stderr.write(`static: ${root} does not exist. Has the example been built?\n`)
    process.exit(1)
  }

  createStaticServer(root, { spa }).listen(port, '127.0.0.1', () => {
    process.stdout.write(`static: ${root} -> http://127.0.0.1:${port}/${spa ? ' (spa)' : ''}\n`)
  })
}
