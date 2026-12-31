import {actionable,nearbyShrine,retryHint} from './feedback.js'
import {configure,sceneAudio,resultAudio,audioFrame,interaction,fx,say,introPending} from './sound.js'
import {landing,lureAim,start,tick,shine,toss,range,phases,gate,medalGoals,medals,rank,ready,sunlit,target,dist,complete,score,warden,shadeGoal,unseen,objective,seal} from './game.js'
import {sequence} from './cinema.js'
import {draw,aim,quality} from './view.js'
const $=s=>document.querySelector(s)
const main=$('main'),hud=$('#hud'),stick=$('#stick')
let aimed=false,g=start(),mode='title',angle=Math.PI,keys={},joy=[0,0],pointer,drag,step=0
configure()
$('#rotate').onclick=e=>{e.currentTarget.hidden=true}
const expand=$('#expand')
function syncFullscreen(){
  const active=!!document.fullscreenElement
  expand.hidden=!active&&!document.fullscreenEnabled
  expand.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen')
  expand.querySelector('path').setAttribute('d',active?
    'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3':
    'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
}
expand.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{expand.hidden=true}
}
document.addEventListener('fullscreenchange',syncFullscreen)
syncFullscreen()
$('#mix').onclick=()=>$('#mixer').showModal()
$('#closeMix').onclick=()=>$('#mixer').close()
const difficulty=$('#difficulty')
const records={},collections={}
let firstRun=true
for(const option of difficulty.options){
  collections[option.value]=new Set()
  try{
    const saved=JSON.parse(localStorage['medals:'+option.value]||'[]')
    collections[option.value]=new Set(saved)
  }catch{}
  try{records[option.value]=Number(localStorage['keeper:'+option.value])||0}catch{}
}
difficulty.onchange=()=>screen('title')
function caption(){
  const cue=reel.cue
  if(!cue||reel.lastCue===cue.id)return
  reel.lastCue=cue.id
  say(cue.id)
  if(cue.id===1)fx('wake',0,.55,2)
  $('#caption').textContent=cue.text
  window.dispatchEvent(new CustomEvent('keeper:narration',{detail:cue}))
}
const film=$('#film'),still=$('#still')
still.checked=matchMedia('(prefers-reduced-motion:reduce)').matches
$('#quality').onchange=e=>quality(e.target.value)
let reel
function begin(kind){
  screen('film')
  reel=sequence(kind,g,still.checked)
  $('#caption').textContent=''
  sceneAudio(kind,g)
  reel.wait=0
  film.hidden=false
  film.style.setProperty('--fade',0)
  film.firstElementChild.style.opacity=0
}
function finish(){
  if(!reel)return
  if(g.end)resultAudio(g.end==='victory')
  if(reel.kind==="intro")window.dispatchEvent(new Event("keeper:narration-end"))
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
 ['Keeper of Light','You are the last Keeper of Light. This well imprisons darkness. Restore each linked shrine, then seal the pool. Move with WASD or the stick. Aim with the mouse or drag. Use Q, click or tap the sun to interact.'],
 ['Light · Gold','From a golden band, aim at a gold receiver 2–6 m away and use the mirror. You can also freeze guardians for six seconds. Leave orange cones and watch for red strikes.'],
 ['Water · Cyan','Guide the arc to cyan water across from the shrine. Red means a poor lure. Throw a stone with E or the stone button. Once the sentinel follows the ripple away, use the sun button or Q beside the shrine.'],
 ['Shadow · Violet','Move through shade without suspicion to fill the shadow meter. Use Q or the sun beside the violet shrine. After all shrines, use the mirror beside the central pool, even in darkness.']
]
function screen(next){
  if(['play','title','pause','help'].includes(next))sceneAudio(next,g)
  samples=0
  document.body.dataset.mode=next
  mode=next;keys={};joy=[0,0];drag=null;pointer=null;$('i').style.transform=''
  main.hidden=next==='play'||next==='film';hud.hidden=next!=='play'
  if(main.hidden)return
  const win=next==='victory',pause=next==='pause',help=next==='help',title=next==='title'
  const result=win||next==='defeat'
  const best=records[difficulty.value]||0
  const total=score(g)
  $('#card').hidden=!result
  $('#medals').hidden=!win
  if(win){
    const earned=medals(g),all=collections[g.mode]
    for(const name of earned)all.add(name)
    try{localStorage['medals:'+g.mode]=JSON.stringify([...all])}catch{}
    $('#medals').textContent='Medals · '+medalGoals.map(name=>
      (earned.includes(name)?'◆ ':'◇ ')+name).join('  ')
  }
  $('#level').hidden=!title
  if(result){
    const rows=[[win?'Elapsed':'Survived',(180-g.time).toFixed(1)+' s'],['Restored',g.relics.filter(r=>r.got).length+' / 3'],['Petrified',g.freezes],['Detections',g.alarms],['Difficulty',g.mode],['Score',total+' · '+rank(g)]]
    $('#card').innerHTML=rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')
    if(win&&total>best){
      records[g.mode]=total
      try{localStorage['keeper:'+g.mode]=total}catch{}
    }
  }
  $('h1').innerHTML=title?'<span>Stepwell</span>Shadows':help?'Field guide':pause?'Paused':win?'Restored':'Defeat'
  $('h1').style.fontSize=title?'':'min(11vw,9vh)'
  $('section h2').textContent=title?'The Last Eclipse':help?pages[step][0]:pause?'The well awaits':win?'The darkness is sealed':g.hp?'Total eclipse':'Caught by guardians'
  $('p').textContent=help?pages[step][1]:title?'':pause?(touch.matches?'Left stick to move · Drag to aim · Tap the sun or stone':'WASD · Aim with mouse · Q mirror · E stone'):''
  $('#primary').textContent=title?'Enter the well':help&&step<3?'Next  →':help?'Begin hunt':pause?'Resume':'Play again'
  $('#secondary').textContent=title?'How to play':help&&step?'Back':'Title screen'
  $('small').textContent=help?(step+1)+' / 4':result&&win&&total>best?'New best · '+total+(best?' (+'+(total-best)+')':''):best?'Best · '+best+(result?' · '+(total-best)+' pts':''):result?'No completed run yet':''
  if(title&&best)$('small').textContent+=' · Medals '+collections[difficulty.value].size+'/3'
}
$('#primary').onclick=()=>{
  if(mode==='help'&&step<3){step++;screen('help');return}
  if(mode!=='pause'){
    g=start(difficulty.value);angle=Math.PI;aimed=false
    g.introHint=firstRun&&!records[g.mode]
    firstRun=false
  }
  last=performance.now()
  if(mode==='title'||mode==='help')begin('intro')
  else screen('play')
}
$('#secondary').onclick=()=>{
  if(mode==='title'){step=0;screen('help')}
  else if(mode==='help'&&step){step--;screen('help')}
  else{g=start();screen('title')}
}
function cast(){
  const previous=g.flash
  const shrine=nearbyShrine(g,objective(g,angle))
  if(!shine(g,angle)&&shrine&&dist(g.p,shrine)<=(shrine.kind==='Light'?7:2.5)){
    shrine.misses++
    // Replace generic mirror errors with live, stage-specific guidance.
    g.notice=0
  }
  if(previous<=0||g.end)interaction(g,'mirror')
}
function throwStone(){
  if(g.stone>0)return
  const water=g.relics[0]
  if(!water.got&&dist(g.p,water)<10&&!lureAim(g,landing(angle)))water.misses++
  toss(g,angle);interaction(g,'stone')
}
function pause(){if(mode==='play')screen('pause');else if(mode==='pause')screen('play')}
$('#pause').onclick=pause
addEventListener('blur',()=>{if(mode==='play')pause()})
// Mobile browsers can suspend animation frames without sending a blur.
// Drop elapsed background time, including during narrated sequences.
document.addEventListener('visibilitychange',()=>{
  last=performance.now()
  if(document.hidden&&mode==='play')pause()
})
addEventListener('keydown',e=>{
  if(e.repeat||$('#mixer').open)return
  if(reel&&['Escape','Space'].includes(e.code)){e.preventDefault();finish();return}
  if(['Escape','KeyP'].includes(e.code))return pause()
  if(mode!=='play')return
  keys[e.code]=1
  if(e.code==='KeyQ')cast()
  if(e.code==='KeyE')throwStone()
})
addEventListener('keyup',e=>delete keys[e.code])
$('#mirror').onpointerdown=()=>cast()
$('#stone').onpointerdown=()=>throwStone()
function steer(e){
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2
  const d=Math.max(36,Math.hypot(x,z))
  joy=[x/d,z/d];$('i').style.transform='translate('+joy[0]*36+'px,'+joy[1]*36+'px)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
function releaseStick(){joy=[0,0];$('i').style.transform=''}
stick.onlostpointercapture=releaseStick
addEventListener('resize',()=>{
  // Old pointer coordinates belong to the previous viewport.
  releaseStick();drag=null;pointer=null
})
hud.onpointerdown=e=>{
  if(e.target.closest('button,#stick'))return
  if(e.pointerType==='mouse'){angle=aim(g.p,e.clientX,e.clientY);cast()}
  else{aimed=true;drag=e;hud.setPointerCapture(e.pointerId)}
}
hud.onpointermove=e=>{
  if(e.pointerType==='mouse')pointer=e
  else if(e.pointerId===drag?.pointerId&&Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)>6)angle=Math.atan2(e.clientX-drag.clientX,e.clientY-drag.clientY)
}
hud.onlostpointercapture=e=>{if(e.pointerId===drag?.pointerId)drag=null}
const terraces={Light:'Upper',Water:'Pool',Shadow:'Middle'}
function hint(){
  const key=touch.matches?'Tap sun':'Q'
  const action=objective(g,angle)
  if(complete(g))return action===seal?key+' · Seal the pool even in shade':'Reach the inner terrace · Seal the pool'
  const nearest=nearbyShrine(g,action)
  if(g.introHint&&g.time>175&&dist(g.p,gate)<.2)
    return (touch.matches?'Left stick':'WASD')+' to move · Follow any map gem'
  const d=dist(nearest,g.p)
  if((d>7&&nearest.kind!=="Water")||d>=10){
    const direction=Math.round(Math.atan2(nearest.x-g.p.x,g.p.z-nearest.z)*4/Math.PI)
    return '↑↗→↘↓↙←↖'[(direction+8)%8]+' '+nearest.kind+' · '+Math.ceil(d)+' m · '+terraces[nearest.kind]
  }
  const retry=action&&actionable(g,action)?null:retryHint(g,nearest,touch.matches)
  if(nearest.kind==='Water'){
    const e=warden(g)
    if(e?.state==='frozen')return 'Frozen guards ignore ripples · Wait for thaw'
    if(e?.state==='investigate'&&e.sound){
      const time=e.timer.toFixed(1)+'s · '
      if(e.lured&&dist(e,nearest)>=3)return time+(d<=1.65?key+' to restore Water':'Guard clear · Reach cyan')
      return time+(e.timer>3?'Guard following ripple':'If blocked, aim farther across')
    }
    if(g.stone>7.4)return 'Stone in flight'
    if(g.stone>0)return 'Stone ready in '+Math.ceil(g.stone)+'s · Aim across the pool'
    if(retry&&!lureAim(g,landing(angle)))return retry
    if(retry)return (touch.matches?'Tap stone':'E')+' first · Use the mirror when the guard leaves'
    return lureAim(g,landing(angle))?(touch.matches?'Tap stone':'E')+' · Distract the cyan guard':
      (touch.matches?'Drag right side':'Move mouse')+' · Aim at cyan water'
  }
  if(retry)return retry
  if(nearest.kind==='Shadow'){
    if(!unseen(g))return 'Shadow · Lose all suspicion'
    if(sunlit(g))return 'Shadow · Leave the golden band'
    if(g.shade<shadeGoal(g))return 'Walk unseen in shade · '+(Math.ceil((shadeGoal(g)-g.shade)*10)/10)+' m left'
    return d<=1.65?key+' · Restore Shadow':'Stay in shade · Reach violet'
  }
  if(d>6.25)return 'Light · Approach within 6 m'
  if(d<1.8)return 'Light · Step back 2–6 m'
  if(!sunlit(g))return 'Light · Find a golden band'
  if(g.mirror>0)return 'Light · Mirror ready in '+Math.ceil(g.mirror)+'s'
  if(!ready(g))return 'Light · Charge in sunlight'
  return action===nearest?key+' · Reflect into Light':(touch.matches?'Drag to aim':'Aim')+' at gold · Wait for the ring'
}
function status(){
  const t=Math.ceil(g.time),count=g.relics.filter(r=>r.got).length
  $('#stats').textContent='♥ '.repeat(g.hp)+'  ·  '+String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+'  ·  ◆ '+count+'/3'
  const alert=Math.ceil(100*Math.max(0,...g.guards.map(e=>e.alert)))
  g.relics.forEach((r,i)=>{
    const label=$('#progress').children[i],text=r.kind+' '+(r.got?'✓':r.index+'/'+r.path.length)
    if(label.textContent!==text)label.textContent=text
  })
  const water=g.relics[0]
  const guiding=!water.got&&dist(water,g.p)<10&&['Stone cast into the pool','Ripple heard · 6 seconds','Draw the sentinel away with a ripple'].includes(g.msg)
  $('#note').textContent=g.notice>0&&!guiding?g.msg:hint()
  const lit=sunlit(g),item=target(g,angle),enabled=actionable(g,item)
  const action=objective(g,angle)
  $('#sun').textContent=phases[g.phase]+' · '+(lit?'Sunlit':'Shade')+(alert?' · Seen '+alert+'%':item&&enabled?' · Locked':'')
  const special=action&&action!==g.relics[2]
  $('#mirror').classList.toggle('ready',enabled)
  $('#mirror b').textContent=special?(enabled?(action===seal?'Seal':'Restore'):action.kind):g.charge<1?Math.floor(g.charge*100)+'%':g.mirror>0?Math.ceil(g.mirror)+'s':lit?Math.floor(range(g))+'m':'Shade'
  $('#stone b').textContent=(g.stone>0?Math.ceil(g.stone)+'s':'')
  hud.style.boxShadow=g.safe>0?'inset 0 0 60px #f3333380':''
}
let last=performance.now(),samples=0,since=0
function frame(now){
  const dt=Math.max(0,Math.min(1,(now-last)/1000));last=now
  if(document.hidden){requestAnimationFrame(frame);return}
  audioFrame(dt)
  if(reel){
    if(reel.kind==='intro'&&reel.lastCue===undefined&&introPending()&&(reel.wait+=dt)<1.5){
      requestAnimationFrame(frame);return
    }
    const done=reel.advance(dt)
    caption()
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
