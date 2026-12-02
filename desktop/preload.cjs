const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desk', {
  createSkin: (skin) => ipcRenderer.invoke('create-skin', skin),
  locateEyes: (image) => ipcRenderer.invoke('photo-landmarks', image),
  state: () => ipcRenderer.invoke('state'),
  set: (key, value) => ipcRenderer.invoke('set', key, value),
  act: (action) => ipcRenderer.invoke('act', action),
  on: (channel, fn) => {
    if (['state', 'gesture', 'visible', 'demo', 'geometry'].includes(channel))
      ipcRenderer.on(channel, (_, value) => fn(value))
  }
})
