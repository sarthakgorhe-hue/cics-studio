import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Box,
  Check,
  ChevronDown,
  CircleHelp,
  CodeXml,
  Crosshair,
  Download,
  FilePlus2,
  FolderOpen,
  Grid2X2,
  GripVertical,
  Keyboard,
  Layers,
  LayoutTemplate,
  Maximize,
  Minimize,
  Minus,
  Monitor,
  PencilRuler,
  Play,
  Plus,
  Redo2,
  Save,
  Search,
  Settings2,
  Terminal as TerminalIcon,
  Undo2,
  X,
} from 'lucide-react'
import {
  blank,
  clamp,
  fieldTitle,
  firstFree,
  isInput,
  kinds,
  models,
  newField,
  parseProject,
  project,
  sortFields,
  uid,
  unique,
  validate,
  type Field,
  type Kind,
  type Project,
  type Screen,
} from './model'
import { templateProject, starter } from './templates'
import { fileStem, outputs, projectFile } from './generate'
import { IconButton, KindIcon, Modal } from './controls'
import { Code, Export, Help, Maps, Problems, Templates, saveFile } from './Dialogs'
import Terminal, { Simulation, type Point } from './Terminal'
import Inspector from './Inspector'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/ibm-plex-mono/latin-600.css'
import './style.css'

