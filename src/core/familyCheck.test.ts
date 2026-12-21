import { describe, expect, it } from 'vitest'
import { PHOTO_WARN_BYTES, checkFamilyFolder, imageSize } from './familyCheck.ts'

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)))
const be32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const png = (w: number, h: number) => bytes([0x89], 'PNG', [13, 10, 26, 10], be32(13), 'IHDR', be32(w), be32(h), [8, 6, 0, 0, 0])
const jpeg = (w: number, h: number) =>
  bytes([0xff, 0xd8, 0xff, 0xe0, 0, 16], 'JFIF', Array(10).fill(0), [0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3], Array(9).fill(0))
const gif = (w: number, h: number) => bytes('GIF89a', [w & 255, w >> 8, h & 255, h >> 8, 0, 0, 0])
const webp = (w: number, h: number) =>
  bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0, 0, 0, 0, 0], [(w - 1) & 255, ((w - 1) >> 8) & 255, 0, (h - 1) & 255, ((h - 1) >> 8) & 255, 0])

describe('imageSize', () => {
  it('reads PNG, JPEG, GIF and WebP sizes', () => {
    expect(imageSize(png(600, 400))).toEqual({ w: 600, h: 400 })
    expect(imageSize(jpeg(640, 480))).toEqual({ w: 640, h: 480 })
    expect(imageSize(gif(32, 16))).toEqual({ w: 32, h: 16 })
    expect(imageSize(webp(600, 600))).toEqual({ w: 600, h: 600 })
    expect(imageSize(bytes('hello world, not an image'))).toBeNull()
  })
})

describe('checkFamilyFolder', () => {
  const json = (people: unknown[]) => JSON.stringify({ version: 1, people })

  it('passes a good folder', () => {
    const files = new Map([['minh.png', png(600, 600)], ['lan.jpg', jpeg(600, 600)]])
    const out = checkFamilyFolder(json([{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.png' }, { id: 'lan', name: 'Lan', relation: 'daughter', photo: 'lan.jpg' }]), files)
    expect(out).toEqual({ errors: [], warnings: [], people: 2 })
  })

  it('fails on a missing family.json, bad JSON, a wrong shape and every problem the game would skip', () => {
    expect(checkFamilyFolder(null, new Map()).errors).toEqual(['family.json is not in the folder'])
    expect(checkFamilyFolder('{', new Map()).errors[0]).toMatch(/not valid JSON/)
    expect(checkFamilyFolder('{"version":2}', new Map()).errors[0]).toMatch(/version/)
    expect(checkFamilyFolder(json([]), new Map()).errors).toEqual(['family.json has nobody in "people"'])
    const out = checkFamilyFolder(
      json([
        { id: 'minh', name: 'Minh', relation: 'son', photo: 'Minh.PNG' },
        { id: 'minh', name: 'Again', relation: 'son' },
        { id: 'bao', name: 'Bảo', relation: 'grandson', parent: 'nobody' },
        { id: 'x', name: 'X', relation: 'son', photo: '../x.jpg' },
      ]),
      new Map([['minh.png', png(600, 600)]]),
    )
    expect(out.people).toBe(3)
    expect(out.errors).toHaveLength(4)
    expect(out.errors.join('\n')).toContain('there is "minh.png"')
  })

  it('reads a family.json saved with a BOM, as the game does', () => {
    const out = checkFamilyFolder(`\uFEFF${json([{ id: 'minh', name: 'Minh', relation: 'son' }])}`, new Map())
    expect(out).toEqual({ errors: [], warnings: [], people: 1 })
  })

  it('fails on a photo that is not an image', () => {
    const out = checkFamilyFolder(json([{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.jpg' }]), new Map([['minh.jpg', bytes('<!doctype html>')]]))
    expect(out.errors).toEqual(['minh: "minh.jpg" is not a JPEG, PNG, GIF, WebP or AVIF image; the game would show the first letter'])
    const avif = bytes([0, 0, 0, 28], 'ftypavif', Array(8).fill(0))
    expect(checkFamilyFolder(json([{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.avif' }]), new Map([['minh.avif', avif]])).errors).toEqual([])
  })

  it('warns about big and not square photos', () => {
    const big = new Uint8Array(PHOTO_WARN_BYTES + 1)
    big.set(jpeg(800, 600))
    const out = checkFamilyFolder(json([{ id: 'minh', name: 'Minh', relation: 'son', photo: 'minh.jpg' }]), new Map([['minh.jpg', big]]))
    expect(out.errors).toEqual([])
    expect(out.warnings).toHaveLength(2)
    expect(out.warnings.join('\n')).toMatch(/KB[\s\S]*800 × 600, not square/)
  })
})
