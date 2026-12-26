const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('cursorHost',{
  listen(fn){ipcRenderer.on('cursor-frame',(_event,sample)=>fn(sample))}
})
