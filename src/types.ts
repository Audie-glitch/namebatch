export type Rule = {
  id: string
  find: string
  replace: string
  regex: boolean
  on: boolean
  createdAt: number
}

export type AppState = {
  files: string
  rules: Rule[]
}

export function uid(): string {
  return crypto.randomUUID()
}

export function emptyState(): AppState {
  return { files: '', rules: [] }
}

export function isNonempty(state: AppState): boolean {
  return state.files.trim().length > 0 || state.rules.length > 0
}
