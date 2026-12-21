export const DEFAULT_FAMILY_PATH = 'family/'
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/

/**
 * The family folder relative to the game's base, from the build-time FAMILY_PATH ("family/" when unset),
 * always ending in "/". Throws on anything but plain folder names (no "/" at the start, "..", "\" or a URL),
 * so a bad value stops the build instead of pointing the game somewhere else.
 */
export function familyFolder(raw: string | undefined): string {
  const value = (raw ?? '').trim().replace(/^\.\//, '')
  if (value === '') return DEFAULT_FAMILY_PATH
  const segments = value.replace(/\/$/, '').split('/')
  if (!segments.every((s) => SEGMENT.test(s) && s !== '..')) {
    throw new Error(`FAMILY_PATH must be a folder relative to the game, such as "family/" (got "${value}")`)
  }
  return `${segments.join('/')}/`
}

/**
 * The family folder when the build turns the family feature on by setting FAMILY_PATH, else null: the
 * feature is off (no family.json fetch, no family route in the service worker, a tile card on every match).
 */
export const familyFolderIfOn = (raw: string | undefined): string | null => ((raw ?? '').trim() === '' ? null : familyFolder(raw))

/** A RegExp matching a whole same-origin URL under `path` (an absolute path such as "/game/family/"), then `rest`. */
export function urlUnder(path: string, rest: string, flags = ''): RegExp {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^https?://[^/]+${escaped}${rest}(\\?.*)?$`, flags)
}

/**
 * The folders that hold a family among `files` (paths under public/): family/, the FAMILY_PATH folder
 * `family`, and any folder with a family.json ("./" for public/ itself). Sorted, no repeats.
 */
export function familyFoldersIn(files: readonly string[], family: string): string[] {
  const found = new Set<string>()
  for (const raw of files) {
    const path = raw.replaceAll('\\', '/')
    const slash = path.lastIndexOf('/')
    if (path.slice(slash + 1) === 'family.json') found.add(slash < 0 ? './' : path.slice(0, slash + 1))
    for (const root of [DEFAULT_FAMILY_PATH, family]) if (path.startsWith(root)) found.add(root)
  }
  return [...found].sort()
}
