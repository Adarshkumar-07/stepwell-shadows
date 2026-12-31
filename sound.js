import {dist,complete} from './game.js'

// One context, one decoded voice track, and a shared set of short effects.
const settings={master:.8,music:.54,effects:.66,narration:1,mute:false,voice:true}
try{Object.assign(settings,JSON.parse(localStorage.stepwellSound||'{}'))}catch{}
let ctx,zz,loading,track,spoken,mode='title',hidden=false
const bus={},cache=new Map(),voices=new Set(),last=new Map()
const starts=[0,5,10.4,14.5,19,22,25,28,31,34,37]
let next=0,beat=0,tension=0,phase=0,final=false,round,history,travel=0
const now=()=>ctx.currentTime
function levels(){
  if(!ctx)return
  for(const key of ['master','music','effects','narration']){
    let volume=settings[key]
    if(key==='master'&&settings.mute||key==='narration'&&!settings.voice)volume=0
    if(key==='music'&&spoken&&settings.voice&&settings.narration)volume*=.25
    bus[key].gain.setTargetAtTime(volume,now(),.045)
  }
}
function suspend(){
  if(!ctx)return
  if(hidden||mode==='pause')ctx.suspend().catch(()=>{})
  else ctx.resume().catch(()=>{})
}
function unlock(){
  if(ctx){suspend();return}
  if(!window.AudioContext||loading)return
  // ZzFX constructs its context at module evaluation. Import only after input.
  loading=import('zzfx').then(({ZZFX})=>{
    zz=ZZFX;ctx=zz.audioContext
    const limiter=ctx.createDynamicsCompressor()
    limiter.connect(ctx.destination)
    for(const key of ['master','music','effects','narration']){
      bus[key]=ctx.createGain()
      bus[key].connect(key==='master'?limiter:bus.master)
    }
    levels();suspend()
    return fetch('./keeper.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
  }).then(b=>{track=b}).catch(()=>{})
}
export function configure(){
  for(const key of Object.keys(settings)){
    const el=document.querySelector('#audio-'+key)
    const field=el.type==='checkbox'?'checked':'value'
    el[field]=settings[key]
    el.oninput=()=>{
      settings[key]=field==='checked'?el.checked:Number(el.value)
      if(!settings.voice)stopSpeech()
      levels()
      try{localStorage.stepwellSound=JSON.stringify(settings)}catch{}
    }
  }
  for(const event of ['pointerdown','keydown','touchend'])addEventListener(event,unlock,{capture:true,passive:true})
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;suspend()})
  document.addEventListener('click',e=>{if(e.target.closest('button'))fx('menu')})
}
function stopSpeech(){
  if(spoken){spoken.stop();spoken=null;levels()}
}
export function say(id){
  if(!track||!settings.voice||!settings.narration||!ctx)return
  stopSpeech()
  const src=spoken=ctx.createBufferSource()
  src.buffer=track;src.connect(bus.narration)
  src.onended=()=>{if(spoken===src){spoken=null;levels()}}
  levels()
  src.start(0,starts[id],starts[id+1]-starts[id]-.1)
}
export function introPending(){return loading&&!track&&settings.voice&&!settings.mute}
function play(buffer,channel,gain,pan=0,time=now(),rate=1){
  if(voices.size>=20||gain<.001)return
  const src=ctx.createBufferSource(),volume=ctx.createGain()
  src.buffer=buffer;src.playbackRate.value=rate
  src.connect(volume);volume.gain.value=gain
  if(pan&&ctx.createStereoPanner){
    const pos=ctx.createStereoPanner();pos.pan.value=pan
    volume.connect(pos);pos.connect(bus[channel])
  }else volume.connect(bus[channel])
  src.fade=volume
  voices.add(src)
  src.onended=()=>voices.delete(src)
  src.start(time)
}
// Frequency, attack, hold, tail, pitch slide, noise, level.
const sounds={
  menu:[524,.008,.01,.16,-.1,0,.095],step:[125,.003,.015,.09,-.5,.62,.13],
  heavy:[68,.008,.04,.28,-.14,.24,.26],wake:[52,.12,.25,.86,.12,.16,.3],
  suspect:[312,.11,.02,.35,.35,.01,.11],detect:[139,.035,.19,.48,.66,.025,.19],
  strike:[99,.065,.17,.28,1.3,.21,.24],hurt:[112,.005,.09,.39,-.66,.47,.28],
  charge:[415,.32,.02,.34,.57,0,.08],beam:[790,.015,.05,.45,-1.35,.015,.13],
  freeze:[208,.009,.09,.56,-.48,.37,.24],throw:[260,.04,.01,.13,-1,.4,.14],
  splash:[422,.02,.04,.42,-1.6,.94,.21],ripple:[315,.045,.03,.21,1.7,.06,.095],
  fail:[155,.01,.01,.19,-.38,.05,.11],success:[665,.016,.06,.62,.04,0,.12],
  relic:[440,.01,.03,1.5,0,0,.15],seal:[64,.14,.4,1.25,.17,.13,.25],
  wave:[130,.41,.17,1.15,.35,.45,.15],victory:[330,.08,.38,1.6,.03,0,.16],
  defeat:[110,.12,.14,1.9,-.085,.04,.2]
}
export function fx(name,pan=0,scale=1,delay=0){
  if(!ctx||settings.mute||!settings.effects)return
  const time=now()+delay
  if(time-(last.get(name)??-10)<({suspect:3,detect:1.3,fail:.65,heavy:.18}[name]||.075))return
  last.set(name,time)
  const [f,a,h,r,slide,noise,gain]=sounds[name]
  if(!cache.has(name)){
    const data=zz.buildSamples(.7,0,f,a,h,r,0,1,slide,0,0,0,0,noise)
    const buf=ctx.createBuffer(1,data.length,zz.sampleRate)
    buf.copyToChannel(Float32Array.from(data),0)
    cache.set(name,buf)
  }
  play(cache.get(name),'effects',gain*scale,pan,time,.96+Math.random()*.08)
}
export function interaction(g,action){
  if(action==="stone"){fx("throw");if(history)history.stone=8;return}
  if(g.end)return
  if(!g.flash){fx('fail');return}
  fx('beam')
  if(g.beam?.state==='frozen')fx('freeze',0,1,.09)
  else fx('success',0,1,.11)
}

