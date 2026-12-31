import * as T from 'three'
import {height} from './game.js'
import {halo} from './materials.js'

// Three painted seals recur on the arcade, terrace shrines and solar dial.
const pigments=['#135c61','#423054','#962f1e']
const colors=[0x67fff2,0xdfa2ff,0xffcb50]
const gold='#ffda84',bone='#fff2ca'
const tile=new T.PlaneGeometry()
function painting(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')
  ctx.translate(w/2,h/2)
  paint(ctx)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
function ring(c,r,width,color=gold){
  c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
}
function motif(c,i){
  const ink=pigments[i]
  c.fillStyle=ink;c.beginPath();c.arc(0,0,87,0,7);c.fill()
  ring(c,85,4);ring(c,75,2)
  c.fillStyle=bone
  if(i===0){
    for(let j=-2;j<=2;j++){
      c.save();c.translate(0,16);c.rotate(j*.62)
      c.fill(new Path2D('M0 0 Q-24 -28 0 -67 Q24 -28 0 0'));c.restore()
    }
    c.strokeStyle=gold;c.lineWidth=5
    c.stroke(new Path2D('M-50 26 Q-25 36 0 26 Q25 16 50 26 M-38 42 Q-19 52 0 42 Q19 32 38 42'))
  }else if(i===1){
    c.fill(new Path2D('M-60 0 Q0 -62 60 0 Q0 62 -60 0 M-10 -42 L0 -60 L10 -42 Z M-10 42 L0 60 L10 42 Z'))
    ring(c,14,18,ink)
  }else{
    for(let j=0;j<12;j++){
      c.fill(new Path2D('M-7 32 L0 66 L7 32 Z'));c.rotate(Math.PI/6)
    }
    ring(c,16,22)
  }
}
function petals(c,n,r,long,width){
  const path=new Path2D(`M0 ${r} q${-width} ${long*.48} 0 ${long} q${width} ${-long*.52} 0 ${-long}Z`)
  for(let j=0;j<n;j++){
    c.fillStyle=j%2?gold:bone;c.fill(path);c.rotate(2*Math.PI/n)
  }
}
function banner(c,i){
  c.fillStyle=pigments[i]
  c.fill(new Path2D('M-128 -256 H128 V160 L0 256 L-128 160Z'))
  c.strokeStyle=gold;c.lineWidth=6
  c.stroke(new Path2D('M-116 -256 V153 L0 238 L116 153 V-256'))
  // Paired steps descending to the well, a setting sun and a captive moon.
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    c.stroke(new Path2D('M0 -140 H26 V-164 H52 V-188 H78 V-212 H106 M0 150 H26 V126 H52 V102 H78 V78 H106'))
    c.restore()
  }
  c.save();c.translate(0,-219);ring(c,20,32);c.restore()
  motif(c,i)
  c.translate(0,178);ring(c,20,4)
  c.fillStyle='#161225';c.beginPath();c.arc(0,-5,17,0,7);c.fill()
  c.globalCompositeOperation='source-atop'
  for(let j=0;j<1700;j++){
    c.fillStyle=j%2?'#19081236':'#ffe29f21'
    c.fillRect(Math.random()*256-128,Math.random()*512-256,Math.random()*5,Math.random()*10)
  }
}
function arcade(scene,i){
  const cloth=new T.InstancedMesh(tile,new T.MeshLambertMaterial({
    map:painting(256,512,c=>banner(c,i)),alphaTest:.4,side:T.DoubleSide
  }),6)
  const pose=new T.Object3D()
  let j=0
  for(let side=1;side<=3;side++){
    const a=side*Math.PI/2
    for(const sign of [-1,1]){
      pose.rotation.y=a+Math.PI
      pose.position.set(sign*(2+i*8),7.84,21.82).applyAxisAngle(T.Object3D.DEFAULT_UP,a)
      pose.scale.set(1.47,3.32,1);pose.updateMatrix()
      cloth.setMatrixAt(j++,pose.matrix)
    }
  }
  scene.add(cloth)
}
// A pair of Keepers holding the eclipse above the water. These sit in
// the two-tile gaps between flights, clear of the playable stairways.
function murals(scene){
  const map=painting(256,160,c=>{
    c.fillStyle='#6b291f';c.fillRect(-128,-80,256,160)
    c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(-123,-75,246,150)
    c.save();c.translate(0,-27)
    petals(c,16,29,16,7);ring(c,25,4)
    c.fillStyle='#211b2c';c.beginPath();c.arc(-3,-4,23,0,7);c.fill()
    c.restore()
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);c.fillStyle=gold
      c.fill(new Path2D('M46 50 L62 10 L52 2 L23 -4 L18 -11 L60 -9 L76 -4 L104 -37 L106 -25 L86 6 L78 13 L99 50Z'))
      c.fill(new Path2D('M54 -39 L69 -62 L83 -39Z M0 42 Q5 24 43 18 Q34 40 0 42'))
      c.beginPath();c.arc(68,-25,13,0,7);c.fill()
      c.strokeStyle='#4cbba7';c.lineWidth=6
      c.stroke(new Path2D('M0 61 Q19 52 38 61 T76 61 T114 61'));c.restore()
    }
    for(let i=0;i<1650;i++){
      c.fillStyle=i%3?'#ffca8733':'#30151466'
      c.fillRect(Math.random()*256-128,Math.random()*160-80,Math.random()*6,Math.random()*4)
    }
  })
  const panels=new T.InstancedMesh(tile,new T.MeshLambertMaterial({map}),16)
  const pose=new T.Object3D()
  pose.scale.set(1.92,1.19,1)
  let j=0
  for(let side=0;side<4;side++)for(const r of [10,16])for(const sign of [-1,1]){
    const a=side*Math.PI/2
    pose.rotation.y=a+Math.PI
    pose.position.set(sign*(r===10?2.5:7.5),r===10?1:3,r-.13).applyAxisAngle(T.Object3D.DEFAULT_UP,a)
    pose.updateMatrix()
    panels.setMatrixAt(j++,pose.matrix)
  }
  scene.add(panels)
}
function disc(scene,map,size){
  const m=new T.Mesh(tile,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  m.rotation.x=-Math.PI/2;m.scale.setScalar(size)
  scene.add(m)
  return m
}
export function shrines(scene){
  murals(scene)
  const shrines=colors.map((color,i)=>{
    arcade(scene,i)
    const plaque=disc(scene,painting(256,256,c=>{
      petals(c,[12,8,16][i],84,41,22)
      motif(c,i)
    }),3)
    const spark=halo(scene,color,2.6)
    // Reuse each short ribbon during the four-second restoration.
    const path=new T.BufferGeometry()
    const points=new T.BufferAttribute(new Float32Array(66*3),3),index=[]
    for(let j=0;j<64;j+=2)index.push(j,j+1,j+2,j+1,j+3,j+2)
    path.setIndex(index)
    path.setAttribute('position',points)
    const ray=new T.Mesh(path,new T.MeshBasicMaterial({
      color:0xffde72,side:T.DoubleSide,toneMapped:false
    }))
    ray.frustumCulled=false;scene.add(ray)
    return {plaque,ray,spark,points}
  })
  const dial=disc(scene,painting(512,512,c=>{
    ring(c,246,4);ring(c,230,2);ring(c,145,6);ring(c,132,2)
    petals(c,24,146,80,43);petals(c,48,228,22,9)
  }),6.6)
  const wheel=disc(scene,painting(256,256,c=>{
    petals(c,12,38,84,32);ring(c,35,6);ring(c,21,36,bone)
  }),3.25)
  const corona=halo(scene,0xffc94e,9)
  corona.position.y=1.2
  return (g,t,shot,active)=>{
    const win=!!shot,elapsed=shot?.elapsed||0
    const open=win||active&&g.relics.every(r=>r.got)
    dial.visible=wheel.visible=corona.visible=open
    if(open){
      const power=T.MathUtils.smoothstep(elapsed,0,1.35)
      dial.position.y=.06+power*.26
      wheel.position.y=.09+power*.54
      dial.rotation.z=t*.09+power*1.3
      wheel.rotation.z=-t*.16-power*2.8
      dial.scale.setScalar(6.6+power*1.25)
      corona.material.opacity=win?.4+.6*Math.sin(Math.PI*power):.33
    }
    shrines.forEach(({plaque,spark,ray,points},i)=>{
      const r=g.relics[i],y=height(r)
      plaque.visible=win||!r.got
      plaque.position.set(r.x,y+.045,r.z)
      ray.visible=spark.visible=win&&elapsed<1.85
      if(!ray.visible)return
      const head=Math.min(1,elapsed/1.35),tail=Math.max(0,(elapsed-.5)/1.35)
      const distance=Math.hypot(r.x,r.z)
      for(let j=0;j<=32;j++){
        const u=tail+(head-tail)*j/32
        const w=(.012+.081*j/32)/distance
        const h=.88+y*(1-u)+13*u*(1-u)
        points.setXYZ(2*j,r.x*(1-u)-r.z*w,h,r.z*(1-u)+r.x*w)
        points.setXYZ(2*j+1,r.x*(1-u)+r.z*w,h,r.z*(1-u)-r.x*w)
      }
      points.needsUpdate=true
      spark.position.fromBufferAttribute(points,64)
    })
  }
}
