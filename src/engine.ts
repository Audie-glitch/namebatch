import { uid, type AppState, type Rule } from './types'

export type Counts = { files: number; changed: number }

export type PreviewRow = { before: string; after: string; changed: boolean }

export function fileList(state: AppState): string[] {
  return state.files
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0)
}

export function applyOne(name: string, rule: Rule): string {
  if (!rule.on || rule.find.length === 0) return name
  if (rule.regex) {
    try {
      return name.replace(new RegExp(rule.find, 'g'), rule.replace)
    } catch {
      return name
    }
  }
  return name.split(rule.find).join(rule.replace)
}

export function applyRules(name: string, rules: Rule[]): string {
  return rules.reduce((next, rule) => applyOne(next, rule), name)
}

export function previewOf(state: AppState): PreviewRow[] {
  return fileList(state).map((before) => {
    const after = applyRules(before, state.rules)
    return { before, after, changed: before !== after }
  })
}

export function countsOf(state: AppState): Counts {
  const rows = previewOf(state)
  return {
    files: rows.length,
    changed: rows.filter((row) => row.changed).length,
  }
}

export function headerTotals(counts: Counts): string {
  const files = counts.files === 1 ? '1 file' : `${counts.files} files`
  const changed = counts.changed === 1 ? '1 changed' : `${counts.changed} changed`
  return `${files} · ${changed}`
}

export function makeRule(find: string, replace: string, regex: boolean): Rule | null {
  if (find.length === 0) return null
  return {
    id: uid(),
    find,
    replace,
    regex,
    on: true,
    createdAt: Date.now(),
  }
}

export function addRule(state: AppState, rule: Rule): AppState {
  return { ...state, rules: [...state.rules, rule] }
}

export function dropRule(state: AppState, id: string): AppState {
  return { ...state, rules: state.rules.filter((rule) => rule.id !== id) }
}

export function toggleRule(state: AppState, id: string): AppState {
  return {
    ...state,
    rules: state.rules.map((rule) => (rule.id === id ? { ...rule, on: !rule.on } : rule)),
  }
}

export function setRuleRegex(state: AppState, id: string, regex: boolean): AppState {
  return {
    ...state,
    rules: state.rules.map((rule) => (rule.id === id ? { ...rule, regex } : rule)),
  }
}

export function applyAfter(state: AppState): AppState {
  const next = previewOf(state)
    .map((row) => row.after)
    .join('\n')
  return { ...state, files: next }
}
