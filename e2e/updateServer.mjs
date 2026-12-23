import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { OLD_BUILD } from './oldRelease.mjs'

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
}

/** The file of this release. Releases after `old` are today's build with a name in its page, so each one is a new version. */
async function fileOf(release, path) {
  if (release === 'old') return readFile(join(OLD_BUILD, path))
  const file = await readFile(join(resolve('dist'), path))
  if (path === 'index.html') return file.toString().replace('<head>', `<head><meta name="release" content="${release}">`)
  if (path !== 'sw.js') return file
  const sw = file.toString()
  const named = sw.replace(/(url:"index\.html",revision:")/, `$1${release}-`)
  if (named === sw) throw new Error('no index.html in the precache list')
  return release === 'deaf' ? named.replace('SKIP_WAITING', 'NOT_LISTENING') : named
}

/** A web server of its own (so with its own service worker and storage) that can deploy another release. */
export async function startServer(first) {
  let release = first
  let online = true
  const server = createServer((req, res) => {
    if (!online) return void req.socket.destroy()
    const name = new URL(req.url ?? '/', 'http://x').pathname.slice(1) || 'index.html'
    fileOf(release, name).then(
      (body) => res.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body),
      () => res.writeHead(404).end(),
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    deploy: (next) => {
      release = next
    },
    setOnline: (on) => {
      online = on
    },
    close: () =>
      new Promise((done) => {
        server.close(() => done())
        server.closeAllConnections()
      }),
  }
}
