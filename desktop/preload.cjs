const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('cicsDesktop', {
  save: (name, bytes) => ipcRenderer.invoke('save-file', name, bytes),
})
