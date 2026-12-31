import * as T from 'three'

// Layer noise at several scales, with shallow fissures and sandy edges.
function texture(size,paint,color=false){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  paint(canvas.getContext('2d'),size)
  const t=new T.CanvasTexture(canvas)
  if(color)t.colorSpace=T.SRGBColorSpace
  return t
}
function fractures(c,n){
  for(let j=0;j<7;j++){
    let x=Math.random()*n,y=Math.random()*n
    c.beginPath();c.moveTo(x,y)
    for(let k=0;k<15;k++){
      x+=(Math.random()-.42)*23;y+=Math.random()*10
      c.lineTo(x,y)
      if(k===6){c.lineTo(x-17,y+9);c.moveTo(x,y)}
    }
    c.stroke()
  }
}
const relief=texture(256,(c,n)=>{
  c.fillStyle='#aaa';c.fillRect(0,0,n,n)
  for(const s of [32,12,4,1])for(let i=0;i<2*n*n/(s*s);i++){
    c.fillStyle=Math.random()<.5?'#ffffff15':'#10090518'
    c.fillRect(Math.random()*n,Math.random()*n,s*1.7,s*.63)
  }
  c.strokeStyle='#413629a0';fractures(c,n)
  c.lineWidth=5;c.strokeStyle='#565656';c.strokeRect(0,0,n,n)
})
export const albedo=texture(256,(c,n)=>{
  c.drawImage(relief.image,0,0)
  c.fillStyle='#ffe3c0';c.globalCompositeOperation='screen';c.globalAlpha=.46;c.fillRect(0,0,n,n)
  c.globalCompositeOperation='source-over'
  for(let i=0;i<900;i++){
    const x=Math.random()*n,y=Math.random()**4*60
    c.fillStyle=i%3?'#ffc378':'#7f5030'
    c.fillRect(x,i%2?y:n-y,2,1)
  }
  for(let j=0;j<17;j++){
    c.fillStyle=j%2?'#571c1114':'#ffefd51d'
    c.beginPath()
    c.ellipse(Math.random()*n,Math.random()*n,16+Math.random()*80,1+Math.random()*5,-.17,0,7)
    c.fill()
  }
  c.strokeStyle='#372015';c.lineWidth=2;c.strokeRect(0,0,n,n)
},true)
const rough=texture(256,c=>{
  c.drawImage(relief.image,0,0);c.fillStyle='#ffffff70';c.fillRect(0,0,256,256)
})
export const stone=new T.MeshStandardMaterial({map:albedo,roughnessMap:rough,bumpMap:relief,bumpScale:.035})
export const gilded=new T.MeshStandardMaterial({
  color:0xffbd48,roughness:.35,metalness:.53,emissive:0xff8808,emissiveIntensity:.43,
  map:texture(256,(c,n)=>{
    c.fillStyle='#ffd586';c.fillRect(0,0,n,n)
    c.strokeStyle='#482011';c.lineWidth=5;fractures(c,n);fractures(c,n)
  },true),bumpMap:relief,bumpScale:.03
})
export const soft=texture(64,(c,n)=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,1],[.24,.48],[.62,.12],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,n,n)
})
// Small local bloom sprites avoid a full-resolution composite pass.
export function halo(parent,color,size){
  const m=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  m.scale.setScalar(size);parent.add(m);return m
}
export function contact(parent,x,y,z,w){
  const m=new T.Mesh(new T.PlaneGeometry(w,w),new T.MeshBasicMaterial({map:soft,color:0x170d16,transparent:true,opacity:.86,depthWrite:false}))
  m.rotation.x=-Math.PI/2;m.position.set(x,y+.03,z);parent.add(m)
}
export function lake(scene){
  const uniforms={time:{value:0},day:{value:1},splash:{value:new T.Vector3()}}
  const m=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 pos;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;
    uniform float time,day;
    uniform vec3 splash;
    void main(){
      vec2 p=pos.xz;
      float t=time*1.45;
      vec2 q=p+vec2(sin(p.y*4.+t),cos(p.x*3.-t))*.11;
      vec2 r=q-splash.xy;
      float f=sin(q.x*12.+q.y*18.+t)+sin(q.y*24.-q.x*9.-t);
      float front=length(r)-2.*splash.z;
      vec2 w=.027*vec2(cos(q.x*7.+t)+f,sin(q.y*9.-t)+f*1.6)
        +normalize(r+.001)*.24*cos(front*17.)*exp(-abs(front)*2.);
      vec3 n=normalize(vec3(w.x,1.,w.y));
      vec3 ray=reflect(normalize(pos-cameraPosition),n);
      float edge=smoothstep(1.2,4.3,max(abs(q.x),abs(q.y)));
      vec3 base=mix(vec3(.003,.115,.17),vec3(.014,.68,.52),edge);
      // Approximate the arcade in reflection space, without a second render pass.
      float arch=abs(sin(ray.x*16.+ray.z*9.));
      float wall=smoothstep(.32,.37,ray.y+.21*arch);
      base+=vec3(.07,.23,.17)*pow(max(0.,1.-abs(f)),6.)*edge;
      base+=vec3(.24,.58,.47)*exp(-abs(front)*10.);
      vec3 sky=mix(vec3(.21,.065,.028),vec3(1.,.83,.51),wall);
      vec3 col=mix(base,sky,.035+.55*pow(1.-abs(ray.y),2.));
      col+=vec3(1.,.73,.32)*pow(max(0.,dot(ray,normalize(vec3(.25,.69,-.62)))),162.)*1.15;
      gl_FragColor=vec4(col*(.35+.65*day),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  scene.add(m);m.rotation.x=-Math.PI/2;m.position.y=-.19
  return (t,g,light)=>{
    uniforms.time.value=t;uniforms.day.value=light
    const v=g.drop
    uniforms.splash.value.set(v?.x||0,v?.z||0,v&&g.stone<=7.4?7.4-g.stone:10)
  }
}
