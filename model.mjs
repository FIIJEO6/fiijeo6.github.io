export const storageKey = 'linjian.notes.v1'
export const backupFormat = 'linjian-notes'

export function newNote(title = '', body = '') {
  return { id: crypto.randomUUID(), title, body, updated: Date.now() }
}

export function displayTitle(note) {
  return note.title.trim() || '未命名笔记'
}

export function markdownFilename(note) {
  const title = displayTitle(note).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/[. ]+$/, '')
  const name = title || '笔记'
  return (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) ? '笔记 ' + name : name) + '.md'
}

function isNote(note) {
  return !!note && typeof note.id === 'string' && note.id.length > 0
    && typeof note.title === 'string' && typeof note.body === 'string'
    && Number.isFinite(note.updated) && Math.abs(note.updated) <= 8.64e15
}

export function readLibrary(serialized) {
  const value = JSON.parse(serialized)
  if (!value || value.format !== backupFormat || value.version !== 1
      || !Array.isArray(value.notes) || !value.notes.every(isNote)
      || new Set(value.notes.map(note => note.id)).size !== value.notes.length) {
    throw new Error('备份格式无法识别')
  }
  return {
    active: typeof value.active === 'string' ? value.active : null,
    notes: value.notes.map(({ id, title, body, updated }) => ({ id, title, body, updated })),
  }
}

export function serializeLibrary(library) {
  return JSON.stringify({ format: backupFormat, version: 1, ...library }, null, 2)
}

export function mergeNotes(notes, incoming) {
  const result = [...notes]
  const ids = new Set(notes.map(note => note.id))
  const titles = new Map()
  for (const note of result) {
    const title = displayTitle(note)
    if (!titles.has(title)) titles.set(title, new Set())
    titles.get(title).add(note.body)
  }
  const added = []
  for (const note of incoming) {
    const base = displayTitle(note)
    if (titles.get(base)?.has(note.body)) continue
    let title = base
    let suffix = 2
    while (titles.has(title) && !titles.get(title).has(note.body)) title = base + ' (' + suffix++ + ')'
    if (titles.get(title)?.has(note.body)) continue
    const copy = { ...note, title, id: ids.has(note.id) ? crypto.randomUUID() : note.id }
    ids.add(copy.id)
    titles.set(title, new Set([copy.body]))
    result.push(copy)
    added.push(copy)
  }
  return { notes: result, added }
}

export function starterLibrary() {
  const intro = newNote('欢迎来到林间', [
    '# 欢迎来到林间',
    '',
    '这是你的 Markdown 笔记空间。直接在左边写下想法，右边会同步显示排版后的内容。',
    '',
    '## 试着写一段',
    '',
    '- 用 **粗体** 标出重点',
    '- 用列表整理思路',
    '- 输入 `[[写作清单]]` 链接到另一篇笔记',
    '',
    '> 好想法值得及时记下来。',
    '',
    '用「导入文件」打开已有的 Markdown，用右上角的「导出」下载当前笔记或备份整个笔记库。',
  ].join('\n'))
  const list = newNote('写作清单', '## 本周\n\n- [ ] 写下一个新的想法\n- [ ] 整理一篇旧笔记\n\n[[欢迎来到林间]]')
  list.updated -= 86400000
  return { active: intro.id, notes: [intro, list] }
}
