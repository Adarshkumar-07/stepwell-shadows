import * as T from 'three'
import {world,actor,mesh} from './art.js'
import {height,gate,target,stairs} from './game.js'
const canvas=document.querySelector('#world')
const renderer=new T.WebGLRenderer({canvas,antialias:!matchMedia('(pointer:coarse)').matches})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.1,150)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,Math.sqrt(2000000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
}
resize();addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xffdeab,2.2)
sun.position.set(-15,18,-8)
const sky=new T.HemisphereLight(0xfff4eb,0xba8c98,1.6)
scene.add(sun,sky)
scene.background=new T.Color(0xffcb92)
scene.fog=new T.FogExp2(0xf6b082,.024)
const animate=world(scene),hunter=actor(scene,false)
const guards=Array.from({length:4},()=>actor(scene,true))
const diamond=new T.OctahedronGeometry()
const gems=[0,1,2].map(()=>mesh(scene,diamond,0xffeb60,0,0,0,.54,.94,.54))
const markers=guards.map(()=>mesh(scene,diamond,0xff4726,0,0,0,.19,.45,.19,false))
const ring=new T.TorusGeometry(1,.045,5,40)
function circle(color){
  const m=mesh(scene,ring,color,0,0,0,1,1,1,false)
  m.rotation.x=Math.PI/2
  return m
}
const exit=circle(0x80fff0),wave=circle(0xafffff),lock=circle(0xffea88)
exit.position.set(0,4.1,20);exit.scale.setScalar(1.7)
const rock=mesh(scene,diamond,0x383843,0,0,0,.2,.2,.2)
const arrow=mesh(scene,new T.ConeGeometry(.23,.62,4),0xffee98,0,0,0,1,1,1,false)
const beam=mesh(scene,new T.BoxGeometry(),0xfff9ac,0,0,0,.09,.09,1,false)
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0)),point=new T.Vector3()
export function aim(p,x,y){
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
  plane.constant=-height(p)-1
  ray.ray.intersectPlane(plane,point)
  return Math.atan2(point.x-p.x,point.z-p.z)
}
const ctx=document.querySelector('#map').getContext('2d')
const colors={frozen:'#62fffa',investigate:'#70bfff',patrol:'#fc9061',chase:'#ff2828',return:'#fc9061'}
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
  dot(gate,'#74ffcc',1.5)
  for(const e of g.guards)dot(e,colors[e.state],.94)
  for(const p of g.relics)if(!p.got)dot(p,'#ffde29',1.18)
  dot(g.p,'white',1.1)
  dot({x:g.p.x+Math.sin(a)*2,z:g.p.z+Math.cos(a)*2},'white',.4)
  ctx.resetTransform()
}
let t=0,wasTitle=true
export function draw(g,a,walk,dt,title){
  t+=dt;animate(t)
  const p=g.p,y=height(p),light=g.time/180
  sun.intensity=2.35*light;sky.intensity=.95+light*.8
  scene.fog.color.set(0x47375f).lerp(scene.background,light*.8)
  hunter(p,a,walk,dt)
  exit.visible=g.relics.every(r=>r.got)
  gems.forEach((m,i)=>{
    const r=g.relics[i]
    m.visible=!r.got;m.position.set(r.x,height(r)+1.3+.2*Math.sin(t*3),r.z)
    m.rotation.y=t*2;m.material.emissive.set(0xef9300)
  })
  g.guards.forEach((e,i)=>{
    guards[i](e,e.angle,e.walk,dt)
    const m=markers[i]
    m.position.set(e.x,height(e)+3,e.z);m.material.color.set(colors[e.state])
    m.visible=!title
  })
  const e=target(g,a)
  lock.visible=!!e&&!title&&g.mirror<=0
  if(e)lock.position.set(e.x,height(e)+.24,e.z)
  arrow.visible=!title
  arrow.position.set(p.x+Math.sin(a)*1.25,y+.92,p.z+Math.cos(a)*1.25)
  arrow.rotation.set(Math.PI/2,a,0,'YXZ')
  beam.visible=g.mirror>6.66
  if(beam.visible){
    const b=g.beam,v=new T.Vector3(b.x,height(b)+1,b.z)
    beam.position.set(p.x,y+1,p.z)
    beam.scale.z=beam.position.distanceTo(v)
    beam.position.lerp(v,.5);beam.lookAt(v)
  }
  rock.visible=g.stone>7.4;wave.visible=g.stone<=7.4&&g.stone>6
  if(rock.visible){
    const o=g.origin,u=(8-g.stone)/.6
    rock.position.set(o.x,height(o)+1,o.z).lerp(new T.Vector3(g.drop.x,0,g.drop.z),u)
    rock.position.y+=22*u*(1-u)
  }
  if(wave.visible){
    wave.position.set(g.drop.x,-.11,g.drop.z);wave.scale.setScalar((7.4-g.stone)*2)
  }
  if(title){
    camera.position.set(11+Math.sin(t*.17)*3,13,20)
    camera.lookAt(-8,2,2)
  }else{
    const d=camera.aspect<.8?1.28:1
    camera.position.lerp(new T.Vector3(p.x,y+12*d,p.z+9*d),wasTitle?1:1-Math.exp(-dt*10))
    camera.rotation.set(-.88,0,0)
    map(g,a)
  }
  wasTitle=title
  renderer.render(scene,camera)
}
