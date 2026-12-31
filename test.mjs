import {actionable,retryHint,nearbyShrine} from './feedback.js'
import {sequence,cues} from './cinema.js'
import assert from 'node:assert/strict'
import {medals,seal,objective,landing,lureAim,trajectory,start,tick,shine,toss,sees,sunlit,rank,score,route,dist,height,gate} from './game.js'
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
// Start turning at wind-up onset, independent of randomized attack duration.
for(let i=0;i<90&&!e.wind;i++)advance(g,1)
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
g.hp=1;advance(g,100)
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
assert(!g.end);g.p={x:6,z:0};shine(g,0);assert.equal(g.end,'victory')
assert.equal(rank(g),'S')
assert.deepEqual(medals(g),['No alarms','No hits','≤90s'])
assert.deepEqual(medals({...g,alarms:1,time:89}),['No hits'])
assert.deepEqual(medals({...g,hp:1,time:90}),['No alarms','≤90s'])
assert.deepEqual(medals({...g,end:'defeat'}),[])
const victory=structuredClone(g)
advance(g,120,0,-1)
assert.deepEqual(g,victory,'victory freezes gameplay during purification')
g.time=30
assert.equal(score(g),8600)
assert.equal(rank(g),'A')
g.alarms=2
assert.equal(score(g),8000)
g.saves=5
assert.equal(score(g),8600,'mirror reward is capped')
g.alarms=5;g.hp=1;g.time=1
assert.equal(rank(g),'B')
g=start()
g.time=.01
advance(g,1)
assert.equal(g.end,'defeat')
assert.equal(g.time,0)
assert.equal(score(g),0)
const timeout=structuredClone(g)
advance(g,120,1,0)
assert.deepEqual(g,timeout,'defeat freezes survival time and score')
g=start();g.guards=[]
advance(g,250,0,-1)
assert.equal(height(g.p),0)
assert(g.p.z>=4.4&&g.p.z<4.6)
g.p={x:19,z:16}
advance(g,60,0,1)
assert(g.p.z<18)
g.p={x:2.5,z:19}
advance(g,60,0,-1)
assert(g.p.z>=16)
for(const mode of ['Explorer','Keeper','Eclipse'])for(let run=0;run<35;run++){
  const trial=start(mode)
  assert(!trial.end&&trial.freezes===0&&trial.time===180)
  assert.equal(trial.hp,{Explorer:5,Keeper:3,Eclipse:2}[mode])
  const [water,shadow,light]=trial.relics
  assert.deepEqual(trial.relics.map(height),[0,2,4])
  for(const guard of trial.guards)assert(route(guard,guard.home).length)
  for(const r of trial.relics)for(const shrine of r.path)assert(route(gate,shrine).length)
  for(const r of trial.relics)assert.equal(new Set(r.path).size,r.path.length)
  assert.equal(nearbyShrine(trial,light),light)
  assert.equal(retryHint(trial,water,false),undefined)
  water.misses=2
  assert.match(retryHint(trial,water,true),/Drag/)
  shadow.misses=2
  assert.match(retryHint(trial,shadow,false),/Gold resets/)
  light.misses=2
  const original=trial.guards
  for(const post of water.path){
    const sentinel=original.find(e=>e.post===post)
    trial.guards=[sentinel]
    trial.p={...post}
    advance(trial,1)
    shine(trial,0)
    assert(!actionable(trial,water))
    assert(!water.got&&water.index===water.path.indexOf(post))
    trial.stone=0
    const aim=Math.atan2(-post.x,-post.z)
    const predicted=landing(aim)
    assert(lureAim(trial,predicted))
    assert(!lureAim(trial,landing(aim+Math.PI)))
    toss(trial,aim)
    assert.deepEqual(trial.drop,predicted)
    const [x,y,z]=trajectory(trial.origin,trial.drop,1)
    assert(y===0&&dist({x,z},predicted)<1e-9)
    advance(trial,155)
    assert(actionable(trial,water))
    assert(sentinel.lured&&dist(sentinel,post)>=3)
    shine(trial,0)
  }
  assert(water.got)
  trial.guards=[]
  for(const site of shadow.path){
    trial.p={...site}
    trial.shade=0
    shine(trial,0)
    assert(!shadow.got)
    // Travel along the diagonal within the shade band.
    const sign=site.z>0?-1:1
    const frames=Math.ceil(3.1*60/trial.rules.pace)
    advance(trial,frames,-.55*sign,sign)
    advance(trial,frames,.55*sign,-sign)
    assert(!sunlit(trial))
    assert(actionable(trial,shadow))
    trial.guards=[{state:'chase'}]
    assert(!actionable(trial,shadow))
    shine(trial,0)
    assert(!shadow.got)
    trial.guards=[]
    shine(trial,0)
    assert(shadow.got||shadow.index>shadow.path.indexOf(site))
  }
  assert(shadow.got)
  trial.phase=3;trial.time=20
  for(const receiver of light.path){
    trial.p={...receiver}
    advance(trial,1)
    shine(trial,0)
    assert(!light.got)
    let firing
    for(let i=-16;i<=16;i++){
      const p=Math.abs(receiver.x)===19?{x:receiver.x,z:i}:{x:i,z:receiver.z}
      if(dist(p,receiver)>=2&&dist(p,receiver)<=6&&sunlit(trial,p))firing=p
    }
    assert(firing)
    trial.p=firing
    advance(trial,Math.ceil(60*trial.rules.recharge)+1)
    const angle=Math.atan2(receiver.x-firing.x,receiver.z-firing.z)
    assert.equal(objective(trial,angle),light)
    assert(actionable(trial,light))
    shine(trial,angle)
    assert(!actionable(trial,light))
  }
  assert(trial.relics.every(r=>!r.misses))
  assert(light.got&&!trial.end,JSON.stringify([light,trial.msg,trial.time,trial.p]))
  trial.time=.1;trial.charge=0;trial.mirror=7
  trial.p={x:6,z:0}
  assert(!sunlit(trial))
  assert(actionable(trial,seal))
  shine(trial,0)
  assert.equal(trial.end,'victory')
  const loss=start(mode)
  loss.time=.001;advance(loss,1)
  assert.equal(loss.end,'defeat')
}
// Walk real routes with no inputs at the shrines. Crossing them earns nothing.
for(let i=0;i<20;i++){
  const run=start()
  run.guards=[]
  for(const r of [...run.relics,gate]){
    for(const q of route(run.p,r)){
      for(let j=0;j<20&&dist(run.p,q)>.05;j++){
        const d=dist(run.p,q)
        tick(run,1/60,(q.x-run.p.x)/d,(q.z-run.p.z)/d)
      }
      assert(dist(run.p,q)<.06)
    }
    assert(!run.end&&run.relics.every(r=>!r.got&&!r.index))
  }
}
console.log('Gameplay checks passed')

const intro=sequence('intro',start(),false)
for(const cue of cues){
  assert.equal(intro.cue.id,cue.id)
  intro.advance(cue.duration)
}
intro.stop()

const awakening=sequence('intro',start(),false)
awakening.advance(cues[1].start+1.95)
assert(awakening.shot.closeup&&!awakening.shot.awake)
awakening.advance(1.3)
assert.equal(awakening.shot.awake,1)
awakening.advance(2.25)
assert(!awakening.shot.closeup)
awakening.stop()

// Sampling or cancelling a cinematic must never advance the simulation.
for(const [kind,duration] of [['intro',18.5],['victory',4],['defeat',2.35]]){
  for(const still of [true,false]){
    const game=start(),before=structuredClone(game)
    const film=sequence(kind,game,still)
    const initial=film.shot.y
    if(kind==='victory'){
      film.advance(1)
      assert.equal(film.shot.escape,0)
    }
    assert.equal(film.advance(duration-.01-(kind==='victory'?1:0)),false)
    if(kind==='victory')assert.equal(film.shot.escape,1)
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
