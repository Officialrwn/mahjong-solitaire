import { MAX_FAMILY_CHARS, parseFamily, type Family } from './core/family.ts'

type Fetch = (url: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'text'>>
type Warn = (message: string) => void

/** A photo's address in the family folder. */
export const photoUrl = (folder: string, photo: string): string => `${folder}${encodeURIComponent(photo)}`

/**
 * Reads `${folder}family.json`, revalidating with the server (or the offline copy). Null when it is
 * missing, unreadable or not a family: the game then plays without cards. Every problem goes to `warn`
 * (the console, for the person who set it up), never to the player.
 */
export async function loadFamily(fetchFn: Fetch, folder: string, warn: Warn): Promise<Family | null> {
  const url = `${folder}family.json`
  try {
    const res = await fetchFn(url, { cache: 'no-cache' })
    if (!res.ok) {
      warn(`Family cards are off: ${url} answered ${res.status}`)
      return null
    }
    const text = await res.text()
    if (text.length > MAX_FAMILY_CHARS) {
      warn(`Family cards are off: ${url} is over ${MAX_FAMILY_CHARS} characters`)
      return null
    }
    const { family, warnings } = parseFamily(JSON.parse(text))
    for (const w of warnings) warn(`family.json: ${w}`)
    return family
  } catch (e) {
    warn(`Family cards are off: ${url} could not be read (${e instanceof Error ? e.message : String(e)})`)
    return null
  }
}

/** Fetches family.json and every photo once, so the service worker keeps them for offline play. */
export function warmFamily(fetchFn: Fetch, folder: string, family: Family): Promise<unknown> {
  const urls = [`${folder}family.json`, ...family.people.flatMap((p) => (p.photo ? [photoUrl(folder, p.photo)] : []))]
  return Promise.allSettled(urls.map((url) => fetchFn(url)))
}
