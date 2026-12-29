const { _electron: electron } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const temp = path.resolve('build/desktop-test')
fs.mkdirSync(temp, { recursive: true })
for (const file of ['package.json', 'main.cjs', 'preload.cjs'])
  fs.copyFileSync(path.join('desktop', file), path.join(temp, file))
fs.copyFileSync('dist/CICS-Studio.html', path.join(temp, 'CICS-Studio.html'))
fs.copyFileSync('build/icon.png', path.join(temp, 'icon.png'))

async function run() {
  const app = await electron.launch({
    executablePath: process.env.ELECTRON_PATH || path.resolve('build/linux/electron'),
    args: [
      '--ozone-platform=headless',
      '--disable-gpu',
      '--user-data-dir=' + fs.mkdtempSync(path.join(temp, 'profile-')),
      temp,
    ],
    timeout: 14000,
  })
  try {
    const page = await app.firstWindow({ timeout: 7000 })
    page.setDefaultTimeout(5000)
    await page.waitForSelector('.board')
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal(await page.title(), 'Customer Inquiry — CICS Studio')
    assert.equal(await page.evaluate(() => typeof window.cicsDesktop?.save), 'function')
    assert.equal(await page.evaluate(() => typeof window.require), 'undefined')
    // Stub the system picker only, preserving IPC and real filesystem writes.
    await app.evaluate(({ dialog }, tmp) => {
      dialog.showSaveDialog = async (_win, options) => ({
        filePath: tmp + '/' + options.defaultPath.split(/[\\/]/).pop(),
      })
    }, temp)
    await page.getByTitle('Save project (Ctrl+S)').click()
    await page.getByText('Project file saved').waitFor()
    const p = JSON.parse(fs.readFileSync(path.join(temp, 'CUSTSET.cics.json')))
    assert.equal(p.maps[0].name, 'CUSTINQ')
    await page.getByText('Generate files').click()
    await page.getByText('Download ZIP (7)').click()
    await page.getByText('CUSTSET.zip exported').waitFor()
    assert.ok(fs.statSync(path.join(temp, 'CUSTSET.zip')).size > 1000)
    console.log('Desktop shell passed local startup, isolated renderer, project save and archive save.')
  } finally {
    await app.close()
  }
}
run().catch((err) => {
  console.error(err)
  process.exit(1)
})
