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
  const shot={x:8,y:34,z:31,tx:0,ty:0,tz:0,awake:0,elapsed:0,fade:0,title:0,escape:0,cover:0,gate:false,closeup:false}
  const tl=gsap.timeline({paused:true})
  const e=g.guards[0]
  if(kind==='intro'){
    // Use seconds throughout, including the authored wake sound at cue 2 + 2 s.
    const wake=cues[1].start+2,reveal=cues[2].start
    // Stay on the pool side of corner pillars for either randomized post.
    const offset=e.x>0?-1:1
    tl.set(shot,{gate:true}).to(shot,{x:0,y:6.2,z:24.6,ty:6.65,duration:5,ease:'power2.inOut'})
      .to(shot,{z:21.8,duration:1.35,ease:'sine.in'})
      .to(shot,{fade:1,duration:.38},5.97)
      .set(shot,{gate:false,closeup:true,x:e.x+offset*.89,y:height(e)+1.27,z:e.z+3.91,tx:e.x,ty:height(e)+1.46,tz:e.z},6.35)
      .to(shot,{fade:0,duration:.35},6.35)
      .to(shot,{awake:1,duration:1.15,ease:'back.out(1.25)'},wake)
      .to(shot,{x:e.x+offset*.12,z:e.z+3.32,ty:height(e)+1.83,duration:3.96,ease:'sine.inOut'},6.35)
      .to(shot,{fade:1,duration:.36},reveal-.36)
      .set(shot,{closeup:false,x:-.78,y:7.2,z:25,tx:0,ty:5.85,tz:0},reveal)
      .to(shot,{fade:0,duration:.45},reveal)
      .to(shot,{x:0,y:6.6,z:26.5,duration:4.1,ease:'sine.inOut'},reveal)
      .to(shot,{title:1,duration:1},11.3)
      .to(shot,{title:0,duration:1.1},14.5)
      .to(shot,{y:14,z:28,ty:5.65,tz:20,duration:3.8,ease:'power2.inOut'},14.7)
  }else if(kind==='victory'){
    tl.set(shot,{x:g.p.x,y:10,z:g.p.z+8,tx:0,ty:0,tz:0,awake:1})
      .to(shot,{x:4,y:9,z:13,ty:1.1,duration:1.32,ease:'sine.inOut'})
      .to(shot,{x:-6,y:28,z:21,ty:0,duration:2.45,ease:'sine.inOut'})
      .to(shot,{fade:.36,duration:.4},3.6)
  }else{
    const p=g.p,y=height(p)
    tl.set(shot,{x:p.x,y:y+3.4,z:p.z+5,tx:p.x,ty:y+1.25,tz:p.z,awake:1})
      .to(shot,{y:16,ty:17.42,tx:p.x+.23,cover:1,duration:1.75,ease:'power2.inOut'})
      .to(shot,{fade:.77,duration:.6},1.75)
  }
  if(still)tl.seek(kind==='intro'?13.4:duration*.62)
  let clock=0
  return {kind,shot,get cue(){return kind==='intro'?cues.find(c=>clock>=c.start&&clock<c.start+c.duration):null},advance(dt){
    clock+=dt
    shot.elapsed=clock
    if(!still)tl.time(clock)
    if(kind==='victory')shot.escape=Math.min(1,Math.max(0,(clock-1.25)/2.4))
    return clock>=duration
  },stop(){tl.kill()}}
}
