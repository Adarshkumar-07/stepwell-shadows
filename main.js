import {start,tick,shine,toss,range,phases,rank,ready,sunlit,target} from './game.js'
import {sequence} from './cinema.js'
import {draw,aim,quality} from './view.js'
const $=s=>document.querySelector(s)
const main=$('main'),hud=$('#hud'),stick=$('#stick')
let aimed=false,g=start(),mode='title',angle=Math.PI,keys={},joy=[0,0],pointer,drag,step=0,best=0
try{best=Number(localStorage.stepwellBest)||0}catch{}
const film=$('#film'),still=$('#still')
still.checked=matchMedia('(prefers-reduced-motion:reduce)').matches
$('#quality').onchange=e=>quality(e.target.value)
let reel
function begin(kind){
  screen('film')
  reel=sequence(kind,g,still.checked)
  film.hidden=false
  film.style.setProperty('--fade',0)
  film.firstElementChild.style.opacity=0
}
function finish(){
  if(!reel)return
  reel.stop();reel=null;film.hidden=true
  last=performance.now()
  screen(g.end||'play')
  if(!g.end){
    draw(g,angle,0,0,false,null,still.checked)
    status()
  }
}
$('#skip').onclick=finish
const touch=matchMedia('(pointer:coarse), (max-width:850px)')
const pages=[
 ['Find the relics','Move with WASD or the left stick. Follow yellow dots on the map and walk through each relic. Cross terrace walls at gold stair marks.'],
 ['Solar mirror','Aim with the mouse or drag on the right. Charge in golden bands. A gold ring means you can click or use Q or the sun button to freeze a guardian for six seconds. Shade slows suspicion but blocks the mirror.'],
 ['Ripple distraction','Press E or Stone to throw into the pool toward your aim. Nearby guardians investigate for six seconds. Leave orange cones before suspicion fills. Dodge when the strike flashes red. Three hits end your run.'],
 ['Escape','Bring all three relics to the mint circle at the bottom of the map before 03:00 runs out. Rank rewards speed, stealth, remaining health and freezing alert guards. Press P or Esc to pause.']
]
function screen(next){
  samples=0
  document.body.dataset.mode=next
  mode=next;keys={};joy=[0,0];drag=null;pointer=null;$('i').style.transform=''
  main.hidden=next==='play'||next==='film';hud.hidden=next!=='play'
  if(main.hidden)return
  const win=next==='victory',pause=next==='pause',help=next==='help',title=next==='title'
  const elapsed=Math.ceil(180-g.time)
  if(win&&(!best||elapsed<best)){
    best=elapsed
    try{localStorage.stepwellBest=best}catch{}
  }
  $('h1').innerHTML=title?'<span>Stepwell</span>Shadows':help?'Field guide':pause?'Paused':win?'Escaped':'Defeat'
  $('h1').style.fontSize=title?'':'min(7vw,10vh)'
  $('h2').textContent=title?'The Last Eclipse':help?pages[step][0]:pause?'The well awaits':win?'Rank '+rank(g):g.hp?'Total eclipse':'Caught by guardians'
  $('p').textContent=help?pages[step][1]:title?'':pause?(touch.matches?'Left stick to move · Drag to aim · Tap the sun or stone':'WASD · Aim with mouse · Q mirror · E stone'):(win?elapsed+'s · '+g.alarms+' alarms · '+g.saves+' defensive freezes · ':'')+g.relics.filter(r=>r.got).length+' / 3 relics'
  $('#primary').textContent=title?'Enter the well':help&&step<3?'Next  →':help?'Begin hunt':pause?'Resume':'Play again'
  $('#secondary').textContent=title?'How to play':help&&step?'Back':'Title screen'
  $('small').textContent=help?(step+1)+' / 4':best?'Personal best · '+best+' s':''
}
$('#primary').onclick=()=>{
  if(mode==='help'&&step<3){step++;screen('help');return}
  if(mode!=='pause'){g=start();angle=Math.PI;aimed=false}
  last=performance.now()
  if(mode==='title'||mode==='help')begin('intro')
  else screen('play')
}
$('#secondary').onclick=()=>{
  if(mode==='title'){step=0;screen('help')}
  else if(mode==='help'&&step){step--;screen('help')}
  else{g=start();screen('title')}
}
function pause(){if(mode==='play')screen('pause');else if(mode==='pause')screen('play')}
$('#pause').onclick=pause
addEventListener('blur',()=>{if(mode==='play')pause()})
addEventListener('keydown',e=>{
  if(e.repeat)return
  if(reel&&['Escape','Space'].includes(e.code)){e.preventDefault();finish();return}
  if(['Escape','KeyP'].includes(e.code))return pause()
  if(mode!=='play')return
  keys[e.code]=1
  if(e.code==='KeyQ')shine(g,angle)
  if(e.code==='KeyE')toss(g,angle)
})
addEventListener('keyup',e=>delete keys[e.code])
$('#mirror').onpointerdown=()=>shine(g,angle)
$('#stone').onpointerdown=()=>toss(g,angle)
function steer(e){
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
  const d=Math.max(36,Math.hypot(x,z))
  joy=[x/d,z/d];$('i').style.transform='translate('+joy[0]*36+'px,'+joy[1]*36+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
stick.onlostpointercapture=()=>{joy=[0,0];$('i').style.transform=''}
hud.onpointerdown=e=>{
  if(e.target.closest('button,#stick'))return
  if(e.pointerType==='mouse'){angle=aim(g.p,e.clientX,e.clientY);shine(g,angle)}
  else{aimed=true;drag=e;hud.setPointerCapture(e.pointerId)}
}
hud.onpointermove=e=>{
  if(e.pointerType==='mouse')pointer=e
  else if(e.pointerId===drag?.pointerId&&Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)>6)angle=Math.atan2(e.clientX-drag.clientX,e.clientY-drag.clientY)
}
hud.onlostpointercapture=e=>{if(e.pointerId===drag?.pointerId)drag=null}
function status(){
  const t=Math.ceil(g.time),count=g.relics.filter(r=>r.got).length
  $('#stats').textContent='♥ '.repeat(g.hp)+'  ·  '+String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+'  ·  ◆ '+count+'/3'
  const strike=g.guards.some(e=>e.wind>0),alert=Math.ceil(100*Math.max(...g.guards.map(e=>e.alert)))
  const atExit=count===3
  const direction=Math.round(Math.atan2(-g.p.x,g.p.z-20)*4/Math.PI)
  const exit='↑↗→↘↓↙←↖'[(direction+8)%8]+' Mint gate · '+Math.ceil(Math.hypot(g.p.x,20-g.p.z))+'m'
  $('#note').textContent=strike?'Dodge now!':g.notice>0?g.msg:atExit?exit:
    g.guards.some(e=>e.state==='chase')?'Guardian pursuing':alert?'Suspicion · '+alert+'%':'Collect the gold relics'
  $('#note').classList.toggle('danger',strike)
  const lit=sunlit(g),charged=ready(g)
  $('#sun').textContent=phases[g.phase]+' · '+(lit?'Sunlit':'Shade')+(charged&&target(g,angle)?' · Locked':'')
  $('#mirror').classList.toggle('ready',charged)
  $('#mirror b').textContent=g.charge<1?Math.floor(g.charge*100)+'%':g.mirror>0?Math.ceil(g.mirror)+'s':lit?Math.floor(range(g))+'m':'Shade'
  $('#stone b').textContent=(g.stone>0?Math.ceil(g.stone)+'s':'')
  hud.style.boxShadow=g.safe>0?'inset 0 0 60px #f3333380':''
}
let last=performance.now(),samples=0,since=0
function frame(now){
  const dt=Math.max(0,Math.min(1,(now-last)/1000));last=now
  if(reel){
    const done=reel.advance(dt)
    draw(g,angle,0,dt,false,reel,still.checked)
    film.style.setProperty('--fade',reel.shot.fade)
    film.firstElementChild.style.opacity=reel.shot.title
    if(done)finish()
  }else if(mode==='play'){
    $('#fps').hidden=!$('#meter').checked
    if(!$('#fps').hidden){
      if(!samples)since=now
      if(now-since>=750){
        $('#fps').textContent=Math.round(samples*1000/(now-since))+' FPS'
        samples=0
      }else samples++
    }
    const x=joy[0]+(keys.KeyD||0)-(keys.KeyA||0),z=joy[1]+(keys.KeyS||0)-(keys.KeyW||0)
    if(pointer)angle=aim(g.p,pointer.clientX,pointer.clientY)
    else if(!aimed&&!drag&&(x||z))angle=Math.atan2(x,z)
    const n=Math.ceil(dt*60)
    for(let i=0;i<n;i++)tick(g,dt/n,x,z)
    draw(g,angle,Math.min(1,Math.hypot(x,z)),dt,false,null,still.checked);status()
    if(g.end)begin(g.end)
  }else if(mode==='title'||mode==='help')draw(g,angle,false,dt,true,null,still.checked)
  requestAnimationFrame(frame)
}
screen('title');requestAnimationFrame(frame)
