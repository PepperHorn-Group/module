import { useEffect, useState } from 'react'
import { MidiSourcePicker } from './MidiSourcePicker'
import {
  ALL_MOD_TARGETS,
  DEST_META,
  MOD_TARGET_LABELS,
  type MidiDestId,
  type MidiMapping,
  type MidiSource,
  type ModulatableTarget,
} from '../state/midiMapTypes'

interface MidiMappingRowProps {
  destId: MidiDestId
  mapping: MidiMapping
  modTarget?: ModulatableTarget        // for destId === 'modTarget'
  atTarget?: ModulatableTarget         // for destId === 'atTarget'
  learning: boolean
  learnError: boolean
  onMappingChange: (patch: Partial<MidiMapping>) => void
  onTargetChange: (target: ModulatableTarget) => void   // only used for mod/at rows
  onLearnClick: () => void
}

export function MidiMappingRow({
  destId,
  mapping,
  modTarget,
  atTarget,
  learning,
  learnError,
  onMappingChange,
  onTargetChange,
  onLearnClick,
}: MidiMappingRowProps) {
  const meta = DEST_META[destId]
  const currentTarget = destId === 'modTarget' ? modTarget : destId === 'atTarget' ? atTarget : undefined

  return (
    <div className="mapping-row-wrap flex flex-col gap-1 rounded-md px-2 py-1.5 hover:bg-white/60 transition-colors">
      <div className="mapping-row flex items-center gap-2">
        <input
          type="checkbox"
          className="mapping-enable accent-coral"
          checked={mapping.enabled}
          onChange={(e) => onMappingChange({ enabled: e.target.checked })}
        />
        <div className="mapping-label font-display text-sm text-text flex-1">
          {meta.label}
        </div>
        <MidiSourcePicker
          value={mapping.source}
          onChange={(source: MidiSource) => onMappingChange({ source })}
          disabled={learning}
        />
        <button
          type="button"
          className="mapping-learn cell-hit rounded-md px-3 py-1 font-mono text-[10px] uppercase tracking-wider"
          style={
            learning
              ? {
                  background: 'linear-gradient(180deg, var(--color-coral) 0%, #E55A5A 100%)',
                  color: 'var(--color-bg)',
                  border: '1px solid #C44C4C',
                }
              : {
                  background: '#FFFFFF',
                  border: '1px solid var(--color-rack-edge)',
                  color: 'rgba(26, 26, 46, 0.7)',
                }
          }
          onClick={onLearnClick}
        >
          {learning ? '…' : 'learn'}
        </button>
      </div>
      {(meta.hasTarget || meta.hasShaping) && (
        <div className="mapping-sub flex items-center gap-2 pl-6 text-text/60">
          {meta.hasTarget && currentTarget && (
            <>
              <span className="sub-label font-mono text-[9px] uppercase tracking-widest text-text/40">→ target</span>
              <select
                className="target-select font-mono text-[10px] uppercase tracking-wider rounded-md px-2 py-0.5"
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--color-rack-edge)',
                  color: 'var(--color-text)',
                }}
                value={currentTarget}
                onChange={(e) => onTargetChange(e.target.value as ModulatableTarget)}
              >
                {ALL_MOD_TARGETS.map((t) => (
                  <option key={t} value={t}>{MOD_TARGET_LABELS[t]}</option>
                ))}
              </select>
            </>
          )}
          {meta.hasShaping && (
            <>
              <span className="sub-label font-mono text-[9px] uppercase tracking-widest text-text/40">min</span>
              <ShapingNumberInput value={mapping.min ?? 0} onChange={(v) => onMappingChange({ min: v })} />
              <span className="sub-label font-mono text-[9px] uppercase tracking-widest text-text/40">max</span>
              <ShapingNumberInput value={mapping.max ?? 1} onChange={(v) => onMappingChange({ max: v })} />
              <label className="sub-invert flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest text-text/40">
                <input
                  type="checkbox"
                  className="accent-coral"
                  checked={!!mapping.invert}
                  onChange={(e) => onMappingChange({ invert: e.target.checked })}
                />
                inv
              </label>
            </>
          )}
        </div>
      )}
      {learnError && (
        <div className="mapping-learn-error font-mono text-[10px] uppercase tracking-wider text-stop pl-6">
          no activity detected
        </div>
      )}
      {learning && (
        <div className="mapping-learn-hint font-mono text-[10px] text-text/50 pl-6">
          wiggle the controller to assign…
        </div>
      )}
    </div>
  )
}

interface ShapingNumberInputProps {
  value: number
  onChange: (v: number) => void
}

function ShapingNumberInput({ value, onChange }: ShapingNumberInputProps) {
  const [text, setText] = useState(value.toFixed(2))
  useEffect(() => {
    setText(value.toFixed(2))
  }, [value])
  return (
    <input
      type="number"
      min={0}
      max={1}
      step={0.01}
      className="shaping-input font-mono text-[10px] tabular-nums rounded-md px-1 py-0.5 w-12 text-center"
      style={{
        background: '#FFFFFF',
        border: '1px solid var(--color-rack-edge)',
        color: 'var(--color-text)',
      }}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        const n = parseFloat(e.target.value)
        if (Number.isFinite(n)) onChange(Math.max(0, Math.min(1, n)))
      }}
      onBlur={() => setText(value.toFixed(2))}
    />
  )
}
