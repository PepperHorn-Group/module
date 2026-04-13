import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/useStore'
import { ALL_DEST_IDS, type MidiDestId, type MidiSource } from '../state/midiMapTypes'
import { MidiActivityPanel } from './MidiActivityPanel'
import { MidiMappingRow } from './MidiMappingRow'
import { MidiSaveNagDialog } from './MidiSaveNagDialog'
import { midiRouterRef } from '../input/midiRouterRef'
import { sourceKey, type ParsedMidi } from '../input/midiParse'

interface MidiSettingsOverlayProps {
  open: boolean
  onClose: () => void
}

const LEARN_MS = 1500

export function MidiSettingsOverlay({ open, onClose }: MidiSettingsOverlayProps) {
  const profiles = useStore((s) => s.midiMapProfiles)
  const activeId = useStore((s) => s.midiMapActiveId)
  const working = useStore((s) => s.midiMapWorking)
  const dirty = useStore((s) => s.midiMapDirty)

  const setMapping = useStore((s) => s.setMidiMapping)
  const setTargetBinding = useStore((s) => s.setMidiTargetBinding)
  const saveProfile = useStore((s) => s.saveMidiProfile)
  const saveProfileAs = useStore((s) => s.saveMidiProfileAs)
  const loadProfile = useStore((s) => s.loadMidiProfile)
  const resetMidiToDefaults = useStore((s) => s.resetMidiToDefaults)
  const discardChanges = useStore((s) => s.discardMidiChanges)

  const [nagOpen, setNagOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<null | (() => void)>(null)
  const [learning, setLearning] = useState<MidiDestId | null>(null)
  const [learnErrorFor, setLearnErrorFor] = useState<MidiDestId | null>(null)
  const learnCleanupRef = useRef<(() => void) | null>(null)

  const requestClose = () => {
    if (dirty) {
      setPendingAction(() => () => onClose())
      setNagOpen(true)
    } else {
      onClose()
    }
  }

  const requestLoadProfile = (id: string) => {
    const exec = () => loadProfile(id)
    if (dirty) {
      setPendingAction(() => exec)
      setNagOpen(true)
    } else {
      exec()
    }
  }

  // Escape closes (with nag if dirty)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // beforeunload nag while dirty
  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  // Cancel any pending learn capture if the overlay unmounts mid-learn
  useEffect(() => {
    return () => {
      learnCleanupRef.current?.()
      learnCleanupRef.current = null
    }
  }, [])

  const onNagSave = () => {
    saveProfile()
    setNagOpen(false)
    pendingAction?.()
    setPendingAction(null)
  }
  const onNagDiscard = () => {
    discardChanges()
    setNagOpen(false)
    pendingAction?.()
    setPendingAction(null)
  }
  const onNagCancel = () => {
    setNagOpen(false)
    setPendingAction(null)
  }

  const onSaveAs = () => {
    const name = window.prompt('Profile name', 'My MIDI profile')
    if (name == null) return
    saveProfileAs(name)
  }

  const onSave = () => {
    if (!activeId) {
      onSaveAs()
    } else {
      saveProfile()
    }
  }

  const onReset = () => {
    resetMidiToDefaults()
  }

  const startLearn = (destId: MidiDestId) => {
    // If already learning this row, cancel it.
    if (learning === destId) {
      learnCleanupRef.current?.()
      learnCleanupRef.current = null
      setLearning(null)
      return
    }
    // If learning a DIFFERENT row, cancel the previous one first.
    if (learning !== null) {
      learnCleanupRef.current?.()
      learnCleanupRef.current = null
    }

    const router = midiRouterRef.current
    if (!router) return
    setLearning(destId)
    setLearnErrorFor(null)

    const tally = new Map<string, { count: number; range: number; sample: ParsedMidi }>()
    const baselines = new Map<string, number>()
    const unsub = router.addObserver((event) => {
      const key = sourceKey(event)
      if (!key) return
      const v = 'value' in event ? event.value : 0
      if (!baselines.has(key)) baselines.set(key, v)
      const range = Math.abs(v - (baselines.get(key) ?? 0))
      const entry = tally.get(key) ?? { count: 0, range: 0, sample: event }
      entry.count += 1
      entry.range = Math.max(entry.range, range)
      entry.sample = event
      tally.set(key, entry)
    })

    const timer = window.setTimeout(() => {
      learnCleanupRef.current = null
      unsub()
      let bestKey: string | null = null
      let bestScore = 0
      for (const [key, entry] of tally.entries()) {
        const score = entry.count * (entry.range + 1)
        if (score > bestScore) {
          bestScore = score
          bestKey = key
        }
      }
      if (bestKey) {
        const entry = tally.get(bestKey)!
        let newSource: MidiSource
        if (entry.sample.kind === 'cc') {
          newSource = { kind: 'cc', cc: entry.sample.cc }
        } else if (entry.sample.kind === 'pitchBend') {
          newSource = { kind: 'pitchBend' }
        } else if (entry.sample.kind === 'aftertouch') {
          newSource = { kind: 'aftertouch' }
        } else {
          newSource = { kind: 'none' }   // unreachable — note events filtered above
        }
        setMapping(destId, { source: newSource, enabled: true })
      } else {
        setLearnErrorFor(destId)
        window.setTimeout(() => setLearnErrorFor(null), 1500)
      }
      setLearning(null)
    }, LEARN_MS)

    // Store cleanup so cancel-via-second-click works
    learnCleanupRef.current = () => {
      window.clearTimeout(timer)
      unsub()
    }
  }

  if (!open) return null

  const profileName = activeId
    ? (profiles.find((p) => p.id === activeId)?.name ?? 'Defaults')
    : 'Defaults'

  return (
    <>
      <div
        className="midi-overlay fade-in fixed inset-0 z-[55] flex items-center justify-center bg-text/50 p-4 backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === e.currentTarget) requestClose()
        }}
      >
        <div
          className="midi-overlay-card pop-in flex w-[min(560px,calc(100vw-2rem))] max-h-[calc(100vh-4rem)] flex-col gap-4 rounded-2xl bg-bg p-5 shadow-2xl"
          style={{ border: '1px solid var(--color-rack-edge)' }}
        >
          <div className="midi-overlay-header flex items-baseline justify-between">
            <div className="font-display text-base font-semibold text-text">MIDI Mappings</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-text/50">
              {profileName}{dirty ? ' (draft)' : ''}
            </div>
          </div>

          <div
            className="midi-profile-row flex items-center gap-2 rounded-md p-3"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F6F9 100%)',
              border: '1px solid var(--color-rack-edge)',
            }}
          >
            <div className="profile-label font-mono text-[9px] uppercase tracking-widest text-text/40">
              profile
            </div>
            <select
              className="profile-select font-display text-sm rounded-md px-2 py-1"
              style={{ background: '#FFFFFF', border: '1px solid var(--color-rack-edge)' }}
              value={activeId ?? ''}
              onChange={(e) => {
                if (e.target.value === '') {
                  // No-op — defaults can't be selected this way
                  return
                }
                requestLoadProfile(e.target.value)
              }}
            >
              <option value="">Defaults</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="profile-spacer flex-1" />
            <button
              type="button"
              className="profile-save cell-hit rounded-md px-3 py-1 font-mono text-[10px] uppercase tracking-wider"
              style={
                dirty
                  ? {
                      background: 'linear-gradient(180deg, var(--color-coral) 0%, #E55A5A 100%)',
                      color: 'var(--color-bg)',
                      boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.2), 0 0 10px rgba(255,107,107,0.3)',
                    }
                  : {
                      background: '#FFFFFF',
                      border: '1px solid var(--color-rack-edge)',
                      color: 'rgba(26, 26, 46, 0.45)',
                    }
              }
              onClick={onSave}
              disabled={!dirty}
            >
              save
            </button>
            <button
              type="button"
              className="profile-save-as cell-hit rounded-md px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-text/70"
              style={{ background: '#FFFFFF', border: '1px solid var(--color-rack-edge)' }}
              onClick={onSaveAs}
            >
              save as…
            </button>
            <button
              type="button"
              className="profile-reset cell-hit rounded-md px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-text/70"
              style={{ background: '#FFFFFF', border: '1px solid var(--color-rack-edge)' }}
              onClick={onReset}
            >
              reset
            </button>
          </div>

          <MidiActivityPanel />

          <div
            className="midi-mappings flex flex-col gap-1 rounded-md p-3 overflow-y-auto scroll-clean"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F6F9 100%)',
              border: '1px solid var(--color-rack-edge)',
            }}
          >
            <div className="mappings-label font-mono text-[9px] uppercase tracking-widest text-text/40 mb-1">
              destinations
            </div>
            {ALL_DEST_IDS.map((destId) => (
              <MidiMappingRow
                key={destId}
                destId={destId}
                mapping={working.mappings[destId]}
                modTarget={working.targets.modTargetParam}
                atTarget={working.targets.atTargetParam}
                learning={learning === destId}
                learnError={learnErrorFor === destId}
                onMappingChange={(patch) => setMapping(destId, patch)}
                onTargetChange={(target) => setTargetBinding(destId === 'modTarget' ? 'mod' : 'at', target)}
                onLearnClick={() => startLearn(destId)}
              />
            ))}
          </div>
        </div>
      </div>
      <MidiSaveNagDialog
        open={nagOpen}
        onSave={onNagSave}
        onDiscard={onNagDiscard}
        onCancel={onNagCancel}
      />
    </>
  )
}
