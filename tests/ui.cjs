const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { unzipSync, strFromU8 } = require('fflate')
const http = require('node:http')
const { join } = require('node:path')
const { existsSync } = fs
const temp = join(process.cwd(), 'build', 'ui')
fs.mkdirSync(temp, { recursive: true })
async function run() {
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html')
    res.end(fs.readFileSync('dist/CICS-Studio.html'))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.setDefaultTimeout(3500)
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const shot = (name) => page.screenshot({ path: join(temp, name + '.png') })
  const prop = (name) => page.getByLabel(name, { exact: true }).first()
  const attr = async (name) => prop(name).inputValue()
  const waitField = async (name, v) => {
    await page.waitForFunction(
      ([label, val]) =>
        [...document.querySelectorAll('.properties label')].some(
          (l) => l.firstChild.textContent === label && l.querySelector('input')?.value === val,
        ),
      [name, v],
    )
  }
  const type = async (name, value) => {
    await prop(name).fill(value)
    await prop(name).press('Tab')
  }
  const download = async (trigger) => {
    const [d] = await Promise.all([page.waitForEvent('download'), trigger()])
    const dest = join(temp, d.suggestedFilename())
    await d.saveAs(dest)
    return dest
  }
  try {
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.waitForSelector('.board')
    await page.evaluate(() => document.fonts.ready)
    await shot('design')
    assert.equal(await attr('Field name'), 'CUSTID')
    await click('Preview')
    await page.getByRole('textbox', { name: 'CUSTID' }).fill('12345')
    await page.keyboard.press('F5')
    await page.getByText('Last key · PF5').waitFor()
    await shot('preview')
    await page.keyboard.press('Escape')
    await click('Generate files')
    await shot('generate')
    const zip = unzipSync(fs.readFileSync(await download(() => click('Download ZIP (7)'))))
    assert.equal(Object.keys(zip).length, 7)
    assert.match(strFromU8(zip['CUSTSET.bms']), /POS=\(5,23\),LENGTH=10/)
    await click('Source')
    await page.getByLabel('Source file').selectOption('1')
    assert.match(await page.locator('pre').innerText(), /CUSTIDF/)
    await shot('source')
    await click('Design')
    await click('Templates')
    await shot('templates')
    await page.getByText('Blank screen', { exact: true }).click()
    const board = page.locator('.board')
    await board.waitFor()
    const rect = await board.boundingBox(),
      cw = rect.width / 80,
      ch = rect.height / 24
    const pos = (row, col) => ({ x: cw * (col - 0.5), y: ch * (row - 0.5) })
    await page
      .locator('.tool')
      .filter({ hasText: 'Input field' })
      .dragTo(board, { targetPosition: pos(4, 12) })
    assert.equal(await attr('Row'), '4')
    assert.equal(await attr('Column'), '12')
    await type('Field name', 'accnum')
    assert.equal(await attr('Field name'), 'ACCNUM')
    await type('Length', '10')
    await type('Initial value', '12345')
    const field = page.locator('[data-name="ACCNUM"]')
    let box = await field.boundingBox()
    await page.mouse.move(box.x + cw * 1.5, box.y + ch / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + cw * 4.5, box.y + ch * 2.5, { steps: 6 })
    await page.mouse.up()
    await waitField('Row', '6')
    assert.equal(await attr('Column'), '15')
    const handle = await field.locator('.handle.end').boundingBox()
    await page.mouse.move(handle.x + 3, handle.y + 3)
    await page.mouse.down()
    await page.mouse.move(handle.x + 3 + 2 * cw, handle.y + 3, { steps: 6 })
    await page.mouse.up()
    await waitField('Length', '12')
    await page.keyboard.press('Control+d')
    assert.equal(await page.locator('.board .field').count(), 2)
    await page.keyboard.press('Control+z')
    assert.equal(await page.locator('.board .field').count(), 1)
    await page.keyboard.press('Control+y')
    assert.equal(await page.locator('.board .field').count(), 2)
    await page.keyboard.press('Delete')
    assert.equal(await page.locator('.board .field').count(), 1)
    await click('Text label')
    await board.click({ position: pos(6, 10) })
    await type('Display text', 'Account ID')
    await click('Generate files')
    await page.getByText(/overlaps ACCNUM|ACCNUM overlaps/).waitFor()
    await shot('issues')
    await click('Close')
    await type('Column', '3')
    await click('No issues')
    await click('Close')
    await click('Add map')
    await page.locator('.gallery').getByText('Sign on', { exact: true }).last().click()
    await click('Preview')
    assert.equal(await page.getByLabel('PASSWD').getAttribute('type'), 'password')
    await page.keyboard.press('Escape')
    await page.locator('[title="Switch or manage maps"]').click()
    await page.getByText('MAP01', { exact: true }).first().click()
    await prop('Terminal size').selectOption('3')
    await type('Map name', 'NEWMAP')
    await type('Mapset name', 'NEWSET')
    await page.getByRole('switch', { name: /Dynamic/ }).click()
    const project = await download(() => click('Save project (Ctrl+S)'))
    const data = JSON.parse(fs.readFileSync(project))
    assert.equal(data.maps.length, 2)
    assert.equal(data.maps[0].fields[0].value, '12345')
    assert.equal(data.maps[0].model, 3)
    assert.equal(data.dynamic, true)
    await page.reload()
    await page.getByText('NEWMAP', { exact: true }).waitFor()
    await page.locator('.title-btn').click()
    await page.getByText('New project', { exact: true }).click()
    await page.locator('input[type=file]').setInputFiles(project)
    await page.getByText('NEWMAP', { exact: true }).waitFor()
    await click('Generate files')
    await click('Clear all')
    await page.getByText('COBOL copybook', { exact: true }).click()
    const copy = fs.readFileSync(await download(() => click('Save file')), 'utf8')
    assert.match(copy, /ACCNUMC/)
    assert.match(copy, /SIGNONI/)
    assert.deepEqual(errors, [])
    console.log(
      'Passed drag, resize, edits, selection, undo/redo, validation, templates, preview, storage, reload and file exports.',
    )
  } catch (e) {
    await shot('failure')
    console.error(errors)
    throw e
  } finally {
    await browser.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exit(1)
})
