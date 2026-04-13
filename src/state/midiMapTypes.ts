export type MidiDestId =
  | 'sustain'
  | 'volume'
  | 'expression'
  | 'pan'
  | 'modTarget'
  | 'atTarget'
  | 'fxReverbMix'
  | 'fxDelayMix'
  | 'fxChorusDepth'
  | 'fxDistortionAmount'

export type MidiSource =
  | { kind: 'cc'; cc: number }
  | { kind: 'pitchBend' }
  | { kind: 'aftertouch' }
  | { kind: 'none' }

export interface MidiMapping {
  destId: MidiDestId
  source: MidiSource
  enabled: boolean
  invert?: boolean
  min?: number
  max?: number
}

export type ModulatableTarget =
  | 'masterVolume'
  | 'fxReverbMix'
  | 'fxDelayMix'
  | 'fxChorusDepth'
  | 'fxDistortionAmount'

export interface TargetBindings {
  modTargetParam: ModulatableTarget
  atTargetParam: ModulatableTarget
}

export interface MidiProfile {
  id: string
  name: string
  mappings: Record<MidiDestId, MidiMapping>
  bendRangeSemitones: number
  targets: TargetBindings
  createdAt: number
}

export interface PersistedMidiMap {
  schemaVersion: 1
  profiles: MidiProfile[]
  activeProfileId: string | null
}

export const ALL_DEST_IDS: readonly MidiDestId[] = [
  'sustain',
  'volume',
  'expression',
  'pan',
  'modTarget',
  'atTarget',
  'fxReverbMix',
  'fxDelayMix',
  'fxChorusDepth',
  'fxDistortionAmount',
] as const

export const ALL_MOD_TARGETS: readonly ModulatableTarget[] = [
  'masterVolume',
  'fxReverbMix',
  'fxDelayMix',
  'fxChorusDepth',
  'fxDistortionAmount',
] as const

export interface DestMeta {
  id: MidiDestId
  label: string
  hasShaping: boolean       // shows min/max/invert sub-row
  hasTarget: boolean        // shows target dropdown sub-row (modTarget/atTarget only)
}

export const DEST_META: Record<MidiDestId, DestMeta> = {
  sustain:            { id: 'sustain',            label: 'Sustain',      hasShaping: false, hasTarget: false },
  volume:             { id: 'volume',             label: 'Volume',       hasShaping: false, hasTarget: false },
  expression:         { id: 'expression',         label: 'Expression',   hasShaping: false, hasTarget: false },
  pan:                { id: 'pan',                label: 'Pan',          hasShaping: false, hasTarget: false },
  modTarget:          { id: 'modTarget',          label: 'Mod target',   hasShaping: true,  hasTarget: true  },
  atTarget:           { id: 'atTarget',           label: 'Aftertouch',   hasShaping: true,  hasTarget: true  },
  fxReverbMix:        { id: 'fxReverbMix',        label: 'FX: Reverb mix',     hasShaping: true, hasTarget: false },
  fxDelayMix:         { id: 'fxDelayMix',         label: 'FX: Delay mix',      hasShaping: true, hasTarget: false },
  fxChorusDepth:      { id: 'fxChorusDepth',      label: 'FX: Chorus depth',   hasShaping: true, hasTarget: false },
  fxDistortionAmount: { id: 'fxDistortionAmount', label: 'FX: Distortion amt', hasShaping: true, hasTarget: false },
}

export const MOD_TARGET_LABELS: Record<ModulatableTarget, string> = {
  masterVolume:       'Master volume',
  fxReverbMix:        'Reverb mix',
  fxDelayMix:         'Delay mix',
  fxChorusDepth:      'Chorus depth',
  fxDistortionAmount: 'Distortion amount',
}
