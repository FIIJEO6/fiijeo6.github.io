import { backupFormat, displayTitle, markdownFilename, mergeNotes, newNote, readLibrary, serializeLibrary, starterLibrary, storageKey } from './model.mjs'

const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7M8 14h8m-8 3h6"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  trash: '<path d="M3 6h18M8 6V3h8v3m3 0-1 14H6L5 6m5 4v6m4-6v6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  pen: '<path d="m15 5 4 4M4 20l5-1L20 8l-4-4L5 15z"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  book: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a4 4 0 0 1-5-5l4-4a4 4 0 0 1 6 0m0 4 1-1m1 1 1-1a4 4 0 0 1 6 5l-4 4a4 4 0 0 1-6 0"/>',
}
function svg(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>'
}
function el(id) { return document.getElementById(id) }
function iconMarkup(name) { return '<span data-icon="' + name + '">' + svg(name) + '</span>' }
for (const item of document.querySelectorAll('[data-icon]')) item.innerHTML = svg(item.dataset.icon)

const mobile = matchMedia('(max-width: 720px)')
const date = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' })
const titleInput = el('title')
const bodyInput = el('body')
const searchInput = el('search')
const dialog = el('dialog')
const markdownPreview = el('preview')
let mode = mobile.matches ? 'edit' : 'split'
let loadError = false
let library
try {
  const raw = localStorage.getItem(storageKey)
  library = raw ? readLibrary(raw) : starterLibrary()
} catch {
  loadError = true
  library = { notes: [], active: null }
}
if (!library.notes.some(note => note.id === library.active)) library.active = library.notes[0]?.id ?? null
function activeNote() { return library.notes.find(note => note.id === library.active) }

