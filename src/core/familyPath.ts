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

/** A RegExp matching a whole same-origin URL under `path` (an absolute path such as "/game/family/"), then `rest`. */
export function urlUnder(path: string, rest: string, flags = ''): RegExp {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^https?://[^/]+${escaped}${rest}(\\?.*)?$`, flags)
}
