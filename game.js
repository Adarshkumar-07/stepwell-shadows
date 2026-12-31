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
export const modes={
  Explorer:{hp:5,awareness:.75,wind:.97,recharge:1.4,pace:5.4,stages:[1,1,1]},
  Keeper:{hp:3,awareness:1.08,wind:.86,recharge:1.8,pace:4.55,stages:[2,2,3]},
  Eclipse:{hp:2,awareness:1.38,wind:.66,recharge:2.6,pace:4.4,stages:[2,3,4]}
}
export const seal={x:0,z:0}
export const names=['Water','Shadow','Light']
export const complete=g=>g.relics.every(r=>r.got)
const offset=p=>Math.abs(p.x+p.z*slope-Math.round((p.x+p.z*slope)/spacing)*spacing)
function trial(i,count){
  const ring=spots.get(rings[i])
  // Every receiver has a clear firing position even at minimum band width.
  const options=ring.filter(p=>i===0|| (i===1?offset(p)>5.5:
    dist(p,gate)>9&&ring.some(q=>offset(q)<1.45&&dist(q,p)>=2&&dist(q,p)<=6&&clear(q,p))))
  const path=[pick(options)]
  // Alternate a cross-well trip with a shorter flank on multi-stage routes.
  // Keep Water posts far apart so their patrols remain separate.
  const flankFirst=i>0&&count>2&&Math.random()<.5
  while(path.length<count){
    const unused=options.filter(q=>!path.includes(q))
    const far=unused.filter(q=>dist(q,path.at(-1))>=rings[i]*1.55)
    const flank=unused.filter(q=>{
      const d=dist(q,path.at(-1))/rings[i]
      return d>=1&&d<1.55
    })
    const sideTrip=i>0&&count>2&&((path.length%2===1)===flankFirst)
    path.push(pick(sideTrip&&flank.length?flank:far.length?far:unused))
  }
  return {...path[0],path,index:0,kind:names[i],got:false,misses:0}
}
export function start(mode='Keeper'){
  const rules=modes[mode]
  const relics=rings.map((_,i)=>trial(i,rules.stages[i]))
  const guards=[]
  for(const r of [6,13,19,13]){
    const p=pick(spots.get(r).filter(p=>dist(p,gate)>10&&guards.every(e=>dist(p,e)>3)))
    guards.push({...p,state:'patrol',timer:0,home:p,r,angle:0,replan:0,
      alert:0,wind:0,recover:0,stuck:0,track:0})
  }
  relics[0].path.forEach((post,i)=>{
    Object.assign(guards[i?3:0],post,{post,home:post,r:6,angle:Math.atan2(post.x,post.z)})
  })
  return {p:{...gate},guards,relics,mode,rules,time:180,hp:rules.hp,safe:0,mirror:0,stone:0,msg:'',notice:0,
    phase:0,flash:0,charge:1,alarms:0,saves:0,freezes:0,shade:0,vx:0,vz:0}
}
export const phases=['Dawn','Rising tension','Eclipse','Final seal']
// Independent victory challenges, never part of rank or progression.
export const medalGoals=['No alarms','No hits','≤90s']
export function medals(g){
  if(g.end!=='victory')return []
  const earned=[g.alarms===0,g.hp===g.rules.hp,g.time>=90]
  return medalGoals.filter((_,i)=>earned[i])
}
export function score(g){
  const progress=g.relics.reduce((sum,r)=>sum+(r.got?1:r.index/r.path.length),0)
  const bonus=g.end==='victory'?2000+g.time*20+1500*g.hp/g.rules.hp+Math.max(0,1500-300*g.alarms):0
  return Math.round(1000*progress+bonus+Math.min(600,g.saves*150))
}
export function rank(g){
  return score(g)>=9000?'S':score(g)>=6500?'A':'B'
}
// The ground shader consumes the same band width, spacing and direction.
export const spacing=12, slope=.55
export const width=g=>4.1-g.phase*.64-(1-g.time/180)*.6
export function sunlit(g,p=g.p){
  const v=(p.x+p.z*slope)/spacing
  return Math.abs(v-Math.round(v))*spacing<=width(g)
}
export const ready=g=>sunlit(g)&&g.charge>=1&&g.mirror<=0
export const vision=g=>6.7*g.rules.awareness+g.phase*.91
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
  // Rotate between shrine approaches and stairs without tracking the player.
  // Each Water warden returns to its own post between distractions.
  if(e.post&&!g.relics[0].got){
    const close=spots.get(6).filter(p=>dist(p,e.post)<=2&&dist(p,e)>.75)
    return pick(close)||e.post
  }
  const shrine=g.relics[rings.indexOf(e.r)]
  if(!shrine.got&&dist(shrine,e)>6&&Math.random()<.42){
    const flank=spots.get(e.r).filter(p=>dist(p,shrine)>=3&&dist(p,shrine)<=5)
    if(flank.length)return pick(flank)
  }
  const nearby=spots.get(e.r).filter(q=>dist(q,e)>4&&dist(q,gate)>4)
  const busy=nearby.filter(q=>Math.min(Math.abs(q.x),Math.abs(q.z))%5===0&&
    (g.phase!==3||q.z>0))
  return pick(g.phase>=2&&busy.length&&Math.random()<.68?busy:nearby)
}
export function tell(g,msg){g.msg=msg;g.notice=1.7}
function state(e,s,t=0){
  if(s!=='investigate')e.lured=false
  e.state=s;e.timer=t;e.replan=0;e.wind=0;e.alert=0;e.stuck=0
}
export const range=g=>7+g.time/24-g.phase*.6
export const warden=g=>g.guards.find(e=>e.post===g.relics[0].path[g.relics[0].index])
export const unseen=g=>!g.guards.some(e=>e.alert>0||e.state==='chase')
export const shadeGoal=g=>g.mode==='Explorer'?1:g.mode==='Keeper'?2:3
export function objective(g,a){
  const [water,shadow,light]=g.relics
  if(complete(g)&&radius(g.p)<=7)return seal
  if(!water.got&&dist(g.p,water)<=1.65)return water
  if(!shadow.got&&dist(g.p,shadow)<=1.65)return shadow
  const d=dist(g.p,light)
  if(!light.got&&d>=1.8&&d<=6.25&&clear(g.p,light)&&
    (light.x-g.p.x)*Math.sin(a)+(light.z-g.p.z)*Math.cos(a)>.9*d)return light
}
function restore(g,r){
  r.misses=0
  g.beam={x:r.x,z:r.z}
  g.flash=.35
  if(r.index+1===r.path.length){
    r.got=true
    tell(g,r.kind+' restored')
  }else{
    Object.assign(r,r.path[++r.index])
    tell(g,r.kind+' · Next shrine marked')
  }
  return true
}
export function target(g,a){
  const r=objective(g,a)
  if(r)return r
  return g.guards.filter(e=>e.state!=='frozen'&&dist(e,g.p)<range(g)&&clear(g.p,e)&&
    ((e.x-g.p.x)*Math.sin(a)+(e.z-g.p.z)*Math.cos(a))>.87*dist(e,g.p))
    .sort((a,b)=>dist(a,g.p)-dist(b,g.p))[0]
}
export function shine(g,a){
  if(g.end)return
  const r=objective(g,a)
  if(r===seal){
    g.end='victory'
    return true
  }
  if(r===g.relics[0]){
    const e=warden(g)
    if(!e?.lured||dist(e,r)<3)return tell(g,'Draw the sentinel away with a ripple')
    return restore(g,r)
  }
  if(r===g.relics[1]){
    if(!unseen(g)||sunlit(g)||g.shade<shadeGoal(g))return tell(g,'Move unseen through shade')
    g.shade=0
    return restore(g,r)
  }
  if(!ready(g))return tell(g,sunlit(g)?'Mirror charging':'Stand in golden light')
  if(r){
    g.charge=0
    return restore(g,r)
  }
  const e=target(g,a)
  if(!e)return tell(g,'Aim toward a nearby guardian')
  if(e.state==='chase'||e.alert>.4)g.saves++
  g.charge=0
  state(e,'frozen',6)
  g.beam=e;g.mirror=7;g.flash=.35;g.freezes++
  tell(g,'Petrified  ·  6 seconds')
  return true
}
export const landing=a=>({x:3.6*Math.sin(a),z:3.6*Math.cos(a)})
export function shore(p){
  return {x:p.x*4.8/radius(p),z:p.z*4.8/radius(p)}
}
export function trajectory(o,p,u){
  return [o.x*(1-u)+p.x*u,(height(o)+1)*(1-u)+22*u*(1-u),o.z*(1-u)+p.z*u]
}
export function lureAim(g,p){
  const e=warden(g)
  if(!e||e.state==='frozen'||dist(e,p)>=17)return false
  const goal=shore(p)
  return dist(goal,g.relics[0])>=3.5&&dist(goal,e)>1.7
}
export function toss(g,a){
  if(g.stone>0)return
  g.stone=8
  g.drop=landing(a)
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
  if(e.state==='investigate'&&e.sound&&e.post&&e.origin&&
    dist(e,e.origin)>1.2&&dist(e,e.post)>=3)e.lured=true
  const distracted=e.state==='investigate'&&e.sound
  if(e.state==='chase'&&(e.track-=dt)<=0){
    state(e,'return');e.rest=2.2
  }
  e.rest=(e.rest||0)-dt
  if(!distracted&&e.rest<=0){
    if(sees(g,e)){
      e.last={...g.p}
      if(e.state!=='chase'){
        e.alert=Math.min(1,e.alert+dt*g.rules.awareness*(.94+.21*g.phase)*(sunlit(g)?1:.74))
        e.angle=Math.atan2(g.p.x-e.x,g.p.z-e.z)
        if(e.alert<1)return
        g.alarms++
        state(e,'chase');e.track=7+Math.random()*3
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
    if(d<1.52&&g.safe<=0){e.wind=g.rules.wind-.045*g.phase+Math.random()*.21;return}
    if(d<1.1)return
  }
  let dest=e.state==='chase'?e.last:e.state==='investigate'?e.lure:e.home
  if(e.state==='chase'&&d>2.5){
    const lead={x:e.last.x+g.vx*.53,z:e.last.z+g.vz*.53}
    if(clear(e,lead))dest=lead
  }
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
  const speed=dt*({patrol:1.35+.28*g.phase,chase:Math.min(g.rules.pace-.1,3.42*g.rules.awareness+.24*g.phase),investigate:3.6,return:2.3}[e.state])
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
  if(g.end||dt<=0)return
  g.time=Math.max(0,g.time-dt)
  for(const k of ['mirror','safe','notice','stone','flash'])g[k]-=dt
  if(g.stone<=7.4&&g.stone+dt>7.4&&g.drop){
    for(const e of g.guards)if(dist(e,g.drop)<17&&e.state!=='frozen'){
      e.sound=true;e.origin={x:e.x,z:e.z};e.lured=false;e.lure=nearest(shore(g.drop));state(e,'investigate',6)
      tell(g,'Ripple heard · 6 seconds')
    }
  }
  const old={...g.p}
  const speed=dt*g.rules.pace/Math.max(1,Math.hypot(x,z))
  move(g.p,x*speed,z*speed)
  g.vx=(g.p.x-old.x)/dt;g.vz=(g.p.z-old.z)/dt
  for(const e of g.guards)updateGuard(g,e,dt)
  separate(g.guards,dt)
  g.shade=unseen(g)&&!sunlit(g)?Math.min(shadeGoal(g),g.shade+dist(g.p,old)):0
  const count=g.relics.filter(r=>r.got).length
  const phase=Math.max(count,g.time<=30?3:g.time<=75?2:g.time<=135?1:0)
  if(phase>g.phase){
    g.phase=phase
    if(phase>=2)for(const e of g.guards)if(e.state==='patrol'){e.home=patrol(g,e);e.replan=0}
  }
  if(sunlit(g))g.charge=Math.min(1,g.charge+dt/g.rules.recharge)
  if(!g.hp||!g.time)g.end='defeat'

}
