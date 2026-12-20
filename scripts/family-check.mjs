// Checks a family folder (family.json and the photos) before you upload it next to the game.
// Usage: npm run family:check <folder>    (Node 22.18+ or 23.6+, which run the shared TypeScript checks)
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { checkFamilyFolder } from '../src/core/familyCheck.ts'

const folder = process.argv[2]
if (!folder) {
  console.error('Usage: npm run family:check <folder>')
  process.exit(2)
}

const entries = await readdir(folder, { withFileTypes: true })
const files = new Map()
for (const e of entries) if (e.isFile() && e.name !== 'family.json') files.set(e.name, new Uint8Array(await readFile(join(folder, e.name))))
const json = entries.some((e) => e.isFile() && e.name === 'family.json') ? await readFile(join(folder, 'family.json'), 'utf8') : null
const { errors, warnings, people } = checkFamilyFolder(json, files)

for (const e of errors) console.log(`error: ${e}`)
for (const w of warnings) console.log(`warning: ${w}`)
console.log(errors.length ? `${errors.length} error(s): fix them before uploading.` : `OK: ${people} people${warnings.length ? `, ${warnings.length} warning(s)` : ''}.`)
process.exit(errors.length ? 1 : 0)
