const {app,BrowserWindow,ipcMain,dialog}=require('electron')
const path=require('node:path')
const key=process.env.PRESAGE_API_KEY
delete process.env.PRESAGE_API_KEY
let win,active,closing,timer,pending,signalTimeout
function send(data){
 // Renderer loss must never interrupt camera teardown.
 try{
  if(win&&!win.isDestroyed())win.webContents.send('state',data)
 }catch{
  if(active)stop()
 }
}
async function stop(reason='Camera off'){
 pending=null
 if(closing)return closing
 clearTimeout(timer)
 clearTimeout(signalTimeout)
 const old=active
 active=null
 if(!old)return send({status:reason})
 send({status:'Stopping…'})
 closing=Promise.resolve().then(()=>old.destroy()).then(()=>send({status:reason}),()=>app.exit(1)).finally(()=>closing=null)
 return closing
}
function trusted(event){return win&&!win.isDestroyed()&&event.sender===win.webContents}
ipcMain.on('stop',event=>{if(trusted(event))stop()})
ipcMain.on('start',async event=>{
 if(!trusted(event)||pending||active||closing||!win.isFocused())return
 if(!key)return send({status:'Camera off · Set PRESAGE_API_KEY locally first'})
 const request=pending=Symbol()
 let decision
 try{
  decision=await dialog.showMessageBox(win,{type:'question',title:'Camera permission',message:'Use the default camera for up to two minutes?',detail:'Only continue alone, with your own consent and confirmed free credits. Presage authenticates online and meters use. Requests may be linked to your account. Expression analysis runs locally. Only switch states reach the interface. Capture stops after 20 seconds without a stable signal. SDK telemetry is disabled. No recording or AI insights. Escape stops capture.',buttons:['Cancel','I consent · start camera'],defaultId:0,cancelId:0})
 }catch{
  if(pending===request)stop('Camera off · consent unavailable')
  return
 }
 if(pending!==request)return
 pending=null
 if(decision.response!==1||!trusted(event)||active||closing||!win.isFocused())return
 try{
  const {SmartSpectraSDK,CameraSelection}=require('@smartspectra/node-sdk')
  const {gate,options}=require('./signal.cjs')
  const read=gate()
  const sdk=active=new SmartSpectraSDK({...options,apiKey:key})
  function watchSignal(){
   clearTimeout(signalTimeout)
   signalTimeout=setTimeout(()=>{
    if(active===sdk)stop('Camera off · No stable signal for 20 seconds. Try better lighting or use Space.')
   },20000)
  }
  sdk.on('metrics',buf=>{
   if(active!==sdk)return
   try{
    const sample=read(buf)
    if(!sample)return
    const {hit,phase}=sample
    if(phase!=='waiting')watchSignal()
    send({live:true,hit,phase})
   }catch{stop('Stopped · invalid packet')}
  })
  sdk.on('error',()=>{if(active===sdk)stop('Stopped · check camera, key and credits')})
  sdk.useCamera(CameraSelection.default)
  send({live:true,phase:'waiting'})
  if(active!==sdk)return
  sdk.start()
  if(active===sdk){
   timer=setTimeout(()=>{if(active===sdk)stop('Camera off · Two-minute limit reached')},120000)
   watchSignal()
  }
 }catch{stop('Camera unavailable · check setup')}
})
app.whenReady().then(()=>{
 win=new BrowserWindow({width:1100,height:840,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 for(const event of ['render-process-gone','did-start-loading']){
  win.webContents.on(event,()=>{if(active||pending)stop()})
 }
 win.on('blur',()=>{if(active)stop()})
 win.on('close',e=>{
  pending=null
  if(active||closing){
   e.preventDefault()
   stop().then(()=>{if(!win.isDestroyed())win.destroy()})
  }
 })
 win.loadFile(path.join(__dirname,'index.html'))
})
app.on('window-all-closed',()=>app.quit())
