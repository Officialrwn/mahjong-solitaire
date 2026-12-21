// A Vite plugin (plain JS: the build config has no Node types) that stops the build when public/ holds a
// family folder, since Vite would copy its photos into dist/ and the service worker's precache.
import { existsSync, readdirSync } from 'node:fs'
import { familyFoldersIn } from '../src/core/familyPath.ts'

export function noFamilyInBuild(family) {
  let publicDir = ''
  return {
    name: 'no-family-in-build',
    apply: 'build',
    configResolved(config) {
      publicDir = config.publicDir
    },
    buildStart() {
      if (!publicDir || !existsSync(publicDir)) return
      const found = familyFoldersIn(readdirSync(publicDir, { recursive: true, encoding: 'utf8' }), family)
      if (found.length === 0) return
      const where = found.map((f) => `public/${f === './' ? '' : f}`).join(', ')
      this.error(`A family folder is in public/ (${where}): the build would ship its photos. Move it out of public/ and upload it next to the game on its own (README, Hosting and privacy).`)
    },
  }
}
