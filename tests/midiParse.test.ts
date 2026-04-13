import { describe, expect, it } from 'vitest'
import { parseMidi, sourceKey } from '../src/input/midiParse'

const bytes = (...vals: number[]) => new Uint8Array(vals)

describe('parseMidi', () => {
  it('returns null for empty data', () => {
    expect(parseMidi(bytes())).toBeNull()
  })

  it('parses note-on (channel 0)', () => {
    expect(parseMidi(bytes(0x90, 60, 100))).toEqual({
      kind: 'noteOn', midi: 60, vel: 100, channel: 0,
    })
  })

  it('parses note-on on channel 5', () => {
    expect(parseMidi(bytes(0x95, 72, 80))).toEqual({
      kind: 'noteOn', midi: 72, vel: 80, channel: 5,
    })
  })

  it('treats note-on velocity 0 as noteOff', () => {
    expect(parseMidi(bytes(0x90, 60, 0))).toEqual({
      kind: 'noteOff', midi: 60, channel: 0,
    })
  })

  it('parses explicit noteOff (0x80)', () => {
    expect(parseMidi(bytes(0x80, 60, 64))).toEqual({
      kind: 'noteOff', midi: 60, channel: 0,
    })
  })

  it('parses CC message', () => {
    expect(parseMidi(bytes(0xb0, 11, 96))).toEqual({
      kind: 'cc', cc: 11, value: 96, channel: 0,
    })
  })

  it('parses CC on channel 3', () => {
    expect(parseMidi(bytes(0xb3, 64, 127))).toEqual({
      kind: 'cc', cc: 64, value: 127, channel: 3,
    })
  })

  it('parses pitch bend at centre (0x2000)', () => {
    expect(parseMidi(bytes(0xe0, 0x00, 0x40))).toEqual({
      kind: 'pitchBend', value: 0, channel: 0,
    })
  })

  it('parses pitch bend at maximum (0x3fff = +8191)', () => {
    expect(parseMidi(bytes(0xe0, 0x7f, 0x7f))).toEqual({
      kind: 'pitchBend', value: 8191, channel: 0,
    })
  })

  it('parses pitch bend at minimum (0x0000 = -8192)', () => {
    expect(parseMidi(bytes(0xe0, 0x00, 0x00))).toEqual({
      kind: 'pitchBend', value: -8192, channel: 0,
    })
  })

  it('parses channel aftertouch', () => {
    expect(parseMidi(bytes(0xd0, 80))).toEqual({
      kind: 'aftertouch', value: 80, channel: 0,
    })
  })

  it('parses channel aftertouch on channel 9', () => {
    expect(parseMidi(bytes(0xd9, 64))).toEqual({
      kind: 'aftertouch', value: 64, channel: 9,
    })
  })

  it('returns null for sysex (0xf0)', () => {
    expect(parseMidi(bytes(0xf0, 0x00, 0xf7))).toBeNull()
  })

  it('returns null for clock (0xf8)', () => {
    expect(parseMidi(bytes(0xf8))).toBeNull()
  })

  it('returns null for poly aftertouch (0xa0)', () => {
    // Poly pressure is out of v1 scope — treat as unhandled
    expect(parseMidi(bytes(0xa0, 60, 80))).toBeNull()
  })

  it('returns null for malformed CC (only 1 byte)', () => {
    expect(parseMidi(bytes(0xb0))).toBeNull()
  })

  it('returns null for malformed pitch bend (only 2 bytes)', () => {
    expect(parseMidi(bytes(0xe0, 0x00))).toBeNull()
  })
})

describe('sourceKey', () => {
  it('keys CC by number', () => {
    expect(sourceKey({ kind: 'cc', cc: 64, value: 100, channel: 0 })).toBe('cc:64')
  })

  it('keys pitch bend uniformly', () => {
    expect(sourceKey({ kind: 'pitchBend', value: 0, channel: 0 })).toBe('pitchBend')
  })

  it('keys aftertouch uniformly', () => {
    expect(sourceKey({ kind: 'aftertouch', value: 80, channel: 0 })).toBe('aftertouch')
  })

  it('returns null for note events', () => {
    expect(sourceKey({ kind: 'noteOn', midi: 60, vel: 100, channel: 0 })).toBeNull()
    expect(sourceKey({ kind: 'noteOff', midi: 60, channel: 0 })).toBeNull()
  })
})
