import { useEffect, useState } from 'react'

/** The promise's value once it settles; undefined until then (the page never waits for it). */
export function useLoaded<T>(promise: Promise<T>): T | undefined {
  const [loaded, setLoaded] = useState<{ readonly value: T } | undefined>(undefined)
  useEffect(() => {
    let live = true
    void promise.then((value) => live && setLoaded({ value }))
    return () => {
      live = false
    }
  }, [promise])
  return loaded?.value
}
