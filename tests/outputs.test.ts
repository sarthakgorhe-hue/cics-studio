import assert from 'node:assert/strict'
import test from 'node:test'
import { strFromU8, unzipSync } from 'fflate'
import { bms, archive, copybook, outputs, projectFile } from '../src/generate'
import { blank, freeAt, newField, parseProject, project, validate } from '../src/model'
import { starter, templates, templateProject } from '../src/templates'

for (const [i, [title]] of templates.entries()) {
  test(title + ' round trip and record limits', () => {
    const p = templateProject(i)
    assert.deepEqual(parseProject(projectFile(p)), p)
    if (i === templates.length - 1) {
      assert.match(validate(p)[0].message, /Add a field/)
      return
    }
    assert.deepEqual(validate(p), [])
    const files = outputs(p)
    const zip = unzipSync(archive(files))
    assert.equal(Object.keys(zip).length, 7)
    for (const file of files) {
      assert.equal(strFromU8(zip[file.name]), file.content)
      if (!['bms', 'cbl', 'cpy', 'jcl'].includes(file.ext)) continue
      const lines = file.content.split('\r\n')
      lines.forEach((s, n) => {
        assert.ok(s.length <= 72, 'Record overflow ' + s)
        if (s.length === 72) {
          assert.equal(s[71], 'X')
          assert.ok(lines[n + 1].startsWith(' '.repeat(15)))
        }
      })
    }
    assert.ok(files[2].content.includes(files[0].content))
    const text = files[5].content.split('\r\n')
    assert.equal(text.length, 25)
    text.slice(0, 24).forEach((row) => assert.equal(row.length, 80))
    const cpy = copybook(p)
    const sizes = cpy
      .split(/^       01 /m)
      .slice(1)
      .map((block) =>
        block
          .split('\r\n')
          .filter((l) => l.startsWith('           02') && l.includes('PIC'))
          .reduce((n, l) => n + (l.includes('COMP.') ? 2 : Number(l.match(/X\((\d+)\)/)?.[1] ?? 1)), 0),
      )
    const expected = 12 + p.maps[0].fields.filter((f) => f.name).reduce((n, f) => n + f.length + 3, 0)
    assert.deepEqual(sizes, [expected, expected])
  })
}
test('data column, attribute column, input delimiters and wrap', () => {
  const p = project('Test', 'TSTSET', [blank()])
  const m = p.maps[0],
    f = newField('input', 1, 4)
  f.length = 3
  m.fields.push(f)
  assert.match(bms(p), /POS=\(1,3\),LENGTH=3/)
  assert.match(bms(p), /POS=\(1,7\),LENGTH=0/)
  const next = newField('label', 1, 8)
  m.fields.push(next)
  assert.doesNotMatch(bms(p), /LENGTH=0/)
  next.col = 7
  assert.equal(freeAt(m, next), false)
  assert.match(validate(p)[0].message, /overlap/)
  f.row = 24
  f.col = 78
  assert.match(bms(p), /POS=\(1,1\),LENGTH=0/)
  assert.deepEqual(validate(p), [])
})
test('long literal preserves quotes, ampersands and spaces across continuations', () => {
  const p = project('Test', 'TSTSET', [blank('MAP01', 3)])
  const f = newField('label', 3, 3)
  f.value = "D'Angelo & Smith       ".repeat(5)
  f.length = f.value.length
  p.maps[0].fields.push(f)
  const src = bms(p).replace(/X\r\n {15}/g, '')
  assert.ok(src.includes("INITIAL='" + f.value.replaceAll("'", "''").replaceAll('&', '&&') + "'"))
})
test('extended attributes, multiple maps and dynamic options', () => {
  const p = starter()
  p.dynamic = true
  const m = blank('EMPTY')
  m.fields.push(newField('numeric', 2, 2))
  p.maps.push(m)
  assert.match(bms(p), /DSATTS=\(COLOR,HILIGHT\)/)
  assert.match(copybook(p), /CUSTIDC\s+PIC X\.\r\n\s+02  CUSTIDH\s+PIC X\./)
  assert.match(copybook(p), /01  EMPTYO REDEFINES EMPTYI\./)
  assert.deepEqual(validate(p), [])
  m.fields[0].name = 'CUSTID'
  assert.match(validate(p)[0].message, /already used/)
})
test('invalid names, bounds, duplicate IC, malformed input and unsafe text', () => {
  const p = starter()
  p.mapset = '1BAD'
  const f = p.maps[0].fields[0]
  f.row = 25
  f.length = 2
  f.ic = true
  f.value = 'x\nxx'
  assert.ok(validate(p).length >= 5)
  for (const source of [
    '{}',
    '[]',
    projectFile(p).replace('"1BAD"', '"../a"'),
    projectFile(p).replace('"label"', '"bad"'),
  ]) {
    assert.throws(() => parseProject(source))
  }
})
test('COBOL pictures match field size, with V taking no stored position', () => {
  const p = starter()
  const f = p.maps[0].fields.find((f) => f.name === 'CUSTID')!
  Object.assign(f, { length: 6, picIn: '9(4)V99', picOut: 'ZZ9.99', outline: 'BOX' })
  assert.deepEqual(validate(p), [])
  assert.match(bms(p), /PICIN='9\(4\)V99'/)
  assert.match(bms(p), /OUTLINE=BOX/)
  assert.match(copybook(p), /CUSTIDO\s+PIC ZZ9\.99\./)
  f.picOut = 'ZZ9.9'
  assert.match(validate(p)[0].message, /PICOUT/)
})
