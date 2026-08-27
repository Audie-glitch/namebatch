import { sampleState } from './sample'
import { emptyState, type AppState, type Rule } from './types'

export const STORAGE_KEY = 'namebatch-v1'

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function asRule(value: unknown): Rule | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Rule>
  if (!isString(row.id) || !isString(row.find) || !isString(row.replace)) return null
  if (row.find.length === 0) return null
  return {
    id: row.id,
    find: row.find,
    replace: row.replace,
    regex: row.regex === true,
    on: row.on !== false,
    createdAt: isNumber(row.createdAt) ? row.createdAt : Date.now(),
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return sampleState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    if (!parsed || typeof parsed !== 'object') return sampleState()
    const files = isString(parsed.files) ? parsed.files : ''
    const rules = Array.isArray(parsed.rules)
      ? parsed.rules.map(asRule).filter((row): row is Rule => row !== null)
      : []
    return { files, rules }
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      files: state.files,
      rules: state.rules,
    }),
  )
}
