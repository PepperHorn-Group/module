import type { MidiSource } from '../state/midiMapTypes'

interface MidiSourcePickerProps {
  value: MidiSource
  onChange: (source: MidiSource) => void
  disabled?: boolean
}

type SourceKind = 'cc' | 'pitchBend' | 'aftertouch' | 'none'

export function MidiSourcePicker({ value, onChange, disabled }: MidiSourcePickerProps) {
  const kind: SourceKind = value.kind
  const ccNumber = value.kind === 'cc' ? value.cc : 1

  const onKindChange = (next: SourceKind) => {
    if (next === 'cc') onChange({ kind: 'cc', cc: ccNumber })
    else if (next === 'pitchBend') onChange({ kind: 'pitchBend' })
    else if (next === 'aftertouch') onChange({ kind: 'aftertouch' })
    else onChange({ kind: 'none' })
  }

  const onCcNumberChange = (raw: string) => {
    const n = parseInt(raw, 10)
    if (Number.isFinite(n) && n >= 0 && n <= 127) {
      onChange({ kind: 'cc', cc: n })
    }
  }

  return (
    <div className="midi-source-picker flex items-center gap-1">
      <select
        className="source-kind font-mono text-[10px] uppercase tracking-wider rounded-md px-2 py-1"
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--color-rack-edge)',
          color: 'var(--color-text)',
        }}
        value={kind}
        onChange={(e) => onKindChange(e.target.value as SourceKind)}
        disabled={disabled}
      >
        <option value="cc">CC</option>
        <option value="pitchBend">PB</option>
        <option value="aftertouch">AT</option>
        <option value="none">—</option>
      </select>
      {kind === 'cc' && (
        <input
          type="number"
          min={0}
          max={127}
          step={1}
          className="source-cc-number font-mono text-[10px] tabular-nums rounded-md px-2 py-1 w-14 text-center"
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--color-rack-edge)',
            color: 'var(--color-text)',
          }}
          value={ccNumber}
          onChange={(e) => onCcNumberChange(e.target.value)}
          disabled={disabled}
        />
      )}
    </div>
  )
}
