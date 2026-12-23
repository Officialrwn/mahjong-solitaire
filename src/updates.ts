/** What the page hears about new versions: one is ready to start, or another window has started it. */
export type UpdateEvent = 'ready' | 'taken'

export interface Updates {
  /** Starts looking for new versions; returns a function that stops. */
  readonly listen: (on: (event: UpdateEvent) => void) => () => void
  /** Starts the waiting version and reloads the page once it is in charge; false when it doesn't take over. */
  readonly switchOver: () => Promise<boolean>
}

const CHECK_MS = 5 * 60_000
/** A version that hasn't taken over by then starts at the next launch. */
const SWITCH_MS = 5_000
/** Tells sw-handover.js that this phone runs a game with the notice, so a new version waits for it. */
const MARK = 'mahjong-notice'

export const NO_UPDATES: Updates = { listen: () => () => {}, switchOver: () => Promise.resolve(false) }

const quietly = (work: Promise<unknown>) => void work.catch(() => {})

/** New versions through the service worker at `base`; nothing here ever throws (offline, private mode). */
export function serviceWorkerUpdates(container: ServiceWorkerContainer, base: string, reload: () => void): Updates {
  let registration: ServiceWorkerRegistration | null = null
  let taken = false

  const listen = (on: (event: UpdateEvent) => void) => {
    let first = container.controller === null
    // The very first version also takes charge of the page: that is no update.
    const onController = () => {
      taken = !first
      first = false
      if (taken) on('taken')
    }
    const watch = (worker: ServiceWorker | null) =>
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && registration?.active) on('ready')
      })
    const check = () => {
      if (registration && document.visibilityState === 'visible') quietly(registration.update())
    }
    const start = async () => {
      registration = await container.register(`${base}sw.js`, { scope: base })
      registration.addEventListener('updatefound', () => watch(registration?.installing ?? null))
      watch(registration.installing)
      if (registration.waiting && registration.active) on('ready')
      check()
      await caches.open(MARK)
    }
    container.addEventListener('controllerchange', onController)
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, CHECK_MS)
    quietly(start())
    return () => {
      container.removeEventListener('controllerchange', onController)
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }

  const switchOver = () =>
    new Promise<boolean>((resolve) => {
      const waiting = registration?.waiting
      const finish = (inCharge: boolean) => {
        clearTimeout(timer)
        container.removeEventListener('controllerchange', onChange)
        if (inCharge) reload()
        resolve(inCharge)
      }
      const onChange = () => finish(true)
      const timer = setTimeout(() => finish(taken), SWITCH_MS)
      if (!waiting) return finish(taken)
      container.addEventListener('controllerchange', onChange)
      waiting.postMessage({ type: 'SKIP_WAITING' })
    })

  return { listen, switchOver }
}
