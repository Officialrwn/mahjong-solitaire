import { useState } from 'react'

interface Props {
  readonly className: string
  readonly name: string
  /** The photo's address, or null for the first letter. */
  readonly photo: string | null
}

/** A family photo, or the first letter of the name on a plain tile when there is none or it fails to load. */
export function Portrait({ className, name, photo }: Props) {
  const [broken, setBroken] = useState<string | null>(null)
  const ok = photo !== null && broken !== photo
  return (
    <span className={className} data-photo={ok ? 'yes' : 'letter'}>
      {ok ? (
        <img src={photo} alt="" draggable={false} onError={() => setBroken(photo)} />
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <rect width="100" height="100" fill="#e0e8e4" />
          <text x="50" y="67" fontSize="48" textAnchor="middle" fontWeight="700" fill="var(--primary)">
            {[...name][0] ?? ''}
          </text>
        </svg>
      )}
    </span>
  )
}
