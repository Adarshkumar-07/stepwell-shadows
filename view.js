import * as T from 'three'
import {shrines} from './ornament.js'
import {actionable} from './feedback.js'
import {actor} from './actors.js'
import {lighting} from './lighting.js'
import {halo} from './materials.js'
import {world,gateArch,mesh} from './art.js'
import {signals} from './signals.js'
import {landing,lureAim,trajectory,dist,warden,height,seal,target,stairs} from './game.js'
const canvas=document.querySelector('#world')
const renderer=new T.WebGLRenderer({canvas,antialias:!matchMedia('(pointer:coarse)').matches})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.1,150)
const arch=gateArch(scene)
const animate=world(scene),hunter=actor(scene,false)
const lights=lighting(scene,renderer,camera)
export const quality=lights.quality
const guidance=signals(scene),ritual=shrines(scene)
const guards=Array.from({length:4},()=>actor(scene,true))
const diamond=new T.OctahedronGeometry()
const gems=[0,1,2].map(()=>mesh(scene,diamond,0xffeb60,0,0,0,.54,.94,.54))
const hues=['#39eaff','#c87aff','#ffcc28']
const glints=gems.map(m=>halo(m,0xff9d20,4.6))
const markers=guards.map(()=>mesh(scene,diamond,0xff4726,0,0,0,.19,.45,.19,false))
const ring=new T.TorusGeometry(1,.045,5,40)
function circle(color){
  const m=mesh(scene,ring,color,0,0,0,1,1,1,false)
  m.rotation.x=Math.PI/2
  return m
}
const exit=circle(0x80fff0),wave=circle(0xafffff),lock=circle(0xffea88)
exit.position.set(0,.1,0);exit.material.color.set(0xffce44);exit.scale.setScalar(1.7)
const reticle=circle(0xfff1a1)
const guide=new T.Group()
scene.add(guide)
const arc=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({toneMapped:false}))
const points=new T.BufferAttribute(new Float32Array(33*3),3)
arc.geometry.setAttribute('position',points);arc.frustumCulled=false
const zones=new T.Mesh(new T.RingGeometry(3.35,3.82,64).toNonIndexed(),
  new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.68,depthWrite:false,toneMapped:false}))
