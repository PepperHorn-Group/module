import type { EffectId } from '../audio/effects'
import type {
  MidiMapping,
  MidiProfile,
  ModulatableTarget,
} from '../state/midiMapTypes'
import { ALL_DEST_IDS } from '../state/midiMapTypes'
import { type ParsedMidi, sourceKey } from './midiParse'

export interface EngineControls {
  noteOn:       (midi: number, vel: number) => void
  noteOff:      (midi: number) => void
  setSustain:   (held: boolean) => void
  setMasterMix: (volume: number, expression: number) => void
  setMasterPan: (p: number) => void
  setFxParam:   (effectId: EffectId, paramId: string, value: number) => void
}

interface FxRoute { effectId: EffectId; paramId: string }

const FX_ROUTES: Record<
  'fxReverbMix' | 'fxDelayMix' | 'fxChorusDepth' | 'fxDistortionAmount',
  FxRoute
> = {
  fxReverbMix:        { effectId: 'reverb',     paramId: 'mix' },
  fxDelayMix:         { effectId: 'delay',      paramId: 'mix' },
  fxChorusDepth:      { effectId: 'chorus',     paramId: 'depth' },
  fxDistortionAmount: { effectId: 'distortion', paramId: 'mix' },
}

function modTargetRoute(target: ModulatableTarget): FxRoute | 'masterVolume' {
  switch (target) {
    case 'masterVolume':       return 'masterVolume'
    case 'fxReverbMix':        return FX_ROUTES.fxReverbMix
    case 'fxDelayMix':         return FX_ROUTES.fxDelayMix
    case 'fxChorusDepth':      return FX_ROUTES.fxChorusDepth
    case 'fxDistortionAmount': return FX_ROUTES.fxDistortionAmount
  }
}

export class MidiRouter {
  private workingMap: MidiProfile | null = null
  private lookupTable: Map<string, MidiMapping[]> = new Map()
  private sustainHeld = false
  private deferredNoteOffs = new Set<number>()
  private currentVolume = 1
  private currentExpression = 1
  private observers = new Set<(e: ParsedMidi) => void>()

  constructor(private engine: EngineControls) {}

  setMap(profile: MidiProfile): void {
    this.workingMap = profile
    this.rebuildLookup()
  }

  handle(event: ParsedMidi): void {
    if (event.kind === 'noteOn') {
      this.engine.noteOn(event.midi, event.vel)
      return
    }
    if (event.kind === 'noteOff') {
      if (this.sustainHeld) {
        this.deferredNoteOffs.add(event.midi)
      } else {
        this.engine.noteOff(event.midi)
      }
      return
    }
    const key = sourceKey(event)
    if (!key) return
    const matches = this.lookupTable.get(key)
    if (matches) {
      for (const m of matches) {
        if (!m.enabled) continue
        this.dispatch(m, event)
      }
    }
    this.notify(event)
  }

  addObserver(fn: (e: ParsedMidi) => void): () => void {
    this.observers.add(fn)
    return () => {
      this.observers.delete(fn)
    }
  }

  private notify(event: ParsedMidi): void {
    if (event.kind === 'noteOn' || event.kind === 'noteOff') return
    for (const fn of this.observers) {
      try {
        fn(event)
      } catch {
        // noop
      }
    }
  }

  private rebuildLookup(): void {
    this.lookupTable.clear()
    if (!this.workingMap) return
    for (const id of ALL_DEST_IDS) {
      const m = this.workingMap.mappings[id]
      if (m.source.kind === 'none') continue
      const key = m.source.kind === 'cc'
        ? `cc:${m.source.cc}`
        : m.source.kind === 'pitchBend'
          ? 'pitchBend'
          : 'aftertouch'
      const list = this.lookupTable.get(key) ?? []
      list.push(m)
      this.lookupTable.set(key, list)
    }
  }

  private normalize(m: MidiMapping, event: ParsedMidi): number {
    let raw01 = 0
    if (event.kind === 'cc' || event.kind === 'aftertouch') {
      raw01 = event.value / 127
    } else if (event.kind === 'pitchBend') {
      raw01 = (event.value + 8192) / 16383
    }
    if (m.invert) raw01 = 1 - raw01
    const min = m.min ?? 0
    const max = m.max ?? 1
    return min + raw01 * (max - min)
  }

  private dispatch(m: MidiMapping, event: ParsedMidi): void {
    switch (m.destId) {
      case 'sustain': {
        if (event.kind !== 'cc') return
        const held = event.value >= 64
        if (held !== this.sustainHeld) {
          this.sustainHeld = held
          this.engine.setSustain(held)
          if (!held) {
            for (const midi of this.deferredNoteOffs) this.engine.noteOff(midi)
            this.deferredNoteOffs.clear()
          }
        }
        return
      }
      case 'volume': {
        this.currentVolume = this.normalize(m, event)
        this.engine.setMasterMix(this.currentVolume, this.currentExpression)
        return
      }
      case 'expression': {
        this.currentExpression = this.normalize(m, event)
        this.engine.setMasterMix(this.currentVolume, this.currentExpression)
        return
      }
      case 'pan': {
        if (event.kind !== 'cc') return
        const p = (event.value - 63.5) / 63.5
        this.engine.setMasterPan(Math.max(-1, Math.min(1, p)))
        return
      }
      case 'modTarget':
      case 'atTarget': {
        if (!this.workingMap) return
        const target = m.destId === 'modTarget'
          ? this.workingMap.targets.modTargetParam
          : this.workingMap.targets.atTargetParam
        const route = modTargetRoute(target)
        const v = this.normalize(m, event)
        if (route === 'masterVolume') {
          this.currentVolume = v
          this.engine.setMasterMix(this.currentVolume, this.currentExpression)
        } else {
          this.engine.setFxParam(route.effectId, route.paramId, v)
        }
        return
      }
      case 'fxReverbMix':
      case 'fxDelayMix':
      case 'fxChorusDepth':
      case 'fxDistortionAmount': {
        const route = FX_ROUTES[m.destId]
        const v = this.normalize(m, event)
        this.engine.setFxParam(route.effectId, route.paramId, v)
        return
      }
    }
  }
}
