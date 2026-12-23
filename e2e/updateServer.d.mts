/** `old` is the release before the notice; `deaf` is a new one that never takes over when asked. */
export type Release = 'old' | 'a' | 'b' | 'c' | 'deaf'

export interface UpdateServer {
  readonly url: string
  deploy: (release: Release) => void
  /** Off: every request fails, as without a network. */
  setOnline: (on: boolean) => void
  close: () => Promise<void>
}

export function startServer(first: Release): Promise<UpdateServer>
