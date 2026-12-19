const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const {Metrics}=require('@smartspectra/node-sdk/messages')
const settle=()=>new Promise(resolve=>setImmediate(resolve))

// Exercise the actual main-process entry point with no Electron or native capture.
async function harness({key='dummy',answer=1,fail=false}={}){
 const app=new EventEmitter(), ipcMain=new EventEmitter()
 const sessions=[], messages=[], timers=new Map(), dialogs=[]
 let win,exit
 app.whenReady=()=>Promise.resolve()
 app.exit=code=>{exit=code}
 class BrowserWindow extends EventEmitter{
  constructor(){
   super()
   win=this
   this.webContents=Object.assign(new EventEmitter(),{
    setWindowOpenHandler(){}, send:(_,data)=>messages.push(data)
   })
  }
  isDestroyed(){return !!this.dead}
  isFocused(){return true}
  loadFile(){}
  destroy(){this.dead=true}
 }
 class FakeSDK extends EventEmitter{
  constructor(options){super();this.options=options;sessions.push(this);this.destroyed=0}
  useCamera(id){assert.equal(id,'synthetic')}
  start(){this.started=true;if(fail)throw Error('private detail')}
  async destroy(){this.destroyed++}
 }
 const dialog={showMessageBox:async(_,opts)=>{
  dialogs.push(opts)
  return {response:await answer}
 }}
 const modules={'electron':{app,BrowserWindow,ipcMain,dialog},'node:path':require('node:path'),
  '@smartspectra/node-sdk':{SmartSpectraSDK:FakeSDK,CameraSelection:{default:'synthetic'}},
  './signal.cjs':require('./signal.cjs')}
 const env={PRESAGE_API_KEY:key}
 vm.runInNewContext(readFileSync(__dirname+'/main.cjs','utf8'),{
  __dirname,process:{env},require(name){assert.ok(Object.hasOwn(modules,name));return modules[name]},
  setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}
 })
 await settle()
 assert.equal(env.PRESAGE_API_KEY,undefined)
 return {win,sessions,messages,timers,dialogs,get exit(){return exit},
  request:(action='start',sender=win.webContents)=>ipcMain.emit(action,{sender})}
}
test('no auto-start, no key, denied consent, foreign IPC',async()=>{
 for(const options of [{key:''},{answer:0},{}]){
  const h=await harness(options)
  assert.equal(h.sessions.length,0)
  h.request('start',Object.keys(options).length?undefined:{})
  await settle()
  assert.equal(h.sessions.length,0)
  assert.equal(h.dialogs.length,options.answer===0?1:0)
  if(h.dialogs.length)assert.equal(h.dialogs[0].defaultId,0)
 }
})
test('stop revokes a pending request and repeated clicks prompt once',async()=>{
 const decision=Promise.withResolvers()
 const h=await harness({answer:decision.promise})
 h.request();h.request();h.request('stop')
 decision.resolve(1)
 await settle()
 assert.equal(h.dialogs.length,1)
 assert.equal(h.sessions.length,0)
})
test('synthetic SDK packet reaches renderer only as a switch event and phase',async()=>{
 const h=await harness()
 h.request();await settle()
 const sdk=h.sessions[0]
 assert.equal(sdk.options.enableTelemetry,false)
 assert.equal(sdk.started,true)
 const expression=[0,90,90].map((confidence,i)=>({stable:true,timestamp:500000*i,scores:[{type:5,confidence}]}))
 sdk.emit('metrics',Metrics.encode({face:{expression}}).finish())
 assert.equal(JSON.stringify(h.messages.at(-1)),JSON.stringify({live:true,hit:true,phase:'release'}))
 h.request('stop');await settle()
})
for(const event of ['stop','blur','close','timeout','render-process-gone','did-start-loading','error','bad packet','start failure']){
 test('synthetic capture teardown • '+event,async()=>{
  const h=await harness({fail:event==='start failure'})
  h.request();await settle()
  const sdk=h.sessions[0]
  switch(event){
   case 'stop':h.request('stop');break
   case 'blur':h.win.emit('blur');break
   case 'close':h.win.emit('close',{preventDefault(){}});break
   case 'timeout':{
    const [expire,ms]=[...h.timers][0]
    assert.equal(ms,120000);expire();break
   }
   case 'error':sdk.emit('error',123,'private detail');break
   case 'bad packet':sdk.emit('metrics',Buffer.from([0xff]));break
   case 'start failure':break
   default:h.win.webContents.emit(event)
  }
  await settle()
  assert.equal(sdk.destroyed,1)
  assert.equal(h.timers.size,0)
  assert.equal(h.exit,undefined)
  if(event==='close')assert.ok(h.win.dead)
  const count=h.messages.length
  sdk.emit('metrics',Buffer.alloc(0))
  assert.equal(h.messages.length,count)
  assert.doesNotMatch(JSON.stringify(h.messages),/private detail|dummy/)
 })
}
test('disconnected renderer cannot prevent shutdown',async()=>{
 const h=await harness()
 h.request();await settle()
 h.win.webContents.send=()=>{throw Error('renderer gone')}
 h.win.webContents.emit('render-process-gone')
 await settle()
 assert.equal(h.sessions[0].destroyed,1)
})
test('destroy rejection requests process exit and never announces camera off',async()=>{
 const h=await harness()
 h.request();await settle()
 h.sessions[0].destroy=async()=>{throw Error('fake shutdown error')}
 h.request('stop');await settle()
 assert.equal(h.exit,1)
 assert.equal(h.messages.at(-1).status,'Stopping…')
})
test('slow shutdown blocks another session and discards late callbacks',async()=>{
 const h=await harness(), drain=Promise.withResolvers()
 h.request();await settle()
 const sdk=h.sessions[0]
 sdk.destroy=()=>drain.promise
 h.request('stop');await settle()
 h.request();sdk.emit('metrics',Buffer.alloc(0));await settle()
 assert.equal(h.sessions.length,1)
 assert.equal(h.messages.at(-1).status,'Stopping…')
 drain.resolve();await settle()
 assert.equal(h.messages.at(-1).status,'Camera off')
})
test('only fresh stable input extends the inactivity timeout, never the hard limit',async()=>{
 const h=await harness()
 h.request();await settle()
 const sdk=h.sessions[0]
 const timer=ms=>[...h.timers].find(([,delay])=>delay===ms)?.[0]
 const hard=timer(120000), initial=timer(20000)
 assert.ok(initial&&hard)
 function emit(timestamp,stable){
  const expression=[{timestamp,stable,scores:[{type:5,confidence:8}]}]
  sdk.emit('metrics',Metrics.encode({face:{expression}}).finish())
 }
 emit(100,true)
 const renewed=timer(20000)
 assert.ok(renewed&&renewed!==initial)
 emit(100,true)
 emit(200,false)
 sdk.emit('metrics',Buffer.alloc(0))
 assert.equal(timer(20000),renewed)
 assert.equal(timer(120000),hard)
 for(const message of h.messages){
  assert.ok(message.live)
  assert.ok(Object.keys(message).every(k=>['live','hit','phase'].includes(k)))
 }
 renewed();await settle()
 assert.equal(sdk.destroyed,1)
 assert.equal(h.timers.size,0)
 assert.match(h.messages.at(-1).status,/No stable signal/)
 h.request();await settle()
 renewed();hard();await settle()
 assert.equal(h.sessions[1].destroyed,0)
 h.request('stop');await settle()
})
