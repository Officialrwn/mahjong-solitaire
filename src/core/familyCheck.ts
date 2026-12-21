import { MAX_FAMILY_CHARS, parseFamily } from './family.ts'

/** Photos over this many bytes get a warning (a 600 × 600 JPEG at quality 80 is 60 to 120 KB). */
export const PHOTO_WARN_BYTES = 200 * 1024

export interface CheckResult {
  /** Must be fixed before upload: the game would skip people, lines or photos, or show no cards. */
  readonly errors: readonly string[]
  /** Worth fixing: big or not square photos. */
  readonly warnings: readonly string[]
  readonly people: number
}

export interface Size {
  readonly w: number
  readonly h: number
}

const u16be = (b: Uint8Array, i: number) => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0)
const u16le = (b: Uint8Array, i: number) => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8)
const u24le = (b: Uint8Array, i: number) => u16le(b, i) | ((b[i + 2] ?? 0) << 16)
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n))

function jpegSize(b: Uint8Array): Size | null {
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null
    const marker = b[i + 1] ?? 0
    if (marker === 0xff) {
      i++
      continue
    }
    // Start of frame (not DHT C4, JPG C8 or DAC CC) holds the size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { h: u16be(b, i + 5), w: u16be(b, i + 7) }
    i += marker >= 0xd0 && marker <= 0xd9 ? 2 : 2 + u16be(b, i + 2)
  }
  return null
}

function webpSize(b: Uint8Array): Size | null {
  const chunk = ascii(b, 12, 4)
  if (chunk === 'VP8 ') return { w: u16le(b, 26) & 0x3fff, h: u16le(b, 28) & 0x3fff }
  if (chunk === 'VP8L') {
    const bits = (b[21] ?? 0) | ((b[22] ?? 0) << 8) | ((b[23] ?? 0) << 16) | ((b[24] ?? 0) << 24)
    return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X') return { w: u24le(b, 24) + 1, h: u24le(b, 27) + 1 }
  return null
}

/** Width and height of a JPEG, PNG, GIF or WebP from its bytes; null for anything else. */
export function imageSize(b: Uint8Array): Size | null {
  if (b[0] === 0xff && b[1] === 0xd8) return jpegSize(b)
  if (ascii(b, 1, 3) === 'PNG') return { w: (u16be(b, 16) << 16) | u16be(b, 18), h: (u16be(b, 20) << 16) | u16be(b, 22) }
  if (ascii(b, 0, 4) === 'GIF8') return { w: u16le(b, 6), h: u16le(b, 8) }
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return webpSize(b)
  return null
}

/** An AVIF file (its size is not read: the check only makes sure it is an image). */
const isAvif = (b: Uint8Array) => ascii(b, 4, 4) === 'ftyp' && ['avif', 'avis'].includes(ascii(b, 8, 4))

function checkPhoto(name: string, who: string, files: ReadonlyMap<string, Uint8Array>, errors: string[], warnings: string[]) {
  const bytes = files.get(name)
  if (!bytes) {
    const near = [...files.keys()].find((f) => f.toLowerCase() === name.toLowerCase())
    errors.push(`${who}: photo "${name}" is not in the folder${near ? ` (there is "${near}": names must match exactly)` : ''}`)
    return
  }
  if (bytes.length > PHOTO_WARN_BYTES) warnings.push(`${who}: "${name}" is ${Math.round(bytes.length / 1024)} KB; about 600 × 600 px at quality 80 keeps it near 100 KB`)
  if (isAvif(bytes)) return
  const size = imageSize(bytes)
  if (!size) errors.push(`${who}: "${name}" is not a JPEG, PNG, GIF, WebP or AVIF image; the game would show the first letter`)
  else if (size.w !== size.h) warnings.push(`${who}: "${name}" is ${size.w} × ${size.h}, not square; the game crops it to the middle`)
}

/** Checks a family folder before upload: family.json (as the game reads it), and every photo it names. */
export function checkFamilyFolder(json: string | null, files: ReadonlyMap<string, Uint8Array>): CheckResult {
  if (json === null) return { errors: ['family.json is not in the folder'], warnings: [], people: 0 }
  if (json.length > MAX_FAMILY_CHARS) return { errors: [`family.json is over ${MAX_FAMILY_CHARS} characters`], warnings: [], people: 0 }
  let data: unknown
  try {
    // A BOM (Windows Notepad's "UTF-8 with BOM") is dropped, as the browser does when the game reads it.
    data = JSON.parse(json.replace(/^\uFEFF/, ''))
  } catch (e) {
    return { errors: [`family.json is not valid JSON: ${e instanceof Error ? e.message : String(e)}`], warnings: [], people: 0 }
  }
  const { family, warnings: problems } = parseFamily(data)
  const errors = [...problems]
  const warnings: string[] = []
  for (const p of family?.people ?? []) if (p.photo) checkPhoto(p.photo, p.id, files, errors, warnings)
  if (family && family.people.length === 0) errors.push('family.json has nobody in "people"')
  return { errors, warnings, people: family?.people.length ?? 0 }
}
