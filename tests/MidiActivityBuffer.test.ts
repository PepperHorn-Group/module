import { describe, expect, it, vi } from 'vitest'
import { MidiActivityBuffer } from '../src/input/MidiActivityBuffer'
import type { ParsedMidi } from '../src/input/midiParse'

describe('MidiActivityBuffer', () => {
  it('skips note events', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'noteOn', midi: 60, vel: 100, channel: 0 }, 1000)
    expect(buf.snapshot(1000)).toEqual([])
  })

  it('records a CC event', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'cc', cc: 64, value: 100, channel: 0 }, 1000)
    const snap = buf.snapshot(1000)
    expect(snap.length).toBe(1)
    expect(snap[0].source).toBe('cc:64')
    expect(snap[0].label).toBe('CC 64')
    expect(snap[0].value).toBe(100)
    expect(snap[0].peakPct).toBeGreaterThan(0)
  })

  it('records pitch bend with signed value', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'pitchBend', value: 4096, channel: 0 }, 1000)
    const snap = buf.snapshot(1000)
    expect(snap[0].source).toBe('pitchBend')
    expect(snap[0].label).toBe('Pitch Bend')
    expect(snap[0].value).toBe(4096)
  })

  it('records aftertouch', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'aftertouch', value: 80, channel: 0 }, 1000)
    const snap = buf.snapshot(1000)
    expect(snap[0].source).toBe('aftertouch')
    expect(snap[0].label).toBe('Aftertouch')
  })

  it('drops rows older than 2000ms in snapshot', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'cc', cc: 1, value: 50, channel: 0 }, 1000)
    expect(buf.snapshot(1000).length).toBe(1)
    expect(buf.snapshot(2999).length).toBe(1)
    expect(buf.snapshot(3001).length).toBe(0)
  })

  it('keeps multiple distinct sources', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'cc', cc: 1, value: 50, channel: 0 }, 1000)
    buf.ingest({ kind: 'cc', cc: 2, value: 90, channel: 0 }, 1001)
    buf.ingest({ kind: 'pitchBend', value: 0, channel: 0 }, 1002)
    expect(buf.snapshot(1002).length).toBe(3)
  })

  it('updates value but keeps peak when value drops', () => {
    const buf = new MidiActivityBuffer()
    buf.ingest({ kind: 'cc', cc: 1, value: 100, channel: 0 }, 1000)
    buf.ingest({ kind: 'cc', cc: 1, value: 20, channel: 0 }, 1010)
    const snap = buf.snapshot(1010)
    expect(snap[0].value).toBe(20)
    expect(snap[0].peakPct).toBeGreaterThan(snap[0].value / 127 * 100)
  })

  it('notifies subscribers on ingest', () => {
    const buf = new MidiActivityBuffer()
    const fn = vi.fn()
    const unsub = buf.subscribe(fn)
    buf.ingest({ kind: 'cc', cc: 1, value: 50, channel: 0 }, 1000)
    expect(fn).toHaveBeenCalledTimes(1)
    unsub()
    buf.ingest({ kind: 'cc', cc: 1, value: 60, channel: 0 }, 1001)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('ignores note events for subscriber notifications', () => {
    const buf = new MidiActivityBuffer()
    const fn = vi.fn()
    buf.subscribe(fn)
    buf.ingest({ kind: 'noteOn', midi: 60, vel: 100, channel: 0 }, 1000)
    expect(fn).not.toHaveBeenCalled()
  })
})
