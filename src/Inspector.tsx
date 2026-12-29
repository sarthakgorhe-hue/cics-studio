import { Check, ChevronDown, Copy, Trash2, SlidersHorizontal } from 'lucide-react'
import {
  cleanName,
  colors,
  highlights,
  intensities,
  isInput,
  justifications,
  kinds,
  models,
  newField,
  outlines,
  protections,
  unnamed,
  type Field,
  type Project,
  type Screen,
} from './model'
import { IconButton, KindIcon, NumberBox, Select, Toggle } from './controls'

interface Props {
  project: Project
  map: Screen
  field?: Field
  update: (patch: Partial<Field>) => void
  updateMap: (patch: Partial<Screen>) => void
  updateProject: (patch: Partial<Project>) => void
  deselect: () => void
  duplicate: () => void
  remove: () => void
}
const colorNames = {
  GREEN: 'Green',
  TURQUOISE: 'Turquoise',
  BLUE: 'Blue',
  PINK: 'Pink',
  RED: 'Red',
  YELLOW: 'Yellow',
  NEUTRAL: 'Neutral',
}
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group">
      <summary>
        {title}
        <ChevronDown size={15} />
      </summary>
      {children}
    </details>
  )
}
export default function Inspector({
  project: p,
  map: m,
  field: f,
  update,
  updateMap,
  updateProject,
  duplicate,
  remove,
  deselect,
}: Props) {
  const { rows, cols } = models[m.model]
  const used = p.maps.flatMap((s) => s.fields.map((o) => o.name))
  return (
    <aside className="inspector">
      <div className="side-head">
        <strong>Properties</strong>
        {f ? (
          <div className="buttons">
            <IconButton title="Duplicate field (Ctrl+D)" onClick={duplicate}>
              <Copy />
            </IconButton>
            <IconButton title="Delete field (Del)" onClick={remove} className="danger">
              <Trash2 />
            </IconButton>
          </div>
        ) : (
          <SlidersHorizontal size={17} />
        )}
      </div>
      {f ? (
        <div className="properties" key={f.id}>
          <div className="group first">
            <label className="control">
              Field name
              <input
                value={f.name}
                maxLength={7}
                placeholder={unnamed(f.kind) ? 'Unnamed' : 'Required'}
                onChange={(e) => update({ name: cleanName(e.target.value) })}
              />
            </label>
            <Select
              label="Field type"
              value={f.kind}
              values={kinds}
              before={<KindIcon kind={f.kind} />}
              onEdit={(kind) => {
                const base = newField(kind, f.row, f.col, used)
                update({
                  ...base,
                  id: f.id,
                  name: f.name || base.name,
                  length: f.length,
                  ic: f.ic && isInput(base),
                  fset: f.fset,
                  value:
                    kind === 'password' ? '' : kind === 'line' ? '-' : f.kind === 'line' ? '' : f.value,
                })
              }}
            />
            <div className="positions">
              <NumberBox
                label="Row"
                value={f.row}
                min={1}
                max={rows}
                onEdit={(row) => update({ row })}
              />
              <NumberBox
                label="Column"
                value={f.col}
                min={2}
                max={cols}
                onEdit={(col) => update({ col })}
              />
              <NumberBox
                label="Length"
                value={f.length}
                min={1}
                max={cols - 1}
                onEdit={(length) => update({ length })}
              />
            </div>
            {f.kind !== 'password' && (
              <label className="control">
                {f.kind === 'line'
                  ? 'Separator character'
                  : f.kind === 'label' || f.kind === 'key'
                    ? 'Display text'
                    : 'Initial value'}
                <input
                  value={f.value}
                  maxLength={f.kind === 'line' ? 1 : cols - 1}
                  placeholder={f.kind === 'line' ? '-' : 'Blank'}
                  onChange={(e) => {
                    const value = e.target.value
                    update({
                      value,
                      ...(['label', 'key'].includes(f.kind)
                        ? { length: Math.max(1, value.length) }
                        : {}),
                    })
                  }}
                />
              </label>
            )}
          </div>
          <Group title="Appearance">
            <div className="control">
              Color
              <div className="colors">
                {Object.entries(colors).map(([c, hex]) => (
                  <button
                    key={c}
                    className={'swatch ' + (f.color === c ? 'chosen' : '')}
                    title={colorNames[c as keyof typeof colors]}
                    aria-label={colorNames[c as keyof typeof colors]}
                    aria-pressed={f.color === c}
                    style={{ background: hex }}
                    onClick={() => update({ color: c as Field['color'] })}
                  >
                    {f.color === c && <Check size={14} strokeWidth={2.8} />}
                  </button>
                ))}
              </div>
            </div>
            <div className="control">
              Intensity
              <div className="segments">
                {Object.entries(intensities).map(([key, s]) => (
                  <button
                    key={key}
                    disabled={f.kind === 'password'}
                    aria-pressed={f.intensity === key}
                    onClick={() => update({ intensity: key as Field['intensity'] })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <Select
              label="Highlight"
              value={f.highlight}
              values={highlights}
              onEdit={(highlight) => update({ highlight })}
            />
          </Group>
          <Group title="BMS attributes">
            <Select
              label="Protection"
              value={f.protection}
              values={protections}
              onEdit={(protection) =>
                update({
                  protection,
                  ic: protection === 'UNPROT' && f.ic,
                  numeric: protection === 'UNPROT' && f.numeric,
                })
              }
            />
            {isInput(f) && (
              <Toggle label="Initial cursor" hint="IC" value={f.ic} onEdit={(ic) => update({ ic })} />
            )}
            <Toggle
              label="Modified data tag"
              hint="FSET"
              value={f.fset}
              onEdit={(fset) => update({ fset })}
            />
            {isInput(f) && (
              <>
                <Toggle
                  label="Numeric shift"
                  hint="NUM"
                  value={f.numeric}
                  onEdit={(numeric) => update({ numeric })}
                />
                <Select
                  label="Justification"
                  value={f.justify}
                  values={justifications}
                  onEdit={(justify) => update({ justify })}
                />
              </>
            )}
            <Select
              label="Field outline"
              value={f.outline}
              values={outlines}
              onEdit={(outline) => update({ outline })}
            />
            <p className="muted">
              BMS attribute at row {f.row}, column {f.col - 1}. The first character appears in column{' '}
              {f.col}.
            </p>
            <button className="btn secondary" onClick={deselect}>
              <SlidersHorizontal />
              Map settings
            </button>
          </Group>
          {f.name && (
            <Group title="COBOL pictures">
              <label className="control">
                Input picture (PICIN)
                <input
                  value={f.picIn}
                  placeholder={'X(' + f.length + ')'}
                  maxLength={32}
                  onChange={(e) =>
                    update({ picIn: e.target.value.toUpperCase().replace(/[^X9V()]/g, '') })
                  }
                />
              </label>
              <label className="control">
                Output picture (PICOUT)
                <input
                  value={f.picOut}
                  placeholder={'X(' + f.length + ')'}
                  maxLength={32}
                  onChange={(e) =>
                    update({ picOut: e.target.value.toUpperCase().replace(/[^X9VZ().$]/g, '') })
                  }
                />
              </label>
              <p className="muted">
                Blank uses alphanumeric data. Match the field length with X, 9 or 9(4)V99. Output also
                supports edited values like ZZ9.99.
              </p>
            </Group>
          )}
        </div>
      ) : (
        <div className="properties" key={m.id}>
          <Group title="Map settings">
            <label className="control">
              Map name
              <input
                value={m.name}
                maxLength={7}
                onChange={(e) => updateMap({ name: cleanName(e.target.value) })}
              />
            </label>
            <Select
              label="Terminal size"
              value={String(m.model)}
              values={Object.fromEntries(
                models.map(({ label, rows, cols }, i) => [
                  String(i),
                  label + ' · ' + rows + ' × ' + cols,
                ]),
              )}
              onEdit={(i) => updateMap({ model: +i })}
            />
            <p className="muted">
              {m.fields.length} screen elements · {m.fields.filter(isInput).length} unprotected{' '}
              {m.fields.filter(isInput).length === 1 ? 'field' : 'fields'}
            </p>
          </Group>
          <Group title="Project">
            <label className="control">
              Project title
              <input
                value={p.title}
                maxLength={100}
                onChange={(e) => updateProject({ title: e.target.value })}
              />
            </label>
            <label className="control">
              Mapset name
              <input
                value={p.mapset}
                maxLength={7}
                onChange={(e) => updateProject({ mapset: cleanName(e.target.value) })}
              />
            </label>
            <p className="muted">
              Use unique names of up to 7 letters or digits. Start each with a letter.
            </p>
          </Group>
          <Group title="Mapset options">
            <Toggle
              label="Unlock keyboard"
              hint="FREEKB"
              value={p.freeKB}
              onEdit={(freeKB) => updateProject({ freeKB })}
            />
            <Toggle
              label="Reset MDTs"
              hint="FRSET"
              value={p.frset}
              onEdit={(frset) => updateProject({ frset })}
            />
            <Toggle
              label="Sound alarm"
              hint="ALARM"
              value={p.alarm}
              onEdit={(alarm) => updateProject({ alarm })}
            />
            <Toggle
              label="Dynamic attributes"
              hint="DSATTS"
              value={p.dynamic}
              onEdit={(dynamic) => updateProject({ dynamic })}
            />
            <p className="muted">
              Dynamic attributes add color and highlighting bytes to each symbolic field.
            </p>
            <div className="fixed-options">
              LANG=COBOL2
              <br />
              MODE=INOUT
              <br />
              STORAGE=AUTO
              <br />
              TIOAPFX=YES
            </div>
          </Group>
        </div>
      )}
    </aside>
  )
}
