import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loadMidiMap, persistMidiMap, MIDI_MAP_KEY } from '../src/state/midiMapPersist'
import { defaultProfile } from '../src/state/midiMapDefaults'

// Minimal localStorage shim for the node test environment
class MemoryStorage {
  private store = new Map<string, string>()
  getItem(k: string) { return this.store.get(k) ?? null }
  setItem(k: string, v: string) { this.store.set(k, v) }
  removeItem(k: string) { this.store.delete(k) }
  clear() { this.store.clear() }
}

beforeEach(() => {
  ;(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage()
})

afterEach(() => {
  ;(globalThis as unknown as { localStorage: MemoryStorage | undefined }).localStorage = undefined
})

describe('loadMidiMap', () => {
  it('returns fresh defaults when localStorage is empty', () => {
    const result = loadMidiMap()
    expect(result.profiles).toEqual([])
    expect(result.activeProfileId).toBeNull()
    expect(result.workingProfile.name).toBe('Defaults')
  })

  it('hydrates a persisted profile and selects it as working', () => {
    const profile = defaultProfile()
    profile.name = 'EWI USB'
    localStorage.setItem(MIDI_MAP_KEY, JSON.stringify({
      schemaVersion: 1,
      profiles: [profile],
      activeProfileId: profile.id,
    }))
    const result = loadMidiMap()
    expect(result.profiles.length).toBe(1)
    expect(result.activeProfileId).toBe(profile.id)
    expect(result.workingProfile.name).toBe('EWI USB')
  })

  it('returns fresh defaults on unknown schemaVersion', () => {
    localStorage.setItem(MIDI_MAP_KEY, JSON.stringify({
      schemaVersion: 99,
      profiles: [defaultProfile()],
      activeProfileId: null,
    }))
    const result = loadMidiMap()
    expect(result.profiles).toEqual([])
  })

  it('returns fresh defaults on corrupt JSON', () => {
    localStorage.setItem(MIDI_MAP_KEY, '{ not json')
    const result = loadMidiMap()
    expect(result.profiles).toEqual([])
  })

  it('drops invalid profiles from the persisted list', () => {
    localStorage.setItem(MIDI_MAP_KEY, JSON.stringify({
      schemaVersion: 1,
      profiles: [defaultProfile(), { id: 'broken' }],   // second is invalid
      activeProfileId: null,
    }))
    const result = loadMidiMap()
    expect(result.profiles.length).toBe(1)
  })

  it('falls back to defaults if active id no longer matches a profile', () => {
    localStorage.setItem(MIDI_MAP_KEY, JSON.stringify({
      schemaVersion: 1,
      profiles: [defaultProfile()],
      activeProfileId: 'does-not-exist',
    }))
    const result = loadMidiMap()
    expect(result.activeProfileId).toBeNull()
    expect(result.workingProfile.name).toBe('Defaults')
  })
})

describe('persistMidiMap', () => {
  it('writes a payload that loads back identically', () => {
    const profile = defaultProfile()
    profile.name = 'Test'
    persistMidiMap({ profiles: [profile], activeProfileId: profile.id })
    const result = loadMidiMap()
    expect(result.profiles.length).toBe(1)
    expect(result.profiles[0].name).toBe('Test')
    expect(result.activeProfileId).toBe(profile.id)
  })
})
