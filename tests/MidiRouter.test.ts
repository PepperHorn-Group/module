import { describe, expect, it, vi } from 'vitest'
import { MidiRouter, type EngineControls } from '../src/input/MidiRouter'
import { defaultProfile } from '../src/state/midiMapDefaults'

function makeMockEngine(): EngineControls & {
  noteOn: ReturnType<typeof vi.fn>
  noteOff: ReturnType<typeof vi.fn>
  setSustain: ReturnType<typeof vi.fn>
  setMasterMix: ReturnType<typeof vi.fn>
  setMasterPan: ReturnType<typeof vi.fn>
  setFxParam: ReturnType<typeof vi.fn>
} {
  return {
    noteOn:        vi.fn(),
    noteOff:       vi.fn(),
    setSustain:    vi.fn(),
    setMasterMix:  vi.fn(),
    setMasterPan:  vi.fn(),
    setFxParam:    vi.fn(),
  }
}

describe('MidiRouter — note passthrough', () => {
  it('forwards noteOn directly to the engine', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'noteOn', midi: 60, vel: 100, channel: 0 })
    expect(engine.noteOn).toHaveBeenCalledWith(60, 100)
  })

  it('forwards noteOff directly to the engine when sustain is not held', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'noteOff', midi: 60, channel: 0 })
    expect(engine.noteOff).toHaveBeenCalledWith(60)
  })
})
