export type ParsedMidi =
  | { kind: 'noteOn';     midi: number; vel: number; channel: number }
  | { kind: 'noteOff';    midi: number;               channel: number }
  | { kind: 'cc';         cc: number;   value: number; channel: number }
  | { kind: 'pitchBend';  value: number;              channel: number }
  | { kind: 'aftertouch'; value: number;              channel: number }

export function parseMidi(data: Uint8Array): ParsedMidi | null {
  if (data.length < 1) return null
  const status = data[0] & 0xf0
  const channel = data[0] & 0x0f

  switch (status) {
    case 0x90: { // note on
      if (data.length < 3) return null
      const midi = data[1]
      const vel = data[2]
      if (vel === 0) return { kind: 'noteOff', midi, channel }
      return { kind: 'noteOn', midi, vel, channel }
    }
    case 0x80: { // note off
      if (data.length < 3) return null
      return { kind: 'noteOff', midi: data[1], channel }
    }
    case 0xb0: { // control change
      if (data.length < 3) return null
      return { kind: 'cc', cc: data[1], value: data[2], channel }
    }
    case 0xe0: { // pitch bend
      if (data.length < 3) return null
      // Two 7-bit halves: LSB first, then MSB. Centre is 0x2000.
      const raw = (data[2] << 7) | data[1]
      return { kind: 'pitchBend', value: raw - 0x2000, channel }
    }
    case 0xd0: { // channel aftertouch
      if (data.length < 2) return null
      return { kind: 'aftertouch', value: data[1], channel }
    }
    default:
      // sysex (0xf0), clock (0xf8), poly pressure (0xa0), program change (0xc0), etc.
      return null
  }
}

export function sourceKey(event: ParsedMidi): string | null {
  switch (event.kind) {
    case 'cc':         return `cc:${event.cc}`
    case 'pitchBend':  return 'pitchBend'
    case 'aftertouch': return 'aftertouch'
    case 'noteOn':
    case 'noteOff':
      return null
  }
}
