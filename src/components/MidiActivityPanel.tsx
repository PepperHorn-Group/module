import { useEffect, useRef, useState } from 'react'
import { MidiActivityBuffer, type ActivityRow } from '../input/MidiActivityBuffer'
import { midiRouterRef } from '../input/midiRouterRef'

export function MidiActivityPanel() {
  const bufferRef = useRef<MidiActivityBuffer | null>(null)
  const [rows, setRows] = useState<ActivityRow[]>([])

  useEffect(() => {
    const buffer = new MidiActivityBuffer()
    bufferRef.current = buffer
    const router = midiRouterRef.current
    const unsubRouter = router?.addObserver((event) => buffer.ingest(event))

    let raf = 0
    const tick = () => {
      const snap = buffer.snapshot()
      setRows(snap)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      unsubRouter?.()
      bufferRef.current = null
    }
  }, [])

  return (
    <div
      className="midi-activity-panel rounded-md p-3 lcd-glow"
      style={{
        background: 'var(--color-lcd-bg)',
        border: '1px solid #1A2240',
        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)',
      }}
    >
      <div
        className="activity-label font-mono text-[9px] uppercase tracking-widest mb-2"
        style={{ color: 'var(--color-lcd-dim)' }}
      >
        incoming midi
      </div>
      {rows.length === 0 && (
        <div
          className="activity-empty font-mono text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--color-lcd-dim)' }}
        >
          — no activity —
        </div>
      )}
      {rows.map((row) => (
        <div
          key={row.source}
          className="activity-row grid items-center gap-2 mb-1"
          style={{
            gridTemplateColumns: '90px 1fr 50px',
            color: 'var(--color-lcd-text)',
          }}
        >
          <span className="activity-source font-mono text-[10px] uppercase tracking-wider">
            {row.label}
          </span>
          <div
            className="activity-bar h-1.5 rounded-full overflow-hidden"
            style={{ background: 'var(--color-lcd-dim)' }}
          >
            <div
              className="activity-bar-fill h-full"
              style={{
                width: `${row.peakPct}%`,
                background: 'var(--color-lcd-text)',
                boxShadow: '0 0 6px var(--color-lcd-text)',
                transition: 'width 60ms linear',
              }}
            />
          </div>
          <span className="activity-value font-mono text-[10px] tabular-nums text-right">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  )
}
