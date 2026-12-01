(() => {
const {path,ellipse,round,seated,walking,ink}=PawArt
const W=580,H=385, CX=257, CY=279
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
const smooth=n=>(n=clamp(n),n*n*(3-2*n))
const lerp=(a,b,t)=>a+(b-a)*t
class Scene {
 constructor(canvas,options={}) {
   this.canvas=canvas;this.ctx=canvas.getContext('2d');this.conf={cat:'cinder',layout:'us',labels:true,exchange:true,...options}
   this.cat=this.conf.cat;this.particles=[];this.paws=[null,null];this.turn=0;this.mouse={x:0,y:0,t:-1e4,button:0,click:-1e4}
   this.caps=false;this.shift=null;this.frame=0;this.sleep=0;this.visible=true;this.audio=false
   this.observer=new ResizeObserver(()=>this.wake());this.observer.observe(canvas)
   this.wake()
 }
 configure(next,now=performance.now()) {
   const prev=this.conf;this.conf={...prev,...next}
   if(next.cat && next.cat!==this.cat)this.change(next.cat,now)
   if(!this.conf.exchange)this.shift=null
   if(this.conf.privacy || this.conf.paused || !this.conf.sync && prev.sync)this.clear()
   this.wake()
 }
 clear(){this.particles=[];this.paws=[null,null];this.mouse.t=this.mouse.click=-1e4;this.caps=false}
 change(cat,now=performance.now()) {
   if(!PawArt.cats[cat]||cat===this.cat)return
   const previous=this.shift&&now-this.shift.at<5700?this.shift.from:this.cat
   this.shift=this.conf.exchange&&previous!==cat?{from:previous,to:cat,at:now,voiced:false}:null
   this.cat=cat;this.clear();this.wake()
 }
 input(e,t=performance.now(),demo=false) {
   if(this.conf.paused && !demo)return
   if(e.type==='caps'){this.caps=!this.conf.privacy&&e.caps;this.wake();return}
   const keys=PawKeys.layout(this.conf.layout)
   if(e.type==='tap'||e.type==='key'){
     const key=!this.conf.privacy&&e.type==='key'?keys.find(k=>k.code===e.code):null
     this.caps=!this.conf.privacy&&Boolean(e.caps)
     const index=this.turn++%2
     const x=key?key.x+key.w/2:CX+(index?31:-31), y=key?key.y+4:CY+12
     this.paws[index]={x,y,t,code:key?.code};this.mouse.t=-1e4
     if(this.conf.labels&&e.code&&!this.conf.privacy)this.particles.push({x,y,t,label:key?.label||e.code.replace('Numpad','Num ')})
     if(this.audio&&!this.conf.privacy)PawSound.play(this.conf.keySound,this.conf.keyVolume,key?Math.floor(key.x):0)
   } else if(!this.conf.privacy) {
     if(e.type==='move'){const m=this.mouse;const fade=t-m.t>500?0:.65;m.x=clamp(m.x*fade-e.x*.55,-17,17);m.y=clamp(m.y*fade-e.y*.35,-10,10);m.t=t}
     if(e.type==='button'){const m=this.mouse;m.t=m.click=t;m.button=e.button
       if(this.conf.labels)this.particles.push({x:470,y:306,t,label:(['','L','R','M','‹','›','↑','↓'][e.button]||'•')})
       if(this.audio&&e.button<=5)PawSound.play(this.conf.mouseSound,this.conf.mouseVolume,e.button)
     }
   }
   this.particles=this.particles.slice(-7);this.wake()
 }
 setVisible(value){this.visible=value;clearTimeout(this.sleep);cancelAnimationFrame(this.frame);this.frame=0;if(value)this.wake()}
 wake(){if(!this.visible||this.frame)return;clearTimeout(this.sleep);this.frame=requestAnimationFrame(t=>{this.frame=0;this.paint(t);if(!this.visible)return
   const active=this.shift||this.particles.length||this.paws.some(a=>a&&t-a.t<360)||t-this.mouse.t<700
   this.sleep=setTimeout(()=>this.wake(),active?15:120)
 })}
 paint(t) {
   const c=this.ctx,el=this.canvas,rect=el.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2)
   const width=Math.round(rect.width*d),height=Math.round(rect.height*d);if(!width||!height)return
   if(el.width!==width||el.height!==height){el.width=width;el.height=height}
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height)
   const s=Math.min(width/W,height/H);c.setTransform(s,0,0,s,(width-W*s)/2,(height-H*s)/2)
   const secs=t/1000,keys=PawKeys.layout(this.conf.layout),m=this.mouse,reach=1-smooth((t-m.t-230)/390)
   const mx=474+m.x*reach,my=317+m.y*reach
   ellipse(c,273,342,216,14,'rgba(47,51,47,.12)')
   path(c,'M96 283 Q98 278 106 278 L417 278 Q425 278 428 284 L445 342 Q448 352 437 354 L83 354 Q73 352 77 343Z','#58736e',ink,2.7)
   path(c,'M98 282 Q101 280 106 280 L416 280 Q422 280 423 284 L438 340 Q440 346 432 346 L88 346 Q81 346 83 341Z','#aec3b4',ink,1.7)
   for(const k of keys){const hit=this.paws.some(p=>p?.code===k.code&&t-p.t<190)
     const fill=hit?'#ffbb6e':k.code==='Escape'?'#df9477':/^(Shift|Control|Alt|Meta|Enter|Backspace|Tab|Caps|Arrow|Delete)/.test(k.code)?'#d2d9c7':'#faf1d9'
     round(c,k.x,k.y+(hit?1:0),k.w,k.h,2,fill,'#66786b',.9);c.fillStyle=ink;c.font='600 6px sans-serif';c.textAlign='center';c.fillText(k.label,k.x+k.w/2,k.y+6.3,k.w-1)}
   ellipse(c,mx,my+16,19,5,'rgba(47,51,47,.12)')
   c.save();c.translate(mx,my);c.rotate(-.12)
   const click=t-m.click<190,btn=m.button
   path(c,'M-14 12 Q-21 -6 -11 -20 Q-1 -30 11 -21 Q23 -10 20 9 Q18 22 5 24 Q-10 26 -14 12Z','#f0ddba',ink,2.3)
   if(click&&btn<=2)path(c,btn===1?'M-11 -17 Q-7 -24 1 -22 L3 -4 L-15 0Z':'M3 -22 Q14 -22 17 -7 L5 -4Z','#ed9c6d',null)
   path(c,'M2 -21 L5 -6 M-15 0 Q1 -7 18 -7',null,'#8c8e7d',1.4)
   round(c,1,-17,4,9,2,click&&btn===3?'#ef9974':'#738f82')
   for(let i=0;i<2;i++)round(c,-16,1+i*6,3,4,1,click&&btn===4+i?'#e98e5d':'#8b9b8c')
   c.restore()
   const blinkPhase=(secs+1.7)%4.3,blink=1-.94*Math.max(0,1-Math.abs(blinkPhase-.11)/.11)
   const stand=(cat,x,y,opacity=1)=>{
     c.save();c.globalAlpha=opacity
     const paws=this.paws.map((p,i)=>{const base=[i?40:-40,-3];if(!p)return base
       const a=t-p.t,u=a<85?smooth(a/85):1-smooth((a-85)/220)
       return [lerp(base[0],p.x-CX,u),lerp(base[1],p.y-CY,u)-Math.sin(u*Math.PI)*11]})
     paws[1]=[lerp(paws[1][0],mx-CX-2,reach),lerp(paws[1][1],my-CY-7,reach)]
     seated(c,cat,x,y,{t:secs,look:[reach*(.65-m.x/65),reach*.4],paws,blink,caps:this.caps});c.restore()
   }
   if(this.shift){const h=this.shift,u=(t-h.at)/1000
     if(u>=11.8){this.shift=null;stand(this.cat,CX,CY)}
     else {
       const rise=smooth((u-.35)/.65),meet=smooth((u-.4)/2.5),out=smooth((u-6.0)/2.1),arrive=smooth((u-8.15)/2.6),sit=smooth((u-10.5)/1.05)
       if(rise<1)stand(h.from,CX,CY,1-rise)
       if(rise>0&&out<1){c.save();c.globalAlpha=rise
         const turn=smooth((u-5.90)/.4);c.translate(lerp(lerp(CX,365,meet),735,out),CY+2);c.scale(Math.cos(turn*Math.PI),1)
         walking(c,h.from,0,0,-1,(meet+out)*15,(u>=2.9&&u<6)?1:0);c.restore()}
       if(sit<1){c.save();c.globalAlpha=1-sit;walking(c,h.to,lerp(lerp(-130,162,meet),CX,arrive),CY+2,1,(meet+arrive)*19,(u>=2.9&&u<6)?1:0);c.restore()}
       if(sit>0)stand(h.to,CX,CY,sit)
       if(u>=3&&!h.voiced){h.voiced=true;if(this.audio&&this.conf.exchangeSound&&!this.conf.privacy&&!this.conf.paused)PawSound.play('exchange',48)}
     }
   }else stand(this.cat,CX,CY)
   if(this.caps&&!this.conf.privacy&&!this.shift){round(c,CX+60,28,32,25,10,'#f5c17b',ink);c.fillStyle=ink;c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('⇪',CX+76,46)}
   this.particles=this.particles.filter(v=>t-v.t<760)
   if(!this.shift)for(const p of this.particles){const a=clamp((t-p.t)/760),x=clamp(p.x,45,535),y=p.y-28-45*smooth(a)
     c.save();c.globalAlpha=1-smooth((a-.53)/.47);c.font='bold 16px sans-serif';const w=Math.max(26,c.measureText(p.label).width+16)
     round(c,x-w/2,y-14,w,24,9,'#fff9e9',ink,1.8);c.fillStyle=ink;c.textAlign='center';c.fillText(p.label,x,y+3);c.restore()}
 }
}
globalThis.PawScene=Scene
})()

