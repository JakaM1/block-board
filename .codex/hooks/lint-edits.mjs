import { spawnSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const { cwd, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'))
const edits = input?.command?.matchAll(/^\*\*\* (?:Add File|Update File|Move to): (.+)$/gm) ?? []
const paths = new Set()
for (const [, path] of edits) {
  const file = resolve(cwd ?? root, path)
  const projectPath = relative(root, file).split(sep).join('/')
  if (isAbsolute(projectPath) || projectPath.startsWith('../')) continue
  if (statSync(file, { throwIfNoEntry: false })?.isFile()) paths.add(projectPath)
}

const frontend = [...paths].filter((path) => /^frontend\/.+\.(vue|tsx?|jsx?|mjs|cjs)$/.test(path))
const backend = [...paths].filter((path) => /^backend\/(?:app|bootstrap|config|database|routes|tests)\/.+\.php$/.test(path))
const checks = [
  ['ESLint', 'web', ['npm', 'exec', '--no', '--', 'eslint', '--'], frontend, 'frontend/'],
  ['Pint', 'api', ['php', 'vendor/bin/pint', '--test', '--'], backend, 'backend/'],
]

const feedback = []
for (const [name, service, command, files, prefix] of checks) {
  if (!files.length) continue
  const args = ['compose', 'exec', '-T', service, ...command, ...files.map((file) => file.slice(prefix.length))]
  const result = spawnSync('docker', args, { cwd: root, encoding: 'utf8', timeout: 25_000 })
  const details = [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n').trim()
  feedback.push(result.status === 0 ? `${name}: preverjanje je uspelo.` : `${name}: preverjanje ni uspelo.\n${details}`)
}

if (feedback.length) {
  console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: feedback.join('\n') },
  }))
}
