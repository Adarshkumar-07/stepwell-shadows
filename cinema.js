import {gsap} from 'gsap'
import {height} from './game.js'

// One paused timeline per interlude, sampled by the game's frame clock.
export function sequence(kind,g,still){
  const duration=kind==='intro'?6:kind==='victory'?3.2:2.35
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
    tl.set(shot,{x:-1,y:5.1,z:16,tx:0,ty:5.45,tz:23,awake:1})
      .to(shot,{x:0,y:6.15,z:20,escape:1,duration,ease:'sine.inOut'})
      .to(shot,{fade:.45,duration:.6},duration-.6)
  }else{
    const p=g.p,y=height(p)
    tl.set(shot,{x:p.x,y:y+3.4,z:p.z+5,tx:p.x,ty:y+1.25,tz:p.z,awake:1})
      .to(shot,{y:16,ty:17.42,tx:p.x+.23,cover:1,duration:1.75,ease:'power2.inOut'})
      .to(shot,{fade:.77,duration:.6},1.75)
  }
  if(still)tl.seek(kind==='intro'?4.35:duration*.62)
  let clock=0
  return {kind,shot,advance(dt){
    clock+=dt
    if(!still)tl.time(clock)
    return clock>=duration
  },stop(){tl.kill()}}
}
