import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {height} from './game.js'
import {contact,gilded,halo,albedo} from './materials.js'

const ball=new T.SphereGeometry(.5,14,10),gem=new T.OctahedronGeometry(.5)
const tube=new T.CylinderGeometry(.5,.5,1,16),torus=new T.TorusGeometry(.47,.034,6,32)
const plate=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,12)
const dark=0x131728,gold=0xffb84e,trim=0xffe5a4,leather=0x632e24,red=0xae1725
const bronze=0xac6630,rock=0x755444,slate=0x30313b
const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide})
const armor=new T.MeshStandardMaterial({vertexColors:true,map:albedo,metalness:.17,roughness:.68})
const purified=armor.clone()
purified.emissive.set(0x266965)
const models=new Map()

// Sweep pleated fabric between tailored cross-sections.
function drape(rows,arc=Math.PI*2){
  const pts=[],uv=[],index=[],n=40
  rows.forEach(([y,w,d,z],j)=>{
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*arc,f=1+.061*Math.cos(a*12)
      pts.push(Math.sin(a)*w*f,y+.015*Math.sin(a*5),z-Math.cos(a)*d*f)
      uv.push(i/n,j/(rows.length-1))
      const k=j*(n+1)+i
      if(i&&j)index.push(k,k-1,k-n-1,k-1,k-n-2,k-n-1)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  return g
}
function assemble(key,build){
  if(models.has(key))return models.get(key)
  const parts=[]
  function part(geo,tint,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const g=geo.index?geo.toNonIndexed():geo.clone()
    g.scale(w,h,d);g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
    g.translate(x,y,z)
    const rgb=new T.Color(tint),colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
  }
  build(part)
  const merged=mergeGeometries(parts)
  models.set(key,merged)
  return merged
}
function medallion(part,y,z,r,face){
  part(tube,bronze,0,y,z,r,.065,r,Math.PI/2)
  part(tube,0x163d49,0,y,z+face*.04,r*.88,.04,r*.88,Math.PI/2)
  part(torus,gold,0,y,z+face*.07,r,r,r)
  part(torus,trim,0,y,z+face*.077,r*.53,r*.53,r*.53)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    part(gem,i%2?gold:trim,Math.sin(a)*r*.35,y+Math.cos(a)*r*.35,z+face*.077,r*.083,r*(i%2?.15:.31),.048,0,0,-a)
  }
  part(ball,0x42dbcf,0,y,z+face*.09,r*.36,r*.36,.11)
}
function hunter(part){
  part(ball,dark,0,1.1,0,.72,.99,.52)
  part(drape([[.5,.5,.34,0],[.96,.31,.25,0],[1.28,.4,.26,0]]),0x184153,0,0,0)
  part(tube,leather,0,.92,0,.81,.18,.64)
  for(const s of [-1,1]){
    part(ball,leather,s*.38,.84,.07,.23,.28,.25)
    part(tube,gold,s*.38,.87,.07,.25,.034,.27)
    part(tube,leather,s*.13,1.15,.24,.12,.65,.063,0,0,-s*.49)
  }
  for(const s of [-1,1]){
    part(tube,trim,s*.155,1.15,.263,.021,.61,.026,0,0,-s*.49)
    part(gem,gold,s*.32,1.37,.27,.12,.18,.08)
  }
  part(gem,gold,0,.93,.33,.21,.24,.08)
  for(let j=0;j<4;j++)part(ball,j%2?0xbd2432:0x86162a,0,1.32+j*.066,0,.98-j*.08,.25,.79,j*.04,0,.11*(j-1))
  part(gem,gold,0,1.39,-.4,.2,.25,.07)
}
function hood(part){
  part(ball,red,0,1.72,0,.68,.8,.69)
  part(drape([[1.49,.36,.32,-.035],[1.81,.34,.345,-.035],[2.01,.25,.26,-.085],[2.14,.06,.085,-.14]],3.65),0x92182b,0,0,0)
  for(const s of [-1,1]){
    part(gem,bronze,s*.15,1.79,-.36,.053,.41,.04,0,0,s*.38)
    part(gem,gold,s*.064,1.76,-.4,.04,.17,.04,0,0,s*.38)
  }
  part(gem,trim,0,1.7,-.4,.064,.11,.035)
  part(ball,red,0,1.92,-.083,.57,.39,.53,-.46)
  part(torus,bronze,0,1.62,-.129,.67,.49,.73,1.27)
  part(ball,dark,0,1.69,.217,.52,.54,.37)
  part(torus,gold,0,1.69,.255,.53,.58,.51)
  for(const s of [-1,1])part(ball,trim,s*.09,1.73,.39,.078,.028,.019)
}
function cloak(part){
  const rows=[[-1.13,.64,.27,-.33],[-.86,.55,.32,-.21],[-.35,.47,.35,-.095],[0,.43,.31,-.02]]
  part(drape(rows,3.28),red,0,0,0)
  part(drape([rows[0],[-1.07,.62,.29,-.316]],3.28),gold,0,0,-.015)
  part(drape([[-1.05,.62,.3,-.32],[-.91,.58,.32,-.24]],3.28),0x58182d,0,0,-.021)
  for(let j=-6;j<=6;j++){
    const a=j*.207
    part(gem,j%2?gold:trim,.6*Math.sin(a),-.981,-.28-.343*Math.cos(a),.053,j%2?.085:.16,.044,0,-a)
  }
  for(const s of [-1,1])part(gem,gold,s*.166,-.21,-.469,.045,.51,.04,-.32,0,-s*.82)
  part(gem,gold,0,-.788,-.581,.1,.2,.05)
  medallion(part,-.42,-.472,.6,-1)
}
function guardian(part){
  part(plate,slate,0,1.16,0,1.09,1.05,.72)
  part(plate,rock,0,1.29,0,1.16,.7,.83)
  for(let j=0;j<4;j++)part(tube,j%2?bronze:slate,0,.75+j*.105,0,1.02-j*.045,.098,.79-j*.025)
  for(const s of [-1,1]){
    part(plate,rock,s*.36,.72,0,.43,.46,.68,0,0,s*.3)
    part(gem,gold,s*.29,1.28,.34,.23,.77,.12,0,0,-s*.83)
  }
  medallion(part,1.29,.38,.53,1)
  part(plate,rock,0,1.87,0,.77,.78,.69)
  part(plate,slate,0,1.83,.24,.62,.45,.36)
  part(gem,bronze,0,1.76,.432,.13,.38,.14)
  for(const s of [-1,1]){
    part(plate,rock,s*.19,1.96,.31,.49,.17,.28,0,0,s*.21)
    part(torus,gold,s*.38,1.78,0,.27,.38,.29)
  }
  for(let j=0;j<4;j++)part(tube,j%2?bronze:rock,0,2.09+j*.09,0,.85-.12*j,.096,.8-.12*j)
  for(let i=-4;i<=4;i++){
    const a=i*.39
    part(gem,bronze,.37*Math.sin(a),2.23,.37*Math.cos(a),.15,.39-.046*Math.abs(i),.1,0,a)
    part(gem,trim,.41*Math.sin(a),2.18,.41*Math.cos(a),.06,.14,.05,0,a)
  }
  for(const s of [-1,1]){
    part(gem,bronze,s*.219,1.74,.369,.115,.29,.088,0,0,-s*.56)
    part(gem,trim,s*.38,1.6,0,.087,.18,.093)
    part(gem,bronze,s*.19,.83,.399,.11,.49,.07,0,0,s*.24)
  }
  part(cone,gold,0,2.41,0,.34,.35,.34)
  part(gem,trim,0,2.1,.414,.2,.39,.09)
}

export function actor(scene,guard){
  const root=new T.Group(),body=new T.Group(),pieces=[]
  root.add(body);scene.add(root)
  contact(root,0,.05,0,guard?2.9:2)
  const material=guard?armor:fabric
  function joint(name,build,x,y,z){
    const m=new T.Mesh(assemble(name+guard,build),material)
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true
    body.add(m);pieces.push(m);return m
  }
  joint('torso',guard?guardian:hunter,0,0,0)
  body.rotation.order='YXZ'
  if(!guard){
    // Yaw first so the forward lean never becomes a backward tilt on turns.
    const head=joint('hood',hood,0,0,0)
    head.rotation.x=.12
    head.position.set(0,1.55*(1-Math.cos(.12)),-1.55*Math.sin(.12))
  }
  const cape=!guard&&joint('cloak',cloak,0,1.36,-.08)
  const legs=[],arms=[]
  for(const s of [-1,1]){
    legs.push(joint('leg',part=>{
      part(ball,guard?rock:dark,0,-.25,0,.34,.58,.38)
      part(tube,guard?slate:leather,0,-.56,0,.29,.37,.31)
      part(tube,bronze,0,-.42,0,.33,.07,.36)
      part(plate,guard?rock:leather,0,-.736,.074,.36,.23,.54)
    },s*(guard?.249:.186),.84,0))
    arms.push(joint('arm'+s,part=>{
      part(tube,guard?slate:dark,0,-.32,0,.27,.67,.29)
      part(plate,guard?rock:0x77192b,0,0,0,guard?.61:.38,guard?.53:.34,guard?.76:.44)
      if(guard){
        part(tube,bronze,0,.065,0,.59,.09,.72)
        part(gem,slate,s*.06,.23,0,.38,.44,.42,0,0,-s*.36)
        for(let j=-1;j<=1;j++){
          part(gem,gold,j*.114,.015,.336,.084,j?.19:.35,.066)
          part(gem,bronze,j*.113,-.47,.18,.09,.19,.07)
        }
      }else{
        part(tube,bronze,0,-.088,0,.36,.054,.445)
        part(gem,trim,0,0,-.205,.081,.15,.044)
      }
      part(tube,guard?rock:leather,0,-.49,0,guard?.43:.25,.39,.38)
      for(const h of [-.34,-.6])part(tube,gold,0,h,0,guard?.45:.27,.047,.4)
      part(plate,guard?slate:leather,0,-.738,0,guard?.38:.24,.28,.32)
    },s*(guard?.675:.46),1.34,0))
  }
  const mirror=new T.Group()
  if(!guard){
    const disc=new T.Mesh(assemble('focus',part=>medallion(part,0,0,.43,1)),fabric)
    disc.rotation.x=Math.PI/2
    mirror.add(disc);halo(mirror,0xffed7b,1.7)
    mirror.position.set(0,-.91,0)
    arms[1].add(mirror)
  }
  const light=new T.MeshBasicMaterial({color:0xff7127,toneMapped:false})
  if(guard){
    const runes=assemble('runes',part=>{
      for(const s of [-1,1]){
        part(ball,0xffffff,s*.145,1.859,.412,.185,.058,.056,0,0,s*.19)
        part(gem,0xffffff,s*.104,1.34,.542,.04,.31,.04,0,0,-s*.72)
      }
      part(gem,0xffffff,0,1.28,.55,.115,.24,.04)
    })
    body.add(new T.Mesh(runes,light))
  }
  const glow=halo(body,0xff631b,guard?1.18:1.95)
  glow.position.set(0,guard?1.85:1,guard?.48:-.73)
  body.scale.setScalar(guard?1.14:1)
  let breath=0,wind=0,phase=0,stride=0,finish=material,previous,heading=Math.PI
  function pose(p,a,walk,dt,cast=0,awake=1,pure=false){
    mirror.visible=cast>0;mirror.scale.setScalar(cast)
    const ice=!pure&&p.state==='frozen',chase=!pure&&p.state==='chase'
    const surface=pure?purified:ice?gilded:material
    if(surface!==finish){
      for(const m of pieces)m.material=surface
      finish=surface
    }
    if(!guard){
      // Actual horizontal motion respects wall slides and ignores stale aim input.
      const dx=p.x-root.position.x,dz=p.z-root.position.z
      if(previous!==p)heading=Math.PI
      const moving=previous===p&&walk>.04&&dx*dx+dz*dz>1e-10
      if(moving)heading=Math.atan2(dx,dz)
      else walk=0
      if(!cast||previous!==p)a=heading
    }
    root.position.set(p.x,height(p),p.z)
    if(previous!==p){body.rotation.y=a;breath=wind=phase=stride=0;previous=p}
    const turn=a-body.rotation.y
    body.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*17))
    light.color.set(pure?0x88ffff:p.wind>0?0xffec79:ice?0xfff5aa:chase?0xff290b:0xffab41).multiplyScalar(awake)
    glow.material.color.copy(light.color)
    glow.material.opacity=guard?(pure?1.2:chase?1:.56)*awake:cast
    if(ice)return
    stride=T.MathUtils.damp(stride,Number(walk||0),12,dt)
    if(!guard&&stride<.001)stride=phase=0
    phase+=dt*(guard?(chase?8:4.5):11)*stride
    const swing=Math.sin(phase)*stride
    breath+=dt*2.2
    wind=T.MathUtils.damp(wind,!pure&&p.wind>0?1:0,p.wind>0?9:20,dt)
    body.rotation.x=T.MathUtils.lerp((chase?.21:.08)*stride,-.16,wind)+(1-awake)*.36
    body.rotation.z=swing*(guard?.075:.035)
    body.position.y=Math.abs(swing)*.078+.009*Math.sin(breath)*(1-stride)-(1-awake)*.5
    for(let i=0;i<2;i++){
      legs[i].rotation.x=swing*(i?1:-1)*.74
      const swingArm=swing*(i?-1:1)*.52
      arms[i].rotation.x=guard?swingArm-T.MathUtils.lerp(chase?.62:0,1.87,wind)
        :T.MathUtils.lerp(swingArm,-1.63,i?cast:0)
    }
    if(cape){cape.rotation.x=stride*.35+cast*.12+.025*Math.sin(breath-.42);cape.rotation.z=swing*.14}
  }
  pose.mirror=mirror
  return pose
}
