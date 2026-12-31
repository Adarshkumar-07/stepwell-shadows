import {ready,seal,warden,dist,unseen,sunlit,shadeGoal} from './game.js'

// The target ring, mirror button and HUD must agree, even when a nearby
// shrine takes priority over an enemy and the mirror isn't charged.
export function actionable(g,item){
  if(item===seal)return true
  if(item===g.relics[0]){
    const guard=warden(g)
    return !!guard?.lured&&dist(guard,item)>=3
  }
  if(item===g.relics[1])return unseen(g)&&!sunlit(g)&&g.shade>=shadeGoal(g)
  return ready(g)
}

// An actual target takes priority over a closer shrine on another terrace.
export function nearbyShrine(g,action){
  if(action)return action
  let nearest,d=Infinity
  for(const r of g.relics){
    if(r.got)continue
    const distance=dist(g.p,r)
    if(distance<d){nearest=r;d=distance}
  }
  return nearest
}

export function retryHint(g,r,mobile){
  if(r.misses<2)return
  const d=dist(g.p,r)
  if(r.kind==='Shadow'){
    if(!unseen(g))return 'Hide behind a pillar until suspicion clears'
    if(sunlit(g))return 'Gold resets Shadow · Stay on dark stone'
    if(g.shade<shadeGoal(g))return 'Walk back and forth in shade · Keep moving'
  }
  if(r.kind==='Light'){
    if(d<1.8||d>6.25)return 'Aim from 2–6 m away · Don’t touch the gold crystal'
    if(!sunlit(g))return 'Stand in gold · The receiver can be in shade'
    if(ready(g))return (mobile?'Drag':'Aim')+' at gold · Sidestep if a pillar blocks it'
  }
  if(r.kind==='Water'&&g.stone<=0){
    return (mobile?'Drag':'Aim')+' across the pool · Land on cyan, away from the guard'
  }
}
