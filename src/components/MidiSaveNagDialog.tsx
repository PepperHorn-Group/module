interface MidiSaveNagDialogProps {
  open: boolean
  onSave: () => void
  onDiscard: () => void
  onCancel: () => void
}

export function MidiSaveNagDialog({ open, onSave, onDiscard, onCancel }: MidiSaveNagDialogProps) {
  if (!open) return null
  return (
    <div
      className="midi-save-nag fade-in fixed inset-0 z-[60] flex items-center justify-center bg-text/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div
        className="midi-save-nag-card pop-in flex w-[min(360px,calc(100vw-2rem))] flex-col gap-4 rounded-2xl bg-bg p-5 shadow-2xl"
        style={{ border: '1px solid var(--color-rack-edge)' }}
      >
        <div className="nag-header font-display text-base font-semibold text-text">
          Unsaved MIDI changes
        </div>
        <div className="nag-body font-mono text-[10px] uppercase tracking-wider text-text/60">
          your edits to the working profile will be lost
        </div>
        <div className="nag-actions flex items-center justify-end gap-2">
          <button
            type="button"
            className="cell-hit rounded-md px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-text/70"
            style={{ background: '#FFFFFF', border: '1px solid var(--color-rack-edge)' }}
            onClick={onCancel}
          >
            cancel
          </button>
          <button
            type="button"
            className="cell-hit rounded-md px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-stop"
            style={{ background: '#FFFFFF', border: '1px solid var(--color-rack-edge)' }}
            onClick={onDiscard}
          >
            discard
          </button>
          <button
            type="button"
            className="cell-hit rounded-md px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-bg"
            style={{
              background: 'linear-gradient(180deg, var(--color-coral) 0%, #E55A5A 100%)',
              boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.2), 0 0 10px rgba(255,107,107,0.3)',
            }}
            onClick={onSave}
          >
            save changes
          </button>
        </div>
      </div>
    </div>
  )
}
