import * as T from 'three'
import {height,pillars,stairs} from './game.js'
const box=new T.BoxGeometry(), cyl=new T.CylinderGeometry(.5,.5,1,8)
export function mesh(parent,geo,color,x,y,z,w,h,d,lit=true){
  const m=new T.Mesh(geo,new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({color}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
}
export function world(scene){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#faf1df';ctx.fillRect(0,0,128,128)
  for(let i=0;i<2500;i++){
    ctx.fillStyle='rgba(105,62,42,.085)'
    ctx.fillRect(Math.random()*128,Math.random()*128,Math.random()*7,1.4)
  }
  ctx.strokeStyle='#ac8064';ctx.lineWidth=3;ctx.strokeRect(0,0,128,128)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const batches=new Map(), dummy=new T.Object3D()
  function block(x,y,z,w,h,d,c=0xe4a572,geo=box,rot=0){
    if(!batches.has(geo))batches.set(geo,[])
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=rot;dummy.updateMatrix()
    batches.get(geo).push([dummy.matrix.clone(),new T.Color(c).multiplyScalar(.83+Math.random()*.2)])
  }
  const red=0xa95536,gold=0xffca78
  for(let side=0;side<4;side++){
    const a=side*Math.PI/2,s=Math.sin(a),c=Math.cos(a)
    function row(x,y,z,w,h,d,color,geo){block(x*c+z*s,y,z*c-x*s,w,h,d,color,geo,a)}
    for(let r=4;r<22;r++){
      for(let x=-r;x<=r;x++){
        // Split the edge tiles into risers where the stairways cross.
        const edge=r<13?10:16
        const ramp=Math.abs(r+.5-edge)<2&&stairs(edge).includes(Math.round(x/5)*5)&&Math.abs(x-Math.round(x/5)*5)<=1
        const n=ramp?3:1
        for(let j=0;j<n;j++){
          const z=r+(j+.5)/n,y=height({x,z})
          const width=Math.abs(x)===r?.5:1
          row(x* (Math.abs(x)===r?1-.25/r:1),(y-1)/2,z,width,y+1,1/n)
          if(ramp)row(x,y+.004,z-.14,1,.012,.05,0x995532)
        }
      }
      const y=height({x:r,z:r+.5})
      row(r+.5,(y-1)/2,r+.5,1,y+1,1)
    }
    if(side===0){
      row(0,1,32,88,4,20,red)
      for(let x=-21;x<=21;x+=3)row(x,3.65,22.35,2.9,.8,.7,gold)
      for(const x of [-2,2]){
        row(x,5,21.95,.6,2,.6,red,cyl)
        row(x,6,21.95,.8,.25,.8,gold)
      }
      continue
    }
    row(0,4.35,22.45,45,1,.9,red)
    for(let i=-20;i<=20;i+=4){
      row(i,6.65,22.5,.78,4.9,.85)
      for(const h of [4.96,5.3,8.6,9.1])row(i,h,22.5,1.12,.22,1.15,gold)
      if(i===20)continue
      for(let k=0;k<12;k++){
        const x=(k+.5)/3-2,h=1.8-Math.sqrt(Math.max(0,3.24-x*x))
        row(i+2+x,9.45-h/2,22.5,.34,h+.5,.85,red)
      }
    }
    row(0,9.9,22.5,46,.5,1.65,gold)
    row(0,10.35,22.5,46,.45,1.1,red)
    for(let i=-22;i<=22;i++)row(i,10.8,22.5,.52,.62,.62)
    for(const i of [-21,0,21]){
      row(i,11.6,22.5,3.1,2.2,3.1,red)
      row(i,12.8,22.5,4,.35,4,gold)
      row(i,13,22.5,3.7,3.8,3.7,red,new T.SphereGeometry(.5,10,6))
      row(i,15,22.5,.35,1.5,.35,gold,cyl)
    }
    for(let i=-36;i<36;i+=3)row(i,0,35+Math.random()*10,8,14+Math.random()*14,8,0x975841)
  }
  for(const p of pillars){
    const {x,z}=p,y=height(p)
    block(x,y+1.45,z,.94,2.9,.94,red,cyl)
    for(const [h,w] of [[.15,1.45],[.4,1.18],[.72,1],[2.3,1],[2.58,1.2],[2.86,1.52],[3.12,1.26]])
      block(x,y+h,z,w,.21,w,gold)
    block(x,y+3.48,z,.85,.78,.85,red,cyl)
  }
  for(const [geo,items] of batches){
    const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({map}),items.length)
    items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
    scene.add(m)
  }
  mesh(scene,box,0x18c1bf,0,-.35,0,8,.3,8,false)
  const lines=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0x86ede0}),65)
  for(let i=0;i<65;i++){
    dummy.position.set(Math.random()*7.2-3.6,-.185,Math.random()*7.6-3.8)
    dummy.scale.set(.12+Math.random()*.45,.01,.032)
    dummy.rotation.y=0
    dummy.updateMatrix()
    lines.setMatrixAt(i,dummy.matrix)
  }
  scene.add(lines)
  return t=>{lines.position.x=.12*Math.sin(t*1.7)}
}

export function actor(scene,guard){
  const root=new T.Group(),body=new T.Group()
  scene.add(root);root.add(body)
  const dark=guard?0x364345:0x162137,cloth=guard?0x72817b:0xa32325,gold=0xffbb49
  const part=(geo,c,...args)=>mesh(body,geo,c,...args)
  part(guard?box:cyl,dark,0,.98,0,.75,.85,.52)
  part(cyl,gold,0,.78,0,.83,.13,.64)
  part(new T.DodecahedronGeometry(.5),cloth,0,1.58,0,.78,.85,.76)
  part(box,0x131a22,0,1.57,.29,.45,.28,.14)
  part(box,guard?0xff4422:gold,0,1.61,.38,.36,.065,.04,false)
  part(cyl,gold,0,1.34,0,.91,.14,.69)
  if(guard)part(cyl,gold,0,1.95,0,.75,.2,.7)
  else {
    part(new T.CylinderGeometry(.37,.64,1.15,9),cloth,0,.84,-.28,1,1,.54).rotation.x=.3
    part(new T.OctahedronGeometry(),gold,0,1,-.57,.15,.24,.08)
  }
  const limbs=[]
  for(const sign of [-1,1]){
    limbs.push(part(box,dark,.2*sign,.38,0,.28,.76,.32))
    limbs.push(part(guard?box:cyl,cloth,.49*sign,1,0,.28,.68,.34))
    if(guard)part(box,cloth,.52*sign,1.32,0,.48,.4,.62)
  }
  const shadow=mesh(root,cyl,0x321918,0,.04,0,1.35,.02,1,false)
  shadow.material.transparent=true;shadow.material.opacity=.35
  body.scale.setScalar(guard?1.27:1)
  let phase=0
  return (p,a,walk,dt)=>{
    root.position.set(p.x,height(p),p.z)
    body.rotation.y=a
    if(walk)phase+=dt*11
    const swing=walk?Math.sin(phase):0
    body.position.y=Math.abs(swing)*.09
    limbs.forEach((m,i)=>{m.rotation.x=swing*(i===0||i===3?.55:-.55)})
    if(guard)for(const m of body.children)m.material.color.set(p.state==='frozen'?0x77ffff:(m.userData.original??=m.material.color.getHex()))
  }
}
