import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { CheckCircle2, AlertTriangle, Monitor, MousePointer2, ChevronDown, Plus } from 'lucide-react'
import {
  clamp,
  colors,
  fieldTitle,
  freeAt,
  initial,
  isInput,
  models,
  newField,
  sortFields,
  type Field,
  type Issue,
  type Kind,
  type Screen,
} from './model'
export type Point = { row: number; col: number }
interface CanvasProps {
  map: Screen
  selected?: Field
  select: (id?: string) => void
  move: (id: string, patch: Partial<Field>) => void
  grid: boolean
  zoom: number
  errors: Issue[]
  validate: () => void
  point: (p?: Point) => void
  placing?: Kind
  add: (k: Kind, pt: Point) => void
  edit: () => void
  maps: () => void
  addMap: () => void
}
type Drag = { field: Field; start: Point; resize: boolean }
const seq = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const pad = (n: number) => String(n).padStart(2, '0')
function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, set] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) => set({ w: e.contentRect.width, h: e.contentRect.height }))
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  return { ref, ...size }
}
function styling(f: Field): CSSProperties {
  const color = colors[f.color]
  return {
    left: 'calc(var(--cw) * ' + (f.col - 1) + ')',
    top: 'calc(var(--ch) * ' + (f.row - 1) + ')',
    width: 'calc(var(--cw) * ' + f.length + ')',
    color: f.highlight === 'REVERSE' ? '#0d1624' : color,
    backgroundColor: f.highlight === 'REVERSE' ? color : undefined,
    borderTop: f.outline === 'BOX' || f.outline.includes('OVER') ? '1px solid' : undefined,
    borderBottom: f.outline === 'BOX' || f.outline.includes('UNDER') ? '1px solid' : undefined,
    borderLeft: f.outline === 'BOX' || f.outline.includes('LEFT') ? '1px solid' : undefined,
    borderRight: f.outline === 'BOX' || f.outline.includes('RIGHT') ? '1px solid' : undefined,
    fontWeight: f.intensity === 'BRT' ? 600 : 500,
  }
}
function cellVars(cw: number, ch: number, rows: number, cols: number) {
  return {
    '--cw': cw + 'px',
    '--ch': ch + 'px',
    width: cw * cols,
    height: ch * rows,
    fontSize: cw / 0.6 + 'px',
  } as CSSProperties
}
function contents(f: Field, preview = false) {
  if (f.intensity === 'DRK') return preview ? '' : '•'.repeat(f.length)
  if (f.kind === 'line' && f.value === '-') return <span className="rule" />
  return (
    initial(f) ||
    (preview || f.highlight === 'UNDERLINE' ? (
      ''
    ) : (
      <span className="ghost">{(f.name || ' ').slice(0, f.length)}</span>
    ))
  )
}
function fieldClasses(f: Field) {
  return (
    'field ' +
    (f.highlight === 'UNDERLINE' ? 'underlined ' : '') +
    (f.highlight === 'BLINK' ? 'blink ' : '')
  )
}
export default function Terminal({
  map,
  selected,
  select,
  move,
  grid,
  zoom,
  errors,
  validate,
  point,
  placing,
  add,
  edit,
  maps,
  addMap,
}: CanvasProps) {
  const { ref, w, h } = useSize()
  const { rows, cols } = models[map.model]
  const [drag, setDrag] = useState<Drag>()
  const [hover, setHover] = useState<Field>()
  const board = useRef<HTMLDivElement>(null)
  const margin = w > 760 ? 31 : 19
  const fit = Math.max(4.5, Math.min((w - 2 * margin - 50) / cols, (h - 130) / (rows * 2.18), 14))
  const cw = (fit * zoom) / 100
  const ch = (clamp((h - 131) / rows, fit * 2.18, fit * 2.63) * zoom) / 100
  const bad = hover && !freeAt(map, hover)
  const active = hover ?? selected
  useEffect(() => {
    setDrag(undefined)
    setHover(undefined)
  }, [map.id, placing])
  useEffect(() => {
    const reset = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrag(undefined)
        setHover(undefined)
      }
    }
    window.addEventListener('keydown', reset)
    return () => window.removeEventListener('keydown', reset)
  }, [])
  function loc(x: number, y: number) {
    const rect = board.current!.getBoundingClientRect()
    return {
      row: clamp(Math.floor((y - rect.y) / ch) + 1, 1, rows),
      col: clamp(Math.floor((x - rect.x) / cw) + 1, 1, cols),
    }
  }
  function showDrop(k: Kind, pt: Point) {
    const f = newField(k, pt.row, pt.col)
    f.col = clamp(pt.col, 2, cols - f.length + 1)
    setHover(f)
    return f
  }
  function start(e: PointerEvent, f: Field, resize = false) {
    if (e.button !== 0 || placing) return
    e.stopPropagation()
    select(f.id)
    const capture = resize ? e.currentTarget.parentElement! : e.currentTarget
    capture.setPointerCapture(e.pointerId)
    setDrag({ field: f, start: loc(e.clientX, e.clientY), resize })
  }
  function onMove(e: PointerEvent) {
    const pt = loc(e.clientX, e.clientY)
    point(pt)
    if (placing) {
      showDrop(placing, pt)
      return
    }
    if (!drag) return
    setHover(target(drag, pt))
  }
  function target(drag: Drag, pt: Point) {
    const { field: f, start, resize } = drag
    const dx = pt.col - start.col,
      dy = pt.row - start.row
    return resize
      ? { ...f, length: clamp(f.length + dx, 1, cols - f.col + 1) }
      : { ...f, row: clamp(f.row + dy, 1, rows), col: clamp(f.col + dx, 2, cols - f.length + 1) }
  }
  function finish(e: PointerEvent) {
    if (drag) {
      const f = target(drag, loc(e.clientX, e.clientY))
      if (f.row !== drag.field.row || f.col !== drag.field.col || f.length !== drag.field.length)
        move(f.id, f)
    }
    setDrag(undefined)
    setHover(undefined)
  }
  const hot = new Set(errors.filter((i) => i.mapId === map.id).map((i) => i.fieldId))
  return (
    <div
      ref={ref}
      className="stage dotted"
      onPointerDown={(e) => {
        if (e.currentTarget === e.target) select()
      }}
    >
      <div
        className="stage-inner"
        style={{ paddingInline: margin - 2 }}
        onPointerDown={(e) => {
          if (e.currentTarget === e.target) select()
        }}
      >
        <div className="screen-wrap" style={{ width: cw * cols + 50 }}>
          <div className="screen-caption">
            <button title="Switch or manage maps" onClick={maps}>
              <Monitor size={16} />
              <strong>{map.name || 'Untitled'}</strong>
              <ChevronDown size={14} />
            </button>
            <button className="dimension" onClick={() => select()} title="Map size and settings">
              {rows} × {cols}
            </button>
            <button title="Add map" onClick={addMap}>
              <Plus size={16} />
            </button>
            <span className="push" />
            <button onClick={validate} className={errors.length ? 'issue' : 'valid'}>
              {errors.length ? (
                <>
                  <AlertTriangle />
                  {errors.length} issue{errors.length > 1 ? 's' : ''}
                </>
              ) : (
                <>
                  <CheckCircle2 />
                  No issues
                </>
              )}
            </button>
          </div>
          <div
            className={
              'terminal ' +
              (grid ? 'grid-on ' : '') +
              (placing ? 'placing ' : '') +
              (drag?.resize ? 'resizing' : '')
            }
            onPointerDown={() => select()}
          >
            <div
              className="board"
              ref={board}
              style={cellVars(cw, ch, rows, cols)}
              onPointerDown={(e) => {
                e.stopPropagation()
                if (placing) add(placing, showDrop(placing, loc(e.clientX, e.clientY)))
                else select()
              }}
              onPointerMove={onMove}
              onPointerUp={finish}
              onPointerCancel={() => {
                setDrag(undefined)
                setHover(undefined)
              }}
              onPointerLeave={() => {
                point()
                if (!drag) setHover(undefined)
              }}
              onDragOver={(e) => {
                if (placing) {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'copy'
                  const pt = loc(e.clientX, e.clientY)
                  showDrop(placing, pt)
                  point(pt)
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(undefined)
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (placing) add(placing, showDrop(placing, loc(e.clientX, e.clientY)))
                setHover(undefined)
                point()
              }}
            >
              <div className="row-scale">
                {seq(rows).map((i) => (
                  <span key={i} className={active?.row === i ? 'lit' : ''}>
                    {pad(i)}
                  </span>
                ))}
              </div>
              <div className="col-scale">
                {seq(cols).map((i) => (
                  <span key={i} className={i % 5 === 0 ? 'tick' : ''}>
                    {(i === 1 || i % 10 === 0) && <b>{pad(i)}</b>}
                  </span>
                ))}
              </div>
              {map.fields.map((f) => {
                const sel = f.id === selected?.id
                const invalid = hot.has(f.id)
                return (
                  <div
                    key={f.id}
                    title={
                      fieldTitle(f) + ' · ' + f.row + ', ' + f.col + ' · ' + f.length + ' characters'
                    }
                    data-name={f.name}
                    onPointerDown={(e) => start(e, f)}
                    onDoubleClick={edit}
                    className={
                      fieldClasses(f) +
                      (sel && (!hover || drag?.resize) ? 'selected ' : '') +
                      (invalid ? 'invalid ' : '') +
                      (sel && drag && hover ? 'moving' : '')
                    }
                    style={styling(f)}
                  >
                    <div className="chars">{contents(f)}</div>
                    {sel && !hover && (
                      <>
                        <i className="handle start" />
                        <i className="handle end" onPointerDown={(e) => start(e, f, true)} />
                      </>
                    )}
                  </div>
                )
              })}
              {hover && (
                <div
                  className={fieldClasses(hover) + 'drop-target selected ' + (bad ? 'invalid' : '')}
                  style={styling(hover)}
                >
                  <div className="chars">{contents(hover)}</div>
                  <span className="coordinate">
                    {bad
                      ? 'Overlap'
                      : drag?.resize
                        ? 'Length ' + hover.length
                        : hover.row + ' : ' + hover.col}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className={'canvas-hint ' + (placing ? 'active' : '')}>
            {placing ? (
              <>
                <MousePointer2 />
                Choose a position on the screen · Esc to cancel
              </>
            ) : !map.fields.length ? (
              'Drag a component onto the screen to begin.'
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
export function MiniMap({ map }: { map: Screen }) {
  const { rows, cols } = models[map.model]
  return (
    <svg
      className="mini-map"
      viewBox={'0 0 ' + cols * 5 + ' ' + rows * 10}
      aria-label={map.name + ' screen'}
    >
      {map.fields.map((f) => (
        <g key={f.id} fill={colors[f.color]}>
          {f.kind === 'line' || isInput(f) ? (
            <rect x={5 * (f.col - 1)} y={10 * f.row - 3} width={5 * f.length} height={1.3} />
          ) : (
            <text fontSize={8.25} x={5 * (f.col - 1)} y={10 * f.row - 2}>
              {initial(f)}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}
export function Simulation({ map }: { map: Screen }) {
  const { ref, w, h } = useSize()
  const [aid, setAid] = useState('')
  const { rows, cols } = models[map.model]
  const cw = Math.min((w - 38) / cols, (h - 26) / (rows * 2.15))
  const ch = Math.min(cw * 2.48, (h - 26) / rows)
  const fields = sortFields(map.fields)
  const focus = fields.find((f) => f.ic && isInput(f)) ?? fields.find(isInput)
  useEffect(() => {
    const report = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || /^F([1-9]|1[0-2])$/.test(e.key)) {
        e.preventDefault()
        setAid(e.key === 'Enter' ? 'ENTER' : 'P' + e.key)
      }
    }
    window.addEventListener('keydown', report)
    return () => window.removeEventListener('keydown', report)
  }, [])
  return (
    <>
      <div className="sim" ref={ref}>
        {cw > 0 && (
          <div className="board" style={cellVars(cw, ch, rows, cols)}>
            {fields.map((f) => (
              <div key={f.id} className={fieldClasses(f)} style={styling(f)}>
                {isInput(f) ? (
                  <input
                    aria-label={f.name || 'Input'}
                    autoFocus={f.id === focus?.id}
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={f.length}
                    type={f.intensity === 'DRK' ? 'password' : 'text'}
                    defaultValue={initial(f)}
                    onChange={(e) => {
                      if (f.numeric) e.target.value = e.target.value.replace(/[^0-9]/g, '')
                    }}
                  />
                ) : (
                  <div className="chars">{contents(f, true)}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <footer className="sim-foot">
        <span>Local preview · Tab between fields, then try Enter or F1–F12.</span>
        <strong>{aid ? 'Last key · ' + aid : 'No host connection'}</strong>
      </footer>
    </>
  )
}
