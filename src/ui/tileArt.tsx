import type { ReactNode } from 'react'
import type { Face } from '../core/tiles.ts'

/** Tile art on a 60 x 80 viewBox, ported from the mockup's faceArt. */

type Ink = 'r' | 'g' | 'b' | 'k'
type Pt = readonly [number, number]

const C: Readonly<Record<Ink, string>> = { r: 'var(--red)', g: 'var(--green)', b: 'var(--blue)', k: 'var(--ink)' }
const FACE = 'var(--face)'

const DOTS: Readonly<Record<number, readonly Pt[]>> = {
  2: [[30, 22], [30, 58]],
  3: [[15, 17], [30, 40], [45, 63]],
  4: [[18, 22], [42, 22], [18, 58], [42, 58]],
  5: [[17, 19], [43, 19], [30, 40], [17, 61], [43, 61]],
  6: [[19, 17], [41, 17], [19, 40], [41, 40], [19, 63], [41, 63]],
  7: [[14, 13], [30, 22], [46, 31], [19, 51], [41, 51], [19, 68], [41, 68]],
  8: [[19, 13], [41, 13], [19, 31], [41, 31], [19, 49], [41, 49], [19, 67], [41, 67]],
  9: [[15, 17], [30, 17], [45, 17], [15, 40], [30, 40], [45, 40], [15, 63], [30, 63], [45, 63]],
}
const DOT_INK: Readonly<Record<number, string>> = { 2: 'gb', 3: 'brg', 4: 'bggb', 5: 'bgrgb', 6: 'ggrrrr', 7: 'gggrrrr', 8: 'bbbbbbbb', 9: 'bbbrrrggg' }
const DOT_R: Readonly<Record<number, number>> = { 2: 12, 3: 10, 4: 11, 5: 9.5, 6: 9, 7: 7.6, 8: 7.6, 9: 8.4 }
const STICKS: Readonly<Record<number, readonly Pt[]>> = {
  2: [[30, 22], [30, 58]],
  3: [[30, 22], [18, 58], [42, 58]],
  4: [[18, 22], [42, 22], [18, 58], [42, 58]],
  5: [[16, 22], [44, 22], [30, 40], [16, 58], [44, 58]],
  6: [[15, 22], [30, 22], [45, 22], [15, 58], [30, 58], [45, 58]],
  7: [[30, 15], [15, 40], [30, 40], [45, 40], [15, 65], [30, 65], [45, 65]],
  8: [[12, 22], [24, 22], [36, 22], [48, 22], [12, 58], [24, 58], [36, 58], [48, 58]],
  9: [[15, 15], [30, 15], [45, 15], [15, 40], [30, 40], [45, 40], [15, 65], [30, 65], [45, 65]],
}
const STICK_RED: Readonly<Record<number, readonly number[]>> = { 5: [2], 7: [0], 9: [1, 4, 7] }
const NUMERALS = '一二三四五六七八九'
const CJK: Readonly<Partial<Record<Face, readonly [string, number, number, Ink]>>> = {
  wE: ['東', 57, 44, 'k'], wS: ['南', 57, 44, 'k'], wW: ['西', 57, 44, 'k'], wN: ['北', 57, 44, 'k'],
  rR: ['中', 58, 48, 'r'], rG: ['發', 57, 44, 'g'],
}
const FLOWER_INK: Readonly<Record<number, string>> = { 1: '#c2386b', 2: '#7446b0', 3: '#b07400', 4: '#1e7a3c' }

const inkAt = (s: string, i: number): Ink => {
  const c = s[i]
  return c === 'r' || c === 'g' || c === 'b' ? c : 'k'
}

const ring = (n: number, r: number, cx: number, cy: number, start = 0): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = start + (i * Math.PI * 2) / n
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })

function Dot({ x, y, r, ink }: { x: number; y: number; r: number; ink: Ink }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={C[ink]} />
      <circle cx={x} cy={y} r={r * 0.62} fill={FACE} />
      <circle cx={x} cy={y} r={r * 0.36} fill={C[ink]} />
    </>
  )
}

function Stick({ x, y, h, ink }: { x: number; y: number; h: number; ink: Ink }) {
  const w = 7.5
  return (
    <>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3} fill={C[ink]} />
      <rect x={x - w / 2} y={y - 1.2} width={w} height={2.4} fill={FACE} opacity={0.85} />
      <rect x={x - 0.9} y={y - h / 2 + 3} width={1.8} height={h - 6} fill={FACE} opacity={0.45} />
    </>
  )
}

