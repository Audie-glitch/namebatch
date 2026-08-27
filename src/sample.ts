import type { AppState, Rule } from './types'

function rule(
  id: string,
  find: string,
  replace: string,
  regex: boolean,
  on: boolean,
  createdAt: number,
): Rule {
  return { id, find, replace, regex, on, createdAt }
}

export function sampleState(now = Date.now()): AppState {
  return {
    files: 'IMG_001.JPG\nscan 2.pdf\nnotes final FINAL.txt',
    rules: [
      rule('nb-img', 'IMG_', 'trip-', false, true, now - 30),
      rule('nb-space', ' +', '-', true, true, now - 20),
      rule('nb-final', 'FINAL', '', false, true, now - 10),
    ],
  }
}
