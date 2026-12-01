const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desk', {
  state: () => ipcRenderer.invoke('state'),
  set: (key, value) => ipcRenderer.invoke('set', key, value),
  act: (action) => ipcRenderer.invoke('act', action),
  on: (channel, fn) => {
    if (['state', 'gesture', 'visible', 'demo'].includes(channel))
      ipcRenderer.on(channel, (_, value) => fn(value))
  }
})
