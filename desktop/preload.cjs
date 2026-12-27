const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desk', {
  manageCat: (action, id) => ipcRenderer.invoke('manage-cat', action, id),
  exportSkins: (ids) => ipcRenderer.invoke('export-skins', ids),
  createSkin: (skin) => ipcRenderer.invoke('create-skin', skin),
  locateEyes: (image) => ipcRenderer.invoke('photo-landmarks', image),
  hit: (value) => ipcRenderer.send('pet-hit', value),
  skinIcons: token => ipcRenderer.invoke('cursor-icons',token),
  copyPetPrompt: () => ipcRenderer.invoke('copy-pet-prompt'),
  cursorSkin: (action,v) => ipcRenderer.invoke('cursor-skin',action,v),
  playground: value => ipcRenderer.send('playground', value),
  state: () => ipcRenderer.invoke('state'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  set: (key, value) => ipcRenderer.invoke('set', key, value),
  act: (action) => ipcRenderer.invoke('act', action),
  on: (channel, fn) => {
    if (channel === 'gesture') {
      ipcRenderer.on('gestures', (_, events) => events.forEach(event => fn(event)))
    } else if (['state', 'update', 'gestures', 'visible', 'demo', 'geometry', 'pointer-location'].includes(channel))
      ipcRenderer.on(channel, (_, value) => fn(value))
  }
})
