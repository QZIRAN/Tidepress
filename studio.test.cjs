// Synthetic only. No production main process, SDK instance, camera or API key.
delete process.env.PRESAGE_API_KEY
const {app,BrowserWindow,ipcMain}=require('electron')
const assert=require('node:assert/strict')
const path=require('node:path')
const {setTimeout:wait}=require('node:timers/promises')
const {Metrics}=require('@smartspectra/node-sdk/messages')
const {gate}=require('./signal.cjs')
const timeout=setTimeout(()=>app.exit(2),90000)
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{
  preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,
  sandbox:true,backgroundThrottling:false
 }})
 const web=win.webContents
 const run=source=>web.executeJavaScript(source)
 let stops=0,ts=0
 const read=gate()
 ipcMain.on('stop',()=>{
  stops++
  web.send('state',{status:'Synthetic test stopped'})
 })
 await win.loadFile(path.join(__dirname,'index.html'))
 await run(`document.title='SYNTHETIC TEST • No camera'
  document.querySelector('h1').textContent='SYNTHETIC TEST'
  by('speed').value='3000'
  by('speed').onchange()
  by('cam').focus()`)
 async function sample(score,delta=100){
  ts+=delta
  const expression=[{timestamp:ts*1000,stable:true,scores:[{type:5,confidence:score}]}]
  const sample=read(Metrics.encode({face:{expression}}).finish())
  assert.ok(sample)
  web.send('state',{live:true,...sample})
  await run('void 0')
 }
 const state=()=>run(`[by('title').textContent,by('mode').textContent,document.activeElement.id]`)
 const key=code=>run(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'${code}',bubbles:true}))`)
 await sample(5)
 assert.equal(await run("by('switch').textContent"),'SmartSpectra · Expression switch')
 assert.equal(await run("by('mode').textContent.includes('%')||by('switch').textContent.includes('%')"),false)
 await sample(90)
 await wait(1700)
 assert.equal((await state())[1],'Camera on · Waiting for stable signal')
 assert.equal(await run("by('switch').textContent"),'Check lighting or use Space')
 await sample(90,450)
 assert.equal((await state())[1],'Camera on · Relax to rearm')
 await sample(5)
 await run('schedule()')
 assert.deepEqual(await state(),['Apricot sun','Camera on · Ready · Smile to select','lock'])
 // Let a real 3 second cycle boundary fall inside a 400 ms hold.
 for(let i=0;i<5;i++){await wait(510);await sample(5,510)}
 await sample(90)
 await wait(530)
 assert.deepEqual(await state(),['Apricot sun','Camera on · Holding · Keep smiling','lock'])
 await sample(90,530)
 assert.equal((await state())[0],'Quiet bay')
 await sample(90,500)
 assert.equal((await state())[0],'Quiet bay')
 await sample(5);await sample(90)
 await key('KeyP')
 await sample(90,450)
 assert.equal((await state())[0],'Quiet bay')
 await key('KeyP')
 await sample(5);await sample(90)
 await key('Space')
 await sample(90,450)
 assert.equal((await state())[0],'Paper sail')
 await sample(5);await sample(90);await sample(90,400)
 assert.equal((await state())[0],'Ripple')
 await sample(5);await sample(90);await sample(90,400)
 for(let i=0;i<20&&stops===0;i++)await wait(25)
 assert.equal(stops,1)
 assert.equal(await run("by('switch').textContent"),'')
 assert.deepEqual((await state()).slice(0,2),['Your print','Synthetic test stopped'])
 assert.ok(await run("document.activeElement===by('save')&&by('cam').disabled"))
 await run(`void (HTMLAnchorElement.prototype.click=function(){
  if(this.download==='tidepress.png')window.syntheticOutput=this.href
 })`)
 await run("by('undo').click()")
 assert.deepEqual((await state()).slice(2),['lock'])
 await key('KeyP')
 assert.equal(await run("by('speed').value"),'0')
 await key('KeyP')
 assert.equal(await run("by('speed').value"),'3000')
 console.log('PASS synthetic protobuf → switch → Electron IPC → four layers → PNG and stop')
 await run("by('lock').click();by('lock').click();by('speed').value='0';by('speed').onchange()")
 for(const width of [320,375,768,781,1040,1366]){
  win.setContentSize(width,800)
  const overflow=await run("document.documentElement.scrollWidth-innerWidth")
  assert.ok(overflow<=0,'Horizontal overflow at '+width)
 }
 console.log('PASS layout at six window widths')
 const hashes=new Set()
 for(let index=0;index<81;index++){
  const hash=await run(`(async()=>{
   const selection=${JSON.stringify([27,9,3,1].map(divisor=>Math.floor(index/divisor)%3))}
   for(const i of selection)by('choices').children[i].click()
   window.syntheticOutput=''
   by('save').click()
   const href=window.syntheticOutput
   if(!href.startsWith('data:image/png;base64,'))throw Error('No PNG')
   const data=new TextEncoder().encode(href)
   by('lock').click()
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join(',')
  })()`)
  hashes.add(hash)
 }
 assert.equal(hashes.size,81)
 console.log('PASS all 81 selections yield distinct PNG files')
 clearTimeout(timeout)
 app.exit(0)
}).catch(err=>{console.error(err);app.exit(1)})
