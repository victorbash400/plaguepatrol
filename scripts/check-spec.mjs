import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const specs = [
  ['outbreak-map', 'requirements.md'],
  ['report-source-links', 'bugfix.md'],
  ['halloween-workspace', 'requirements.md'],
  ['battlefield-upgrade', 'requirements.md'],
  ['workspace-theme', 'requirements.md'],
  ['field-chat-and-missions', 'requirements.md'],
  ['production-deployment', 'requirements.md'],
]

for (const [folder, criteriaFile] of specs) {
  const spec = new URL(`../.kiro/specs/${folder}/`, import.meta.url)
  const read = name => readFileSync(new URL(name, spec), 'utf8')
  const criteria = new Set()
  let requirement
  let inAcceptanceCriteria = false
  for (const line of read(criteriaFile).split('\n')) {
    let criterion = /^([1-9]\d*\.[1-9]\d*)\.?\s/.exec(line)?.[1]
    if (line.startsWith('#')) {
      if (/^#{1,3} /.test(line)) requirement = /^### Requirement ([1-9]\d*):/.exec(line)?.[1]
      inAcceptanceCriteria = line === '#### Acceptance Criteria'
    } else if (!criterion && requirement && inAcceptanceCriteria) {
      const number = /^([1-9]\d*)\.\s/.exec(line)?.[1]
      if (number) criterion = `${requirement}.${number}`
    }
    if (!criterion) continue
    assert(!criteria.has(criterion), `Duplicate requirement ${criterion}`)
    criteria.add(criterion)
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
