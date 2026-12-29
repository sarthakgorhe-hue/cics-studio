export const models = [
  { label: 'Model 2', rows: 24, cols: 80 },
  { label: 'Model 3', rows: 32, cols: 80 },
  { label: 'Model 4', rows: 43, cols: 80 },
  { label: 'Model 5', rows: 27, cols: 132 },
]
export const kinds = {
  label: 'Text label',
  input: 'Input field',
  output: 'Output field',
  numeric: 'Numeric field',
  password: 'Password',
  line: 'Separator',
  key: 'Function key',
  message: 'Message',
}
export type Kind = keyof typeof kinds
export const colors = {
  GREEN: '#55ed9f',
  TURQUOISE: '#54dcfa',
  BLUE: '#649bff',
  PINK: '#f28ed5',
  RED: '#ff727d',
  YELLOW: '#ffdb6b',
  NEUTRAL: '#eef3ff',
}
export type Color = keyof typeof colors
export const highlights = {
  OFF: 'None',
  UNDERLINE: 'Underline',
  REVERSE: 'Reverse video',
  BLINK: 'Blink',
}
export const outlines = {
  NONE: 'None',
  BOX: 'Box',
  LEFT: 'Left',
  RIGHT: 'Right',
  OVER: 'Top',
  UNDER: 'Bottom',
  'LEFT,RIGHT': 'Both sides',
  'OVER,UNDER': 'Top and bottom',
}
export const intensities = { NORM: 'Normal', BRT: 'Bright', DRK: 'Dark' }
export const protections = { UNPROT: 'Unprotected', PROT: 'Protected', ASKIP: 'Auto-skip' }
export const justifications = {
  DEFAULT: 'BMS default',
  'LEFT,BLANK': 'Left, blank fill',
  'RIGHT,BLANK': 'Right, blank fill',
  'RIGHT,ZERO': 'Right, zero fill',
  'LEFT,ZERO': 'Left, zero fill',
}
export type Field = {
  id: string
  kind: Kind
  name: string
  row: number
  col: number
  length: number
  value: string
  color: Color
  highlight: keyof typeof highlights
  intensity: keyof typeof intensities
  protection: keyof typeof protections
  numeric: boolean
  ic: boolean
  fset: boolean
  justify: keyof typeof justifications
  outline: keyof typeof outlines
  picIn: string
  picOut: string
}
export type Screen = { id: string; name: string; model: number; fields: Field[] }
export type Project = {
  version: 1
  title: string
  mapset: string
  maps: Screen[]
  freeKB: boolean
  frset: boolean
  alarm: boolean
  dynamic: boolean
}
export type Issue = { message: string; mapId?: string; fieldId?: string }
export const uid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const sortFields = (fields: Field[]) => [...fields].sort((a, b) => a.row - b.row || a.col - b.col)
export const isInput = (f: Field) => f.protection === 'UNPROT'
export const unnamed = (k: Kind) => k === 'label' || k === 'line' || k === 'key'
export const cleanName = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7)
export function unique(prefix: string, used: string[]) {
  let n = 1
  while (true) {
    const tail = String(n++).padStart(2, '0')
    const name = prefix.replace(/\d+$/, '').slice(0, 7 - tail.length) + tail
    if (!used.includes(name)) return name
  }
}
const defaults: Record<Kind, [string, string, number, Color]> = {
  label: ['', 'Text label', 10, 'TURQUOISE'],
  input: ['INPUT', '', 12, 'GREEN'],
  output: ['OUT', '', 16, 'NEUTRAL'],
  numeric: ['NUM', '', 8, 'GREEN'],
  password: ['PASS', '', 12, 'GREEN'],
  line: ['', '-', 28, 'BLUE'],
  key: ['', 'PF3=Exit', 8, 'TURQUOISE'],
  message: ['MSG', 'Enter a message', 40, 'YELLOW'],
}
export function newField(kind: Kind, row: number, col: number, used: string[] = []): Field {
  const [prefix, value, length, color] = defaults[kind]
  const entry = ['input', 'numeric', 'password'].includes(kind)
  return {
    id: uid(),
    kind,
    name: prefix ? unique(prefix, used) : '',
    row,
    col,
    length,
    color,
    value,
    protection: entry ? 'UNPROT' : unnamed(kind) ? 'ASKIP' : 'PROT',
    numeric: kind === 'numeric',
    intensity: kind === 'password' ? 'DRK' : 'NORM',
    highlight: entry && kind !== 'password' ? 'UNDERLINE' : 'OFF',
    ic: false,
    fset: false,
    justify: 'DEFAULT',
    outline: 'NONE',
    picIn: '',
    picOut: '',
  }
}
export function initial(f: Field) {
  return f.kind === 'line' ? (f.value[0] || '-').repeat(f.length) : f.value
}
export const fieldTitle = (f: Field) =>
  f.name || (f.kind === 'line' ? 'Separator' : f.value || kinds[f.kind])
