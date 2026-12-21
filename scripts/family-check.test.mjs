import { execFile } from 'node:child_process'
import { cp, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = join(import.meta.dirname, 'family-check.mjs')
const FIXTURE = join(import.meta.dirname, '..', 'e2e', 'fixtures', 'family')
let dir = ''

/** Runs the check on `folder`: its exit code and everything it printed. */
async function check(folder) {
  try {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, [SCRIPT, folder])
    return { code: 0, out: stdout + stderr }
  } catch (e) {
    return { code: e.code, out: e.stdout + e.stderr }
  }
}

describe('npm run family:check', () => {
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mahjong-family-check-'))
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('says so in one line for a missing folder or a file, with no stack trace', async () => {
    await writeFile(join(dir, 'file.txt'), 'x')
    for (const folder of [join(dir, 'nope'), join(dir, 'file.txt')]) {
      const { code, out } = await check(folder)
      expect(code).toBe(2)
      expect(out.trim()).toBe(`error: ${folder} is not a folder`)
    }
  })

  it('accepts photos that are symlinks', async () => {
    const folder = join(dir, 'family')
    await cp(FIXTURE, folder, { recursive: true })
    await writeFile(join(folder, 'family.json'), JSON.stringify({ version: 1, people: [{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.png' }] }))
    await rename(join(folder, 'minh.png'), join(dir, 'minh-real.png'))
    await symlink(join(dir, 'minh-real.png'), join(folder, 'minh.png'))
    const { code, out } = await check(folder)
    expect(out).toContain('OK: 1 people')
    expect(code).toBe(0)
  })
})
