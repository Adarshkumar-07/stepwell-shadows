import {gsap} from 'gsap'
import {height} from './game.js'

const times=[0,5,10.4,14.5,18.5]
export const cues=[
  'Beneath these ancient stones, darkness has slept for centuries.',
  'But as the sun disappears, the guardians fall to its corruption.',
  'Keeper of Light, awaken the three relics.',
  'Restore the seal before the last light fades.'
].map((text,id)=>({id,text,start:times[id],duration:times[id+1]-times[id]}))

// One paused timeline per interlude, sampled by the game's frame clock.
export function sequence(kind,g,still){
  const duration=kind==='intro'?18.5:kind==='victory'?4:2.35
  const shot={x:8,y:34,z:31,tx:0,ty:0,tz:0,awake:0,fade:0,title:0,escape:0,cover:0,gate:false}
  const tl=gsap.timeline({paused:true})
  const e=g.guards[0]
  if(kind==='intro'){
    tl.set(shot,{gate:true}).to(shot,{x:0,y:6,z:24.6,ty:6.8,duration:2.25,ease:'power2.inOut'})
      .to(shot,{z:21.8,duration:.53,ease:'none'})
      .to(shot,{fade:1,duration:.15},2.63)
      .set(shot,{gate:false,x:e.x+.75,y:height(e)+1.43,z:e.z+3.9,tx:e.x,ty:height(e)+1.59,tz:e.z},2.78)
      .to(shot,{fade:0,duration:.16},2.78)
      .to(shot,{awake:1,duration:.85,ease:'power2.inOut'},2.8)
      .to(shot,{z:e.z+3.2,duration:1.12},2.78)
      .to(shot,{fade:1,duration:.15},3.78)
      .set(shot,{x:0,y:7.2,z:25,tx:0,ty:5.6,tz:0},3.93)
      .to(shot,{fade:0,title:1,duration:.37},3.93)
      .to(shot,{title:0,duration:.55},5.22)
      .to(shot,{y:14,z:28,ty:5.65,tz:20,duration:1.52,ease:'power2.inOut'},4.48)
  }else if(kind==='victory'){
    tl.set(shot,{x:g.p.x,y:10,z:g.p.z+8,tx:0,ty:0,tz:0,awake:1})
      .to(shot,{x:0,y:28,z:19,escape:1,duration:3.6,ease:'sine.inOut'})
      .to(shot,{fade:.36,duration:.4},3.6)
  }else{
    const p=g.p,y=height(p)
    tl.set(shot,{x:p.x,y:y+3.4,z:p.z+5,tx:p.x,ty:y+1.25,tz:p.z,awake:1})
      .to(shot,{y:16,ty:17.42,tx:p.x+.23,cover:1,duration:1.75,ease:'power2.inOut'})
      .to(shot,{fade:.77,duration:.6},1.75)
  }
  if(still)tl.seek(kind==='intro'?4.35:duration*.62)
  let clock=0
  return {kind,shot,get cue(){return kind==='intro'?cues.find(c=>clock>=c.start&&clock<c.start+c.duration):null},advance(dt){
    clock+=dt
    if(!still)tl.time(kind==='intro'?clock*6/duration:clock)
    else if(kind==='victory')shot.escape=Math.min(1,clock/3.6)
    return clock>=duration
  },stop(){tl.kill()}}
}
