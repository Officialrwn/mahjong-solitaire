/** A star, gold when earned and an outline when not. Decoration: the text next to it says the same. */
export function Star({ on, size }: { on: boolean; size: number }) {
  return (
    <svg className={on ? 'star on' : 'star'} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z" />
    </svg>
  )
}
