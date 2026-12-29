import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderArchive,
  Plus,
} from 'lucide-react'
import { CheckBox, IconButton, Modal } from './controls'
import { MiniMap } from './Terminal'
import { models, type Issue, type Project } from './model'
import { templates } from './templates'
import { archive, fileStem, type Output } from './generate'

declare global {
  interface Window {
    cicsDesktop?: { save: (name: string, data: Uint8Array) => Promise<boolean> }
  }
}
export async function saveFile(name: string, content: string | Uint8Array) {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content
  if (window.cicsDesktop) return window.cicsDesktop.save(name, bytes)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 20000)
  return true
}
export function Templates({
  close,
  create,
  adding,
}: {
  close: () => void
  create: (index: number, append: boolean) => void
  adding: boolean
}) {
  const [maps] = useState(() => templates.map((t) => t[2]()))
  const [append, set] = useState(adding)
  return (
    <Modal title="Screen templates" close={close} styleName="templates">
      <div className="template-mode segments">
        <button aria-pressed={!append} onClick={() => set(false)}>
          New project
        </button>
        <button aria-pressed={append} onClick={() => set(true)}>
          Add to mapset
        </button>
      </div>
      <div className="gallery">
        {templates.map(([title, desc], i) => (
          <button key={title} onClick={() => create(i, append)}>
            <div className="thumbnail">
              {maps[i].fields.length ? <MiniMap map={maps[i]} /> : <Plus size={32} />}
            </div>
            <strong>{title}</strong>
            <span>{desc}</span>
          </button>
        ))}
      </div>
      <footer>
        {append
          ? 'Adds a map to your project. Duplicate names will be adjusted.'
          : 'Replaces the current project. Use Undo to restore it or save a copy first.'}
      </footer>
    </Modal>
  )
}
export function Problems({
  errors,
  p,
  close,
  go,
}: {
  errors: Issue[]
  p: Project
  close: () => void
  go: (i: Issue) => void
}) {
  return (
    <Modal title="Map validation" close={close} styleName="problems">
      {!errors.length ? (
        <div className="all-good">
          <CheckCircle2 />
          <h3>No issues found</h3>
          <p>
            Names, positions, attribute bytes, lengths and initial values passed local checks across{' '}
            {p.maps.length} {p.maps.length === 1 ? 'map' : 'maps'}.
          </p>
        </div>
      ) : (
        <>
          <p>Resolve these issues before generating files. Select an issue to edit it.</p>
          <div className="problem-list">
            {errors.map((i, n) => (
              <button key={n} onClick={() => go(i)}>
                <AlertTriangle />
                <span>
                  <strong>{p.maps.find((m) => m.id === i.mapId)?.name || p.mapset}</strong>
                  {i.message}
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  )
}
export function Export({
  p,
  files,
  close,
  notify,
}: {
  p: Project
  files: Output[]
  close: () => void
  notify: (s: string) => void
}) {
  const [chosen, set] = useState(files.map((f) => f.ext))
  const selected = files.filter((f) => chosen.includes(f.ext))
  const [busy, wait] = useState(false)
  async function save() {
    wait(true)
    try {
      const zipped = selected.length !== 1
      const name = zipped ? fileStem(p) + '.zip' : selected[0].name
      if (await saveFile(name, zipped ? archive(selected) : selected[0].content)) {
        close()
        notify(name + ' exported')
      }
    } catch {
      notify('Could not write the file. Try another folder.')
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title="Generate files" close={close} styleName="export">
      <div className="file-summary">
        <FileCode2 size={17} />
        <strong>{p.mapset}</strong> · {p.maps.length} {p.maps.length === 1 ? 'map' : 'maps'}
        <button onClick={() => set(chosen.length === files.length ? [] : files.map((f) => f.ext))}>
          {chosen.length === files.length ? 'Clear all' : 'Select all'}
        </button>
      </div>
      <div className="file-options">
        {files.map((f) => (
          <button
            key={f.ext}
            role="checkbox"
            aria-checked={chosen.includes(f.ext)}
            onClick={() =>
              set(chosen.includes(f.ext) ? chosen.filter((c) => c !== f.ext) : [...chosen, f.ext])
            }
          >
            <CheckBox value={chosen.includes(f.ext)} />
            <span>{f.title}</span>
            <code>{f.name}</code>
          </button>
        ))}
      </div>
      <p className="notice">
        Review site-specific JCL and COBOL logic before use. Assemble with DFHMAPS and verify the
        copybook against its symbolic output.
      </p>
      <footer>
        <button className="btn secondary" onClick={close}>
          Cancel
        </button>
        <button className="btn primary" disabled={!chosen.length || busy} onClick={save}>
          {chosen.length > 1 ? (
            <>
              <FolderArchive />
              Download ZIP ({chosen.length})
            </>
          ) : (
            <>
              <Download />
              Save file
            </>
          )}
        </button>
      </footer>
    </Modal>
  )
}
export function Code({
  files,
  errors,
  validate,
  notify,
}: {
  files: Output[]
  errors: Issue[]
  validate: () => void
  notify: (s: string) => void
}) {
  const [which, set] = useState(0)
  const f = files[which]
  const locked = !!errors.length && f.ext !== 'cics.json'
  return (
    <div className="code-view">
      <div className="code-head">
        <FileText />
        <select aria-label="Source file" value={which} onChange={(e) => set(+e.target.value)}>
          {files.map((o, i) => (
            <option value={i} key={i}>
              {o.name}
            </option>
          ))}
        </select>
        <span className="push" />
        <IconButton
          title="Copy source"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(f.content)
              notify('Source copied')
            } catch {
              notify('Clipboard unavailable. Select the text and copy it manually.')
            }
          }}
        >
          <Copy />
        </IconButton>
        <IconButton
          title="Save file"
          onClick={async () => {
            if (locked) return validate()
            try {
              if (await saveFile(f.name, f.content)) notify(f.name + ' exported')
            } catch {
              notify('Unable to save file')
            }
          }}
        >
          <Download />
        </IconButton>
      </div>
      {locked && (
        <button className="code-warning" onClick={validate}>
          <AlertTriangle size={16} />
          Draft only · Review {errors.length} validation {errors.length === 1 ? 'issue' : 'issues'}
        </button>
      )}
      <pre key={which}>
        {f.content
          .trimEnd()
          .split(/\r?\n/)
          .map((line, i) => (
            <div key={i} data-line={i + 1}>
              {line || ' '}
            </div>
          ))}
      </pre>
    </div>
  )
}
export function Help({ close }: { close: () => void }) {
  const shortcuts = [
    ['Save project', 'Ctrl S'],
    ['Open project', 'Ctrl O'],
    ['Undo / redo', 'Ctrl Z / Ctrl Y'],
    ['Preview', 'Ctrl Enter'],
    ['Move a field', 'Arrow keys'],
    ['Resize a field', 'Shift ← / →'],
    ['Duplicate field', 'Ctrl D'],
    ['Copy / paste field', 'Ctrl C / V'],
    ['Delete field', 'Del'],
    ['Deselect or cancel', 'Esc'],
  ]
  return (
    <Modal title="Shortcuts & help" close={close} styleName="help">
      <p>
        Drag a component onto the terminal or select it and click a position. Drag the right handle to
        resize. Click the empty screen to edit the map and project.
      </p>
      <div className="hotkeys">
        {shortcuts.map(([name, key]) => (
          <div key={name}>
            {name}
            <kbd>{key}</kbd>
          </div>
        ))}
      </div>
      <h3>Working with BMS</h3>
      <p>
        Leave one blank cell before each field for the attribute byte. The designer inserts a stop
        attribute after unprotected fields where needed. The map selector above the terminal lets you add
        or switch screens.
      </p>
      <p>
        Local preview tests input only. Use fictional data. Your current project is saved locally. Save a
        project file to keep separate versions and to move between computers.
      </p>
    </Modal>
  )
}
export function Maps({
  p,
  active,
  choose,
  add,
  copy,
  remove,
  close,
}: {
  p: Project
  active: string
  choose: (id: string) => void
  add: () => void
  copy: (id: string) => void
  remove: (id: string) => void
  close: () => void
}) {
  return (
    <Modal title={'Maps in ' + p.mapset} close={close} styleName="map-list">
      <div>
        {p.maps.map((m) => (
          <div key={m.id} className={m.id === active ? 'is-current' : ''}>
            <button onClick={() => choose(m.id)}>
              <strong>{m.name || 'Untitled'}</strong>
              <span>
                {models[m.model].label} · {m.fields.length} elements
              </span>
            </button>
            <button onClick={() => copy(m.id)}>Duplicate</button>
            <button disabled={p.maps.length === 1} onClick={() => remove(m.id)}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <footer>
        <button className="btn primary" onClick={add}>
          <Plus />
          Add map
        </button>
      </footer>
    </Modal>
  )
}
