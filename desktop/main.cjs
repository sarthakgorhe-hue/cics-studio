const { app, BrowserWindow, Menu, dialog, ipcMain, session } = require('electron')
const path = require('node:path')
const { writeFile } = require('node:fs/promises')
const { pathToFileURL } = require('node:url')
const page = path.join(__dirname, 'CICS-Studio.html')

app.setAppUserModelId('CICSStudio.Desktop')
app
  .whenReady()
  .then(async () => {
    Menu.setApplicationMenu(null)
    session.defaultSession.setPermissionRequestHandler((wc, permission, answer) => answer(false))
    const win = new BrowserWindow({
      width: 1490,
      height: 960,
      minWidth: 960,
      minHeight: 650,
      show: false,
      backgroundColor: '#f3f5f9',
      title: 'CICS Studio',
      icon: path.join(__dirname, 'icon.png'),
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: false,
      },
    })
    win.webContents.on('will-navigate', (event) => event.preventDefault())
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.once('ready-to-show', () => {
      win.maximize()
      win.show()
    })
    ipcMain.handle('save-file', async (e, name, bytes) => {
      if (
        e.sender !== win.webContents ||
        e.senderFrame?.url !== pathToFileURL(page).href ||
        typeof name !== 'string' ||
        !/^[A-Z0-9]{1,7}\.(zip|cics\.json|bms|cpy|cbl|jcl|csv|txt)$/.test(name) ||
        !(bytes instanceof Uint8Array)
      )
        throw new Error('Unsupported export')
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Save ' + name,
        defaultPath: path.join(app.getPath('documents'), name),
        filters: [
          {
            name: name.substring(name.indexOf('.') + 1).toUpperCase() + ' file',
            extensions: [name.split('.').pop()],
          },
          { name: 'All files', extensions: ['*'] },
        ],
      })
      if (canceled || !filePath) return false
      await writeFile(filePath, bytes)
      return true
    })
    await win.loadFile(page)
  })
  .catch((err) => {
    dialog.showErrorBox('CICS Studio could not start', err.message)
    app.quit()
  })
app.on('window-all-closed', () => app.quit())
