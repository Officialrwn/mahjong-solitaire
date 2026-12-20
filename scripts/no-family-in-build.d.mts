import type { Plugin } from 'vite'

/** Stops the build when public/ holds a family folder (family/, the FAMILY_PATH folder or any with a family.json). */
export function noFamilyInBuild(family: string): Plugin
