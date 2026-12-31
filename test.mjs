import {sequence} from './cinema.js'
import assert from 'node:assert/strict'
import {start,tick,shine,toss,sees,sunlit,rank,route,dist,height,gate} from './game.js'
const advance=(g,n,x=0,z=0)=>{for(let i=0;i<n;i++)tick(g,1/60,x,z)}
let g=start()
assert.equal(g.guards.length,4)
const e=g.guards[0]
g.guards=[e]
Object.assign(e,{x:0,z:19,angle:Math.PI})
assert(!sees(g,e))
Object.assign(e,{x:19,z:17,angle:0})
g.p={x:19,z:21}
assert(!sees(g,e),'pillar blocks detection')
g.p={x:0,z:20}
Object.assign(e,{x:0,z:19,angle:0})
advance(g,20)
assert(e.alert>0&&e.alert<1)
advance(g,74)
assert.equal(e.state,'chase')
assert(e.wind>0&&g.hp===3)
advance(g,15,1,0)
advance(g,42)
assert.equal(g.hp,3,'turning out of the cone cancels the strike')
assert.equal(e.state,'investigate')
const memory={...e.lure}
advance(g,10,1,0)
assert.deepEqual(e.lure,memory)
g=start()
const attacker=g.guards[0]
g.guards=[attacker]
Object.assign(attacker,{x:0,z:19,angle:0})
advance(g,142)
assert.equal(g.hp,2)
assert(g.safe>0)
advance(g,170)
assert.equal(g.hp,2)
advance(g,360)
assert.equal(g.end,'defeat')
g=start()
assert.equal(g.hp,3)
assert.equal(g.time,180)
assert(!g.end)
const enemy=g.guards[0]
g.guards=[enemy]
Object.assign(enemy,{x:0,z:18,angle:0,home:{x:0,z:18}})
advance(g,46)
shine(g,Math.PI)
assert.equal(g.saves,1)
advance(g,359)
assert.equal(enemy.state,'frozen')
advance(g,2)
assert.notEqual(enemy.state,'frozen')
g.p={x:7,z:20}
Object.assign(enemy,{x:7,z:19})
g.mirror=0
assert(!sunlit(g))
shine(g,Math.PI)
assert.notEqual(enemy.state,'frozen')
g.charge=0
advance(g,20)
assert.equal(g.charge,0)
g.p={x:0,z:20}
advance(g,125)
assert.equal(g.charge,1)
Object.assign(enemy,{x:0,z:15,home:{x:0,z:15},state:'chase',last:{...g.p},angle:0})
toss(g,0)
advance(g,50)
assert.equal(enemy.state,'investigate')
assert(enemy.sound)
advance(g,320)
assert(enemy.z<7)
advance(g,38)
assert.equal(enemy.state,'return')
g.p={x:-19,z:0}
advance(g,310)
assert.equal(enemy.state,'patrol')
g=start()
g.guards=g.guards.slice(0,2)
for(const guard of g.guards)Object.assign(guard,{x:0,z:6,state:'investigate',timer:3,sound:true,lure:{x:0,z:6}})
advance(g,30)
assert(dist(...g.guards)>1.6)
g=start()
for(const [i,t] of [180,130,72,27].entries()){
  g.time=t;advance(g,1);assert.equal(g.phase,i)
}
g=start()
g.guards=[]
g.relics.forEach((r,i)=>{r.got=true;advance(g,1);assert.equal(g.phase,i+1)})
assert.equal(g.end,'victory')
assert.equal(rank(g),'S')
g.alarms=5;g.hp=1
assert.equal(rank(g),'B')
g=start()
g.time=.01
advance(g,1)
assert.equal(g.end,'defeat')
g=start();g.guards=[]
advance(g,210,0,-1)
assert.equal(height(g.p),0)
assert(g.p.z>=4.4&&g.p.z<4.6)
g.p={x:19,z:16}
advance(g,60,0,1)
assert(g.p.z<18)
g.p={x:2.5,z:19}
advance(g,60,0,-1)
assert(g.p.z>=16)
for(let run=0;run<100;run++){
  g=start()
  assert.deepEqual(g.relics.map(height),[0,2,4])
  advance(g,1)
  for(const guard of g.guards)assert(route(guard,guard.home).length)
  g.guards=[]
  for(const r of [...g.relics,gate]){
    const path=route(g.p,r)
    assert(path.length)
    for(const q of path){
      for(let i=0;i<15&&dist(g.p,q)>.06;i++){
        const d=dist(g.p,q)
        tick(g,1/60,(q.x-g.p.x)/d,(q.z-g.p.z)/d)
      }
      if(g.end==="victory")break
      assert(dist(g.p,q)<.07,JSON.stringify([g.p,q.x,q.z,g.end,r]))
    }
  }
  assert.equal(g.end,'victory')
}
console.log('Gameplay checks passed')

// Sampling or cancelling a cinematic must never advance the simulation.
for(const [kind,duration] of [['intro',6],['victory',3.2],['defeat',2.35]]){
  for(const still of [true,false]){
    const game=start(),before=structuredClone(game)
    const film=sequence(kind,game,still)
    const initial=film.shot.y
    assert.equal(film.advance(duration-.01),false)
    if(still)assert.equal(film.shot.y,initial)
    assert.equal(film.advance(.02),true)
    if(!still&&kind==='intro')assert.equal(film.shot.awake,1)
    film.stop()
    const skipped=sequence(kind,game,still)
    skipped.advance(.05)
    skipped.stop()
    assert.deepEqual(game,before)
  }
}
console.log('Cinematic timing and isolation checks passed')
