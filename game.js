export const radius = p => Math.max(Math.abs(p.x),Math.abs(p.z))
export const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const stairs = r => r===10 ? [-5,0,5] : [-10,-5,0,5,10]
export const pillars = []
for(const r of [7,13,19]) for(const x of [-r,r]) for(const z of [-r,r]) pillars.push({x,z})

export function height(p){
  const r=radius(p), t=Math.min(Math.abs(p.x),Math.abs(p.z))
  for(const edge of [10,16]){
    if(Math.abs(r-edge)<=2 && stairs(edge).some(k=>Math.abs(t-k)<1.5))
      return (edge===10?0:2)+(r-edge+2)/2
  }
  return r<10?0:r<16?2:4
}
function valid(p){
  return radius(p)>=4.4 && radius(p)<=21.5 && !pillars.some(k=>dist(k,p)<1.02)
}
function pass(a,b){
  return valid(b)&&Math.abs(height(b)-height(a))<.56
}
export function move(p,x,z){
  if(pass(p,{x:p.x+x,z:p.z})) p.x+=x
  if(pass(p,{x:p.x,z:p.z+z})) p.z+=z
}
function clear(a,b){
  let prev=a
  const n=Math.ceil(dist(a,b)*5)
  for(let i=1;i<=n;i++){
    const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}
    if(!pass(prev,p)) return false
    prev=p
  }
  return true
}
// Shared walkable grid. Replan only when a direct approach is blocked.
const nodes=new Map(), id=(x,z)=>x*100+z
for(let x=-21;x<=21;x++)for(let z=-21;z<=21;z++)
  if(valid({x,z}) && pass({x,z},{x:x-Math.sign(x)*.25,z:z-Math.sign(z)*.25})) nodes.set(id(x,z),{x,z})
for(const [i,p] of nodes) p.links=[1,-1,100,-100].map(d=>nodes.get(i+d)).filter(q=>q&&pass(p,q))
function nearest(p){
  let best,d=Infinity
  for(const q of nodes.values()) if(dist(q,p)<d&&clear(p,q)){best=q;d=dist(p,q)}
  return best
}
export function route(a,b){
  const start=nearest(a),end=nearest(b), queue=[start], from=new Map([[start,null]])
  if(!start||!end)return []
  for(const p of queue){
    if(p===end){
      const path=[]
      for(let q=p;q;q=from.get(q))path.unshift(q)
      return path
    }
    for(const q of p.links)if(!from.has(q)){from.set(q,p);queue.push(q)}
  }
  return []
}
export const gate={x:0,z:20}
function spot(r){
  const a=r*(Math.random()<.5?-1:1),b=Math.floor(Math.random()*(2*r-5))-r+3
  return Math.random()<.5?{x:a,z:b}:{x:b,z:a}
}
export function start(){
  const relics=[6,13,19].map(r=>{
    let p
    do p=spot(r);while(dist(p,gate)<9||!valid(p))
    return p
  })
  const guards=[6,13,19,13].map((r,i)=>{
    let p
    do p=spot(r);while(dist(p,gate)<9||!valid(p))
    return {...p,state:'patrol',timer:0,home:p,r,angle:0,replan:0}
  })
  return {p:{...gate},guards,relics,time:180,hp:3,safe:0,mirror:0,stone:0,msg:'',notice:0}
}
export function tell(g,msg){g.msg=msg;g.notice=1.7}
function state(e,s,t=0){e.state=s;e.timer=t;e.replan=0}
export const range=g=>6+g.time/20
export function target(g,a){
  return g.guards.filter(e=>e.state!=='frozen'&&dist(e,g.p)<range(g)&&
    ((e.x-g.p.x)*Math.sin(a)+(e.z-g.p.z)*Math.cos(a))>.87*dist(e,g.p))
    .sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
}
export function shine(g,a){
  if(g.mirror>0)return
  const e=target(g,a)
  if(!e)return tell(g,'Aim toward a nearby guardian')
  state(e,'frozen',6)
  g.beam=e;g.mirror=7
  tell(g,'Petrified  ·  6 seconds')
}
export function toss(g,a){
  if(g.stone>0)return
  g.stone=8
  g.drop={x:3.6*Math.sin(a),z:3.6*Math.cos(a)}
  g.origin={...g.p}
  tell(g,'Stone cast into the pool')
}
function updateGuard(g,e,dt){
  e.timer-=dt;e.replan-=dt;e.walk=false
  if(e.state==='frozen'){
    if(e.timer>0)return
    state(e,'return')
  }
  const d=dist(g.p,e)
  if(e.state==='investigate'&&e.timer<=0)state(e,'return')
  if(e.state!=='investigate'){
    if(d<7&&clear(e,g.p)&&e.state!=='chase')state(e,'chase')
    if(e.state==='chase'&&d>11)state(e,'return')
  }
  if(d<1.25&&g.safe<=0&&e.state==='chase'&&clear(e,g.p)){
    g.hp--;g.safe=2.5;tell(g,'Hit! Move away')
  }
  const dest=e.state==='chase'?g.p:e.state==='investigate'?e.lure:e.home
  if(dist(e,dest)<.45){
    if(e.state==='return'||e.state==='patrol'){
      do e.home=spot(e.r);while(!valid(e.home))
      state(e,'patrol')
    }
    return
  }
  let q=dest
  if(!clear(e,dest)){
    if(e.replan<=0){e.path=route(e,dest);e.replan=1.1}
    while(e.path.length>1&&clear(e,e.path[1]))e.path.shift()
    q=e.path[0]||dest
  }else e.replan=0
  e.angle=Math.atan2(q.x-e.x,q.z-e.z)
  const speed=dt*({patrol:1.5,chase:3.85,investigate:3.6,return:2.3}[e.state])
  move(e,Math.sin(e.angle)*speed,Math.cos(e.angle)*speed)
  e.walk=true
}
export function tick(g,dt,x,z){
  if(g.end)return
  g.time=Math.max(0,g.time-dt)
  for(const k of ['mirror','safe','notice','stone'])g[k]-=dt
  if(g.stone<=7.4&&g.stone+dt>7.4&&g.drop){
    for(const e of g.guards)if(dist(e,g.drop)<17&&e.state!=='frozen'){
      e.lure=nearest({x:g.drop.x*4.8/radius(g.drop),z:g.drop.z*4.8/radius(g.drop)});state(e,'investigate',7)
    }
  }
  const speed=dt*5.6/Math.max(1,Math.hypot(x,z))
  move(g.p,x*speed,z*speed)
  for(const e of g.guards)updateGuard(g,e,dt)
  for(const p of g.relics)if(!p.got&&dist(g.p,p)<1.35){
    p.got=true;tell(g,'Relic recovered')
  }
  if(!g.hp||!g.time)g.end='defeat'
  else if(g.relics.every(p=>p.got)&&dist(g.p,gate)<1.8)g.end='victory'
}
