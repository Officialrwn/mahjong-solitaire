import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, symlinkSync } from 'node:fs'
import { resolve } from 'node:path'

/** The last release that reloads by itself for a new version: what phones run before their first notice. */
const COMMIT = 'c15afce'
export const OLD_BUILD = resolve('dist-old/build')

/** Builds that release from git into dist-old/ (never changes, so only once). */
export default function buildOldRelease() {
  if (existsSync(`${OLD_BUILD}/sw.js`)) return
  const source = resolve('dist-old/source')
  mkdirSync(source, { recursive: true })
  const tar = execFileSync('git', ['archive', COMMIT], { maxBuffer: 256 * 1024 * 1024 })
  execFileSync('tar', ['-x', '-C', source], { input: tar })
  if (!existsSync(`${source}/node_modules`)) symlinkSync(resolve('node_modules'), `${source}/node_modules`)
  execFileSync(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'build', '--outDir', OLD_BUILD], { cwd: source, stdio: 'pipe' })
}