type Dialog = 'templates' | 'add' | 'export' | 'preview' | 'problems' | 'help' | 'maps'
type Snapshot = { p: Project; mapId: string; sel?: string }
const storageKey = 'cics-studio-v1'
function initialState(): Snapshot {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (saved?.p) return { p: parseProject(JSON.stringify(saved.p)), mapId: saved.mapId, sel: saved.sel }
  } catch {
    /* The browser can disable storage for local files. */
  }
  const p = starter()
  return { p, mapId: p.maps[0].id, sel: p.maps[0].fields.find(isInput)?.id }
}
function appendMap(p: Project, screen: Screen): Screen {
  const used = [p.mapset, ...p.maps.flatMap((m) => [m.name, ...m.fields.map((f) => f.name)])]
  function resolve(name: string) {
    if (!name) return ''
    const out = used.includes(name) ? unique(name, used) : name
    used.push(out)
    return out
  }
  return {
    ...screen,
    id: uid(),
    name: resolve(screen.name),
    fields: screen.fields.map((f) => ({ ...f, id: uid(), name: resolve(f.name) })),
  }
}
function Studio() {
  const [snap, setSnap] = useState(initialState)
  const { p, mapId, sel } = snap
  const map = p.maps.find((m) => m.id === mapId) ?? p.maps[0]
  const selected = map.fields.find((f) => f.id === sel)
  const { rows, cols, label } = models[map.model]
  const undo = useRef<Snapshot[]>([]),
    redo = useRef<Snapshot[]>([])
  const copy = useRef<Field | undefined>(undefined)
  const file = useRef<HTMLInputElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [menuOpen, toggleMenu] = useState(false)
  const [dialog, show] = useState<Dialog>()
  const [cursor, point] = useState<Point>()
  const [placing, place] = useState<Kind>()
  const [code, setCode] = useState(false)
  const [grid, toggleGrid] = useState(true)
  const [zoom, setZoom] = useState(100)
  const [focus, expand] = useState(false)
  const [search, setSearch] = useState<string>()
  const [saved, setSaved] = useState(true)
  const [notice, setNotice] = useState('')
  const timer = useRef<number>(0)
  const errors = useMemo(() => validate(p), [p])
  const files = useMemo(() => (code || dialog === 'export' ? outputs(p) : []), [p, code, dialog])
  const named = sortFields(map.fields).filter((f) => f.name)
  const filtered =
    search === undefined
      ? named
      : sortFields(map.fields).filter((f) => fieldTitle(f).toLowerCase().includes(search.toLowerCase()))
  const used = [p.mapset, ...p.maps.flatMap((m) => [m.name, ...m.fields.map((f) => f.name)])]
  function notify(s: string) {
    clearTimeout(timer.current)
    setNotice(s)
    timer.current = window.setTimeout(() => setNotice(''), 2900)
  }
  useEffect(() => {
    document.title = (p.title || 'Untitled') + ' — CICS Studio'
    try {
      localStorage.setItem(storageKey, JSON.stringify(snap))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [snap])
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node)) toggleMenu(false)
    }
    document.addEventListener('pointerdown', click)
    return () => document.removeEventListener('pointerdown', click)
  }, [])
  const close = () => show(undefined)
  function open(d: Dialog) {
    toggleMenu(false)
    place(undefined)
    show(d)
  }
  function commit(change: Partial<Snapshot>) {
    undo.current = [...undo.current.slice(-99), snap]
    redo.current = []
    setSnap({ ...snap, ...change })
  }
  function history(back: boolean) {
    const source = back ? undo : redo,
      dest = back ? redo : undo
    const next = source.current.pop()
    if (next) {
      dest.current.push(snap)
      setSnap(next)
      place(undefined)
    }
  }
  function updateMap(patch: Partial<Screen>, selectId: string | undefined = sel) {
    commit({
      p: { ...p, maps: p.maps.map((m) => (m.id === map.id ? { ...m, ...patch } : m)) },
      sel: selectId,
    })
  }
  function update(id: string, patch: Partial<Field>) {
    const fields = map.fields.map((f) =>
      f.id === id ? { ...f, ...patch } : patch.ic && f.ic ? { ...f, ic: false } : f,
    )
    updateMap({ fields }, id)
  }
  function select(id?: string) {
    setSnap((s) => ({ ...s, sel: id }))
    place(undefined)
  }
  function choose(id: string, fieldId?: string) {
    setSnap({ ...snap, mapId: id, sel: fieldId })
    setSearch(undefined)
    place(undefined)
    setCode(false)
    expand(false)
    close()
  }
  function load(p: Project) {
    commit({ p, mapId: p.maps[0].id, sel: p.maps[0].fields.find(isInput)?.id })
    setSearch(undefined)
    setZoom(100)
    place(undefined)
    expand(false)
    setCode(false)
    toggleMenu(false)
    close()
  }
  function append(screen: Screen) {
    if (p.maps.length >= 100) {
      notify('A project can contain up to 100 maps.')
      return
    }
    const m = appendMap(p, screen)
    commit({ p: { ...p, maps: [...p.maps, m] }, mapId: m.id, sel: m.fields.find(isInput)?.id })
    setSearch(undefined)
    setZoom(100)
    expand(false)
    setCode(false)
    close()
  }
  function removeMap(id: string) {
    const maps = p.maps.filter((m) => m.id !== id)
    if (maps.length) {
      commit({ p: { ...p, maps }, mapId: mapId === id ? maps[0].id : mapId, sel: undefined })
      close()
      notify('Map removed · Ctrl+Z to undo')
    }
  }
  function insert(f: Field) {
    updateMap({ fields: [...map.fields, f] }, f.id)
    setCode(false)
    place(undefined)
    setSearch(undefined)
  }
  function duplicate(f?: Field) {
    if (!f) return
    const clone = { ...f, id: uid(), ic: false, name: f.name ? unique(f.name, used) : '' }
    const candidate = firstFree(map, clone, f.row + 1)
    if (candidate) insert(candidate)
    else notify('No space for a copy on this screen.')
  }
  function remove() {
    if (!selected) return
    updateMap({ fields: map.fields.filter((f) => f.id !== sel) }, '')
  }
  async function save() {
    toggleMenu(false)
    try {
      if (await saveFile(fileStem(p) + '.cics.json', projectFile(p))) notify('Project file saved')
    } catch {
      notify('Save failed. Try another folder.')
    }
  }
  async function read(f?: File) {
    if (!f) return
    try {
      if (f.size > 20_000_000) throw Error()
      load(parseProject(await f.text()))
      notify('Project opened')
    } catch {
      notify('Unable to open project. Select a valid .cics.json file.')
    }
  }
  function inspect() {
    setCode(false)
    expand(false)
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.properties input')?.select())
  }
  function cancel() {
    if (dialog) close()
    else if (menuOpen) toggleMenu(false)
    else if (placing) place(undefined)
    else if (focus) expand(false)
    else if (search !== undefined) setSearch(undefined)
    else select()
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey,
        k = e.key.toLowerCase()
      if (k === 'escape') {
        cancel()
        return
      }
      if (dialog) return
      if (ctrl && k === 's') {
        e.preventDefault()
        save()
        return
      }
      if (ctrl && k === 'o') {
        e.preventDefault()
        file.current?.click()
        return
      }
      if (ctrl && k === 'enter') {
        e.preventDefault()
        open('preview')
        return
      }
      if ((e.target as HTMLElement)?.matches('input,select,textarea')) return
      if (ctrl && (k === 'z' || k === 'y')) {
        e.preventDefault()
        history(k === 'z' && !e.shiftKey)
        return
      }
      if (code) return
      if (ctrl && k === 'v' && copy.current) {
        e.preventDefault()
        duplicate(copy.current)
        return
      }
      if (!selected) return
      if (ctrl && k === 'c') {
        e.preventDefault()
        copy.current = selected
        notify('Field copied')
        return
      }
      if (ctrl && k === 'd') {
        e.preventDefault()
        duplicate(selected)
        return
      }
      if (k === 'delete' || k === 'backspace') {
        e.preventDefault()
        remove()
        return
      }
      if (k.startsWith('arrow')) {
        e.preventDefault()
        const dx = +(k === 'arrowright') - +(k === 'arrowleft'),
          dy = +(k === 'arrowdown') - +(k === 'arrowup')
        if (e.shiftKey && dx)
          update(selected.id, { length: clamp(selected.length + dx, 1, cols - selected.col + 1) })
        else
          update(selected.id, {
            col: clamp(selected.col + dx, 2, cols + 1 - selected.length),
            row: clamp(selected.row + dy, 1, rows),
          })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const statusPoint = cursor ?? selected
  return (
    <div className={'app ' + (focus ? 'focus' : '')}>
      <header inert={!!dialog} className="topbar">
        <div className="brand">
          <span>
            <TerminalIcon size={22} strokeWidth={2.6} />
          </span>
          CICS Studio
        </div>
        <span className="divider" />
        <div className="project-menu" ref={menu}>
          <button className="title-btn" aria-expanded={menuOpen} onClick={() => toggleMenu(!menuOpen)}>
            <span>{p.title || 'Untitled project'}</span>
            <ChevronDown size={15} />
          </button>
          {menuOpen && (
            <div className="popup">
              <button onClick={() => load(project('Untitled project', 'MAPSET', [blank()]))}>
                <FilePlus2 />
                New project
              </button>
              <button
                onClick={() => {
                  file.current?.click()
                  toggleMenu(false)
                }}
              >
                <FolderOpen />
                Open project<kbd>Ctrl O</kbd>
              </button>
              <button onClick={save}>
                <Save />
                Save project<kbd>Ctrl S</kbd>
              </button>
              <hr />
              <button
                onClick={() => {
                  choose(map.id)
                  toggleMenu(false)
                }}
              >
                <Settings2 />
                Project & map settings
              </button>
              <button onClick={() => open('maps')}>
                <Layers />
                Manage maps <small>{p.maps.length}</small>
              </button>
              <button onClick={() => open('help')}>
                <CircleHelp />
                Help & shortcuts
              </button>
            </div>
          )}
        </div>
        <input
          ref={file}
          type="file"
          accept=".json"
          hidden
          onChange={(e) => {
            read(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <IconButton title="Save project (Ctrl+S)" onClick={save}>
          <Save />
        </IconButton>
        <span className="push" />
        <button className="btn ghost-btn" onClick={() => open('templates')}>
          <LayoutTemplate />
          Templates
        </button>
        <span className="divider" />
        <button className="btn secondary" onClick={() => open('preview')}>
          <Play />
          Preview
        </button>
        <button className="btn primary" onClick={() => open(errors.length ? 'problems' : 'export')}>
          <Download />
          Generate files
        </button>
      </header>
      <main inert={!!dialog}>
        <aside className="library">
          <div className="side-head">
            <strong>Components</strong>
            <Box size={18} />
          </div>
          <div className="tool-list">
            {(Object.keys(kinds) as Kind[]).map((k) => (
              <button
                key={k}
                className="tool"
                draggable
                aria-pressed={placing === k}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', k)
                  e.dataTransfer.effectAllowed = 'copy'
                  place(k)
                  setCode(false)
                }}
                onDragEnd={() => place(undefined)}
                onClick={() => {
                  place(placing === k ? undefined : k)
                  setCode(false)
                }}
              >
                <KindIcon kind={k} />
                {kinds[k]}
                <GripVertical size={15} />
              </button>
            ))}
          </div>
          <div className="field-head">
            <strong>Fields</strong>
            <span className="count">{named.length}</span>
            <span className="push" />
            <IconButton
              title={search !== undefined ? 'Close search' : 'Search all elements'}
              onClick={() => setSearch(search === undefined ? '' : undefined)}
            >
              {search !== undefined ? <X /> : <Search />}
            </IconButton>
          </div>
          {search !== undefined && (
            <input
              className="search"
              autoFocus
              placeholder="Find by name or text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
          <div className="field-list">
            {!filtered.length && (
              <p className="muted">
                {search === undefined ? 'Named fields appear here.' : 'No matching elements.'}
              </p>
            )}
            {filtered.map((f) => (
              <button
                key={f.id}
                className={'field-row ' + (selected?.id === f.id ? 'current' : '')}
                onClick={() => {
                  select(f.id)
                  setCode(false)
                }}
              >
                <KindIcon kind={f.kind} />
                <span>{fieldTitle(f)}</span>
                <small>
                  {f.row}:{f.col}
                </small>
              </button>
            ))}
          </div>
        </aside>
        <div className="workbench">
          <nav className="toolbar">
            <button className="tab" aria-pressed={!code} onClick={() => setCode(false)}>
              <PencilRuler />
              Design
            </button>
            <button
              className="tab"
              aria-pressed={code}
              onClick={() => {
                setCode(true)
                place(undefined)
              }}
            >
              <CodeXml />
              Source
            </button>
            <span className="push" />
            <IconButton
              title="Undo (Ctrl+Z)"
              disabled={!undo.current.length}
              onClick={() => history(true)}
            >
              <Undo2 />
            </IconButton>
            <IconButton
              title="Redo (Ctrl+Y)"
              disabled={!redo.current.length}
              onClick={() => history(false)}
            >
              <Redo2 />
            </IconButton>
            {!code && (
              <>
                <span className="divider" />
                <IconButton
                  title="Toggle character grid"
                  aria-pressed={grid}
                  onClick={() => toggleGrid(!grid)}
                >
                  <Grid2X2 />
                </IconButton>
                <span className="divider" />
                <IconButton title="Zoom out" disabled={zoom <= 60} onClick={() => setZoom(zoom - 10)}>
                  <Minus />
                </IconButton>
                <button className="zoom" title="Reset to fit" onClick={() => setZoom(100)}>
                  {zoom}%
                </button>
                <IconButton title="Zoom in" disabled={zoom >= 220} onClick={() => setZoom(zoom + 10)}>
                  <Plus />
                </IconButton>
              </>
            )}
            <IconButton title={focus ? 'Exit focus mode' : 'Focus mode'} onClick={() => expand(!focus)}>
              {focus ? <Minimize /> : <Maximize />}
            </IconButton>
          </nav>
          {code ? (
            <Code files={files} errors={errors} validate={() => open('problems')} notify={notify} />
          ) : (
            <Terminal
              map={map}
              selected={selected}
              select={select}
              move={update}
              grid={grid}
              zoom={zoom}
              errors={errors}
              validate={() => open('problems')}
              point={point}
              placing={placing}
              edit={inspect}
              add={(k, { row, col }) => insert(newField(k, row, col, used))}
              maps={() => open('maps')}
              addMap={() => open('add')}
            />
          )}
        </div>
        <Inspector
          project={p}
          map={map}
          field={selected}
          update={(patch) => selected && update(selected.id, patch)}
          updateMap={updateMap}
          updateProject={(patch) => commit({ p: { ...p, ...patch } })}
          remove={remove}
          duplicate={() => duplicate(selected)}
          deselect={() => select()}
        />
      </main>
      <footer inert={!!dialog} className="status">
        <span className={saved ? 'saved' : 'issue'}>
          {saved ? (
            <>
              <Check />
              Saved locally
            </>
          ) : (
            <>Autosave unavailable</>
          )}
        </span>
        <span className="divider" />
        <button title="Manage maps" onClick={() => open('maps')}>
          <Layers />
          Mapset <b>{p.mapset}</b>
        </button>
        <button title="Map settings" onClick={() => choose(map.id)}>
          <Monitor />
          3270 {label}
        </button>
        <span className="push" />
        {statusPoint && (
          <span>
            <Crosshair />
            Row {statusPoint.row} <i />
            Col {statusPoint.col}
          </span>
        )}
        <span className="divider" />
        <button onClick={() => open('help')}>
          <Keyboard />
          Shortcuts
        </button>
        <IconButton title="Help" onClick={() => open('help')}>
          <CircleHelp />
        </IconButton>
      </footer>
      {(dialog === 'templates' || dialog === 'add') && (
        <Templates
          close={close}
          adding={dialog === 'add'}
          create={(i, add) => (add ? append(templateProject(i).maps[0]) : load(templateProject(i)))}
        />
      )}
      {dialog === 'preview' && (
        <Modal title={'Terminal preview · ' + map.name} styleName="preview" close={close}>
          <Simulation map={map} />
        </Modal>
      )}
      {dialog === 'help' && <Help close={close} />}
      {dialog === 'maps' && (
        <Maps
          p={p}
          active={map.id}
          choose={(id) => choose(id)}
          add={() => open('add')}
          copy={(id) => append(p.maps.find((m) => m.id === id)!)}
          remove={removeMap}
          close={close}
        />
      )}
      {dialog === 'problems' && (
        <Problems errors={errors} p={p} go={(i) => choose(i.mapId ?? map.id, i.fieldId)} close={close} />
      )}
      {dialog === 'export' && <Export p={p} files={files} close={close} notify={notify} />}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Studio />)
