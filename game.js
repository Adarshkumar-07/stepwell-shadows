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
  return radius(p)>=4.4 && radius(p)<=21.5 && !pillars.some(k=>(k.x-p.x)**2+(k.z-p.z)**2<1.02**2)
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
  const exact=nodes.get(id(Math.round(p.x),Math.round(p.z)))
  if(exact&&clear(p,exact))return exact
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
// Sample only the gate's connected component, keeping spawns off the stairs.
const reachable=new Set([nearest(gate)])
for(const node of reachable)for(const next of node.links)reachable.add(next)
const rings=[6,13,19]
const spots=new Map(rings.map(r=>[r,[...reachable].filter(p=>radius(p)===r&&
  Math.min(Math.abs(p.x),Math.abs(p.z))<=r-3).map(({x,z})=>({x,z}))]))
function pick(list){return list[Math.floor(Math.random()*list.length)]}
export function start(){
  const relics=rings.map(r=>({...pick(spots.get(r).filter(p=>dist(p,gate)>10))}))
  const guards=[]
  for(const r of [6,13,19,13]){
    const p=pick(spots.get(r).filter(p=>dist(p,gate)>10&&guards.every(e=>dist(p,e)>3)))
    guards.push({...p,state:'patrol',timer:0,home:p,r,angle:0,replan:0,
      alert:0,wind:0,recover:0,stuck:0})
  }
  return {p:{...gate},guards,relics,time:180,hp:3,safe:0,mirror:0,stone:0,msg:'',notice:0,
    phase:0,charge:1,alarms:0,saves:0}
}
export const phases=['Dawn','Rising tension','Eclipse','Final escape']
export function rank(g){
  const efficiency=40*g.time/180
  const stealth=Math.max(0,36-g.alarms*9)
  const score=efficiency+stealth+(g.hp-1)*12+Math.min(16,g.saves*8)
  return score>=78?'S':score>=48?'A':'B'
}
// The ground shader consumes the same band width, spacing and direction.
export const spacing=12, slope=.55
export const width=g=>4.1-g.phase*.64-(1-g.time/180)*.6
export function sunlit(g,p=g.p){
  const v=(p.x+p.z*slope)/spacing
  return Math.abs(v-Math.round(v))*spacing<=width(g)
}
export const ready=g=>sunlit(g)&&g.charge>=1&&g.mirror<=0
export const vision=g=>6.8+g.phase*.95
export const halfAngle=g=>.67+g.phase*.081
export function sees(g,e){
  const d=dist(e,g.p)
  const forward=(g.p.x-e.x)*Math.sin(e.angle)+(g.p.z-e.z)*Math.cos(e.angle)
  return d<=vision(g)&&forward>=Math.cos(halfAngle(g))*d&&clear(e,g.p)
}
export function sightRay(e,a,length){
  const dx=Math.sin(a),dz=Math.cos(a)
  let prev=e
  for(let r=.25;r<length+.25;r+=.25){
    const q={x:e.x+dx*Math.min(r,length),z:e.z+dz*Math.min(r,length)}
    if(!pass(prev,q))break
    prev=q
  }
  return prev
}
function patrol(g,e){
  // Later routes sweep the stairs and gate approaches, never the exit itself.
  const nearby=spots.get(e.r).filter(q=>dist(q,e)>4&&dist(q,gate)>4)
  const busy=nearby.filter(q=>Math.min(Math.abs(q.x),Math.abs(q.z))%5===0&&
    (g.phase!==3||q.z>0))
  return pick(g.phase>=2&&busy.length&&Math.random()<.68?busy:nearby)
}
export function tell(g,msg){g.msg=msg;g.notice=1.7}
function state(e,s,t=0){e.state=s;e.timer=t;e.replan=0;e.wind=0;e.alert=0;e.stuck=0}
export const range=g=>7+g.time/24-g.phase*.6
export function target(g,a){
  return g.guards.filter(e=>e.state!=='frozen'&&dist(e,g.p)<range(g)&&clear(g.p,e)&&
    ((e.x-g.p.x)*Math.sin(a)+(e.z-g.p.z)*Math.cos(a))>.87*dist(e,g.p))
    .sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
}
export function shine(g,a){
  if(!ready(g))return tell(g,sunlit(g)?'Mirror charging':'Stand in golden light')
  const e=target(g,a)
  if(!e)return tell(g,'Aim toward a nearby guardian')
  if(e.state==='chase'||e.alert>.4)g.saves++
  g.charge=0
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
  e.recover-=dt
  const d=dist(g.p,e)
  if(e.state==='investigate'&&e.timer<=0)state(e,'return')
  const distracted=e.state==='investigate'&&e.sound
  if(!distracted){
    if(sees(g,e)){
      e.last={...g.p}
      if(e.state!=='chase'){
        e.alert=Math.min(1,e.alert+dt*(.69+.2*g.phase)*(sunlit(g)?1:.74))
        e.angle=Math.atan2(g.p.x-e.x,g.p.z-e.z)
        if(e.alert<1)return
        g.alarms++
        state(e,'chase')
      }
    }else if(e.state==='chase'){
      state(e,'investigate',4)
      e.sound=false;e.lure=e.last
    }else e.alert=Math.max(0,e.alert-dt*.65)
  }
  if(e.state==='chase'){
    if(e.wind<=0)e.angle=Math.atan2(g.p.x-e.x,g.p.z-e.z)
    if(e.wind>0){
      e.wind-=dt
      if(e.wind<=0){
        if(d<1.65&&g.safe<=0){
          g.hp--;g.safe=3;tell(g,'Hit! Take cover')
        }
        e.recover=1.35
      }
      return
    }
    if(e.recover>0)return
    if(d<1.52&&g.safe<=0){e.wind=.85-g.phase*.06;return}
    if(d<1.1)return
  }
  const dest=e.state==='chase'?e.last:e.state==='investigate'?e.lure:e.home
  if(dist(e,dest)<.45){
    if(e.state==='return'||e.state==='patrol'){
      e.home=patrol(g,e)
      state(e,'patrol')
    }else if(!e.sound)e.angle+=dt*1.9
    return
  }
  let q=dest
  if(!clear(e,dest)){
    if(e.replan<=0){e.path=route(e,dest);e.replan=1.1}
    while(e.path.length>1&&clear(e,e.path[1]))e.path.shift()
    q=e.path[0]||dest
  }else e.replan=0
  e.angle=Math.atan2(q.x-e.x,q.z-e.z)
  const speed=dt*({patrol:1.35+.28*g.phase,chase:3.45+.32*g.phase,investigate:3.6,return:2.3}[e.state])
  const x=e.x,z=e.z
  move(e,Math.sin(e.angle)*speed,Math.cos(e.angle)*speed)
  e.stuck=Math.hypot(e.x-x,e.z-z)<speed*.2?e.stuck+dt:0
  if(e.stuck>.55){
    e.replan=0
    if(e.state==='return'||e.state==='patrol'){e.home=patrol(g,e);state(e,'patrol')}
  }
  e.walk=true
}
function separate(guards,dt){
  for(let i=0;i<guards.length;i++)for(let j=0;j<i;j++){
    const a=guards[i],b=guards[j],d=dist(a,b)
    if(d>=1.85)continue
    const amount=Math.min((1.85-d)/2,dt*8)
    const x=d?(a.x-b.x)/d:1,z=d?(a.z-b.z)/d:0
    for(const [e,k] of [[a,1],[b,-1]]){
      if(e.state==='frozen'||e.wind>0)continue
      move(e,k*x*amount,k*z*amount)
      if(e.walk&&d<1.7)move(e,-k*z*dt*1.4,k*x*dt*1.4)
    }
  }
}
export function tick(g,dt,x,z){
  if(g.end)return
  g.time=Math.max(0,g.time-dt)
  for(const k of ['mirror','safe','notice','stone'])g[k]-=dt
  if(g.stone<=7.4&&g.stone+dt>7.4&&g.drop){
    for(const e of g.guards)if(dist(e,g.drop)<17&&e.state!=='frozen'){
      e.sound=true;e.lure=nearest({x:g.drop.x*4.8/radius(g.drop),z:g.drop.z*4.8/radius(g.drop)});state(e,'investigate',6)
      tell(g,'Ripple heard · 6 seconds')
    }
  }
  const speed=dt*5.6/Math.max(1,Math.hypot(x,z))
  move(g.p,x*speed,z*speed)
  for(const e of g.guards)updateGuard(g,e,dt)
  separate(g.guards,dt)
  for(const p of g.relics)if(!p.got&&dist(g.p,p)<1.35){
    p.got=true;tell(g,'Relic recovered')
  }
  const count=g.relics.filter(r=>r.got).length
  const phase=Math.max(count,g.time<=30?3:g.time<=75?2:g.time<=135?1:0)
  if(phase>g.phase){
    g.phase=phase
    if(phase>=2)for(const e of g.guards)if(e.state==='patrol'){e.home=patrol(g,e);e.replan=0}
  }
  if(sunlit(g))g.charge=Math.min(1,g.charge+dt/2)
  if(!g.hp||!g.time)g.end='defeat'
  else if(g.relics.every(p=>p.got)&&dist(g.p,gate)<1.8)g.end='victory'
}
