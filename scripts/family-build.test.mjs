import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { build } from 'vite'

// Real builds of the game with a family left in public/: the build must stop before anything is written.
const FIXTURE = join(import.meta.dirname, '..', 'e2e', 'fixtures', 'family')
let dir = ''

async function filesUnder(root) {
  if (!existsSync(root)) return []
  return (await readdir(root, { recursive: true })).map(String)
}

async function buildWith(publicDir, familyPath) {
  process.env.FAMILY_PATH = familyPath
  const outDir = join(dir, 'dist')
  try {
    await build({ configFile: join(import.meta.dirname, '..', 'vite.config.ts'), publicDir, logLevel: 'silent', build: { outDir, emptyOutDir: true } })
    return { error: null, outDir }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e), outDir }
  } finally {
    delete process.env.FAMILY_PATH
  }
}

async function expectNoFamilyIn(outDir) {
  const files = await filesUnder(outDir)
  expect(files.filter((f) => /family|minh|lan\.png/.test(f))).toEqual([])
  if (files.includes('sw.js')) expect(await readFile(join(outDir, 'sw.js'), 'utf8')).not.toMatch(/minh\.png|family\.json"/)
}

describe('the build never ships a family folder', () => {
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mahjong-family-build-'))
    await cp(join(import.meta.dirname, '..', 'public'), join(dir, 'public'), { recursive: true })
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('stops with a clear message when public/family/ exists and FAMILY_PATH is something else', async () => {
    await cp(FIXTURE, join(dir, 'public', 'family'), { recursive: true })
    const { error, outDir } = await buildWith(join(dir, 'public'), `family-${Math.random().toString(36).slice(2)}/`)
    expect(error).toMatch(/public\/family\/.*Move it out of public/)
    await expectNoFamilyIn(outDir)
  }, 60_000)

  it('stops for any folder in public/ holding a family.json', async () => {
    await mkdir(join(dir, 'public', 'keep', 'old'), { recursive: true })
    await writeFile(join(dir, 'public', 'keep', 'old', 'family.json'), '{"version":1,"people":[]}')
    const { error, outDir } = await buildWith(join(dir, 'public'), 'family/')
    expect(error).toMatch(/public\/keep\/old\//)
    await expectNoFamilyIn(outDir)
  }, 60_000)

  it('builds as usual without one', async () => {
    const { error, outDir } = await buildWith(join(dir, 'public'), 'family-x9/')
    expect(error).toBeNull()
    expect(await filesUnder(outDir)).toContain('sw.js')
    await expectNoFamilyIn(outDir)
  }, 60_000)
})
