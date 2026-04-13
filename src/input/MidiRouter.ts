import type { EffectId } from '../audio/effects'
import type { MidiMapping, MidiProfile } from '../state/midiMapTypes'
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

export class MidiRouter {
  private workingMap: MidiProfile | null = null
  private lookupTable: Map<string, MidiMapping[]> = new Map()
  private sustainHeld = false
  private deferredNoteOffs = new Set<number>()
  private currentVolume = 1
  private currentExpression = 1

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
    if (!matches) return
    for (const m of matches) {
      if (!m.enabled) continue
      this.dispatch(m, event)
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

  /** Convert raw event value to a normalized 0..1 (or -1..+1 for pan). */
  private normalize(m: MidiMapping, event: ParsedMidi): number {
    let raw01 = 0
    if (event.kind === 'cc' || event.kind === 'aftertouch') {
      raw01 = event.value / 127
    } else if (event.kind === 'pitchBend') {
      // -8192..+8191 → 0..1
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
        const v = this.normalize(m, event)
        this.currentVolume = v
        this.engine.setMasterMix(this.currentVolume, this.currentExpression)
        return
      }
      case 'expression': {
        const v = this.normalize(m, event)
        this.currentExpression = v
        this.engine.setMasterMix(this.currentVolume, this.currentExpression)
        return
      }
      case 'pan': {
        if (event.kind !== 'cc') return
        // Map 0..127 → -1..+1, with centre at 64 → 0.008 (good enough)
        const p = (event.value - 63.5) / 63.5
        const clamped = Math.max(-1, Math.min(1, p))
        this.engine.setMasterPan(clamped)
        return
      }
      // modTarget / atTarget / fx* — added in next task
    }
  }
}
