import { describe, expect, it } from 'vitest'
import {
  defaultProfile,
  cloneProfile,
  freshDefaults,
  isValidProfile,
  generateProfileId,
} from '../src/state/midiMapDefaults'
import { ALL_DEST_IDS } from '../src/state/midiMapTypes'

describe('defaultProfile', () => {
  it('returns a profile with every destination present', () => {
    const p = defaultProfile()
    for (const id of ALL_DEST_IDS) {
      expect(p.mappings[id]).toBeDefined()
      expect(p.mappings[id].destId).toBe(id)
    }
  })

  it('defaults sustain to CC 64 enabled', () => {
    const p = defaultProfile()
    expect(p.mappings.sustain.source).toEqual({ kind: 'cc', cc: 64 })
    expect(p.mappings.sustain.enabled).toBe(true)
  })

  it('defaults expression to CC 11 enabled', () => {
    const p = defaultProfile()
    expect(p.mappings.expression.source).toEqual({ kind: 'cc', cc: 11 })
    expect(p.mappings.expression.enabled).toBe(true)
  })

  it('defaults modTarget to CC 1 with fxChorusDepth target', () => {
    const p = defaultProfile()
    expect(p.mappings.modTarget.source).toEqual({ kind: 'cc', cc: 1 })
    expect(p.mappings.modTarget.enabled).toBe(true)
    expect(p.targets.modTargetParam).toBe('fxChorusDepth')
  })

  it('defaults atTarget to aftertouch with fxReverbMix target', () => {
    const p = defaultProfile()
    expect(p.mappings.atTarget.source).toEqual({ kind: 'aftertouch' })
    expect(p.mappings.atTarget.enabled).toBe(true)
    expect(p.targets.atTargetParam).toBe('fxReverbMix')
  })

  it('defaults FX-send rows to source none, disabled', () => {
    const p = defaultProfile()
    expect(p.mappings.fxReverbMix.source).toEqual({ kind: 'none' })
    expect(p.mappings.fxReverbMix.enabled).toBe(false)
    expect(p.mappings.fxDelayMix.enabled).toBe(false)
    expect(p.mappings.fxChorusDepth.enabled).toBe(false)
    expect(p.mappings.fxDistortionAmount.enabled).toBe(false)
  })

  it('defaults bendRangeSemitones to 2', () => {
    expect(defaultProfile().bendRangeSemitones).toBe(2)
  })

  it('uses "Defaults" as the name', () => {
    expect(defaultProfile().name).toBe('Defaults')
  })
})

describe('cloneProfile', () => {
  it('produces a deep copy — mutations to mappings do not leak', () => {
    const a = defaultProfile()
    const b = cloneProfile(a)
    b.mappings.sustain.enabled = false
    expect(a.mappings.sustain.enabled).toBe(true)
  })

  it('preserves id and name', () => {
    const a = defaultProfile()
    a.id = 'abc'
    a.name = 'Test'
    const b = cloneProfile(a)
    expect(b.id).toBe('abc')
    expect(b.name).toBe('Test')
  })

  it('produces a deep copy — mutations to targets do not leak', () => {
    const a = defaultProfile()
    const b = cloneProfile(a)
    b.targets.modTargetParam = 'masterVolume'
    expect(a.targets.modTargetParam).toBe('fxChorusDepth')
  })
})

describe('freshDefaults', () => {
  it('returns empty profiles + null active id + a working profile', () => {
    const f = freshDefaults()
    expect(f.profiles).toEqual([])
    expect(f.activeProfileId).toBe(null)
    expect(f.workingProfile).toBeDefined()
    expect(f.workingProfile.name).toBe('Defaults')
  })
})

describe('isValidProfile', () => {
  it('accepts a default profile', () => {
    expect(isValidProfile(defaultProfile())).toBe(true)
  })

  it('rejects null', () => {
    expect(isValidProfile(null)).toBe(false)
  })

  it('rejects missing id', () => {
    const p = defaultProfile() as unknown as Record<string, unknown>
    delete p.id
    expect(isValidProfile(p)).toBe(false)
  })

  it('rejects missing mappings.sustain', () => {
    const p = defaultProfile() as unknown as { mappings: Record<string, unknown> }
    delete p.mappings.sustain
    expect(isValidProfile(p)).toBe(false)
  })

  it('rejects arrays where objects are expected', () => {
    const p = defaultProfile() as unknown as { mappings: unknown }
    p.mappings = []
    expect(isValidProfile(p)).toBe(false)
  })

  it('rejects mapping rows missing the enabled field', () => {
    const p = defaultProfile()
    delete (p.mappings.sustain as Partial<typeof p.mappings.sustain>).enabled
    expect(isValidProfile(p)).toBe(false)
  })

  it('rejects when targets is an array', () => {
    const p = defaultProfile() as unknown as { targets: unknown }
    p.targets = []
    expect(isValidProfile(p)).toBe(false)
  })
})

describe('generateProfileId', () => {
  it('returns unique ids on consecutive calls', () => {
    const ids = new Set<string>()
    for (let i = 0; i < 50; i++) ids.add(generateProfileId())
    expect(ids.size).toBe(50)
  })

  it('starts with the midimap prefix', () => {
    expect(generateProfileId()).toMatch(/^midimap-/)
  })
})
