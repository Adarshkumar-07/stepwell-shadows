import {shadeGround} from './signals.js'
import * as T from 'three'
import {soft,stone} from './materials.js'

function horizon(scene){
  const film=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{day:{value:1},clock:{value:0},cover:{value:0},restore:{value:0}},
    vertexShader:`varying vec3 dir;
      varying vec4 screenPos;
      varying vec3 disc;
      void main(){dir=position;screenPos=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vec4 center=projectionMatrix*viewMatrix*vec4(.045,.283,-1.,0.);
        disc=vec3(center.xy/max(.001,center.w),projectionMatrix[1][1]/projectionMatrix[0][0]);
        gl_Position=screenPos;}`,
    fragmentShader:`varying vec3 dir;
    varying vec4 screenPos;
    varying vec3 disc;
    uniform float day,clock,cover,restore;
    void main(){
      vec3 d=normalize(dir);
      vec2 delta=(screenPos.xy/screenPos.w-disc.xy)*vec2(disc.z,1.)*.455;
      float a=atan(delta.y,delta.x);
      float dist=length(delta);
      float ray=.9+.07*sin(a*13.+clock*.16)+.04*sin(a*55.-clock*.2)+.03*sin(a*108.);
      vec3 gradient=mix(vec3(1.94,.62,.19),vec3(.017,.108,.19),smoothstep(.06,.38,d.y));
      vec3 color=mix(vec3(.034,.034,.12),gradient,day);
      color+=vec3(1.,.49,.097)*(.024/(dist*dist+.003))*ray*(.21+.79*day);
      color+=vec3(5.,3.,1.5)*exp(-abs(dist-.088)*103.)*ray;
      float moon=length(delta.xy-vec2(.016,-.006)*(1.-cover));
      color=mix(color,vec3(.013,.009,.021)+vec3(.09,.02,.004)*pow(min(1.,moon/.085),6.),(1.-restore)*(1.-smoothstep(.083,.085,moon)));
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(105,32,20),film)
  dome.renderOrder=5;scene.add(dome)
  return (camera,t,day,cover,restore)=>{
    dome.position.copy(camera.position)
    film.uniforms.restore.value=restore;film.uniforms.day.value=day;film.uniforms.clock.value=t;film.uniforms.cover.value=cover
  }
}

export function lighting(scene,renderer,camera){
  const mobile=matchMedia('(pointer:coarse)').matches
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.shadowMap.type=T.PCFShadowMap
  const sun=new T.DirectionalLight(0xffd09a,4)
  sun.position.set(16,28,-26)
  Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.5,far:90})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.044;sun.shadow.bias=-.00023;sun.shadow.radius=1.6
  const fill=new T.HemisphereLight(0xb3d9ff,0xe59778,1)
  scene.add(sun,fill)
  scene.fog=new T.FogExp2(0xffb775,.021)
  const dusk=new T.Color(0x342d5b),mist=new T.Color(0xf0a265)
  const sky=horizon(scene)
  // Compact procedural environment for polished armor and stone.
  const env=document.createElement('canvas');env.width=256;env.height=128
  const ctx=env.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,128)
  for(const [y,c] of [[0,'#79bdf6'],[.45,'#fff1cb'],[.52,'#b06d44'],[1,'#271824']])grad.addColorStop(y,c)
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,128)
  const texture=new T.CanvasTexture(env)
  texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping
  const reflections=renderer.extensions.has('EXT_color_buffer_float')
  const stoneFallback=new T.MeshLambertMaterial()
  const masonry=scene.children.filter(m=>m.material===stone)
  stoneFallback.map=stone.map
  stoneFallback.onBeforeCompile=stone.onBeforeCompile=shadeGround
  const positions=new Float32Array(420*3)
  for(let i=0;i<positions.length;i++)positions[i]=i%3===1?Math.random()*13:Math.random()*50-25
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  const dust=new T.Points(geo,new T.PointsMaterial({map:soft,color:0xffde94,size:.16,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  scene.add(dust)
  const shafts=new T.Group()
  scene.add(shafts)
  const ray=new T.PlaneGeometry(1,1)
  const glow=new T.MeshBasicMaterial({map:soft,color:0xffb449,blending:T.AdditiveBlending,side:T.DoubleSide,transparent:true,depthWrite:false})
  for(let i=-4;i<=4;i++){
    const m=new T.Mesh(ray,glow)
    m.position.set(i*4,9,-10+Math.cos(i*13)*7)
    m.rotation.set(-.72,0,-.47);m.scale.set(2.8+Math.cos(i*3),34,1)
    shafts.add(m)
  }
  let preset='auto',ratio=1,elapsed=0,frames=0,cap=1
  // Resizing clears the WebGL buffer. Apply changes only immediately before
  // drawing, including when resuming from a rotated pause screen.
  let pending=true
  function resize(){
    if(!pending||!innerWidth||!innerHeight)return
    pending=false
    elapsed=frames=0
    camera.aspect=innerWidth/Math.max(1,innerHeight)
    const budget=preset==='high'?2400000:preset==='low'?610000:mobile?900000:1600000
    cap=Math.min(devicePixelRatio,1.65,Math.sqrt(budget/innerWidth/innerHeight))
    ratio=cap;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
  }
  function quality(value){
    preset=value
    const high=preset==='high',low=preset==='low'
    scene.environment=reflections&&!low?texture:null
    for(const m of masonry)m.material=low?stoneFallback:stone
    const size=Math.min(renderer.capabilities.maxTextureSize,mobile?(high?1024:512):(high?2048:1024))
    if(sun.shadow.map&&size!==sun.shadow.mapSize.x){
      sun.shadow.map.dispose();sun.shadow.map=null
    }
    sun.shadow.mapSize.setScalar(size)
    sun.castShadow=renderer.shadowMap.enabled=!low
    renderer.shadowMap.needsUpdate=true
    shafts.visible=!low
    geo.setDrawRange(0,low?45:mobile?130:420)
    pending=true
  }
  addEventListener('resize',()=>{pending=true})
  quality('auto')
  function update(t,dt,day,cover,restore){
    sky(camera,t,day,cover,restore)
    sun.intensity=.24+day*4.25+Math.sin(restore*Math.PI)*2.5
    scene.environmentIntensity=.12+.25*day
    fill.intensity=1.16+.22*day
    fill.color.set(0xbddaff).lerp(dusk,(1-day)*.58)
    scene.fog.color.copy(dusk).lerp(mist,day)
    glow.opacity=.23*day
    dust.position.set(Math.sin(t*.24),Math.sin(t*.42)*.54,Math.cos(t*.31))
    dust.material.opacity=.44+.43*day
    if(preset!=='auto'||!dt)return
    frames++;elapsed+=dt
    if(elapsed>2){
      const fps=frames/elapsed,target=mobile?30:60
      const next=T.MathUtils.clamp(ratio*(fps<target*.86?.85:fps>target*.97?1.05:1),cap*.56,cap)
      if(Math.abs(next-ratio)>.015){ratio=next;renderer.setPixelRatio(ratio)}
      elapsed=frames=0
    }
  }
  return {update,quality,resize}
}
