import { initial, isInput, models, sortFields, type Field, type Project, type Screen } from './model'
import { strToU8, zipSync } from 'fflate'

const crlf = (lines: string[]) => lines.join('\r\n') + '\r\n'
export const projectFile = (p: Project) => JSON.stringify(p, null, 2) + '\r\n'
export const fileStem = (p: Project) => p.mapset || 'UNTITLD'
export function attr(f: Field) {
  return [f.protection, f.intensity, f.numeric && 'NUM', f.ic && 'IC', f.fset && 'FSET']
    .filter(Boolean)
    .join(',')
}
// HLASM fixed records. Continuations start in column 16, with X in 72.
// Split long quoted operands at column 71 without altering literal spaces.
function macro(label: string, op: string, operands: string[]) {
  const lines: string[] = []
  const indent = ' '.repeat(15)
  let current = label.padEnd(9) + op.padEnd(6 + 1)
  function next() {
    lines.push(current.padEnd(71) + 'X')
    current = indent
  }
  operands.forEach((a, i) => {
    let part = a + (i < operands.length - 1 ? ',' : '')
    if (current.length + part.length > 71 && i) next()
    while (current.length + part.length > 71) {
      const count = 71 - current.length
      current += part.slice(0, count)
      part = part.slice(count)
      next()
    }
    current += part
  })
  lines.push(current)
  return lines
}
function mapSource(m: Screen) {
  const { rows, cols } = models[m.model]
  const lines = macro(m.name, 'DFHMDI', ['SIZE=(' + rows + ',' + cols + ')', 'LINE=1', 'COLUMN=1'])
  const fields = sortFields(m.fields)
  const starts = new Set(fields.map((f) => (f.row - 1) * cols + f.col - 2))
  for (const f of fields) {
    const parms = [
      'POS=(' + f.row + ',' + (f.col - 1) + ')',
      'LENGTH=' + f.length,
      'ATTRB=(' + attr(f) + ')',
      'COLOR=' + f.color,
    ]
    if (f.highlight !== 'OFF') parms.push('HILIGHT=' + f.highlight)
    if (f.outline !== 'NONE')
      parms.push('OUTLINE=' + (f.outline === 'BOX' ? 'BOX' : '(' + f.outline + ')'))
    if (f.picIn) parms.push("PICIN='" + f.picIn + "'")
    if (f.picOut) parms.push("PICOUT='" + f.picOut + "'")
    if (f.justify !== 'DEFAULT') parms.push('JUSTIFY=(' + f.justify + ')')
    if (initial(f))
      parms.push("INITIAL='" + initial(f).replaceAll("'", "''").replaceAll('&', '&&') + "'")
    lines.push(...macro(f.name, 'DFHMDF', parms))
    // An input area extends to the next attribute, even past LENGTH.
    const after = ((f.row - 1) * cols + f.col - 1 + f.length) % (rows * cols)
    if ((isInput(f) || f.highlight !== 'OFF' || f.outline !== 'NONE') && !starts.has(after)) {
      lines.push(
        ...macro('', 'DFHMDF', [
          'POS=(' + (Math.floor(after / cols) + 1) + ',' + ((after % cols) + 1) + ')',
          'LENGTH=0',
          'ATTRB=ASKIP',
        ]),
      )
    }
  }
  return lines
}
export function bms(p: Project) {
  const ctrl = [p.freeKB && 'FREEKB', p.frset && 'FRSET', p.alarm && 'ALARM'].filter(Boolean)
  const args = [
    'TYPE=&SYSPARM',
    'MODE=INOUT',
    'LANG=COBOL2',
    'STORAGE=AUTO',
    'TIOAPFX=YES',
    'MAPATTS=(COLOR,HILIGHT' +
      (p.maps.some((m) => m.fields.some((f) => f.outline !== 'NONE')) ? ',OUTLINE' : '') +
      ')',
  ]
  if (p.dynamic) args.push('DSATTS=(COLOR,HILIGHT)')
  if (ctrl.length) args.push('CTRL=(' + ctrl.join(',') + ')')
  return crlf([
    '* ' + p.mapset + ' - CICS STUDIO / 3270 BMS MAPSET',
    ...macro(p.mapset, 'DFHMSD', args),
    ...p.maps.flatMap((m) => ['*', ...mapSource(m)]),
    '*',
    ...macro('', 'DFHMSD', ['TYPE=FINAL']),
    '         END',
  ])
}
export function copybook(p: Project) {
  const lines = [
    '      * ' + p.mapset + ' - UNALIGNED INOUT / STORAGE=AUTO / TIOAPFX=YES',
    '      * VERIFY AGAINST THE DFHMAPS SYMBOLIC OUTPUT BEFORE USE.',
  ]
  for (const m of p.maps) {
    const named = sortFields(m.fields).filter((f) => f.name)
    const prefix = '           02  FILLER        PIC X(12).'
    lines.push('       01  ' + m.name + 'I.', prefix)
    for (const f of named) {
      const n = f.name
      lines.push(
        '           02  ' + (n + 'L').padEnd(14) + 'PIC S9(4) COMP.',
        '           02  ' + (n + 'F').padEnd(14) + 'PIC X.',
        '           02  FILLER REDEFINES ' + n + 'F.',
        '               03  ' + (n + 'A').padEnd(10) + 'PIC X.',
      )
      if (p.dynamic) lines.push('           02  FILLER        PIC X(2).')
      lines.push(
        '           02  ' + (n + 'I').padEnd(14) + 'PIC ' + (f.picIn || 'X(' + f.length + ')') + '.',
      )
    }
    lines.push('       01  ' + m.name + 'O REDEFINES ' + m.name + 'I.', prefix)
    for (const f of named) {
      lines.push('           02  FILLER        PIC X(3).')
      if (p.dynamic)
        lines.push(
          '           02  ' + (f.name + 'C').padEnd(14) + 'PIC X.',
          '           02  ' + (f.name + 'H').padEnd(14) + 'PIC X.',
        )
      lines.push(
        '           02  ' +
          (f.name + 'O').padEnd(14) +
          'PIC ' +
          (f.picOut || 'X(' + f.length + ')') +
          '.',
      )
    }
  }
  return crlf(lines)
}
function program(p: Project) {
  const name = p.maps[0].name
  return crlf([
    '       IDENTIFICATION DIVISION.',
    '       PROGRAM-ID. CSTDEMO.',
    '       DATA DIVISION.',
    '       WORKING-STORAGE SECTION.',
    '       COPY DFHAID.',
    '       COPY ' + p.mapset + '.',
    '       01  WS-STATE PIC X VALUE "1".',
    '       01  WS-RESP PIC S9(8) COMP.',
    '       PROCEDURE DIVISION.',
    '      * Register your transaction and replace the sample logic.',
    '           IF EIBCALEN > 0',
    '              IF EIBAID = DFHPF3 OR DFHPF12',
    '                 EXEC CICS RETURN END-EXEC',
    '              END-IF',
    '              MOVE LOW-VALUES TO ' + name + 'I',
    '              EXEC CICS RECEIVE MAP("' + name + '")',
    '                   MAPSET("' + p.mapset + '") INTO(' + name + 'I)',
    '                   RESP(WS-RESP) END-EXEC',
    '              IF WS-RESP NOT = DFHRESP(NORMAL) AND',
    '                 WS-RESP NOT = DFHRESP(MAPFAIL)',
    '                 EXEC CICS RETURN END-EXEC',
    '              END-IF',
    '      *       Validate and save inputs before clearing the area.',
    '           END-IF',
    '           MOVE LOW-VALUES TO ' + name + 'O',
    '      *    Populate output fields here.',
    '           EXEC CICS SEND MAP("' + name + '")',
    '                MAPSET("' + p.mapset + '") FROM(' + name + 'O)',
    '                ERASE FREEKB END-EXEC',
    '           EXEC CICS RETURN TRANSID(EIBTRNID)',
    '                COMMAREA(WS-STATE) LENGTH(1) END-EXEC.',
  ])
}
function manifest(p: Project) {
  return crlf([
    'Map,Name,Type,Row,DataColumn,AttributeColumn,Length,ATTRB,Color,Highlight,Justify,Outline,PICIN,PICOUT',
    ...p.maps.flatMap((m) =>
      sortFields(m.fields).map((f) =>
        [
          m.name,
          f.name,
          f.kind,
          f.row,
          f.col,
          f.col - 1,
          f.length,
          attr(f),
          f.color,
          f.highlight,
          f.justify,
          f.outline,
          f.picIn,
          f.picOut,
        ]
          .map((v) => '"' + v + '"')
          .join(','),
      ),
    ),
  ])
}
function textMap(m: Screen) {
  const { rows, cols } = models[m.model]
  const grid = Array.from({ length: rows }, () => Array(cols).fill(' '))
  for (const f of m.fields) {
    const content = f.intensity === 'DRK' ? '' : initial(f).padEnd(f.length, isInput(f) ? '_' : ' ')
    for (let i = 0; i < content.length; i++)
      if (grid[f.row - 1]) grid[f.row - 1][f.col - 1 + i] = content[i]
  }
  return crlf(grid.map((row) => row.join('')))
}
export function outputs(p: Project) {
  const name = fileStem(p)
  const source = bms(p)
  return [
    { ext: 'bms', title: 'BMS mapset', content: source },
    { ext: 'cpy', title: 'COBOL copybook', content: copybook(p) },
    {
      ext: 'jcl',
      title: 'DFHMAPS job template',
      content:
        crlf([
          "//PREPARE JOB (ACCOUNT),'MAP BUILD',CLASS=A,MSGCLASS=X",
          '//* REVIEW JOB CARD, PROC AND LOAD LIBRARY WITH YOUR SITE.',
          '//* SET THE COPY LIBRARY BELOW BEFORE SUBMITTING.',
          '//ASSEM EXEC PROC=DFHMAPS,MAPNAME=' + name + ',RMODE=ANY,',
          '//        DSCTLIB=YOURHLQ.COPYLIB',
          '//SYSUT1 DD *',
        ]) +
        source +
        '/*\r\n//\r\n',
    },
    { ext: 'cbl', title: 'COBOL starter for ' + p.maps[0].name, content: program(p) },
    { ext: 'csv', title: 'Field inventory', content: manifest(p) },
    { ext: 'txt', title: 'Screen layouts', content: p.maps.map(textMap).join('\f\r\n') },
    { ext: 'cics.json', title: 'Editable project', content: projectFile(p) },
  ].map((o) => ({ ...o, name: name + '.' + o.ext }))
}
export type Output = ReturnType<typeof outputs>[number]
export function archive(files: Output[]) {
  return zipSync(Object.fromEntries(files.map((f) => [f.name, strToU8(f.content)])))
}
