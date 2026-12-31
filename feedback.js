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