const paint=new T.BufferAttribute(new Float32Array(zones.geometry.attributes.position.count*3),3)
zones.geometry.setAttribute('color',paint)
zones.rotation.x=-Math.PI/2;zones.position.y=-.14
const aimRing=circle(0xffffff),watch=circle(0x35dbff)
guide.add(zones,arc,aimRing)
const cyan=new T.Color(0x48fff5),red=new T.Color(0xff533e)
function waterGuide(g,a,active){
  const r=g.relics[0],e=warden(g)
  const near=active&&!r.got&&dist(g.p,r)<10&&!!e
  watch.visible=near
  if(near){
    watch.position.set(e.x,height(e)+.18,e.z)
    watch.material.color.set(e.lured?0x56ff90:0x38ddff)
  }
  guide.visible=near&&g.stone<=0
  if(!guide.visible)return
  const point=landing(a)
  for(let i=0;i<64;i++){
    const c=lureAim(g,landing(Math.PI/2+(i+.5)*Math.PI/32))?cyan:red
    for(let j=0;j<6;j++)paint.setXYZ(i*6+j,c.r,c.g,c.b)
  }
  paint.needsUpdate=true
  for(let i=0;i<=32;i++)points.setXYZ(i,...trajectory(g.p,point,i/32))
  points.needsUpdate=true
  arc.material.color.copy(lureAim(g,point)?cyan:red)
  aimRing.material.color.copy(arc.material.color)
  aimRing.position.set(point.x,0,point.z);aimRing.scale.setScalar(.46+.09*Math.sin(t*7))
}
const rock=mesh(scene,diamond,0x383843,0,0,0,.2,.2,.2)
const arrow=mesh(scene,new T.ConeGeometry(.23,.62,4),0xffee98,0,0,0,1,1,1,false)
const beam=mesh(scene,new T.BoxGeometry(),0xfff9ac,0,0,0,.09,.09,1,false)
const flash=halo(scene,0xffda58,3)
const aura=mesh(beam,new T.BoxGeometry(),0xffb92d,0,0,0,3.6,3.6,1,false)
Object.assign(aura.material,{transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending})
const ripples=[circle(0x80fffe),circle(0xdaffff)]
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0)),point=new T.Vector3()
export function aim(p,x,y){
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
  plane.constant=-height(p)-1
  ray.ray.intersectPlane(plane,point)
  return Math.atan2(point.x-p.x,point.z-p.z)
}
const ctx=document.querySelector('#map').getContext('2d')
const colors={frozen:'#ffce55',investigate:'#70bfff',patrol:'#fc9061',chase:'#ff2828',return:'#fc9061'}
function map(g,a){
  ctx.clearRect(0,0,180,180)
  ctx.setTransform(4,0,0,4,90,90)
  for(const r of [16,10,4]){
    ctx.lineWidth=.3;ctx.strokeStyle='#b38a62';ctx.strokeRect(-r,-r,2*r,2*r)
    if(r===4){ctx.fillStyle='#127a83';ctx.fillRect(-4,-4,8,8);continue}
    ctx.fillStyle='#c59c63'
    for(let i=0;i<4;i++){
      for(const x of stairs(r))ctx.fillRect(x-1,r-1,2,2)
      ctx.rotate(Math.PI/2)
    }
  }
  function dot(p,c,r){ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.z,r,0,7);ctx.fill()}
  if(g.relics.every(r=>r.got)){
    ctx.strokeStyle='#7affe0';ctx.lineWidth=.42
    ctx.setLineDash([1,1]);ctx.beginPath();ctx.moveTo(g.p.x,g.p.z);ctx.lineTo(0,0);ctx.stroke();ctx.setLineDash([])
    dot(seal,'#ffcd49',2+.45*Math.sin(t*6))
  }
  for(const e of g.guards)dot(e,colors[e.state],.94)
  for(const p of g.relics)if(!p.got)dot(p,hues[g.relics.indexOf(p)],1.42)
  if(guide.visible){
    const aim=landing(a)
    dot(aim,'#11161b',1.55)
    dot(aim,lureAim(g,aim)?'#48fff5':'#ff533e',1.07)
  }
  dot(g.p,'white',1.1)
  dot({x:g.p.x+Math.sin(a)*2,z:g.p.z+Math.cos(a)*2},'white',.4)
  ctx.resetTransform()
}
let t=0,previousMenu=null,resetCamera=true
const follow=new T.Vector3()
export function draw(g,a,walk,dt,title,film,still=false){
  lights.resize()
  t+=dt
  const shot=film?.shot,win=film?.kind==='victory',opening=film?.kind==='intro'
  const p=g.p,y=height(p),light=Math.max(shot?.escape||0,(g.time/180)*(1-g.phase*.19)*(1-(shot?.cover||0)))
  const radius=win?shot.escape*34:-1
  ritual(g,t,win?shot:null,!film&&!title)
  guidance(g,t,!film&&!title,radius)
  animate(t,g,light)
  arch.visible=win||!!shot?.gate
  const pulse=film?0:Math.max(0,g.flash)
  const cast=win?1:T.MathUtils.smoothstep(pulse,0,.14)*T.MathUtils.smoothstep(.35-pulse,0,.08)
  const focus=win?seal:g.beam
  const facing=cast&&focus?Math.atan2(focus.x-p.x,focus.z-p.z):a
  hunter(p,facing,walk,dt,cast)
  exit.visible=g.relics.every(r=>r.got)
  exit.scale.setScalar(win?Math.max(.1,radius):1.7)
  gems.forEach((m,i)=>{
    const r=g.relics[i]
    if(m.userData.relic!==r){m.userData.relic=r;m.userData.start=null}
    if(r.got&&m.userData.start===null)m.userData.start=t
    const u=r.got?Math.min(1,(t-m.userData.start)*1.8):0
    m.visible=u<1&&!shot?.closeup
    m.position.set(r.x,height(r)+1.3+.2*Math.sin(t*3)+u*1.8,r.z)
    m.scale.set(.39,.76,.39).multiplyScalar(1-.95*u)
    glints[i].material.opacity=.77+.19*Math.sin(t*4)
    glints[i].scale.setScalar(5+u*18)
    m.rotation.y=t*2;m.material.emissive.set(hues[i]);m.material.color.set(hues[i]);glints[i].material.color.set(hues[i])
  })
  g.guards.forEach((e,i)=>{
    const pure=win&&Math.hypot(e.x,e.z)<radius
    guards[i](e,opening?0:e.angle,!film&&e.walk,dt,0,shot?.awake??1,pure)
    const m=markers[i]
    m.position.set(e.x,height(e)+3.42,e.z);m.material.color.set(colors[e.state])
    const chase=e.state==='chase'
    if(e.alert)m.material.color.set(0xffbb12)
    m.scale.y=chase?.58+.14*Math.sin(t*12):.25+e.alert*.55
    m.visible=!title&&!film&&(e.alert>0||e.state!=='patrol'&&e.state!=='return')
  })
  const e=target(g,a)
  lock.visible=!!e&&!film&&!title&&(!e.state||g.mirror<=0)
  const enabled=actionable(g,e)
  lock.material.color.set(enabled?0xffeb52:0x999da9)
  reticle.visible=lock.visible&&e===g.relics[2]
  if(reticle.visible){
    reticle.position.copy(gems[2].position)
    reticle.quaternion.copy(camera.quaternion)
    reticle.material.color.copy(lock.material.color)
    reticle.scale.setScalar(enabled?.76+.04*Math.sin(t*5):.92)
  }
  arrow.material.color.copy(lock.material.color)
  if(e)lock.position.set(e.x,height(e)+.24,e.z)
  arrow.visible=!title&&!film
  arrow.position.set(p.x+Math.sin(a)*1.25,y+.92,p.z+Math.cos(a)*1.25)
  arrow.rotation.set(Math.PI/2,a,0,'YXZ')
  flash.visible=beam.visible=(win&&shot.elapsed<1.35)||(!film&&g.flash>0)
  if(beam.visible){
    const b=win?seal:g.beam,v=new T.Vector3(b.x,height(b)+1,b.z)
    flash.position.copy(v)
    hunter.mirror.getWorldPosition(beam.position)
    beam.scale.z=beam.position.distanceTo(v)
    beam.position.lerp(v,.5);beam.lookAt(v)
  }
  waterGuide(g,a,!film&&!title)
  rock.visible=g.stone>7.4;wave.visible=g.stone<=7.4&&g.stone>6
  if(rock.visible){
    const o=g.origin,u=(8-g.stone)/.6
    rock.position.set(...trajectory(o,g.drop,u))
  }
  if(wave.visible){
    wave.position.set(g.drop.x,-.11,g.drop.z);wave.scale.setScalar((7.4-g.stone)*2)
  }
  ripples.forEach((m,i)=>{
    const u=(7.4-g.stone)*2-(i+1)*.61
    m.visible=wave.visible&&u>0
    if(m.visible){m.position.copy(wave.position);m.scale.setScalar(u)}
  })
  // Widen narrow views without distorting the authored landscape shots.
  const portrait=1-T.MathUtils.smoothstep(camera.aspect,.48,1.25)
  const fov=film?49+18*portrait:title?49+8*portrait:
    49+12*portrait+4*T.MathUtils.smoothstep(camera.aspect,1.7,2.2)
  if(camera.fov!==fov||camera.userData.aspect!==camera.aspect){
    camera.userData.aspect=camera.aspect
    camera.fov=fov
    camera.updateProjectionMatrix()
    resetCamera=true
  }
  if(film){
    camera.position.set(shot.x,shot.y,shot.z)
    camera.lookAt(shot.tx,shot.ty,shot.tz)
  }else if(title){
    const narrow=camera.aspect<1
    const drift=still?0:Math.sin(t*.19)
    camera.position.set(.38+drift*.25,narrow?7.2:6.65,narrow?27:26.35)
    camera.lookAt(narrow?0:-Math.min(10,5.42*camera.aspect),narrow?6.3:6.25,0)
  }else{
    const d=1+.19*portrait
    follow.set(p.x+.54*Math.sin(a),y+10*d,p.z+8*d+.54*Math.cos(a))
    camera.position.lerp(follow,resetCamera||still?1:1-Math.exp(-dt*8))
    camera.rotation.set(-.806,0,0)
    map(g,a)
  }
  // The menu only moves the camera. Reuse its shadow map until a pose changes.
  renderer.shadowMap.autoUpdate=!title
  if(title&&previousMenu!==g)renderer.shadowMap.needsUpdate=true
  previousMenu=title?g:null
  resetCamera=title||!!film
  lights.update(t,dt,light,1-light,win?shot.escape:0)
  renderer.render(scene,camera)
}