function Glyph({ ch, y, size, fill }: { ch: string; y: number; size: number; fill: string }) {
  return (
    <text x={30} y={y} fontSize={size} textAnchor="middle" fontFamily="TileCJK, Noto Serif TC, serif" fontWeight={700} fill={fill}>
      {ch}
    </text>
  )
}

function dots(n: number): ReactNode {
  if (n === 1) {
    return (
      <>
        <circle cx={30} cy={40} r={22} fill="none" stroke={C.b} strokeWidth={3} />
        <Dot x={30} y={40} r={16} ink="r" />
      </>
    )
  }
  return (DOTS[n] ?? []).map(([x, y], i) => <Dot key={i} x={x} y={y} r={DOT_R[n] ?? 8} ink={inkAt(DOT_INK[n] ?? '', i)} />)
}

function bamboo(n: number): ReactNode {
  if (n === 1) {
    return (
      <>
        <Stick x={30} y={42} h={58} ink="g" />
        <path d="M34 24 q14 -6 18 -16 q-12 2 -18 16z M26 50 q-14 -4 -18 -14 q12 0 18 14z" fill={C.g} />
        <circle cx={30} cy={42} r={3.5} fill={C.r} />
      </>
    )
  }
  const h = n === 7 || n === 9 ? 21 : 30
  const red = STICK_RED[n] ?? []
  return (STICKS[n] ?? []).map(([x, y], i) => <Stick key={i} x={x} y={y} h={h} ink={red.includes(i) ? 'r' : 'g'} />)
}

function flower(n: number): ReactNode {
  return (
    <>
      <path d="M30 46 V72" stroke={C.g} strokeWidth={3} />
      <path d="M30 62 q10 -10 16 -6 q-6 8 -16 6z" fill={C.g} />
      {ring(5, 10, 30, 36, -Math.PI / 2).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={8} fill={FLOWER_INK[n]} />)}
      <circle cx={30} cy={36} r={5} fill="#f2c230" />
    </>
  )
}

const SEASON_ART: Readonly<Record<number, () => ReactNode>> = {
  1: () => (
    <>
      <path d="M30 58 V36" stroke={C.g} strokeWidth={3} />
      <path d="M30 42 q-14 -2 -14 -14 q12 0 14 14z M30 38 q12 -2 13 -14 q-12 1 -13 14z" fill={C.g} />
    </>
  ),
  2: () => (
    <>
      <circle cx={30} cy={42} r={9} fill="#e08a00" />
      {ring(8, 1, 0, 0).map(([cx, cy], i) => (
        <path key={i} d={`M${30 + cx * 13} ${42 + cy * 13} L${30 + cx * 18} ${42 + cy * 18}`} stroke="#e08a00" strokeWidth={3} strokeLinecap="round" />
      ))}
    </>
  ),
  3: () => (
    <>
      <path d="M30 60 q-16 -10 -10 -28 q8 -6 10 -10 q2 4 10 10 q6 18 -10 28z" fill="#b5501c" />
      <path d="M30 60 V30" stroke={FACE} strokeWidth={2} />
    </>
  ),
  4: () =>
    ring(3, 16, 0, 0).map(([dx, dy], i) => (
      <path key={i} d={`M${30 - dx} ${42 - dy} L${30 + dx} ${42 + dy}`} stroke={C.b} strokeWidth={3.5} strokeLinecap="round" />
    )),
}

function season(n: number): ReactNode {
  return (
    <>
      <circle cx={30} cy={42} r={23} fill="none" stroke="var(--edge)" strokeWidth={2} />
      {SEASON_ART[n]?.()}
    </>
  )
}

const WHITE_DRAGON = (
  <>
    <rect x={11} y={13} width={38} height={54} rx={3} fill="none" stroke={C.b} strokeWidth={4} />
    <rect x={18} y={20} width={24} height={40} rx={2} fill="none" stroke={C.b} strokeWidth={2} />
  </>
)

/** The art of one face (no corner index). */
export function faceArt(face: Face): ReactNode {
  const suit = face[0]
  const n = Number(face.slice(1))
  const glyph = CJK[face]
  if (glyph) return <Glyph ch={glyph[0]} y={glyph[1]} size={glyph[2]} fill={C[glyph[3]]} />
  if (face === 'rW') return WHITE_DRAGON
  if (suit === 'd') return dots(n)
  if (suit === 'b') return bamboo(n)
  if (suit === 'c') {
    return (
      <>
        <Glyph ch={NUMERALS[n - 1] ?? ''} y={37} size={30} fill={C.k} />
        <Glyph ch="萬" y={73} size={32} fill={C.r} />
      </>
    )
  }
  return suit === 'f' ? flower(n) : season(n)
}
