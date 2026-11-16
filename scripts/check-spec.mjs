import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const specs = [
  ['outbreak-map', 'requirements.md'],
  ['report-source-links', 'bugfix.md'],
  ['halloween-workspace', 'requirements.md'],
  ['ugrde', 'requirements.md'],
  ['production-deployment', 'requirements.md'],
]

for (const [folder, criteriaFile] of specs) {
  const spec = new URL(`../.kiro/specs/${folder}/`, import.meta.url)
  const read = name => readFileSync(new URL(name, spec), 'utf8')
  const criteria = new Set()
  for (const line of read(criteriaFile).split('\n')) {
    const id = line.split(' ')[0]
    const parts = id.split('.')
    if (parts.length === 3 && parts[2] === '' && parts.slice(0, 2).every(part => Number(part) > 0)) {
      const criterion = parts.slice(0, 2).join('.')
      assert(!criteria.has(criterion), `Duplicate requirement ${criterion}`)
      criteria.add(criterion)
    }
  }
  assert(criteria.size, 'No numbered acceptance criteria')

  const [plan, dependencyGraph] = read('tasks.md').split('## Task Dependency Graph')
  assert(dependencyGraph, 'Missing task dependency graph')
  const block = dependencyGraph.split('```json')[1]?.split('```')[0]
  assert(block, 'Missing dependency graph JSON')
  const { waves } = JSON.parse(block)
  assert(Array.isArray(waves) && waves.length, 'Missing task waves')

  const positions = new Map()
  for (const [index, wave] of waves.entries()) {
    assert(wave.id === index && Array.isArray(wave.tasks) && wave.tasks.length, `Invalid wave ${index}`)
    for (const task of wave.tasks) {
      assert(!positions.has(task), `Task ${task} appears in multiple waves`)
      positions.set(task, index)
    }
  }

  const seen = new Set()
  const covered = new Set()
  let task
  for (const line of plan.split('\n')) {
    if (line.startsWith('- [')) {
      task = line.split(']')[1]?.trim().split('.').at(0)?.split(' ').at(-1)
      assert(task && positions.has(task), `Task ${task} is missing from the graph`)
      assert(!seen.has(task), `Duplicate task ${task}`)
      seen.add(task)
    }
    const field = line.trim()
    if (field.startsWith('- _Requirements: ')) {
      for (const reference of field.slice('- _Requirements: '.length, -1).split(',')) {
        const id = reference.trim()
        assert(criteria.has(id), `Task ${task} references unknown requirement ${id}`)
        covered.add(id)
      }
    }
    if (field.startsWith('- _Dependencies: ')) {
      for (const reference of field.slice('- _Dependencies: '.length, -1).split(',')) {
        const id = reference.trim()
        assert(positions.has(id) && positions.get(id) < positions.get(task), `Task ${task} must follow dependency ${id}`)
      }
    }
  }
  for (const task of positions.keys()) assert(seen.has(task), `Graph references unknown task ${task}`)
  for (const id of criteria) assert(covered.has(id), `No task covers requirement ${id}`)
  console.log(`Verified ${folder}`, { requirements: criteria.size, tasks: seen.size })
}
