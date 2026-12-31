import * as T from 'three'
import {stone,contact,lake} from './materials.js'
import {height,pillars,stairs} from './game.js'
const box=new T.BoxGeometry(), cyl=new T.CylinderGeometry(.5,.5,1,8)
export function mesh(parent,geo,color,x,y,z,w,h,d,lit=true){
  const m=new T.Mesh(geo,new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({color}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
}
export function world(scene){
  const dome=new T.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI/2)
  const spike=new T.ConeGeometry(.5,1,8)
  const petal=new T.OctahedronGeometry(.5)
  const flute=new T.CylinderGeometry(.39,.5,1,12)
  // A cusped arch with a scalloped intrados and a raised border.
  function arch(inset){
    const shape=new T.Shape()
    shape.moveTo(-1.7,1.96);shape.lineTo(-1.7,0)
    for(let k=0;k<=80;k++){
      const a=k*Math.PI/80,r=1.57-inset+.12*Math.abs(Math.sin(9*a))
      shape.lineTo(-Math.cos(a)*r,Math.sin(a)*r)
    }
    shape.lineTo(1.7,0);shape.lineTo(1.7,1.96);shape.closePath()
    return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
  }
  const archway=arch(.09),border=arch(0)
  const batches=new Map(), dummy=new T.Object3D()
  function block(x,y,z,w,h,d,c=0xe5af82,geo=box,rot=0){
    if(!batches.has(geo))batches.set(geo,[])
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=rot;dummy.updateMatrix()
    batches.get(geo).push([dummy.matrix.clone(),new T.Color(c).multiplyScalar(.83+Math.random()*.2)])
  }
  const red=0x9e4932,gold=0xffcf8b
  const sandstone=[0xdca483,0xd49a77,0xeab381]
  const bands=[0x246965,0x503a57,0xa64223]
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
          row(x* (Math.abs(x)===r?1-.25/r:1),(y-1)/2,z,width,y+1,1/n,sandstone[Math.round(y/2)])
          if(ramp){
            row(x,y-.032,z-.169,1,.054,.037,0xffcd8d)
            row(x,y+.002,z+.143,1,.007,.046,0x935338)
          }
          if(!ramp&&r===edge){
            row(x,y-.18,z-.52,width,.14,.11,gold)
            row(x,y-1,z-.51,width*.67,1.21,.12,bands[y/2-1],petal)
            row(x,y-1,z-.56,width*.39,.72,.1,gold,petal)
            row(x,y-.36,z-.52,width,.11,.1,bands[y/2-1])
            row(x,y-1.73,z-.52,width,.16,.1,bands[y/2-1])
          }
          if(!ramp&&r===4){
            row(x,.012,z-.4,width,.04,.15,0x397b71)
            row(x,.014,z-.39,width*.58,.035,.14,gold,petal)
          }
        }
      }
      const y=height({x:r,z:r+.5})
      row(r+.5,(y-1)/2,r+.5,1,y+1,1)
    }
    if(side===0){
      row(0,1,32,88,4,20,red)
      for(let x=-21;x<=21;x+=3)row(x,3.65,22.35,2.9,.8,.7,gold)
      for(let x=-4;x<=4;x++)row(x,3.68,25,1,.64,6)
      for(const x of [-2,2]){
        row(x,5.45,23,.82,3,.82,red,flute)
        for(const h of [4.15,4.45,6.45,6.7])row(x,h,23,1,.17,1,gold)
      }
      continue
    }
    row(0,4.35,22.45,45,1,.9,red)
    for(let i=-20;i<=20;i+=4){
      row(i,6.65,22.5,.78,4.9,.85)
      for(const h of [4.96,5.3,8.6,9.1])row(i,h,22.5,1.12,.22,1.15,gold)
      if(i===20)continue
      row(i,6.9,22,.48,2.3,.28,red,flute)
      for(const h of [5.6,8.2])row(i,h,21.97,.62,.26,.43,gold)
      row(i+2,7.76,22.07,1,1,.89,red,archway)
      row(i+2,7.76,21.98,1,1,.08,gold,border)
      row(i+2,9.52,21.91,.35,.4,.23,red,petal)
      for(let j=0;j<8;j++)row(i+j*.5,10.35,21.89,.33,.34,.28,gold,petal)
    }
    row(0,9.9,22.5,46,.5,1.65,gold)
    row(0,10.35,22.5,46,.45,1.1,red)
    for(let i=-22;i<=22;i++)row(i,10.8,22.5,.52,.62,.62)
    for(const i of [-21,0,21]){
      for(const dx of [-1.25,1.25]) for(const dz of [-1.25,1.25])
        row(i+dx,11.56,22.5+dz,.44,2.45,.44,gold,flute)
      row(i,12.52,22.5,3.6,.32,3.6,red)
      row(i,12.8,22.5,4,.35,4,gold)
      row(i,13,22.5,3.7,3.8,3.7,red,dome)
      row(i,15.4,22.5,.58,1.6,.58,gold,spike)
      row(i,14.87,22.5,.96,.27,.96,gold,cyl)
    }
    // A distant roofline behind the arcade.
    for(let i=-36;i<36;i+=5){
      const z=37+Math.random()*8,h=5+Math.random()*4
      row(i,h*.5,z,6,h,5,red)
      row(i,h,z,6.4,.38,5.4,gold)
      if(i%2){
        row(i,h,z,4,4.4,4,red,dome)
        row(i,h+2.44,z,.46,.94,.46,gold,spike)
      }
    }
  }
  for(const p of pillars){
    const {x,z}=p,y=height(p)
    contact(scene,x,y,z,3.5)
    // Sand and chips gather at the plinths, clear of the stair runs.
    for(let k=0;k<24;k++){
      const a=Math.random()*Math.PI*2,r=.53+Math.random()*.67
      const w=.04+Math.random()**3*.32
      block(x+Math.sin(a)*r,y+.01,z+Math.cos(a)*r,w,w*.41,w*.65,k%4?gold:red,petal,a)
    }
    block(x,y+1.45,z,.97,2.9,.97,red,flute)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      const dx=Math.sin(a),dz=Math.cos(a)
      block(x+dx*.42,y+1.48,z+dz*.42,.095,1.54,.1,gold,cyl,a)
      block(x+dx*.44,y+1.5,z+dz*.44,.22,.68,.22,gold,petal,a)
      block(x+dx*.51,y+2.51,z+dz*.51,.3,.67,.32,red,petal,a)
    }
    for(const [h,w] of [[.15,1.45],[.4,1.18],[.72,1],[2.3,1],[2.58,1.2],[2.86,1.52],[3.12,1.26]])
      block(x,y+h,z,w,.21,w,gold)
    const pigment=bands[y/2]
    for(const h of [.57,2.45,2.99])block(x,y+h,z,1.14,.15,1.14,pigment,cyl)
    block(x,y+3.22,z,1.48,.11,1.48,red)
    block(x,y+3.29,z,1.18,1.35,1.18,pigment,dome)
    block(x,y+3.84,z,.57,.14,.57,gold,cyl)
    block(x,y+4,z,.34,.68,.34,gold,spike)
  }
  for(const [geo,items] of batches){
    const m=new T.InstancedMesh(geo,stone,items.length)
    items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
    m.castShadow=m.receiveShadow=true
    scene.add(m)
  }
  return lake(scene)
}

// Reveal the crossbeam only from inside the well to keep the follow camera clear.
export function gateArch(scene){
  const gate=new T.Group()
  scene.add(gate)
  for(const [y,w,h,color] of [[6.92,5,.45,0xbb5b31],[7.23,5.6,.25,0xffcc74],[7.54,4.8,.4,0xbc6737]]){
    mesh(gate,box,color,0,y,23,w,h,1.22)
  }
  mesh(gate,new T.TorusGeometry(.54,.09,6,32),0xffc764,0,7.49,22.26,1,1,1)
  return gate
}
