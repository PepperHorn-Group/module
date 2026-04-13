import { type ParsedMidi, sourceKey } from './midiParse'

export interface ActivityRow {
  source: string       // 'cc:64' / 'pitchBend' / 'aftertouch'
  label: string        // 'CC 64' / 'Pitch Bend' / 'Aftertouch'
  value: number        // last raw value (signed for pitch bend)
  peakPct: number      // 0..100 — for the bar fill
  lastSeen: number     // timestamp of last ingest
}

interface BufferEntry {
  value: number
  peak: number          // raw absolute peak in source units
  range: number         // for pickWinner: 0..127 or 0..16383
  at: number
}

const STALE_MS = 2000

function labelFor(source: string): string {
  if (source.startsWith('cc:')) return `CC ${source.slice(3)}`
  if (source === 'pitchBend')   return 'Pitch Bend'
  if (source === 'aftertouch')  return 'Aftertouch'
  return source
}

function maxRangeFor(source: string): number {
  if (source === 'pitchBend') return 16383   // -8192..+8191 absolute span
  return 127                                 // CC and aftertouch
}

export class MidiActivityBuffer {
  private state = new Map<string, BufferEntry>()
  private listeners = new Set<() => void>()

  ingest(event: ParsedMidi, now: number = performance.now()): void {
    const key = sourceKey(event)
    if (!key) return
    const value = 'value' in event ? event.value : 0
    const absValue = Math.abs(value)
    const existing = this.state.get(key)
    const peak = existing ? Math.max(absValue, existing.peak) : absValue
    this.state.set(key, { value, peak, range: peak, at: now })
    this.notify()
  }

  snapshot(now: number = performance.now()): ActivityRow[] {
    const rows: ActivityRow[] = []
    for (const [source, entry] of this.state.entries()) {
      if (now - entry.at > STALE_MS) continue
      const max = maxRangeFor(source)
      rows.push({
        source,
        label: labelFor(source),
        value: entry.value,
        peakPct: Math.min(100, (entry.peak / max) * 100),
        lastSeen: entry.at,
      })
    }
    rows.sort((a, b) => a.source.localeCompare(b.source))
    return rows
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private notify(): void {
    for (const fn of this.listeners) {
      try {
        fn()
      } catch {
        // noop — a misbehaving listener shouldn't break ingest
      }
    }
  }
}
