const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('permissionGuide', {
  read: () => ipcRenderer.invoke('permission:read'),
  act: (action) => ipcRenderer.invoke('permission:action', action),
  drag: () => ipcRenderer.send('permission:drag'),
  onChange: (fn) =>
    ipcRenderer.on('permission:changed', (_, state) => fn(state))
})
