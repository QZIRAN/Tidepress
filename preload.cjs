const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('press',{
 start:()=>ipcRenderer.send('start'),stop:()=>ipcRenderer.send('stop'),
 listen:fn=>ipcRenderer.on('state',(_,data)=>fn(data))
})
