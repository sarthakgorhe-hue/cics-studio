import fs from 'node:fs'
import { starter, templates, templateProject } from '../src/templates'
import { archive, outputs, projectFile } from '../src/generate'
import { validate } from '../src/model'

const folder = 'build/examples'
fs.mkdirSync(folder, { recursive: true })
const p = starter()
for (const [i, [title]] of templates.entries()) {
  if (i === templates.length - 1) continue
  const project = i === 0 ? p : templateProject(i)
  if (validate(project).length) throw new Error('Invalid template ' + title)
  fs.writeFileSync(folder + '/' + project.maps[0].name + '.cics.json', projectFile(project))
}
fs.mkdirSync('release', { recursive: true })
fs.writeFileSync('release/CUSTSET-sample.zip', archive(outputs(p)))
