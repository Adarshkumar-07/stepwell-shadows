import {sequence} from './cinema.js'
import assert from 'node:assert/strict'
import {start,tick,shine,toss,move,route,dist,height,gate} from './game.js'
const advance=(g,n,x=0,z=0)=>{for(let i=0;i<n;i++)tick(g,1/60,x,z)}
let g=start()
assert.equal(g.guards.length,4)
const e=g.guards[0]
g.guards=[e]
Object.assign(e,{x:0,z:19})
advance(g,1)
assert.equal(e.state,'chase')
assert.equal(g.hp,2)
shine(g,Math.PI)
advance(g,359)
assert.equal(e.state,'frozen')
advance(g,2)
assert.equal(e.state,'chase')
advance(g,170)
assert.equal(g.end,'defeat')
g=start()
assert.equal(g.hp,3)
assert.equal(g.time,180)
assert(!g.end)
const enemy=g.guards[0]
g.guards=[enemy]
Object.assign(enemy,{x:0,z:13,home:{x:6,z:13}})
advance(g,5)
assert.equal(enemy.state,'patrol')
toss(g,0)
advance(g,50)
assert.equal(enemy.state,'investigate')
advance(g,420)
assert.equal(enemy.state,'return')
assert(enemy.z<7)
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
