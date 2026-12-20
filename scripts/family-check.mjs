// Checks a family folder (family.json and the photos) before you upload it next to the game.
// Usage: npm run family:check <folder>    (Node 22.18+ or 23.6+, which run the shared TypeScript checks)
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { checkFamilyFolder } from '../src/core/familyCheck.ts'

const folder = process.argv[2]
if (!folder) {
  console.error('Usage: npm run family:check <folder>')
  process.exit(2)
}
if (!(await stat(folder).catch(() => null))?.isDirectory()) {
  console.error(`error: ${folder} is not a folder`)
  process.exit(2)
}

// Files, following symlinks (a photo linked from elsewhere is still served).
const isFile = async (name) => (await stat(join(folder, name)).catch(() => null))?.isFile() ?? false
const names = []
for (const name of await readdir(folder)) if (await isFile(name)) names.push(name)
const files = new Map()
for (const name of names) if (name !== 'family.json') files.set(name, new Uint8Array(await readFile(join(folder, name))))
const json = names.includes('family.json') ? await readFile(join(folder, 'family.json'), 'utf8') : null
const { errors, warnings, people } = checkFamilyFolder(json, files)

for (const e of errors) console.log(`error: ${e}`)
for (const w of warnings) console.log(`warning: ${w}`)
console.log(errors.length ? `${errors.length} error(s): fix them before uploading.` : `OK: ${people} people${warnings.length ? `, ${warnings.length} warning(s)` : ''}.`)
process.exit(errors.length ? 1 : 0)
