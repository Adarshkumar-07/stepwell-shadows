import * as T from 'three'
import {height,spacing,slope,width,halfAngle,vision,sightRay,dist} from './game.js'

// Tint world-space floors only, on both the standard and low-cost stone shaders.
const band={value:-1},pulse={value:-1}
export function shadeGround(shader){
  shader.uniforms.band=band;shader.uniforms.pulse=pulse
  shader.vertexShader='varying vec3 surface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    surface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`)
  shader.fragmentShader='varying vec3 surface;uniform float band,pulse;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(band>0. && surface.y<4.1){
      float v=(surface.x+surface.z*${slope})/${spacing}.0;
      float edge=abs(v-floor(v+.5))*${spacing}.0-band;
      outgoingLight*=mix(vec3(1.22,1.06,.87),vec3(.32,.46,.75),smoothstep(-.12,.12,edge));
      outgoingLight+=vec3(1.,.61,.13)*.46*(1.-smoothstep(.012,.065,abs(edge)));
    }
    if(pulse>=0.)outgoingLight+=vec3(3.,1.4,.18)*exp(-abs(length(surface.xz)-pulse));
    #include <opaque_fragment>`)
}

const segments=20,steps=15
function fan(scene){
  const geo=new T.BufferGeometry(),index=[]
  const positions=new T.BufferAttribute(new Float32Array((segments+1)*(steps+1)*3),3)
  geo.setAttribute('position',positions)
  for(let i=0;i<segments;i++)for(let j=0;j<steps;j++){
    const k=i*(steps+1)+j
    index.push(k,k+1,k+steps+1,k+1,k+steps+2,k+steps+1)
  }
  geo.setIndex(index)
  const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false})
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  scene.add(mesh)
  let next=0
  return (g,e,t,active)=>{
    const strike=e.wind>0
    mesh.visible=active&&e.state!=='frozen'&&!(e.state==='investigate'&&e.sound)&&dist(e,g.p)<21
    if(!mesh.visible){next=0;return}
    mat.color.set(strike?0xff1800:e.state==='chase'?0xff4015:e.alert?0xffbe22:0xff8732)
    mat.opacity=strike?.64:.19+e.alert*.27
    if(t<next&&!strike)return
    next=t+.066
    for(let i=0;i<=segments;i++){
      const a=e.angle+(2*i/segments-1)*halfAngle(g)
      const end=sightRay(e,a,strike?1.65:vision(g))
      for(let j=0;j<=steps;j++){
        const x=e.x+(end.x-e.x)*j/steps,z=e.z+(end.z-e.z)*j/steps
        positions.setXYZ(i*(steps+1)+j,x,height({x,z})+.145,z)
      }
    }
    positions.needsUpdate=true
  }
}
export function signals(scene){
  const fans=Array.from({length:4},()=>fan(scene))
  const beacon=new T.Mesh(new T.CylinderGeometry(.4,1.2,9,16,1,true),new T.MeshBasicMaterial({
    color:0xffcb44,transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending
  }))
  beacon.position.set(0,4.5,0)
  scene.add(beacon)
  return (g,t,active,radius)=>{
    pulse.value=radius
    band.value=active?width(g):-1
    beacon.visible=active&&g.relics.every(r=>r.got)
    fans.forEach((update,i)=>update(g,g.guards[i],t,active))
  }
}