const parser = new window.marked.Marked({
  renderer: { html(token) { return escapeHtml(token.text) } },
  extensions: [{
    name: 'wikilink',
    level: 'inline',
    start: text => text.indexOf('[['),
    tokenizer(text) {
      const match = /^\[\[([^\[\]\n|]+?)(?:\|([^\[\]\n]+?))?\]\]/.exec(text)
      if (!match) return
      return { type: 'wikilink', raw: match[0], target: match[1].trim(), label: match[2]?.trim() }
    },
    renderer(token) {
      return '<a href="#" data-note-link="' + escapeHtml(token.target) + '">' + escapeHtml(token.label || token.target) + '</a>'
    },
  }],
})
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function notify(message) { el('activity').textContent = message }
function save() {
  const state = el('save-state')
  if (loadError) return false
  try {
    localStorage.setItem(storageKey, serializeLibrary(library))
    state.classList.remove('error')
    state.innerHTML = iconMarkup('check') + '<span>已保存</span>'
    return true
  } catch {
    state.classList.add('error')
    state.textContent = '保存失败，请导出'
    return false
  }
}
function refreshList() {
  const query = searchInput.value.trim().toLocaleLowerCase()
  const notes = [...library.notes].sort((a, b) => b.updated - a.updated).filter(note =>
    (displayTitle(note) + '\n' + note.body).toLocaleLowerCase().includes(query))
  el('note-count').textContent = library.notes.length
  const rows = notes.map(note => {
    const button = document.createElement('button')
    button.className = 'note-row'
    button.dataset.action = 'open'
    button.dataset.id = note.id
    if (note.id === library.active) button.setAttribute('aria-current', 'page')
    button.innerHTML = iconMarkup('file') + '<strong></strong><small></small>'
    button.querySelector('strong').textContent = displayTitle(note)
    button.querySelector('small').textContent = date.format(note.updated)
    return button
  })
  if (!rows.length) {
    const message = document.createElement('p')
    message.className = 'no-notes'
    message.textContent = query ? '没有匹配的笔记' : '还没有笔记'
    rows.push(message)
  }
  el('notes').replaceChildren(...rows)
}
function updatePreview() {
  if (!bodyInput.value.trim()) {
    markdownPreview.innerHTML = '<p class="placeholder">写下内容后，这里会显示预览。</p>'
    return
  }
  markdownPreview.innerHTML = window.DOMPurify.sanitize(parser.parse(bodyInput.value), {
    ALLOW_DATA_ATTR: false, ADD_ATTR: ['data-note-link'], USE_PROFILES: { html: true },
  })
  for (const link of markdownPreview.querySelectorAll('a[href]:not([data-note-link])')) {
    if (!link.getAttribute('href').startsWith('#')) {
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
  }
}
function refreshMeta(note) {
  el('breadcrumb').textContent = note ? displayTitle(note) : '笔记'
  el('characters').textContent = note ? Array.from(note.body).length + ' 字符' : ''
}
function setMode(next) {
  mode = next
  el('panes').dataset.mode = mode
  for (const button of document.querySelectorAll('[data-mode][data-action]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  }
}
function render() {
  const note = activeNote()
  el('writing').hidden = !note
  el('empty').hidden = !!note
  document.querySelector('.delete').hidden = !note
  document.querySelector('.export').hidden = !library.notes.length
  titleInput.value = note?.title ?? ''
  bodyInput.value = note?.body ?? ''
  bodyInput.scrollTop = 0
  markdownPreview.scrollTop = 0
  refreshMeta(note)
  refreshList()
  updatePreview()
  setMode(mode)
  if (loadError) {
    el('save-state').textContent = '无法读取浏览器存储'
    el('save-state').classList.add('error')
  }
}
function showLibrary(open, focus = true) {
  el('library').classList.toggle('open', open)
  document.querySelector('.scrim').hidden = !open
  const toggle = document.querySelector('.mobile-toggle')
  toggle.setAttribute('aria-expanded', String(open))
  if (!mobile.matches) return
  if (open) document.querySelector('.close-library').focus()
  else if (focus) toggle.focus()
}
function selectNote(note) {
  if (!note) return
  library.active = note.id
  save()
  render()
  showLibrary(false, false)
}
function createNote(title) {
  const note = newNote(title)
  library.notes.unshift(note)
  searchInput.value = ''
  if (mode === 'read') mode = mobile.matches ? 'edit' : 'split'
  selectNote(note)
  titleInput.focus()
}
function updateNote() {
  const note = activeNote()
  if (!note) return
  note.title = titleInput.value
  note.body = bodyInput.value
  note.updated = Date.now()
  save()
  refreshMeta(note)
  refreshList()
  updatePreview()
}
function showDialog(title, contents) {
  dialog.innerHTML = '<header class="dialog-title"><h2>' + title + '</h2><button class="icon" data-action="close" aria-label="关闭">' + iconMarkup('x') + '</button></header>' + contents
  if (!dialog.open) dialog.showModal()
}
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const anchor = Object.assign(document.createElement('a'), { download: name, href: url })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  dialog.close()
  notify('已生成下载文件')
}
async function importFiles(files) {
  const incoming = []
  const failed = []
  for (const file of files) {
    try {
      if (/\.json$/i.test(file.name)) {
        const backup = readLibrary(await file.text())
        incoming.push(...backup.notes)
      } else if (/\.(md|markdown|txt)$/i.test(file.name)) {
        incoming.push(newNote(file.name.replace(/\.(md|markdown|txt)$/i, ''), await file.text()))
      } else {
        failed.push(file.name)
      }
    } catch {
      failed.push(file.name)
    }
  }
  const merged = mergeNotes(library.notes, incoming)
  library.notes = merged.notes
  if (merged.added.length) {
    searchInput.value = ''
    selectNote(merged.added[0])
  }
  const result = merged.added.length ? '已导入 ' + merged.added.length + ' 篇笔记' : '没有新增笔记'
  notify(result + (failed.length ? '，无法导入：' + failed.join('、') : ''))
}
function format(name) {
  const formats = {
    heading: ['## ', '', '标题'], bold: ['**', '**', '加粗文字'],
    italic: ['*', '*', '斜体文字'], list: ['- ', '', '列表项'], link: ['[', '](https://)', '链接文字'],
  }
  const [before, after, placeholder] = formats[name]
  const { selectionStart: start, selectionEnd: end } = bodyInput
  const selected = bodyInput.value.slice(start, end)
  const lineBreak = (name === 'heading' || name === 'list') && start > 0 && bodyInput.value[start - 1] !== '\n' ? '\n' : ''
  bodyInput.setRangeText(lineBreak + before + (selected || placeholder) + after, start, end, 'end')
  if (!selected) {
    const next = start + lineBreak.length + before.length
    bodyInput.setSelectionRange(next, next + placeholder.length)
  }
  bodyInput.focus()
  updateNote()
}
function deleteNote() {
  const note = activeNote()
  if (!note) return
  library.notes = library.notes.filter(item => item.id !== note.id)
  library.active = [...library.notes].sort((a, b) => b.updated - a.updated)[0]?.id ?? null
  save()
  dialog.close()
  render()
  notify('已删除「' + displayTitle(note) + '」')
}

document.addEventListener('click', event => {
  const noteLink = event.target.closest('a[data-note-link]')
  if (noteLink) {
    event.preventDefault()
    const title = noteLink.dataset.noteLink
    if (!title) return
    const note = library.notes.find(item => displayTitle(item) === title)
    if (note) selectNote(note)
    else createNote(title)
    return
  }
  const target = event.target.closest('[data-action]')
  if (!target) return
  const actions = {
    library: () => showLibrary(!el('library').classList.contains('open')),
    new: () => createNote(''),
    open: () => selectNote(library.notes.find(note => note.id === target.dataset.id)),
    mode: () => setMode(target.dataset.mode),
    import: () => el('files').click(),
    export: () => showDialog('导出笔记', '<div class="dialog-options"><button class="button" data-action="export-markdown">' + iconMarkup('file') + '当前笔记（.md）</button><button class="button" data-action="export-backup">' + iconMarkup('database') + '全部笔记备份（.json）</button></div>'),
    'export-markdown': () => {
      const note = activeNote()
      if (note) download(markdownFilename(note), note.body, 'text/markdown;charset=utf-8')
    },
    'export-backup': () => download(backupFormat + '-' + new Date().toISOString().slice(0, 10) + '.json', serializeLibrary(library), 'application/json;charset=utf-8'),
    'confirm-delete': () => showDialog('删除这篇笔记？', '<p>确认删除后，笔记会从当前笔记库移除。</p><div class="dialog-actions"><button class="button" data-action="close">取消</button><button class="button danger" data-action="delete">确认删除</button></div>'),
    delete: deleteNote,
    close: () => dialog.close(),
    format: () => format(target.dataset.format),
  }
  actions[target.dataset.action]?.()
})
for (const field of [titleInput, bodyInput]) field.addEventListener('input', updateNote)
searchInput.addEventListener('input', refreshList)
el('files').addEventListener('change', event => {
  const files = Array.from(event.target.files)
  event.target.value = ''
  void importFiles(files)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open && el('library').classList.contains('open')) showLibrary(false)
  if (!(event.metaKey || event.ctrlKey)) return
  if (event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (mobile.matches) showLibrary(true, false)
    searchInput.focus()
  }
  if (event.key.toLowerCase() === 's') {
    event.preventDefault()
    if (save()) notify('已保存笔记')
  }
})
window.addEventListener('storage', event => {
  if (event.key !== storageKey || !event.newValue || loadError) return
  try {
    const latest = readLibrary(event.newValue)
    const previous = activeNote()
    library = { notes: latest.notes, active: latest.notes.some(note => note.id === previous?.id) ? previous.id : latest.active }
    const current = activeNote()
    if (previous?.id === current?.id && previous?.body === current?.body && previous?.title === current?.title) refreshList()
    else render()
  } catch {
    notify('无法同步另一个标签页的更改')
  }
})
render()
if (loadError) notify('无法读取原有笔记。新写的内容可以导出。')
else save()