// Offline additive timbres. Pitch ratios and envelopes separate pluck, breath and skin.
function instrument(kind){
  if(cache.has(kind))return cache.get(kind)
  const [seconds,attack,partials]={
    drone:[5,.18,[1,.38,.29,.12,.16,.08,.09]],
    flute:[1.65,.15,[1,.22,.065]],bell:[3,.012,[1,.42,.23,.17]],
    drum:[.38,.006,[1,.35,.22]],wind:[4,.62,[]]
  }[kind]
  const b=ctx.createBuffer(1,seconds*22050,22050),out=b.getChannelData(0)
  let low=0
  for(let i=0;i<out.length;i++){
    const t=i/22050,phi=2*Math.PI*110*t
    low=low*.96+.04*(Math.random()*2-1)
    let v=kind==='wind'?low*3:kind==='flute'?low*.22:0
    partials.forEach((gain,j)=>{
      const ratio=kind==='bell'?[1,2.014,2.72,4.19][j]:j+1
      const bend=kind==='drum'?3*(1-Math.exp(-t*48)):kind==='flute'?.17*Math.sin(t*31):0
      v+=gain*Math.sin(phi*ratio+bend+j*.48)
    })
    const env=Math.min(1,t/attack)*(1-t/seconds)**(kind==='drum'?5:2)
    out[i]=v*env*.43
  }
  cache.set(kind,b);return b
}
function note(kind,pitch,gain,time,pan=0){
  play(instrument(kind),'music',gain,pan,time,2**(pitch/12))
}
const phrases=[[19,24,26,31,28,26],[24,19,21,26,24,16],[19,24,25,31,27,25]]
function music(){
  if(!ctx||ctx.state!=='running'||settings.mute||!settings.music)return
  if(next<now())next=now()
  if(next>now()+.12)return
  const i=beat%16,ending=['victory','defeat'].includes(mode)
  const dark=phase>=2||mode==='defeat'
  if(!ending||beat<12){
    if(i%4===0)note('drone',[0,-12,7,0][i/4],.22,next, i===4?-.3:.22)
    if(i%8===0)note('wind',-5,.085,next)
    if(!i)note('bell',dark?15:19,final?.22:.115,next)
    if(mode==='victory'&&beat%3===0)note('bell',[12,19,24,28][beat/3],.2,next)
    if(mode==='defeat'&&beat===1)note('bell',3,.17,next)
    if(!ending){
      const index=[0,3,6,8,11,14].indexOf(i)
      const phrase=phrases[dark?2:Math.floor(beat/16)%2]
      if(index>=0&&(mode==='play'||index%3===0))
        note('flute',phrase[index],.094,next+.035,-.22)
      if(tension>.1||final||dark){
        const level=Math.max(tension,final?.84:dark?.42:0)
        if([0,3,6,8,12,14].includes(i)||level>.8&&i%2===0)
          note('drum',i%4?8:-3,.08+.28*level,next)
      }
    }
  }
  beat++;next+=.46-.135*tension-(final?.04:0)
}
function reset(){
  stopSpeech()
  for(const src of voices){
    const param=src.fade.gain
    param.setTargetAtTime(0,now(),.018)
    src.stop(now()+.09)
  }
  voices.clear();last.clear()
  next=beat=tension=phase=travel=0;final=false;history=null
}
export function sceneAudio(nextMode,g){
  const resume=mode==='pause'&&nextMode==='play'
  if(nextMode!=='pause'&&!resume)reset()
  mode=nextMode;suspend()
  if(resume||mode==='pause')return
  if(mode==='play'){
    round=g
    history=g.guards.map(e=>({x:e.x,z:e.z,d:0}))
    history.hp=g.hp;history.charge=g.charge
  }
  if(mode==='victory'){fx('seal');fx('wave',0,1,.45);say(7)}
  if(mode==='defeat'){fx('defeat');say(9)}
}
export function resultAudio(win){
  stopSpeech()
  if(win){fx('victory');say(8)}
}
export function audioFrame(dt){
  if(hidden||mode==='pause')return
  music()
  if(mode!=='play'||!history)return
  const g=round
  let heat=0
  phase=g.phase;final=complete(g)
  travel+=Math.hypot(g.vx,g.vz)*dt
  if(travel>1.37){travel%=1.37;fx('step')}
  g.guards.forEach((e,i)=>{
    const h=history[i],near=Math.max(0,1-dist(e,g.p)/15)
    const pan=Math.max(-1,Math.min(1,(e.x-g.p.x)/9))
    h.d+=dist(e,h);h.x=e.x;h.z=e.z
    if(h.d>1.68){h.d%=1.68;if(near)fx('heavy',pan,near)}
    if(e.alert&&!h.alert)fx('suspect',pan)
    if(e.state==='chase'&&h.state!=='chase')fx('detect',pan)
    if(e.wind>0&&!h.wind)fx('strike',pan)
    heat=Math.max(heat,e.state==='chase'?1:e.alert*.8)
    h.alert=e.alert;h.state=e.state;h.wind=e.wind>0
  })
  tension+=(heat-tension)*Math.min(1,dt*2.8)
  if(g.hp<history.hp)fx('hurt')
  if(g.charge>0&&g.charge<1&&(history.charge===0||history.charge>g.charge))fx('charge')
  if(history.stone>7.4&&g.stone<=7.4){fx('splash');fx('ripple',0,1,.23)}
  g.relics.forEach((r,i)=>{
    if(r.got&&!history[r.kind]){fx('relic');say([5,6,4][i]);history[r.kind]=true}
  })
  history.hp=g.hp;history.stone=g.stone;history.charge=g.charge
}
