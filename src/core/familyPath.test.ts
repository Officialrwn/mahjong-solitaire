import { describe, expect, it } from 'vitest'
import { familyFolderIfOn, familyFoldersIn } from './familyPath.ts'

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

describe('familyFolderIfOn', () => {
  it('is off (null) unless FAMILY_PATH is set', () => {
    expect(familyFolderIfOn(undefined)).toBeNull()
    expect(familyFolderIfOn('')).toBeNull()
    expect(familyFolderIfOn('  ')).toBeNull()
  })

  it('gives the folder when FAMILY_PATH is set, and still refuses a bad one', () => {
    expect(familyFolderIfOn('family')).toBe('family/')
    expect(familyFolderIfOn('./fam-x9/')).toBe('fam-x9/')
    expect(() => familyFolderIfOn('../up')).toThrow(/FAMILY_PATH/)
  })
})
