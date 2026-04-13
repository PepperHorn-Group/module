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

describe('MidiRouter — sustain', () => {
  it('defers noteOff while CC 64 ≥ 64', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 64, value: 127, channel: 0 })  // pedal down
    router.handle({ kind: 'noteOff', midi: 60, channel: 0 })
    expect(engine.noteOff).not.toHaveBeenCalled()
    expect(engine.setSustain).toHaveBeenCalledWith(true)
  })

  it('drains deferred noteOffs on pedal release', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 64, value: 127, channel: 0 })
    router.handle({ kind: 'noteOff', midi: 60, channel: 0 })
    router.handle({ kind: 'noteOff', midi: 64, channel: 0 })
    expect(engine.noteOff).not.toHaveBeenCalled()
    router.handle({ kind: 'cc', cc: 64, value: 0, channel: 0 })   // pedal up
    expect(engine.noteOff).toHaveBeenCalledWith(60)
    expect(engine.noteOff).toHaveBeenCalledWith(64)
    expect(engine.setSustain).toHaveBeenLastCalledWith(false)
  })

  it('does not defer notes that play and release while pedal is up', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'noteOff', midi: 60, channel: 0 })
    expect(engine.noteOff).toHaveBeenCalledWith(60)
  })
})

describe('MidiRouter — volume + expression + pan', () => {
  it('forwards volume CC 7 as 0..1 to setMasterMix (with default expression 1)', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 7, value: 127, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(1, 1)
    router.handle({ kind: 'cc', cc: 7, value: 0, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(0, 1)
  })

  it('multiplies expression CC 11 by current volume', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 7, value: 64, channel: 0 })   // ~0.504
    router.handle({ kind: 'cc', cc: 11, value: 64, channel: 0 })  // ~0.504
    const lastCall = engine.setMasterMix.mock.calls.at(-1)
    expect(lastCall?.[0]).toBeCloseTo(64 / 127, 3)
    expect(lastCall?.[1]).toBeCloseTo(64 / 127, 3)
  })

  it('forwards pan CC 10 as -1..+1', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 10, value: 64, channel: 0 })  // centre-ish
    const lastPan = engine.setMasterPan.mock.calls.at(-1)?.[0]
    expect(lastPan).toBeCloseTo(0.008, 2)   // (64 - 63.5) / 63.5 ≈ ~0
    router.handle({ kind: 'cc', cc: 10, value: 127, channel: 0 })
    expect(engine.setMasterPan).toHaveBeenLastCalledWith(1)
    router.handle({ kind: 'cc', cc: 10, value: 0, channel: 0 })
    expect(engine.setMasterPan).toHaveBeenLastCalledWith(-1)
  })

  it('does not dispatch when destination is disabled', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    const profile = defaultProfile()
    profile.mappings.volume.enabled = false
    router.setMap(profile)
    router.handle({ kind: 'cc', cc: 7, value: 100, channel: 0 })
    expect(engine.setMasterMix).not.toHaveBeenCalled()
  })

  it('respects min/max shaping', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    const profile = defaultProfile()
    profile.mappings.volume.min = 0.2
    profile.mappings.volume.max = 0.8
    router.setMap(profile)
    router.handle({ kind: 'cc', cc: 7, value: 0, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(0.2, 1)
    router.handle({ kind: 'cc', cc: 7, value: 127, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(0.8, 1)
  })

  it('respects invert', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    const profile = defaultProfile()
    profile.mappings.volume.invert = true
    router.setMap(profile)
    router.handle({ kind: 'cc', cc: 7, value: 0, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(1, 1)
    router.handle({ kind: 'cc', cc: 7, value: 127, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(0, 1)
  })
})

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

describe('MidiRouter — FX dispatch', () => {
  it('routes a CC mapped directly to fxReverbMix', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    const profile = defaultProfile()
    profile.mappings.fxReverbMix.source = { kind: 'cc', cc: 20 }
    profile.mappings.fxReverbMix.enabled = true
    router.setMap(profile)
    router.handle({ kind: 'cc', cc: 20, value: 127, channel: 0 })
    expect(engine.setFxParam).toHaveBeenCalledWith('reverb', 'mix', 1)
  })

  it('routes mod target (CC 1) to fxChorusDepth by default', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'cc', cc: 1, value: 127, channel: 0 })
    expect(engine.setFxParam).toHaveBeenCalledWith('chorus', 'depth', 1)
  })

  it('routes aftertouch target to fxReverbMix by default', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    router.handle({ kind: 'aftertouch', value: 64, channel: 0 })
    const last = engine.setFxParam.mock.calls.at(-1)
    expect(last?.[0]).toBe('reverb')
    expect(last?.[1]).toBe('mix')
    expect(last?.[2]).toBeCloseTo(64 / 127, 3)
  })

  it('honours masterVolume modulation target', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    const profile = defaultProfile()
    profile.targets.modTargetParam = 'masterVolume'
    router.setMap(profile)
    router.handle({ kind: 'cc', cc: 1, value: 127, channel: 0 })
    expect(engine.setMasterMix).toHaveBeenLastCalledWith(1, 1)
  })
})

describe('MidiRouter — observers', () => {
  it('notifies observers of every parsed event including unmapped CCs', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    const fn = vi.fn()
    router.addObserver(fn)
    router.handle({ kind: 'cc', cc: 99, value: 50, channel: 0 })   // unmapped
    router.handle({ kind: 'pitchBend', value: 100, channel: 0 })
    router.handle({ kind: 'aftertouch', value: 80, channel: 0 })
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('does NOT notify observers of note events', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    const fn = vi.fn()
    router.addObserver(fn)
    router.handle({ kind: 'noteOn', midi: 60, vel: 100, channel: 0 })
    router.handle({ kind: 'noteOff', midi: 60, channel: 0 })
    expect(fn).not.toHaveBeenCalled()
  })

  it('removes observers via the returned unsubscribe', () => {
    const engine = makeMockEngine()
    const router = new MidiRouter(engine)
    router.setMap(defaultProfile())
    const fn = vi.fn()
    const unsub = router.addObserver(fn)
    router.handle({ kind: 'cc', cc: 1, value: 50, channel: 0 })
    expect(fn).toHaveBeenCalledTimes(1)
    unsub()
    router.handle({ kind: 'cc', cc: 1, value: 60, channel: 0 })
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
