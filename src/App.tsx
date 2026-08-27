import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addRule,
  applyAfter,
  countsOf,
  dropRule,
  headerTotals,
  makeRule,
  previewOf,
  setRuleRegex,
  toggleRule,
} from './engine'
import { sampleState } from './sample'
import { STORAGE_KEY, loadState, saveState } from './storage'
import { emptyState, isNonempty } from './types'
import './App.css'

type Pending = { kind: 'none' } | { kind: 'clear' } | { kind: 'remove'; id: string }

type Notice = { text: string; tone: 'warn' | 'ok' } | null

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0c1612" />
      <rect x="13.1" y="4.6" width="5.8" height="5.4" rx="1.8" fill="#c9a24e" />
      <rect x="14.2" y="9.4" width="3.6" height="3.2" fill="#8a7038" />
      <rect x="9.2" y="12.2" width="13.6" height="3.4" rx="0.9" fill="#c9a24e" />
      <rect x="7.4" y="16" width="17.2" height="7.6" rx="1.4" fill="#2f9d78" />
      <rect x="8.6" y="17.2" width="14.8" height="5.2" rx="0.8" fill="#0c1612" />
      <path
        d="M11.1 21.4 13.2 17.8 15.3 21.4M11.7 20.4h3"
        stroke="#2f9d78"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16.6 19.6h2.1" stroke="#c9a24e" strokeWidth="1.05" strokeLinecap="round" />
      <path
        d="M17.2 18.4 18.7 19.6 17.2 20.8"
        stroke="#c9a24e"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="6.2" y="25.2" width="19.6" height="2.4" rx="1.1" fill="#1a3a30" />
      <rect x="6.2" y="25.2" width="19.6" height="1.1" rx="0.6" fill="#2f9d78" fillOpacity="0.55" />
    </svg>
  )
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [pending, setPending] = useState<Pending>({ kind: 'none' })
  const [notice, setNotice] = useState<Notice>(null)
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')
  const [regex, setRegex] = useState(false)
  const pendingRef = useRef<Pending>({ kind: 'none' })
  const counts = useMemo(() => countsOf(state), [state])
  const rows = useMemo(() => previewOf(state), [state])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    if (pending.kind === 'none') return
    const timer = window.setTimeout(() => {
      pendingRef.current = { kind: 'none' }
      setPending({ kind: 'none' })
    }, 20000)
    return () => window.clearTimeout(timer)
  }, [pending])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  function flash(text: string, tone: 'warn' | 'ok' = 'warn') {
    setNotice({ text, tone })
  }

  function resetPending() {
    pendingRef.current = { kind: 'none' }
    setPending({ kind: 'none' })
  }

  function loadSample() {
    setState(sampleState())
    setFind('')
    setReplace('')
    setRegex(false)
    resetPending()
    flash('Sample tray loaded. 3 files · at least 1 changed.', 'ok')
  }

  function requestClear() {
    if (!isNonempty(state)) return
    pendingRef.current = { kind: 'clear' }
    setPending({ kind: 'clear' })
    flash('Click Empty tray to clear.')
  }

  function confirmClear(event?: { preventDefault?: () => void; stopPropagation?: () => void }) {
    event?.preventDefault?.()
    event?.stopPropagation?.()
    setState(emptyState())
    setFind('')
    setReplace('')
    setRegex(false)
    pendingRef.current = { kind: 'none' }
    setPending({ kind: 'none' })
    flash('Tray emptied.', 'ok')
  }

  function requestRemove(id: string) {
    if (pendingRef.current.kind === 'remove' && pendingRef.current.id === id) {
      setState((prev) => dropRule(prev, id))
      resetPending()
      return
    }
    pendingRef.current = { kind: 'remove', id }
    setPending({ kind: 'remove', id })
  }

  function submitRule() {
    const rule = makeRule(find, replace, regex)
    if (!rule) {
      flash('Write a find pattern first.')
      return
    }
    setState((prev) => addRule(prev, rule))
    setFind('')
    setReplace('')
    flash(`${rule.regex ? 'Regex' : 'Plain'} rule added.`, 'ok')
  }

  function applyRename() {
    setState((prev) => applyAfter(prev))
    flash('Applied. Tray now holds the after list.', 'ok')
  }

  function copyAfter() {
    const text = rows.map((row) => row.after).join('\n')
    void navigator.clipboard?.writeText(text)
    flash('Copied the after list.', 'ok')
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Mark />
          <div>
            <h1>NameBatch</h1>
            <p className="tag">Rename, then route.</p>
          </div>
        </div>
        <div className="tools">
          <button type="button" className="ghost" data-testid="sample" onClick={loadSample}>
            Sample
          </button>
          <button
            type="button"
            className="ghost danger"
            data-testid="clear"
            disabled={!isNonempty(state)}
            onClick={requestClear}
          >
            Clear
          </button>
        </div>
      </header>

      {pending.kind === 'clear' ? (
        <button
          type="button"
          className="empty-bar"
          data-testid="empty-tray"
          onMouseDown={confirmClear}
          onPointerDown={confirmClear}
          onClick={confirmClear}
        >
          Empty tray
        </button>
      ) : notice ? (
        <div className={`notice ${notice.tone}`}>{notice.text}</div>
      ) : null}

      {pending.kind === 'clear' && notice ? (
        <button
          type="button"
          className={`notice ${notice.tone}`}
          data-testid="empty-tray-hint"
          onMouseDown={confirmClear}
          onPointerDown={confirmClear}
          onClick={confirmClear}
        >
          {notice.text}
        </button>
      ) : null}

      <p className="blurb">
        Paste names, stack ordered find / replace rules, preview old → new, copy the after list.
        Regex or plain. Nothing touches disk. Stays on this machine under {STORAGE_KEY}.
      </p>

      <ul className="counts" aria-label={headerTotals(counts)} data-testid="counts">
        <li className="files">
          <strong data-testid="count-files">{counts.files}</strong>{' '}
          {counts.files === 1 ? 'file' : 'files'}
        </li>
        <li className="changed">
          <strong data-testid="count-changed">{counts.changed}</strong> changed
        </li>
      </ul>

      <section className="composer">
        <p className="kicker">The tray</p>
        <p className="hint tight">One filename per line. Preview updates as you type.</p>
        <textarea
          value={state.files}
          onChange={(event) => setState((prev) => ({ ...prev, files: event.target.value }))}
          rows={5}
          placeholder="IMG_001.JPG"
          data-testid="files"
          spellCheck={false}
        />
        <p className="kicker">Add a rule</p>
        <p className="hint tight">Find, replace, regex or plain. Applied in list order.</p>
        <form
          className="gate-form"
          onSubmit={(event) => {
            event.preventDefault()
            submitRule()
          }}
        >
          <label>
            Find
            <input
              type="text"
              value={find}
              onChange={(event) => setFind(event.target.value)}
              placeholder="IMG_"
              data-testid="find"
              spellCheck={false}
            />
          </label>
          <label>
            Replace
            <input
              type="text"
              value={replace}
              onChange={(event) => setReplace(event.target.value)}
              placeholder="trip-"
              data-testid="replace"
              spellCheck={false}
            />
          </label>
          <div className="mode-row">
            <button
              type="button"
              className={`tiny regex${regex ? ' on' : ''}`}
              data-testid="regex"
              onClick={() => setRegex((prev) => !prev)}
            >
              {regex ? 'Regex on' : 'Plain'}
            </button>
          </div>
          <button type="submit" className="solid wide" data-testid="add" disabled={find.length === 0}>
            Add rule
          </button>
        </form>
      </section>

      <section className="section">
        <div className="section-head">
          <p className="kicker">Rules</p>
          <p className="hint">On / off. Regex or plain. Two-click remove.</p>
        </div>
        {state.rules.length === 0 ? (
          <p className="empty">No rules yet. Load the sample or add one.</p>
        ) : (
          <ul className="list">
            {state.rules.map((rule) => {
              const armed = pending.kind === 'remove' && pending.id === rule.id
              return (
                <li
                  key={rule.id}
                  className={`card${rule.on ? '' : ' off'}`}
                  data-testid={`item-${rule.id}`}
                >
                  <button
                    type="button"
                    className={`tiny${rule.on ? ' on' : ''}`}
                    data-testid={`on-${rule.id}`}
                    onClick={() => setState((prev) => toggleRule(prev, rule.id))}
                  >
                    {rule.on ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    className={`tiny regex${rule.regex ? ' on' : ''}`}
                    data-testid={`regex-${rule.id}`}
                    onClick={() => setState((prev) => setRuleRegex(prev, rule.id, !rule.regex))}
                  >
                    {rule.regex ? 'Regex' : 'Plain'}
                  </button>
                  <code data-testid={`find-${rule.id}`}>{rule.find || '(empty)'}</code>
                  <span className="arrow">→</span>
                  <code data-testid={`replace-${rule.id}`}>{rule.replace || '(drop)'}</code>
                  <div className="row-actions">
                    <button
                      type="button"
                      className={`tiny danger${armed ? ' warn' : ''}`}
                      data-testid={`remove-${rule.id}`}
                      onClick={() => requestRemove(rule.id)}
                    >
                      {armed ? 'Sure?' : 'Remove'}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <p className="kicker">Preview</p>
          <div className="row-actions">
            <button
              type="button"
              className="tiny"
              data-testid="apply"
              onClick={applyRename}
              disabled={rows.length === 0}
            >
              Apply
            </button>
            <button
              type="button"
              className="tiny"
              data-testid="copy"
              onClick={copyAfter}
              disabled={rows.length === 0}
            >
              Copy after
            </button>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="empty">Paste names in the tray.</p>
        ) : (
          <ul className="preview" data-testid="preview">
            {rows.map((row, index) => (
              <li
                key={`${index}-${row.before}`}
                className={row.changed ? 'changed' : ''}
                data-testid={`row-${index}`}
              >
                <code>{row.before}</code>
                <span className="arrow">→</span>
                <code className={row.changed ? 'new' : ''}>{row.after}</code>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="foot">
        Local only. No disk writes, no cloud, no daemon, no AI. Rename, then route. · {STORAGE_KEY}
      </p>
    </div>
  )
}
