// Synthetic renderer audit. No production main process or native capture.
delete process.env.PRESAGE_API_KEY
const {app,BrowserWindow}=require('electron')
const path=require('node:path')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
app.disableHardwareAcceleration()
const timeout=setTimeout(()=>app.exit(2),60000)
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{
  preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,
  sandbox:true,backgroundThrottling:false
 }})
 const web=win.webContents,run=source=>web.executeJavaScript(source)
 await win.loadFile(path.join(__dirname,'index.html'))
 await run("by('speed').value='0';by('speed').onchange()")
 await run(readFileSync(require.resolve('axe-core/axe.min.js'),'utf8')+'\n;void 0')
 let violations=0
 async function audit(name){
  const report=await run(`(async()=>{
   const results=await axe.run()
   return {pass:results.passes.length, incomplete:results.incomplete.map(x=>[x.id,x.nodes.map(n=>[n.target,n.failureSummary])]),
    problems:results.violations.map(x=>[x.id,x.nodes.map(n=>n.target.join(' '))])}
  })()`)
  console.log(name,JSON.stringify(report))
  assert.ok(report.pass>10)
  violations+=report.problems.length
 }
 await audit('Manual')
 assert.equal(await run("by('pause').textContent"),'Resume cycle')
 await run("by('pause').click()")
 assert.equal(await run("by('pause').textContent"),'Pause cycle')
 assert.equal(await run('document.activeElement.id'),'lock')
 await run("by('pause').click()")
 web.send('state',{live:true,hit:false,phase:'ready'})
 await run('void 0')
 await audit('Synthetic switch')
 web.send('state',{status:'Camera off'})
 await run("by('lock').click();by('undo').click()")
 assert.equal(await run('document.activeElement.id'),'lock')
 await run("for(let i=0;i<4;i++)by('lock').click()")
 await audit('Complete')
 assert.equal(await run('document.activeElement.id'),'save')
 // Verify the real focused button receives one action, without saving a file.
 await run(`window.saveRequests=0
  HTMLAnchorElement.prototype.click=function(){
   if(this.download==='tidepress.png'&&this.href.startsWith('data:image/png;base64,'))window.saveRequests++
  }
  for(const repeat of [false,true])document.activeElement.dispatchEvent(
   new KeyboardEvent('keydown',{key:' ',code:'Space',repeat,bubbles:true,cancelable:true}))`)
 assert.equal(await run('window.saveRequests'),1)
 assert.equal(await run("document.querySelectorAll('a[href]').length"),0)
 assert.match(await run("canvas.getAttribute('aria-label')"),/^Finished print.*low headland.*boat.*ripples/)
 assert.equal(await run("by('title').textContent"),'Your print')
 assert.equal(await run("by('pause').hidden && by('speed').parentElement.hidden"),true)
 win.setContentSize(340,730)
 await run("by('undo').click()")
 await audit('Narrow window')
 assert.equal(violations,0)
 clearTimeout(timeout)
 app.exit(0)
}).catch(err=>{console.error(err);app.exit(1)})
