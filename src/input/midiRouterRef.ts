import type { MidiRouter } from './MidiRouter'

interface MidiRouterRef {
  current: MidiRouter | null
}

export const midiRouterRef: MidiRouterRef = { current: null }
