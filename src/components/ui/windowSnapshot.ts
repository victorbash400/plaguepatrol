function trimTable(source: HTMLTableElement, copy: HTMLTableElement, panel: DOMRectReadOnly) {
  if (source.rows.length < 18 || !source.tHead?.rows[0] || !copy.tHead?.rows[0]) return
  let top = panel.top
  let bottom = panel.bottom
  for (let parent = source.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && getComputedStyle(parent).overflowY === 'auto') {
      const clip = parent.getBoundingClientRect()
      top = Math.max(top, clip.top)
      bottom = Math.min(bottom, clip.bottom)
      break
    }
  }
  const widths = Array.from(source.tHead.rows[0].cells, cell => cell.getBoundingClientRect().width)
  const width = source.getBoundingClientRect().width
  if (!width || !widths.every(Boolean)) return

  let trimmed = false
  Array.from(source.tBodies).forEach((body, index) => {
    const rows = Array.from(body.rows, row => row.getBoundingClientRect())
    const first = rows.findIndex(row => row.bottom >= top - 12)
    const beyond = rows.findIndex(row => row.top > bottom + 12)
    const last = beyond < 0 ? rows.length - 1 : beyond - 1
    if (first < 0 || last < first || (first === 0 && last === rows.length - 1)) return
    const target = copy.tBodies[index]
    const originals = Array.from(target.rows)
    for (let row = 0; row < originals.length; row++) {
      if (row < first || row > last) originals[row].remove()
      else originals[row].style.height = rows[row].height + 'px'
    }
    function spacer(height: number, leading: boolean) {
      if (height <= 0) return
      const row = document.createElement('tr')
      const cell = row.insertCell()
      cell.colSpan = widths.length
      cell.style.padding = '0'
      cell.style.height = height + 'px'
      if (leading) target.prepend(row)
      else target.append(row)
    }
    spacer(rows[first].top - rows[0].top, true)
    spacer(rows.at(-1)!.bottom - rows[last].bottom, false)
    trimmed = true
  })
  if (trimmed) {
    copy.style.tableLayout = 'fixed'
    copy.style.width = width + 'px'
    Array.from(copy.tHead.rows[0].cells).forEach((cell, index) => { cell.style.width = widths[index] + 'px' })
  }
}

export function snapshotWindow(source: HTMLElement, template: HTMLElement, panel: DOMRectReadOnly) {
  const originals = [source, ...source.querySelectorAll('*')]
  for (const child of source.childNodes) template.append(child.cloneNode(true))
  const copies = [template, ...template.querySelectorAll('*')]
  const scroll: { top: number; left: number }[] = []
  originals.forEach((node, index) => {
    if (!node.scrollTop && !node.scrollLeft) return
    copies[index].setAttribute('data-warp-scroll', String(scroll.length))
    scroll.push({ top: node.scrollTop, left: node.scrollLeft })
  })
  const tables = template.querySelectorAll('table')
  source.querySelectorAll('table').forEach((table, index) => trimTable(table, tables[index], panel))
  template.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
  template.removeAttribute('id')
  return { scroll, nodeCount: template.querySelectorAll('*').length + 1 }
}
