import {
  ALL_DEST_IDS,
  type MidiDestId,
  type MidiMapping,
  type MidiProfile,
  type MidiSource,
} from './midiMapTypes'

export function generateProfileId(): string {
  return `midimap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

interface DefaultEntry {
  source: MidiSource
  enabled: boolean
}

const DEFAULT_ENTRIES: Record<MidiDestId, DefaultEntry> = {
  sustain:            { source: { kind: 'cc', cc: 64 },  enabled: true  },
  volume:             { source: { kind: 'cc', cc: 7 },   enabled: true  },
  expression:         { source: { kind: 'cc', cc: 11 },  enabled: true  },
  pan:                { source: { kind: 'cc', cc: 10 },  enabled: true  },
  modTarget:          { source: { kind: 'cc', cc: 1 },   enabled: true  },
  atTarget:           { source: { kind: 'aftertouch' },  enabled: true  },
  fxReverbMix:        { source: { kind: 'none' },        enabled: false },
  fxDelayMix:         { source: { kind: 'none' },        enabled: false },
  fxChorusDepth:      { source: { kind: 'none' },        enabled: false },
  fxDistortionAmount: { source: { kind: 'none' },        enabled: false },
}

export function defaultProfile(): MidiProfile {
  const mappings = {} as Record<MidiDestId, MidiMapping>
  for (const id of ALL_DEST_IDS) {
    const entry = DEFAULT_ENTRIES[id]
    mappings[id] = {
      destId: id,
      source: { ...entry.source } as MidiSource,
      enabled: entry.enabled,
    }
  }
  return {
    id: generateProfileId(),
    name: 'Defaults',
    mappings,
    bendRangeSemitones: 2,
    targets: {
      modTargetParam: 'fxChorusDepth',
      atTargetParam: 'fxReverbMix',
    },
    createdAt: Date.now(),
  }
}

export function cloneProfile(p: MidiProfile): MidiProfile {
  const mappings = {} as Record<MidiDestId, MidiMapping>
  for (const id of ALL_DEST_IDS) {
    const m = p.mappings[id]
    mappings[id] = {
      destId: m.destId,
      source: { ...m.source } as MidiSource,
      enabled: m.enabled,
      invert: m.invert,
      min: m.min,
      max: m.max,
    }
  }
  return {
    id: p.id,
    name: p.name,
    mappings,
    bendRangeSemitones: p.bendRangeSemitones,
    targets: { ...p.targets },
    createdAt: p.createdAt,
  }
}

export function freshDefaults(): {
  profiles: MidiProfile[]
  activeProfileId: string | null
  workingProfile: MidiProfile
} {
  return {
    profiles: [],
    activeProfileId: null,
    workingProfile: defaultProfile(),
  }
}

export function isValidProfile(value: unknown): value is MidiProfile {
  if (value === null || typeof value !== 'object') return false
  if (Array.isArray(value)) return false
  const p = value as Record<string, unknown>
  if (typeof p.id !== 'string') return false
  if (typeof p.name !== 'string') return false
  if (typeof p.bendRangeSemitones !== 'number') return false
  if (typeof p.createdAt !== 'number') return false
  if (!p.mappings || typeof p.mappings !== 'object' || Array.isArray(p.mappings)) return false
  if (!p.targets || typeof p.targets !== 'object' || Array.isArray(p.targets)) return false
  const mappings = p.mappings as Record<string, unknown>
  for (const id of ALL_DEST_IDS) {
    const m = mappings[id]
    if (!m || typeof m !== 'object' || Array.isArray(m)) return false
    const mObj = m as Record<string, unknown>
    if (typeof mObj.destId !== 'string') return false
    if (typeof mObj.enabled !== 'boolean') return false
    if (!mObj.source || typeof mObj.source !== 'object' || Array.isArray(mObj.source)) return false
  }
  const targets = p.targets as Record<string, unknown>
  if (typeof targets.modTargetParam !== 'string') return false
  if (typeof targets.atTargetParam !== 'string') return false
  return true
}
