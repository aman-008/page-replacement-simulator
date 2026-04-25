import { useEffect, useMemo, useState } from 'react'
import '../App.css'
import type { AlgorithmId, SimulationResult } from '../sim/types'
import { parseReferenceString } from '../sim/parse'
import { simulate } from '../sim/algorithms'
import { useAuth } from '../auth/AuthContext'

export default function Simulator() {
  const auth = useAuth()
  const [frameCount, setFrameCount] = useState<number>(3)
  const [referenceRaw, setReferenceRaw] = useState<string>('7 0 1 2 0 3 0 4 2 3 0 3 2')
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<AlgorithmId>('fifo')
  const [stepIndex, setStepIndex] = useState<number>(0)
  const [playing, setPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState<number>(650)
  const [showTimeline, setShowTimeline] = useState(true)
  const [showBelady, setShowBelady] = useState(false)

  const reference = useMemo(() => parseReferenceString(referenceRaw), [referenceRaw])

  const results = useMemo(() => {
    const fc = Math.max(1, Math.min(10, Math.trunc(frameCount || 1)))
    const fifo = simulate('fifo', reference, fc)
    const lru = simulate('lru', reference, fc)
    const optimal = simulate('optimal', reference, fc)
    const clock = simulate('clock', reference, fc)
    return { fc, fifo, lru, optimal, clock }
  }, [reference, frameCount])

  const active: SimulationResult = results[selectedAlgorithm]
  const maxStep = Math.max(0, active.steps.length - 1)
  const clampedStep = Math.min(maxStep, Math.max(0, stepIndex))
  const step = active.steps[clampedStep]

  const prevStep = clampedStep > 0 ? active.steps[clampedStep - 1] : null
  const changedFrameIndex = prevStep == null ? -1 : step.frames.findIndex((v, idx) => v !== prevStep.frames[idx])

  const comparison = useMemo(
    () => [
      { id: 'fifo' as const, label: 'FIFO', r: results.fifo },
      { id: 'clock' as const, label: 'Clock', r: results.clock },
      { id: 'lru' as const, label: 'LRU', r: results.lru },
      { id: 'optimal' as const, label: 'Optimal', r: results.optimal },
    ],
    [results.fifo, results.clock, results.lru, results.optimal],
  )

  const bestFaults = Math.min(...comparison.map((c) => c.r.metrics.faults))

  const fifoSweep = useMemo(() => {
    const points = Array.from({ length: 10 }, (_, idx) => {
      const frames = idx + 1
      const r = simulate('fifo', reference, frames)
      return { frames, faults: r.metrics.faults }
    })
    const anomalies = points
      .map((p, idx) => {
        if (idx === 0) return null
        const prev = points[idx - 1]
        return p.faults > prev.faults ? { from: prev.frames, to: p.frames, prevFaults: prev.faults, faults: p.faults } : null
      })
      .filter(Boolean) as Array<{ from: number; to: number; prevFaults: number; faults: number }>
    return { points, anomalies }
  }, [reference])

  useEffect(() => {
    if (!playing) return
    if (active.steps.length === 0) return
    if (clampedStep >= maxStep) return
    const t = window.setTimeout(() => {
      setStepIndex((s) => Math.min(maxStep, s + 1))
    }, Math.max(120, speedMs))
    return () => window.clearTimeout(t)
  }, [playing, speedMs, clampedStep, maxStep, active.steps.length])

  useEffect(() => {
    if (clampedStep >= maxStep) setPlaying(false)
  }, [clampedStep, maxStep])

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Page Replacement Simulator</h1>
          <p className="subtitle">Compare FIFO, LRU, and Optimal with step-by-step visualization and metrics.</p>
        </div>
        <div className="userBox">
          <span className="chip mono">{auth.user?.email}</span>
          <button type="button" onClick={auth.logout}>
            Log out
          </button>
        </div>
      </header>

      <section className="panel">
        <div className="controls">
          <div className="field">
            <label htmlFor="frames">Frames</label>
            <input
              id="frames"
              type="number"
              min={1}
              max={10}
              value={frameCount}
              onChange={(e) => {
                setFrameCount(Number(e.target.value))
                setStepIndex(0)
              }}
            />
            <div className="hint">1–10</div>
          </div>

          <div className="field grow">
            <label htmlFor="ref">Reference string</label>
            <textarea
              id="ref"
              value={referenceRaw}
              onChange={(e) => {
                setReferenceRaw(e.target.value)
                setStepIndex(0)
              }}
              rows={2}
              spellCheck={false}
              placeholder="e.g. 7 0 1 2 0 3 0 4 2 3 0 3 2"
            />
            <div className="hint">
              Parsed as numbers; separators allowed: spaces, commas, pipes, newlines.
              <button
                type="button"
                className="linkBtn"
                onClick={() => {
                  setReferenceRaw('7 0 1 2 0 3 0 4 2 3 0 3 2')
                  setFrameCount(3)
                  setStepIndex(0)
                }}
              >
                Load sample
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="algo">Algorithm</label>
            <select
              id="algo"
              value={selectedAlgorithm}
              onChange={(e) => {
                setSelectedAlgorithm(e.target.value as AlgorithmId)
                setStepIndex(0)
              }}
            >
              <option value="fifo">FIFO</option>
              <option value="clock">Clock (Second-Chance)</option>
              <option value="lru">LRU</option>
              <option value="optimal">Optimal</option>
            </select>
            <div className="hint">Visualization below</div>
          </div>
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <div className="cardHead">
            <h2>Step-by-step</h2>
            <div className="stepMeta">
              <span className="chip">
                Requests: <strong>{reference.length}</strong>
              </span>
              <span className="chip">
                Frames: <strong>{results.fc}</strong>
              </span>
            </div>
          </div>

          <div className="stepControls">
            <button type="button" disabled={clampedStep <= 0} onClick={() => setStepIndex((s) => Math.max(0, s - 1))}>
              Prev
            </button>
            <input
              type="range"
              min={0}
              max={maxStep}
              value={clampedStep}
              onChange={(e) => setStepIndex(Number(e.target.value))}
              disabled={active.steps.length === 0}
            />
            <button
              type="button"
              disabled={clampedStep >= maxStep}
              onClick={() => setStepIndex((s) => Math.min(maxStep, s + 1))}
            >
              Next
            </button>
          </div>

          {step ? (
            <div className="stepBody">
              <div className="miniControls">
                <button
                  type="button"
                  onClick={() => {
                    if (clampedStep >= maxStep) {
                      setStepIndex(0)
                      setPlaying(true)
                      return
                    }
                    setPlaying((p) => !p)
                  }}
                  disabled={active.steps.length === 0}
                >
                  {playing ? 'Pause' : clampedStep >= maxStep ? 'Replay' : 'Play'}
                </button>
                <label className="miniLabel">
                  Speed
                  <select value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))}>
                    <option value={1000}>1×</option>
                    <option value={650}>1.5×</option>
                    <option value={450}>2×</option>
                    <option value={300}>3×</option>
                  </select>
                </label>
                <label className="miniLabel">
                  Timeline
                  <input type="checkbox" checked={showTimeline} onChange={(e) => setShowTimeline(e.target.checked)} />
                </label>
              </div>

              <div className="stepSummary">
                <div className="kv">
                  <div className="k">Request</div>
                  <div className="v mono">{step.request}</div>
                </div>
                <div className="kv">
                  <div className="k">Result</div>
                  <div className={`v ${step.hit ? 'ok' : 'bad'}`}>{step.hit ? 'Hit' : 'Fault'}</div>
                </div>
                <div className="kv">
                  <div className="k">Evicted</div>
                  <div className="v mono">{step.evicted ?? '—'}</div>
                </div>
                <div className="kv">
                  <div className="k">Inserted</div>
                  <div className="v mono">{step.inserted ?? '—'}</div>
                </div>
                <div className="kv">
                  <div className="k">Index</div>
                  <div className="v mono">
                    {step.i + 1}/{active.steps.length}
                  </div>
                </div>
              </div>

              {step.note ? (
                <div className="note">
                  <strong>Why?</strong> {step.note}
                </div>
              ) : null}

              <div className="framesGrid" role="table" aria-label="Frame contents">
                <div className="framesHead" role="rowgroup">
                  <div className="cell head" role="columnheader">
                    Frame
                  </div>
                  <div className="cell head" role="columnheader">
                    Page
                  </div>
                </div>
                <div role="rowgroup">
                  {step.frames.map((p, idx) => (
                    <div className="row" role="row" key={idx}>
                      <div className="cell" role="cell">
                        {idx + 1}
                      </div>
                      <div className={`cell mono ${idx === changedFrameIndex ? 'changed' : ''}`} role="cell">
                        {p ?? '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {showTimeline ? (
                <div className="timelineWrap">
                  <div className="timelineTitle">
                    <h3 className="h3">Timeline</h3>
                    <div className="hint">Scroll horizontally; click a column to jump to that step.</div>
                  </div>
                  <div className="timeline" role="table" aria-label="Timeline view">
                    <div className="tRow tHead" role="row">
                      <div className="tCell tSticky" role="columnheader">
                        Frame \ Step
                      </div>
                      {active.steps.map((s) => (
                        <button
                          key={s.i}
                          type="button"
                          className={`tCell tHeadCell ${s.i === clampedStep ? 'tNow' : ''} ${s.hit ? 'tHit' : 'tFault'}`}
                          onClick={() => setStepIndex(s.i)}
                          title={`Step ${s.i + 1}: request ${s.request} (${s.hit ? 'hit' : 'fault'})`}
                        >
                          <span className="mono">{s.request}</span>
                        </button>
                      ))}
                    </div>
                    {Array.from({ length: results.fc }, (_, frameIdx) => (
                      <div className="tRow" role="row" key={frameIdx}>
                        <div className="tCell tSticky" role="cell">
                          Frame {frameIdx + 1}
                        </div>
                        {active.steps.map((s) => {
                          const prev = s.i > 0 ? active.steps[s.i - 1].frames[frameIdx] : null
                          const cur = s.frames[frameIdx]
                          const changed = cur !== prev
                          const now = s.i === clampedStep
                          return (
                            <div
                              key={s.i}
                              className={`tCell ${now ? 'tNow' : ''} ${changed ? 'tChanged' : ''}`}
                              role="cell"
                            >
                              <span className="mono">{cur ?? '—'}</span>
                            </div>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="empty">Enter a reference string to begin.</div>
          )}
        </div>

        <div className="card">
          <div className="cardHead">
            <h2>Metrics</h2>
            <div className="stepMeta">
              <span className="chip">
                Algorithm: <strong>{selectedAlgorithm.toUpperCase()}</strong>
              </span>
            </div>
          </div>

          <div className="metrics">
            <div className="metric">
              <div className="k">Page faults</div>
              <div className="v mono">{active.metrics.faults}</div>
            </div>
            <div className="metric">
              <div className="k">Hits</div>
              <div className="v mono">{active.metrics.hits}</div>
            </div>
            <div className="metric">
              <div className="k">Hit rate</div>
              <div className="v mono">{(active.metrics.hitRate * 100).toFixed(1)}%</div>
            </div>
            <div className="metric">
              <div className="k">Fault rate</div>
              <div className="v mono">{(active.metrics.faultRate * 100).toFixed(1)}%</div>
            </div>
          </div>

          <div className="divider" />

          <h3 className="h3">Compare algorithms</h3>
          <div className="compare">
            {comparison.map((c) => {
              const faults = c.r.metrics.faults
              const barPct = active.metrics.requests === 0 ? 0 : (faults / active.metrics.requests) * 100
              const isBest = faults === bestFaults
              return (
                <div className={`compareRow ${isBest ? 'best' : ''}`} key={c.id}>
                  <div className="name">
                    {c.label} {isBest ? <span className="badge">lowest faults</span> : null}
                  </div>
                  <div className="nums mono">
                    {faults} faults · {(c.r.metrics.hitRate * 100).toFixed(1)}% hit
                  </div>
                  <div className="barWrap" aria-hidden="true">
                    <div className="bar" style={{ width: `${barPct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="divider" />
          <h3 className="h3">Belady’s anomaly (FIFO sweep)</h3>
          <div className="beladySummary">
            <div className="hint">
              Anomaly points: <strong>{fifoSweep.anomalies.length}</strong>
              {fifoSweep.anomalies.length > 0
                ? ` (e.g. ${fifoSweep.anomalies[0].from}→${fifoSweep.anomalies[0].to} frames: ${fifoSweep.anomalies[0].prevFaults}→${fifoSweep.anomalies[0].faults} faults)`
                : ' (none for this reference string)'}
            </div>
            <button type="button" className="smallBtn" onClick={() => setShowBelady((v) => !v)}>
              {showBelady ? 'Hide sweep' : 'Show sweep'}
            </button>
          </div>

          {showBelady ? (
            <>
              <div className="hint">
                Faults can increase when frames increase (FIFO). Using your current reference string, we sweep frames 1–10.
              </div>
              <div className="sweep">
                {fifoSweep.points.map((p, idx) => {
                  const maxFaults = Math.max(1, ...fifoSweep.points.map((x) => x.faults))
                  const w = (p.faults / maxFaults) * 100
                  const up = idx > 0 && p.faults > fifoSweep.points[idx - 1].faults
                  return (
                    <div className={`sweepRow ${up ? 'up' : ''}`} key={p.frames}>
                      <div className="mono">{p.frames} frames</div>
                      <div className="sweepBarWrap" aria-hidden="true">
                        <div className="sweepBar" style={{ width: `${w}%` }} />
                      </div>
                      <div className="mono">{p.faults} faults</div>
                    </div>
                  )
                })}
              </div>
            </>
          ) : null}
        </div>
      </section>

      <footer className="footer">
        <p>
          Tip: try different frame counts and see how FIFO can show Belady’s anomaly, while Optimal gives the theoretical
          minimum faults.
        </p>
      </footer>
    </div>
  )
}

