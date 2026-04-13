import { useEffect } from 'react'
import { parseMidi } from './midiParse'
import { MidiRouter, type EngineControls } from './MidiRouter'
import { midiRouterRef } from './midiRouterRef'
import { useStore } from '../state/useStore'

export function useWebMidi(engine: EngineControls): void {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('requestMIDIAccess' in navigator)) {
      return
    }

    const router = new MidiRouter(engine)
    midiRouterRef.current = router

    // Seed the router with the current working profile, then subscribe to changes.
    router.setMap(useStore.getState().midiMapWorking)
    const unsubStore = useStore.subscribe((state, prev) => {
      if (state.midiMapWorking !== prev.midiMapWorking) {
        router.setMap(state.midiMapWorking)
      }
    })

    let cancelled = false
    let access: MIDIAccess | null = null
    const inputs: MIDIInput[] = []

    const handle = (msg: MIDIMessageEvent) => {
      const data = msg.data
      if (!data) return
      useStore.getState().flashMidiActivity()
      const event = parseMidi(data)
      if (event) router.handle(event)
    }

    const attach = () => {
      if (!access) return
      for (const input of inputs) input.removeEventListener('midimessage', handle as EventListener)
      inputs.length = 0
      access.inputs.forEach((input) => {
        input.addEventListener('midimessage', handle as EventListener)
        inputs.push(input)
      })
      useStore.getState().setMidiConnected(inputs.length > 0)
    }

    navigator
      .requestMIDIAccess({ sysex: false })
      .then((a) => {
        if (cancelled) return
        access = a
        attach()
        a.onstatechange = attach
      })
      .catch(() => {
        useStore.getState().setMidiConnected(false)
      })

    return () => {
      cancelled = true
      unsubStore()
      midiRouterRef.current = null
      for (const input of inputs) input.removeEventListener('midimessage', handle as EventListener)
      if (access) access.onstatechange = null
    }
  }, [engine])
}