export function blank(name = 'MAP01', model = 0): Screen {
  return { id: uid(), name, model, fields: [] }
}
export function project(title: string, mapset: string, maps: Screen[]): Project {
  return { version: 1, title, mapset, maps, freeKB: true, frset: true, alarm: false, dynamic: false }
}
// A field owns its preceding 3270 attribute. Data starts one column to the right.
export function freeAt(map: Screen, f: Field) {
  const { rows, cols } = models[map.model]
  return (
    f.row >= 1 &&
    f.row <= rows &&
    f.col >= 2 &&
    f.col + f.length - 1 <= cols &&
    !map.fields.some(
      (o) => o.id !== f.id && o.row === f.row && o.col <= f.col + f.length && f.col <= o.col + o.length,
    )
  )
}
export function firstFree(map: Screen, f: Field, from = 1): Field | undefined {
  const { rows, cols } = models[map.model]
  for (let i = 0; i < rows; i++) {
    const row = ((i + from - 1) % rows) + 1
    for (const col of [f.col, ...Array.from({ length: cols }, (_, i) => i + 2)]) {
      const candidate = { ...f, row, col }
      if (freeAt(map, candidate)) return candidate
    }
  }
}
// Restricted single-byte COBOL picture syntax. Count stored positions after
// expanding repetitions. V describes an implied decimal and takes no byte.
export function pictureSize(pic: string, output: boolean) {
  if (!pic || pic.length > 32) return -1
  const expanded = pic.replace(/([XZ9])\(([1-9][0-9]{0,2})\)/g, (_, ch, n) => ch.repeat(+n))
  if (/^X+$/.test(expanded)) return expanded.length
  if (/^9+(V9+)?$/.test(expanded)) return expanded.replace('V', '').length
  if (output && /^\$?Z*9+(\.9+)?$/.test(expanded)) return expanded.length
  return -1
}
export function validate(p: Project) {
  const errors: Issue[] = []
  const names = new Set<string>()
  const check = (name: string, what: string, mapId?: string, fieldId?: string) => {
    if (!/^[A-Z][A-Z0-9]{0,6}$/.test(name))
      errors.push({
        message: what + ' needs 1–7 letters or digits, starting with a letter.',
        mapId,
        fieldId,
      })
    else if (names.has(name))
      errors.push({ message: name + ' is already used in this mapset.', mapId, fieldId })
    names.add(name)
  }
  check(p.mapset, 'Mapset')
  if (/^(CON|AUX|PRN|NUL|COM[1-9]|LPT[1-9])$/.test(p.mapset))
    errors.push({ message: 'This mapset name is reserved on Windows.' })
  for (const m of p.maps) {
    const { cols, rows } = models[m.model]
    check(m.name, 'Map name', m.id)
    if (!m.fields.length) errors.push({ message: 'Add a field to this map.', mapId: m.id })
    let cursor = false
    const occupied = new Map<number, Field>()
    for (const f of sortFields(m.fields)) {
      const err = (message: string) => errors.push({ message, mapId: m.id, fieldId: f.id })
      const title = fieldTitle(f)
      if (!unnamed(f.kind) || f.name) check(f.name, kinds[f.kind], m.id, f.id)
      if (f.row > rows || f.row < 1 || f.col < 2 || f.length < 1 || f.col + f.length - 1 > cols)
        err(title + ' falls outside the map or has no space for its attribute byte.')
      if (f.picIn && pictureSize(f.picIn, false) !== f.length)
        err(title + ' needs a valid PICIN matching the field length.')
      if (f.picOut && pictureSize(f.picOut, true) !== f.length)
        err(title + ' needs a valid PICOUT matching the field length.')
      if (!f.name && (f.picIn || f.picOut)) err('Name this field to use a COBOL picture.')
      if (f.ic && cursor) err('Only one field can have the initial cursor.')
      if (f.ic) cursor = true
      if (f.value.length > f.length) err(title + ' has a value longer than its field.')
      if (!/^[\x20-\x7e]*$/.test(f.value)) err(title + ' needs single-byte printable ASCII text.')
      if (f.kind === 'password' && f.value) err('Remove the password default before generating files.')
      for (let c = f.col - 1; c < f.col + f.length; c++) {
        const address = (f.row - 1) * cols + c
        const other = occupied.get(address)
        if (other) {
          err(
            title +
              ' overlaps ' +
              fieldTitle(other) +
              ' or its attribute on row ' +
              f.row +
              '. Leave at least one blank cell.',
          )
          break
        }
        occupied.set(address, f)
      }
    }
  }
  return errors
}
// Parse only supported project data. Files cannot supply paths, styles or macros.
export function parseProject(data: string): Project {
  const p = JSON.parse(data)
  const bad = () => {
    throw Error('Invalid project. Open a .cics.json file saved by CICS Studio.')
  }
  const bool = (x: unknown) => typeof x === 'boolean'
  const str = (x: unknown, max: number) => typeof x === 'string' && x.length <= max
  const named = (x: unknown) => str(x, 7) && /^[A-Z0-9]*$/.test(String(x))
  const idSet = new Set()
  function id(x: unknown) {
    if (!str(x, 64) || !x || idSet.has(x)) bad()
    idSet.add(x)
  }
  if (
    !p ||
    p.version !== 1 ||
    !str(p.title, 100) ||
    !named(p.mapset) ||
    !Array.isArray(p.maps) ||
    !p.maps.length ||
    p.maps.length > 100 ||
    ![p.freeKB, p.frset, p.alarm, p.dynamic].every(bool)
  )
    bad()
  for (const m of p.maps) {
    id(m.id)
    if (
      !named(m.name) ||
      !Number.isInteger(m.model) ||
      !models[m.model] ||
      !Array.isArray(m.fields) ||
      m.fields.length > 4000
    )
      bad()
    for (const f of m.fields) {
      id(f.id)
      f.picIn ??= ''
      f.picOut ??= ''
      f.outline ??= 'NONE'
      if (
        ![f.picIn, f.picOut].every((s) => str(s, 32) && /^[X9ZV$().]*$/.test(s)) ||
        !named(f.name) ||
        !str(f.value, 256) ||
        ![f.row, f.col, f.length].every((n) => Number.isInteger(n) && n > 0 && n <= 256) ||
        ![f.numeric, f.fset, f.ic].every(bool) ||
        ![
          [kinds, f.kind],
          [outlines, f.outline],
          [colors, f.color],
          [highlights, f.highlight],
          [intensities, f.intensity],
          [protections, f.protection],
          [justifications, f.justify],
        ].every(([obj, key]) => typeof key === 'string' && Object.hasOwn(obj, key))
      )
        bad()
      if (f.kind === 'password') f.value = ''
    }
  }
  return p
}
