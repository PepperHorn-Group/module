import type { EffectId } from '../audio/effects'
import type { MidiProfile } from '../state/midiMapTypes'
import type { ParsedMidi } from './midiParse'

export interface EngineControls {
  noteOn:       (midi: number, vel: number) => void
  noteOff:      (midi: number) => void
  setSustain:   (held: boolean) => void
  setMasterMix: (volume: number, expression: number) => void
  setMasterPan: (p: number) => void
  setFxParam:   (effectId: EffectId, paramId: string, value: number) => void
}

export class MidiRouter {
  constructor(private engine: EngineControls) {}

  setMap(_profile: MidiProfile): void {
    // Stored and consumed in Task 7 when dispatch logic lands.
  }

  handle(event: ParsedMidi): void {
    if (event.kind === 'noteOn') {
      this.engine.noteOn(event.midi, event.vel)
      return
    }
    if (event.kind === 'noteOff') {
      this.engine.noteOff(event.midi)
      return
    }
    // CC / pitch bend / aftertouch — implemented in later tasks.
  }
}
