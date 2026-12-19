const by=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
const layers=[['Apricot sun','Moonrise','Coral dusk'],['Quiet bay','Twin cliffs','Island chain'],['Paper sail','Beacon','Three gulls'],['Ripple','Rolling swell','High tide']]
const names=['Sky','Shore','Visitor','Water']
const descriptions=[
 ['A red sun hangs in an apricot sky.', 'A cream crescent shines against a dark blue sky.', 'A wide red sun nearly touches the horizon in a coral sky.'],
 ['A low headland slopes down from the left.', 'Dark cliffs frame the sea on both sides.', 'Two rounded islands rise along the horizon.'],
 ['A boat with red and cream sails crosses the bay.', 'A red and white lighthouse stands on a rock.', 'Three gulls fly across the sky.'],
 ['Small cream ripples stripe the teal water.', 'Long waves roll across the foreground.', 'Tall waves overlap in bands of navy and teal.']
]
let stack=[],pick=0,cycle,live=false,stale,holding=false,ignoreHold=false,previousSpeed='3000'
function draw([sky,shore,visitor,water]){
 const ink='#103945',paper='#fff3cd',red='#e35637',sea='#348b88'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const shape=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d))}
 const disk=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=color;c.fill()}
 const bg=['#ffca87','#224765','#ff9476'][sky]
 rect(0,0,1200,1080,bg)
 disk(800,330,sky===2?295:198,sky===1?paper:red)
 if(sky===1)disk(733,277,181,bg)
 for(let i=0;i<45;i++)rect((i*391)%1200,50+(i*137)%470,sky===1?5:20+i%7*18,4,paper)
 shape(['M0 420 Q260 460 550 640 H0Z','M0 260 L218 347 305 600 720 640H0Z M1200 404L923 470 819 640H1200Z','M0 620 Q280 230 574 640 Q940 360 1200 590V666H0Z'][shore],ink)
 rect(0,625,1200,455,sea)
 for(let j=0;j<24;j++)rect(690+Math.sin(j*8)*65,630+j*14,215-j*5,7,paper)
 if(visitor===0){
 shape('M372 687L650 687 600 743H421Z',ink)
 shape('M516 665V348L365 665Z',paper)
 shape('M531 665V399L642 665Z',red)
 }else if(visitor===1){
 shape('M240 687Q410 533 660 687Z',ink)
 shape('M392 604L421 340H489L522 604Z',paper)
 shape('M409 450H502L509 510H403Z M381 340L455 276 529 340Z',red)
 rect(402,340,104,57,ink);rect(435,349,40,39,paper)
 }else for(const [x,y] of [[295,230],[480,340],[595,180]]){
 c.save();c.translate(x,y);shape('M-90 0Q-35 -12 0 22Q28 -12 90 0Q25 5 0 51Q-32 7 -90 0',sky===1?paper:ink);c.restore()
 }
 for(let j=0;j<12;j++){
 const path=new Path2D()
 for(let x=0;x<=1200;x+=3)path.lineTo(x,790+j*28+(8+water*22)*Math.sin(x/(30+water*27)+j*.7))
 path.lineTo(1200,1100);path.lineTo(0,1100);path.closePath()
 c.fillStyle=j%3===0?ink:sea;c.fill();c.strokeStyle=paper;c.lineWidth=5;c.stroke(path)
 }
 let seed=91
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<17000;i++)rect(rand()*1200,rand()*1080,rand()*5,2,i%2?'#fff4cd45':'#082e3828')
}
function schedule(){
 clearInterval(cycle)
 by('pause').textContent=+by('speed').value?'Pause cycle':'Resume cycle'
 if(!holding&&stack.length<4&&+by('speed').value)cycle=setInterval(()=>browse(1),+by('speed').value)
}
function render(){
 const n=stack.length,done=n===4
 const scene=layers.map((_,i)=>stack[i]??(i===n?pick:0))
 draw(scene)
 by('stage').textContent=done?'Edition complete':(n+1)+' / 4   ·   '+names[n]
 by('title').textContent=done?'Your print':layers[n][pick]
 by('caption').textContent=(done?'Finished':'Preview')+' · '+scene.map((v,i)=>layers[i][v]).join(' / ')
 canvas.setAttribute('aria-label',(done?'Finished print. ':'Preview. ')+scene.map((v,i)=>descriptions[i][v]).join(' '))
 by('choices').hidden=done
 for(const [i,button] of [...by('choices').children].entries()){
  button.hidden=done
  if(!done){
   button.textContent=(i===pick?'▸ ':'　')+layers[n][i]
   button.setAttribute('aria-label',layers[n][i])
   button.setAttribute('aria-current',i===pick)
  }
 }
 by('undo').disabled=!n
 by('cam').disabled=done&&!live
 by('pause').hidden=done
 by('speed').parentElement.hidden=done
 by('lock').textContent=done?'New print':'Lock layer · Space'
 if(done)by('lock').removeAttribute('aria-keyshortcuts')
 else by('lock').setAttribute('aria-keyshortcuts','P')
 by('instructions').textContent=done
  ?'Press Space on Save PNG to keep the artwork. Undo revisits the water layer. New print clears this print.'
  :'Press Space to lock a layer. Use arrow keys to browse, or pick a choice directly. With Lock focused, P pauses or resumes.'
 by('save').hidden=!done
}
by('save').onclick=()=>{
 if(stack.length!==4)return
 const download=document.createElement('a')
 download.download='tidepress.png'
 download.href=canvas.toDataURL('image/png')
 download.click()
}
function cancelHold(){
 if(holding)ignoreHold=true
 holding=false
}
function browse(d){
 if(stack.length<4){
  cancelHold()
  pick=(pick+d+3)%3
  render()
 }
}
function lock(){
 cancelHold()
 if(stack.length===4)stack=[]
 else stack.push(pick)
 if(stack.length===4&&live)window.press.stop()
 pick=0;render();schedule()
 if(stack.length===4)by('save').focus()
 else if(!live)by('lock').focus()
}
for(let i=0;i<3;i++){
 const button=document.createElement('button')
 button.onclick=()=>{pick=i;lock();if(stack.length<4)by('lock').focus()}
 by('choices').append(button)
}
by('lock').onclick=lock
by('undo').onclick=()=>{
 cancelHold()
 pick=stack.pop()??0
 render();schedule();by('lock').focus()
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)by('speed').value='0'
by('speed').onchange=()=>{
 cancelHold()
 if(+by('speed').value)previousSpeed=by('speed').value
 schedule()
}
function toggleCycle(){
 cancelHold()
 const speed=by('speed')
 speed.value=+speed.value?'0':previousSpeed
 schedule()
 by('lock').focus()
}
by('pause').onclick=toggleCycle
document.onkeydown=e=>{
 if(e.key==='Escape')window.press?.stop()
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return
 if(stack.length===4){
  if(e.code==='Space'&&e.target===by('save')){
   e.preventDefault()
   if(!e.repeat)by('save').click()
  }
  return
 }
 if(e.code==='KeyP'&&!e.repeat&&document.activeElement===by('lock'))toggleCycle()
 if(e.code==='Space'&&(!e.target.closest('button')||e.target===by('lock'))){e.preventDefault();if(!e.repeat)lock()}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  browse(e.key==='ArrowLeft'?-1:1)
  schedule();by('lock').focus()
 }
}
if(!window.press){
 by('cam').hidden=true
 by('hint').textContent='Browser preview · manual controls only. Live control requires the desktop app.'
}else{
 by('cam').onclick=()=>live?window.press.stop():window.press.start()
 const prompts={
  waiting:'Waiting for stable signal',
  ready:'Ready · Smile to select',
  holding:'Holding · Keep smiling',
  release:'Relax to rearm'
 }
 function showSignal(phase){
  const shouldHold=phase==='holding'&&!ignoreHold
  if(shouldHold!==holding){holding=shouldHold;schedule()}
  const status='Camera on · '+(ignoreHold&&phase!=='waiting'?'Relax to rearm':prompts[phase])
  if(by('mode').textContent!==status)by('mode').textContent=status
  const label=phase==='waiting'?'Check lighting or use Space':'SmartSpectra · Expression switch'
  if(by('switch').textContent!==label)by('switch').textContent=label
 }
 window.press.listen(data=>{
  clearTimeout(stale)
  const starting=!live&&data.live
  live=!!data.live
  by('cam').textContent=live?'Stop camera · Esc':'Set up live control'
  by('cam').disabled=stack.length===4&&!live
  if(!live){
   by('mode').textContent=data.status
   by('switch').textContent=''
   ignoreHold=false
   if(holding){holding=false;schedule()}
   return
  }
  if(starting){by('lock').focus();schedule()}
  if(data.phase==='ready')ignoreHold=false
  if(data.hit&&!ignoreHold&&stack.length<4){
   holding=false
   lock()
  }
  showSignal(data.phase??'waiting')
  stale=setTimeout(()=>showSignal('waiting'),1500)
 })
}
render();schedule()
