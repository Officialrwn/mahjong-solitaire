import { describe, expect, it } from 'vitest'
import { familyFoldersIn } from './familyPath.ts'

describe('familyFoldersIn', () => {
  it('finds family/, the FAMILY_PATH folder and any folder holding a family.json', () => {
    const files = ['icon.svg', 'family/minh.png', 'family-x9/fam/lan.jpg', 'stuff/old/family.json', 'stuff/old/a.png', 'family.json']
    expect(familyFoldersIn(files, 'family-x9/fam/')).toEqual(['./', 'family-x9/fam/', 'family/', 'stuff/old/'])
  })

  it('reads Windows separators and ignores look-alike names', () => {
    expect(familyFoldersIn(['family\\minh.png'], 'family/')).toEqual(['family/'])
    expect(familyFoldersIn(['families/a.png', 'my-family.json', 'familyx.png', 'icon-512.png'], 'family/')).toEqual([])
  })
})
