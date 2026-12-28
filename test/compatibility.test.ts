import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { satisfies } = createRequire(import.meta.url)('semver') as { satisfies: (version: string, range: string, options: { includePrerelease: boolean }) => boolean }
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

interface Manifest {
  engines: { dsh: string }
  dsh: { compatibility: { dshReleases: Record<string, string> } }
  peerDependencies: Record<string, string>
  devDependencies: Record<string, string>
}

const root = fileURLToPath(new URL('..', import.meta.url))
const manifest = JSON.parse(readFileSync(`${root}package.json`, 'utf8')) as Manifest
const target = '0.4.0-rc.1'
const supported = '>=0.4.0-rc.1 <0.5.0-0'

describe('DSH compatibility metadata', () => {
  it.each([
    ['0.3.0-rc.1', false], ['0.3.0', false], ['0.4.0-rc.0', false],
    [target, true], ['0.4.0-rc.2', true], ['0.4.0', true],
    ['0.4.1-0', true], ['0.4.1-rc.1', true], ['0.4.1', true], ['0.4.9', true],
    ['0.5.0-0', false], ['0.5.0-alpha.1', false], ['0.5.0', false],
  ])('checks runtime admission for %s', (version, admitted) => {
    expect(satisfies(version as string, manifest.engines.dsh, { includePrerelease: true })).toBe(admitted)
  })
  it('separates the admitted release line from verified releases', () => {
    expect(manifest.engines.dsh).toBe(supported)
    expect(manifest.dsh.compatibility.dshReleases).toEqual({ [target]: 'compatible' })
  })

  it('bounds every DSH peer to the supported release line', () => {
    expect(manifest.peerDependencies['@deepseek-ai/dsh-api-settings-controller']).toBe(supported)
    const dshPeers = Object.entries(manifest.peerDependencies)
      .filter(([name]) => name.startsWith('@deepseek-ai/dsh'))
    expect(dshPeers.length).toBeGreaterThan(10)
    for (const [name, range] of dshPeers) expect(range, name).toBe(supported)
  })

  it.each(['peerDependencies', 'devDependencies'] as const)('checks shared versions in %s', (section) => {
    expect(manifest[section]).toMatchObject({
      '@deepseek-ai/cordis': '~4.3.0',
      '@deepseek-ai/schemastery': '~3.21.0',
      react: '^19.3.1',
      'react-dom': '^19.3.1',
      zod: '4.6.6',
    })
  })

  it('pins devDependencies to the verified release', () => {
    expect(manifest.devDependencies['@deepseek-ai/dsh-api-settings-controller']).toBe(target)
    const dshDev = Object.entries(manifest.devDependencies)
      .filter(([name]) => name.startsWith('@deepseek-ai/dsh'))
    expect(dshDev.length).toBeGreaterThan(10)
    for (const [name, range] of dshDev) expect(range, name).toBe(target)
  })
})
