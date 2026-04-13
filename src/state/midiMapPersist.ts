import {
  cloneProfile,
  freshDefaults,
  isValidProfile,
} from './midiMapDefaults'
import type { MidiProfile, PersistedMidiMap } from './midiMapTypes'

export const MIDI_MAP_KEY = 'module:midi-map:v1'

interface LoadResult {
  profiles: MidiProfile[]
  activeProfileId: string | null
  workingProfile: MidiProfile
}

interface PersistInput {
  profiles: MidiProfile[]
  activeProfileId: string | null
}

export function loadMidiMap(): LoadResult {
  try {
    const raw = localStorage.getItem(MIDI_MAP_KEY)
    if (!raw) return freshDefaults()
    const parsed = JSON.parse(raw) as PersistedMidiMap
    if (parsed.schemaVersion !== 1) return freshDefaults()
    const profiles = (parsed.profiles ?? []).filter(isValidProfile)
    const active = profiles.find((p) => p.id === parsed.activeProfileId) ?? null
    const workingProfile = active ? cloneProfile(active) : freshDefaults().workingProfile
    return {
      profiles,
      activeProfileId: active?.id ?? null,
      workingProfile,
    }
  } catch {
    return freshDefaults()
  }
}

export function persistMidiMap(state: PersistInput): void {
  try {
    const payload: PersistedMidiMap = {
      schemaVersion: 1,
      profiles: state.profiles,
      activeProfileId: state.activeProfileId,
    }
    localStorage.setItem(MIDI_MAP_KEY, JSON.stringify(payload))
  } catch {
    // noop — quota errors fail silently, same as existing slices
  }
}
