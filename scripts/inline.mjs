import fs from 'node:fs'
const read = (name) => fs.readFileSync('dist/' + name, 'utf8')
const page = read('index.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
    (_, file) => '<style>' + read(file) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
    (_, file) =>
      '<script type="module">' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    '<head>',
    `<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; font-src data:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">`,
  )
if (page.includes('./assets/')) throw Error('External assets remain')
fs.writeFileSync('dist/CICS-Studio.html', page)
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'fflate',
  '@fontsource-variable/inter',
  '@fontsource/ibm-plex-mono',
]
const notices = packages
  .map((name) => name + '\n' + fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
fs.writeFileSync('dist/Notices.txt', notices)
fs.appendFileSync('dist/CICS-Studio.html', '\n<!--\n' + notices.replaceAll('--', '- -') + '\n-->\n')
