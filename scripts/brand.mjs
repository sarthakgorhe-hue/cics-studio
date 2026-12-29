import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { NtExecutable, NtExecutableResource, Data, Resource } from 'resedit'

const svg = readFileSync('desktop/mark.svg')
const icons = [16, 24, 32, 48, 64, 128, 256].map((width) => {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng()
  if (width === 256) writeFileSync('build/icon.png', png)
  return new Data.RawIconItem(png, width, width, 32)
})
const exe = NtExecutable.from(readFileSync('build/electron.exe'), { ignoreCert: true })
const resources = NtExecutableResource.from(exe)
const group = Resource.IconGroupEntry.fromEntries(resources.entries)[0]
Resource.IconGroupEntry.replaceIconsForResource(resources.entries, group.id, group.lang, icons)
const vi = Resource.VersionInfo.fromEntries(resources.entries)[0]
for (const lang of vi.getAllLanguagesForStringValues()) {
  vi.setFileVersion(1, 0, 0, 0, lang.lang)
  vi.setProductVersion(1, 0, 0, 0, lang.lang)
  vi.setStringValues(lang, {
    FileDescription: 'CICS Studio',
    ProductName: 'CICS Studio',
    InternalName: 'CICS Studio',
    OriginalFilename: 'CICS Studio.exe',
    CompanyName: 'CICS Studio',
    LegalCopyright: 'Includes Electron and open-source components. See licenses.',
  })
}
vi.outputToResourceEntries(resources.entries)
resources.outputResource(exe)
writeFileSync('build/CICS Studio.exe', Buffer.from(exe.generate()))
