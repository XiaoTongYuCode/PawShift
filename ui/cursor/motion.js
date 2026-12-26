// PawShift cursor study. Time is in seconds, coordinates in logical pixels.
// Positions belong to the host. A button number follows desktop/input.cjs.
;(() => {
  const actions = {
    idle:['站立',4,32],walk:['散步',.72,16],run:['小跑',.44,12],sit:['坐下',4,32],
    wait:['等候',3.2,32],lie:['趴下',2.1,32],sleep:['睡觉',3.6,32],wake:['醒来',2.8,42],
    left:['左爪',.42,16],right:['右爪',.42,16],both:['双爪',.52,20],dizzy:['转圈摔倒',3.6,48],
    happy:['蹭蹭转身',2.6,40],stretch:['伸懒腰',2.8,24],meow:['喵一声',1.1,28],roll:['打滚',.64,24]
  }
  const clamp = (x,l,h)=>Math.max(l,Math.min(h,x))
  const damp = (x,y,k,dt) => y+(x-y)*Math.exp(-dt*k)
  const loop = new Set(['idle','sit','sleep','wait','walk','run','stretch'])
  const movingPose = id => id==='walk'||id==='run'
  const shortArc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
  class Kitten {
    constructor(x,y) {
      this.x=this.tx=x; this.y=this.ty=y
      this.born=true; this.speed=0; this.lastMove=-1e3
      this.events=[]; this.lastShake=-1e3; this.lastFlip=-1e3
      this.now=this.lastInput=this.since=0
      this.roll=1; this.drag=false; this.grip=0; this.reduced=false
      this.angle=this.heading=-Math.PI/4
      this.phase=this.progress=0;this.id='idle';this.transition=1
    }
    play(id,time=this.now) {
      if (!Object.hasOwn(actions,id)) return
      this.born=false
      this.forced=id; this.start=time; this.end=time+actions[id][1]
      this.lastInput=time; this.travel=0
      if (id==='wake') this.end=time+2.05
      if (id==='sleep') this.end=Infinity
      if (id==='lie') this.lastInput=time-1.5
    }
    input(evt,time=this.now) {
      if (evt.type!=='button')return
      const id=({1:'left',2:'right',3:'both',6:'roll',7:'roll'})[evt.button]
      if (!id)return
      if (id==='roll') {
        if(this.forced==='roll' && time<this.end) {
          this.pendingRoll={time,sign:evt.button===6?-1:1}
          return
        }
        this.roll=evt.button===6?-1:1
      }else this.pendingRoll=null
      if(id===this.id&&id!=='roll'){
        this.from={id:this.id,progress:this.progress,angle:this.angle,roll:this.roll,grip:this.grip}
        this.since=time;this.duration=this.reduced?0:.085
      }
      this.play(id,time)
    }
    shake(x,time){
      if (this.drag || time-this.lastShake<1.7 || this.reduced || ['dizzy','happy'].includes(this.forced))return
      if(time-this.lastFlip>.65){
        this.lastFlip=time;this.turn=x;this.highAt=time;this.sign=0;this.events=[]
      }
      if(!this.sign && Math.abs(x-this.turn)>8)this.sign=Math.sign(x-this.turn)
      if(!this.sign)return
      if((x-this.turn)*this.sign>0){this.turn=x;this.highAt=time;return}
      if(Math.abs(x-this.turn)<10)return
      this.events.push({x:this.turn,t:this.highAt})
      this.turn=x;this.highAt=time;this.sign*=-1;this.lastFlip=time
      this.events=this.events.filter(p=>time-p.t<.74).slice(-4)
      if(this.events.length<4)return
      let length=0
      for(let i=1;i<4;i++){
        const gap=Math.abs(this.events[i].x-this.events[i-1].x)
        if(gap<77)return
        length+=gap
      }
      const rate=length/Math.max(.01,this.events[3].t-this.events[0].t)
      if(rate<460)return
      this.play(length/3>145 || rate>1370?'dizzy':'happy',time)
      this.lastShake=time;this.events=[]
    }
    move(x,y,time=this.now){
      const vx=x-this.tx,vy=y-this.ty,d=Math.hypot(vx,vy)
      if(d<.3)return
      if(!this.drag && (this.forced==='sleep'||(!this.forced&&this.id==='sleep'))){
        this.play('wake',time)
      }else if(this.forced==='wake'){
        this.travel+=d
        if(time-this.start>.135&&this.travel>55)this.forced=null
      }else if(['idle','sit','walk','run','lie','stretch'].includes(this.forced)) this.forced=null
      this.born=false;this.lastMove=this.lastInput=time
      this.tx=x;this.ty=y
      if(d>.8)this.heading=Math.atan2(vx,vy)
      this.shake(x,time)
    }
    step(now){
      const dt=clamp(now-this.now,0,.085);this.now=now
      if(this.forced && now>=this.end){
        const done=this.forced
        this.forced=null
        if(done==='roll' && this.pendingRoll && now-this.pendingRoll.time<.16) {
          this.roll=this.pendingRoll.sign;this.play('roll',now)
        }
        this.pendingRoll=null
        if(done!=='lie' && now-this.lastMove>.2)this.lastInput=now
      }
      const dist=Math.hypot(this.tx-this.x,this.ty-this.y),k=this.reduced?70:15
      this.x=damp(this.x,this.tx,k,dt);this.y=damp(this.y,this.ty,k,dt)
      this.speed=damp(this.speed,dist*k,21,dt)
      const moving=now-this.lastMove<.135 || dist>3
      const rest=now-this.lastInput
      let id=moving?(this.speed>(this.id==='run'?500:650)?'run':'walk'):
        rest>=3.6?'sleep':rest>=2.27?'lie':rest>=1.1?'sit':'idle'
      if(this.forced)id=this.forced
      if(this.drag)id='stretch'
      this.grip=damp(this.grip,this.drag?1:0,24,dt)
      const going=movingPose(id)
      if(id!==this.id){
        const prev=this.id
        this.from={id:prev,progress:this.progress,angle:this.angle,roll:this.roll,grip:this.grip}
        this.id=id;this.since=now
        this.duration=this.reduced?0:id==='sit'?.295:
         ['left','right','both'].includes(id)?.062:
         id==='lie'||id==='sleep'||id==='wake'?.1:
         prev==='wake'?.19:.135
        if(!(going && movingPose(prev)))this.phase=0
      }
      this.transition=this.duration?clamp((now-this.since)/this.duration,0,1):1
      if(this.transition===1)this.from=null
      const aiming=this.drag||id==='stretch'
      const aim=aiming?(this.dragAngle??Math.PI/4):
        going?this.heading:((id==='idle'&&rest<1.1)||['left','right','both'].includes(id))?this.angle:-Math.PI/4
      if(!['dizzy','happy','roll'].includes(id)){
        this.angle+=shortArc(this.angle,aim)*(1-Math.exp(-dt*(going?19:10)))
      }
      const duration=actions[id][1]
      const age=Math.max(0,now-(this.forced?this.start:this.since))
      this.phase=(this.phase+dt/duration)%1
      this.progress=going?this.phase:loop.has(id)?(age/duration)%1:
        clamp(age/(id==='wake'?2.05:duration),0,1)
      if(id==='lie'&&!this.forced)this.progress=clamp(.4+(rest-2.27)*.45,.4,1)
      if(this.drag)this.progress=.48
      if(this.reduced)this.progress=going?.15:.49
      return this
    }
  }
  globalThis.PawMotion={Kitten,actions,clamp}
})()
