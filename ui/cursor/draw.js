// PawShift cursor. Model axes are lateral, vertical and forward. The same joints
// drive the skin, the contact shadows, and the inspection overlay.
;(() => {
const {sin:S,cos:C,abs,max,min,hypot,PI}=Math, TAU=2*PI,{clamp}=PawMotion
const lerp=(a,b,t)=>a+t*(b-a), blend=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
function ease(a,b,t){const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}
const pulse=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
function curve(points,u){
 const a=blend(points[0],points[1],u),b=blend(points[1],points[2],u),c=blend(points[2],points[3],u)
 return blend(blend(a,b,u),blend(b,c,u),u)
}
function track(keys,u){
 for(let i=1;i<keys.length;i++){
   const [b,end]=keys[i],[a,start]=keys[i-1]
   if(u<=b)return lerp(start,end,clamp((u-a)/(b-a),0,1))
 }
 return keys.at(-1)[1]
}
function pose(id,u,heading,roll=1,grip=0){
 const t=TAU*u, breath=S(t),walk=id==='walk',run=id==='run',waiting=id==='wait'
 const down=id==='lie',wake=id==='wake',sleep=id==='sleep',ball=id==='roll'
 const sit=waiting||id==='sit'?1:down?pulse(.015,.23,.42,.72,u):0
 const fold=sleep?1:down?ease(.42,.93,u):wake?1-ease(.16,.46,u):0
 const stretch=id==='stretch'?1-grip:wake?pulse(.18,.46,.57,.78,u):0
 const reach=max(stretch+.25*grip,down?pulse(.36,.57,.65,.84,u):0)
 const voice=id==='meow'?pulse(.07,.25,.68,.94,u):0
 const hit=['left','right','both'].includes(id),both=id==='both'
 const up=hit?pulse(.015,.225,.252,.389,u):0, slap=hit?pulse(.252,.393,.504,.85,u):0
 const grin=id==='happy'?pulse(0,.17,.81,.98,u):0
 const dizzy=id==='dizzy'
 // Wind-up, spin, overshoot, wobble and recovery.
 const spin=id==='happy'?track([[0,0],[.15,0],[.24,.12],[.44,.44],[.74,.9],[.84,1],[1,1]],u)*TAU:
   dizzy?track([[0,0],[.052,-.065],[.069,.014],[.124,.85],[.15,1.205],[.19,1.59],[.232,2.12],[.27,2.495],[.318,2.69],[.368,3.045],[.419,3.142],[.453,3.086],[.50,2.81],[.541,2.8],[.61,2.9],[.81,2.9],[.84,2.79],[.91,3],[1,3]],u)*TAU:0
 const rush=dizzy?pulse(.015,.09,.31,.43,u):0
 const fall=id==='dizzy'?pulse(.548,.585,.809,.889,u):0
 const a=heading+spin,sa=S(a),ca=C(a)
 const turn= -sa*(.20*sit+.49*fold+.24*up) + .035*S(t)*(!run&&!walk?1:0)
 const back=run?S(t-.9)*6:0
 const bound=run?-2.9*C(t-.3)-1.8*C(2*t-1.8):walk?1.9*S(2*t-.44):0
 const shift=walk?-2.85*S(t):grin*3*S(4*t)
 const hip=[-shift,42+bound+back+.85*breath-21*sit-22*fold+11*stretch+up*3-2*slap,-22+sit*7+fold*5-back*.5]
 const chest=[shift,44+bound-back*.6-7*rush+breath+3*sit-25*fold-23*reach+18*up-19*slap+3*voice,22-12*sit-10*up+6*slap+back*.45]
 const neck=[shift,58+bound-back*.5+breath+5*sit-35*fold-31*reach+14*up-20*slap,32-14*sit-12*up+8*slap+4*stretch]
 const head=[shift+fold*4,73+1.15*breath+bound-back*.6+11*sit-46*fold-37*reach+11*up-19*slap+4*voice,33-13*sit-13*up+8*slap+4*reach+4*voice-2*fold+(run?3+6*S(t-.4):0)]
 head[1]-=rush*11+(run?4:0);head[2]+=rush*7;neck[1]-=rush*9
 const liftHead=down?pulse(.41,.65,.7,.84,u)*19:wake?pulse(.05,.27,.34,.5,u)*11:0
 head[1]+=liftHead+7*stretch+2*fold+(run?4.4*S(t-.5):0)-8*up+4*slap
 head[2]+=2*fold-5*reach-3*sit+(walk?1.5+S(t*2):0)+(run?4:0)
 head[0]-=sit*4.4
 if(wake)head[2]-=7*pulse(.22,.52,.6,.75,u)
 neck[1]+=liftHead*.54+4*stretch
 const nod=grin*.13*S(4*t)-.035*breath-.12*fold+.15*up
 const blink=max(fold*(wake?1-ease(.018,.081,u):1),voice,grin,stretch*pulse(.28,.44,.58,.73,u),
   (!walk&&!run&&!hit&&!wake&&!down&&!ball&&!sleep)?pulse(.31,.345,.373,.435,u):0)
 const legs=[]
 for(const front of [false,true])for(const side of [-1,1]){
   const base=front?chest:hip
   const active=front&&hit&&(both||side===(id==='left'?1:-1))
   const q=(u+(side>0?.5:0)+(front?.14:.48))%1
   const stride=walk?(q<.54?1-2*q/.54:2*ease(.54,1,q)-1):0
   let lift=walk?max(0,S((q-.54)/.46*PI))*12:0
   const phase=t-(side<0?.64:0)+.48
   let z=base[2]+(front?4:-1)+stride*15
   if(run){
     z=(front?23:-23)+(front?-1:1)*C(phase-.13)*18+S(phase)*10
     lift=10*max(0,S(phase+.8)*(front?1:-1))+6*max(0,C(phase))
   }
   if(grin){lift=grin*max(0,S(t*3+side*1.57+(front?0:PI)))*12}
   let x=side*(front?13:14), y=7+lift
   if(rush){z+=rush*side*19*S(t*4);y+=rush*9*max(0,side*C(t*4))}
   if(front){
     z+=sit*5+reach*31+fold*4+slap*(active?29:1)
     x+=side*(active?(up*35+slap*(both?0:4)):0)
     if(active){y+=up*(both?56:50);z-=up*3}
     if(both)y+=up*4
   }else{z+=sit*14+stretch*4+fold*13;x+=side*(sit*6+fold*4);y+=3*up}
   const root=[base[0]+side*10,base[1]-2,base[2]]
   let ankle=[x,y,z],toe=[x,y-.55,z+7]
   let knee=[x,lerp(root[1],y,.54)+lift*.4,z*.43+root[2]*.57+(front?-2:8)]
   if(front&&grip){
     knee=blend(knee,[x,18,44],grip)
     ankle=blend(ankle,[x,27,57],grip)
     toe=blend(toe,[x,31,67],grip)
   }
   if(active){
     knee=blend(knee,[side*31,48,15],up)
     toe=blend(toe,[side*62,72,4],up)
   }
   if(fold){
     ankle=blend(ankle,[side*10,8,front?17:-3],fold)
     knee=blend(knee,[side*16,13,front?10:3],fold)
     toe=blend(toe,[side*5,9,front?26:7],fold)
   }
   legs.push({front,side,root,knee,ankle,toe,active})
 }
 // Tail curvature propagates from the base. Running streams the tail behind the hip.
 const wave=S(t-.5),start=hip
 let tailPath=[start,[0,39,-58],[3+9*wave,87,-76-7*wave],[17*S(t-1.6),110+6*S(t),-58-9*wave]]
 if(run)tailPath=[start,[0,35+back,-45],[3*wave,49+back,-88],[3*wave,68+14*S(t-.32),-113]]
 if(rush)tailPath=tailPath.map((v,j)=>blend(v,[hip,[0,35,-48],[8,46,-78],[16,61+12*wave,-109]][j],rush))
 if(dizzy){
   const flop=pulse(.27,.39,.53,.61,u)
   const lag=track([[0,0],[.12,0],[.21,.6],[.27,0],[.35,.51],[.44,-1.42],[.54,1.2],[.62,0],[1,0]],u)
   tailPath=tailPath.map(([x,y,z],i)=>[x+z*S(lag*i/3),y-flop*18*i/3,z*C(lag*i/3)])
   head[1]-=flop*14;neck[1]-=flop*11;chest[1]-=flop*8
 }
 if(hit)tailPath=tailPath.map((v,k)=>blend(v,[hip,[0,41,-50],[-2,82,-68],[4,105,-67]][k],pulse(0,.24,.45,.71,u)))
 if(stretch)tailPath=tailPath.map((v,j)=>blend(v,[hip,[0,53,-50],[0,112,-62],[0,124+7*C(t),-34-8*wave]][j],stretch))
 if(sit)tailPath=tailPath.map((v,j)=>blend(v,[hip,[21,3,-35],[47,4,-46],[60+7*S(t),6,-51-10*C(t)]][j],sit))
 const tail=[]
 for(let k=0;k<=13;k++){
   const r=k/13,v=curve(tailPath,r)
   const wrap=[35*S(4*r),14+8*C(1.4*r)+1.5*breath,-17-23*S(r*5)+20*r]
   const wrapped=blend(v,wrap,fold)
   if(wake||down){
     // The tail sweeps out around the flank before coming up over the spine.
     const fan=wake?pulse(.05,.33,.365,.552,u):pulse(.495,.66,.73,.88,u)
     wrapped[0]+=fan*r*r*(wake?54:37)
     wrapped[1]-=fan*r*(wake?20:24)
   }
   if(down){
     const gather=pulse(.39,.57,.7,.96,u)
     wrapped[0]+=gather*20*r
     wrapped[1]-=gather*20*r
   }
   tail.push(wrapped)
 }
 // A somersault rolls around the lateral axis. During a tumble the front
 // legs fold towards the chest and the body lands on its back.
 const trunk=[hip,blend(hip,chest,.5),chest,neck,head]
 const somer=ball?roll*(t-.33*(1-C(t))):0
 if(ball){
   const p=[[0,49,-14],[0,50,-3],[0,39,12],[0,32,18],[0,29,21]]
   trunk.forEach((v,i)=>v.splice(0,3,...p[i]))
   for(const l of legs){
     const s=l.side,z=l.front?1:-1
     l.root.splice(0,3,s*8,44,z*13);l.knee.splice(0,3,s*13,27,z*19)
     l.ankle.splice(0,3,s*11,19,z*8);l.toe.splice(0,3,s*9,22,z*4)
   }
   tail.forEach((v,i)=>{const k=i/13;v.splice(0,3,7*S(PI*k),40+29*C(PI*k),-32*S(PI*k)+6*k)})
 }
 const unspin=([x,y,z])=>[x*C(spin)-z*S(spin),y,z*C(spin)+x*S(spin)]
 if(fall){
   const shiftTo=(v,dst)=>v.splice(0,3,...blend(v,unspin(dst),fall))
   const lying=[[13,27,-22],[0,25,0],[-15,29,23],[-24,29,36],[-33,29,53]]
   trunk.forEach((v,i)=>shiftTo(v,lying[i]))
   for(const l of legs){
     const z=l.front?1:-1, lift=l.side>0
     shiftTo(l.root,lift?[-14-13*z,31,22*z]:[12-14*z,26,24*z])
     shiftTo(l.knee,lift?[-15-15*z,54,25*z+3]:[23-13*z,37,23*z+10])
     shiftTo(l.ankle,lift?[-15-18*z,73+3*S(t*5+z),26*z+5]:[33-21*z,48,23*z+17])
     shiftTo(l.toe,lift?[-16-19*z,80+3*S(t*5+z),27*z+6]:[37-21*z,53,25*z+19])
   }
   tail.forEach((v,i)=>{const k=i/13;shiftTo(v,[12+9*k+6*S(PI*k),24-6*S(PI*k)+5*k,-20-83*k])})
 }
 const pitch=ball?somer:0
 const pivot=ball?39:42
 const project=([x,y,z])=>{
   const h=(y-pivot)*C(pitch)-z*S(pitch)+pivot
   const f=z*C(pitch)+(y-pivot)*S(pitch)
   const depth=f*ca-x*sa
   return [x*ca+f*sa,175-h+.319*depth,depth+.31*h]
 }
 const headTurn=a+turn+fall*.83
 const earRoots=[],ears=[]
 for(const s of [-1,1]){
   const lateral=s*(15+voice*2),fwd=-2-3*reach
   const xx=lateral*C(turn)+fwd*S(turn),zz=fwd*C(turn)-lateral*S(turn)
   earRoots.push([head[0]+xx*.95,head[1]+16,head[2]+zz*.9+(ball?8:0)])
   ears.push([head[0]+xx*1.14,head[1]+(ball?40:44)+2*sit+s*nod*26-3*voice-7*fold,head[2]+zz*1.15+(ball?15:0)-9*voice-9*fold-(run?9:0)-10*voice])
 }
 if(fold){
   for(let i=0;i<2;i++){
     ears[i][0]+=fold*(i*7-4);ears[i][1]+=fold*2;ears[i][2]+=fold*10
   }
 }
 if(fall)for(let i=0;i<2;i++){
   earRoots[i]=blend(earRoots[i],unspin([-45+24*i,25,64+13*i]),fall)
   ears[i]=blend(ears[i],unspin([-78+42*i,8,64+29*i]),fall)
 }
 const result={id,t,u,project,hip,chest,head,neck,ears,earRoots,trunk,legs,tail,blink,headTurn,nod,ball,fold,voice,grin,fall,waiting,up,slap,a,stretch,pitch}
 return result
}
// Fields of tapered bones are joined smoothly and traced once. Outlines
// therefore follow the whole animal, including the spaces between paws.
function silhouette(step){
 const w=Math.ceil(296/step),h=Math.ceil(270/step)
 const data=new Float32Array(w*h);data.fill(28)
 function bone(p,q,r0,r1,k=4){
   const ax=p[0]+148,ay=p[1]+40,bx=q[0]+148,by=q[1]+40
   const dx=bx-ax,dy=by-ay,rr=r1-r0,den=1/(dx*dx+dy*dy||1)
   const taper=rr/Math.sqrt(max(1,dx*dx+dy*dy-rr*rr))
   const r=max(r0,r1)+k+step
   const x0=max(0,Math.floor((min(ax,bx)-r)/step)),x1=min(w,Math.ceil((max(ax,bx)+r)/step))
   const y0=max(0,Math.floor((min(ay,by)-r)/step)),y1=min(h,Math.ceil((max(ay,by)+r)/step))
   for(let j=y0;j<y1;j++){
     const y=j*step-ay
     for(let i=x0;i<x1;i++){
       const x=i*step-ax, ix=j*w+i
       const v=max(0,min(1,(x*dx+y*dy)*den+taper*abs(x*dy-y*dx)*den))
       const a=x-v*dx,b=y-v*dy,d=Math.sqrt(a*a+b*b)-r0-v*rr
       const prev=data[ix],f=max(0,k-abs(prev-d))
       data[ix]=min(prev,d)-f*f/(4*k)
     }
   }
 }
 function path(){
   const list=new Map(),cols=w*2
   function join(a,b){
     if(!list.has(a))list.set(a,[])
     if(!list.has(b))list.set(b,[])
     list.get(a).push(b);list.get(b).push(a)
   }
   for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
     const p=j*w+i, a=data[p]<0,b=data[p+1]<0,d=data[p+w]<0,e=data[p+w+1]<0
     if(a===b&&a===d&&a===e)continue
     const f=p*2,r=f+3,g=f+cols,l=f+1
     if(a!==b){
       if(b!==e){join(f,r);if(d!==a)join(g,l)}
       else if(e!==d)join(f,g)
       else join(f,l)
     }else if(b!==e) join(r,e!==d?g:l)
     else join(l,g)
   }
   const shape=new Path2D()
   function point(key){
     const p=key>>1,z=key&1,v=data[p]/(data[p]-data[p+(z?w:1)])
     return [(p%w+(z?0:v))*step-148,(Math.floor(p/w)+(z?v:0))*step-40]
   }
   for(const start of list.keys()){
     const pts=[];let key=start,prev=-1
     while(list.has(key)){
       const [a,b]=list.get(key);pts.push(point(key));list.delete(key)
       const next=a===prev?b:a;prev=key;key=next
     }
     if(pts.length<4)continue
     if(pts.length<28){
       let signed=0
       for(let i=0;i<pts.length;i++){
         const a=pts[i],b=pts[(i+1)%pts.length]
         signed+=a[0]*b[1]-b[0]*a[1]
       }
       if(abs(signed)<47)continue
     }
     let prevPoint=pts.at(-1)
     shape.moveTo((prevPoint[0]+pts[0][0])/2,(prevPoint[1]+pts[0][1])/2)
     for(let k=0;k<pts.length;k++){
       const a=pts[k],b=pts[(k+1)%pts.length]
       shape.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)
     }
     shape.closePath()
   }
   return shape
 }
 return {bone,path}
}
function paint(c,m,skin,scale=1,bones=false,sticker=true){
 const q=pose(m.id,m.progress,m.angle,m.roll,m.grip)
 const p=PawSkins.cats[skin]||PawSkins.cats.cinder,black=skin==='cinder',orange=skin==='maple',stripe=p.pattern==='tabby',point=p.pattern==='point'
 const fur=black?'#09090a':orange?'#f08d36':p.fur
 const ink=black?'#29292b':orange?'#bd560f':p.shadow
 const iris=black?'#f1b92b':stripe?'#fff9ee':p.eye
 const pr=q.project
 // Interpolate projected joints rather than cross-fading rendered sprites.
 let old=null,alpha=1
 if(m.from&&m.transition<1){
    old=pose(m.from.id,m.from.progress,m.from.angle,m.from.roll,m.from.grip)
    alpha=ease(0,1,m.transition)
 }
 function group(k){return q[k].map((p,i)=>old?blend(old.project(old[k][i]),pr(p),alpha):pr(p))}
 const trunk=group('trunk'),tail=group('tail'),ears=group('ears'),roots=group('earRoots')
 const head=trunk[4],chest=trunk[2],hip=trunk[0],neck=trunk[3]
 const legs=q.legs.map((leg,i)=>['root','knee','ankle','toe'].map(k=>old?blend(old.project(old.legs[i][k]),pr(leg[k]),alpha):pr(leg[k])))
 const size=scale*.765
 const display=size*c.getTransform().a
 c.save();c.translate(m.x,m.y);c.scale(size,size);c.translate(0,-115)
 c.lineCap=c.lineJoin='round'
 function stroke(a,b,w,color,k){
   c.beginPath();c.moveTo(a[0],a[1]);if(k)c.quadraticCurveTo(k[0],k[1],b[0],b[1]);else c.lineTo(b[0],b[1])
   c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function oval(x,y,w,h,fill,r=0,border=null,lw=1){
   c.beginPath();c.ellipse(x,y,max(.03,w),max(.03,h),r,0,TAU)
   if(fill){c.fillStyle=fill;c.fill()}
   if(border){c.lineWidth=lw;c.strokeStyle=border;c.stroke()}
 }
 function label(s,x,y,h,color){
   c.fillStyle=color;c.font='bold '+h+'px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.fillText(s,x,y)
 }
 function shadow(x,y,w,h,strength){
   c.save();c.translate(x,y);c.scale(w,h)
   const grad=c.createRadialGradient(0,0,0,0,0,1)
   grad.addColorStop(0,'rgba(24,20,17,'+strength+')')
   grad.addColorStop(1,'rgba(24,20,17,0)');oval(0,0,1,1,grad);c.restore()
 }
 shadow(0,175,72,18,.15)
 for(const l of legs)shadow(l[2][0],174+l[2][2]*.28,22,7,.17*ease(121,166,l[2][1]))
 const {bone,path}=silhouette(display>1.45?1.3:display>.68?1.95:2.6)
 const ball=q.ball
 for(let i=0;i<13;i++)bone(tail[i],tail[i+1],7.3-i*.367,7.3-(i+1)*.367,1)
 for(const [i,l] of legs.entries()){
   bone(l[0],l[1],i<2?14:12.6,8.7,5)
   bone(l[1],l[2],8.7,8.1,3)
   bone(l[2],l[3],8.2,7.6,2.5)
 }
 bone(hip,trunk[1],24,20,9);bone(trunk[1],chest,20,22.8,8)
 bone(chest,neck,22,19,9)
 bone(neck,head,19,25.5,7)
 for(let i=0;i<2;i++){
   const top=ears[i],base=roots[i]
   const mid=blend(base,top,.47)
   bone(base,mid,13.25,9.3,8);bone(mid,top,9.35,2.55,2.4)
 }
 const cheeks=2.6*abs(C(q.headTurn))
 bone([head[0]-cheeks,head[1]],[head[0]+cheeks,head[1]],26.5,26.5,6)
 const shape=path()
 if(sticker){
   c.strokeStyle='#fafaf8';c.lineWidth=8;c.stroke(shape)
 }
 c.fillStyle=fur;c.fill(shape,'evenodd')
 const angle=old?q.headTurn+(1-alpha)*Math.atan2(S(old.headTurn-q.headTurn),C(old.headTurn-q.headTurn)):q.headTurn
 const front=C(angle),side=S(angle)
 const rot=q.fall*-.47+(old?lerp(old.nod,q.nod,alpha):q.nod)+Math.atan2(-S(q.pitch)*S(q.a),C(q.pitch))
 const facing=front*C(q.pitch)
 const zz=abs(S(q.a))
 function stripeMark(x,y,dx,dy,width,col){
   const L=hypot(dx,dy)||1,ax=-dy/L*width,ay=dx/L*width
   c.beginPath();c.moveTo(x+ax,y+ay)
   c.quadraticCurveTo(x+dx*.6+ax,y+dy*.6+ay,x+dx,y+dy)
   c.quadraticCurveTo(x+dx*.5-ax*.6,y+dy*.5-ay*.6,x-ax,y-ay)
   c.closePath();c.fillStyle=col;c.fill()
 }
 c.save();c.clip(shape,'evenodd')
 if(!black){
  if(stripe){
   for(let k=-2;k<=2;k++){
     const mid=blend(hip,chest,.42+k*.186),dx=chest[0]-hip[0],dy=chest[1]-hip[1],norm=hypot(dx,dy)||1
     const x=dy/norm*Math.sign(dx),y=-abs(dx)/norm
     stripeMark(mid[0]+x*22,mid[1]+y*22,-x*(29-5*abs(k))-k*2.5*zz,-y*(29-5*abs(k)),2.6*zz,ink)
   }
   for(const l of legs){
     if(l[1][1]<chest[1]+6)continue
     for(const pos of [.3,.73]){
       const m=blend(l[1],l[2],pos)
       stripeMark(m[0]-9,m[1]-3,15,5,1.68,ink)
     }
   }
  }
  for(let i=1;i<14;i++)if((point||stripe&&(i%3===1||i===13))&&hypot(tail[i][0]-hip[0],tail[i][1]-hip[1])>23){
    const a=tail[i-1],b=tail[i],w=2*(7.5-i*.36)
    stroke(a,b,w,ink)
  }
  if(point||skin==='sesame-milk')for(const l of legs)stroke(l[2],l[3],16,point?p.shadow:p.bib)
 }
 if(head[2]>hip[2]-21||q.fall>.25||ball){
   c.save();c.translate(head[0],head[1]);c.rotate(rot)
   const hw=26.8
   if(stripe)oval(0,0,hw+cheeks,26.6,fur)
   if(point&&facing>-.25)oval(16*side,5,17,16,p.shadow)
   if(skin==='sesame-milk'&&facing>-.1)oval(14*side,16,12,11,p.bib)
   if(facing>-.18 && zz>.24){
     c.beginPath();c.arc(0,0,26.25,side<0?-.38:PI-.95,side<0?1.13:PI+.42)
     c.strokeStyle=black?'#262627':ink;c.lineWidth=.65;c.stroke()
   }
   if(stripe){
     if(facing>-.26)for(let j=-1;j<=1;j++)stripeMark(j*6+side*8,-21+abs(j)*1.6,side*7,-abs(j)*2+11,1.8,ink)
     for(let j=0;j<2;j++)stripeMark(-side*15,9+j*4,side*10,1.5,1.55,ink)
   }
   for(const sign of [-1,1]){
     const phi=angle+sign*.42,z=C(phi)*C(q.pitch)
     if(z<.025)continue
     const x=25.7*S(phi),y=2+6.3*z-6*q.voice
     c.save();c.translate(x,y);c.scale(.24+.76*z,1)
     const eyeClose=old?lerp(old.blink,q.blink,alpha):q.blink
     if(m.id==='dizzy'&&q.u>.2&&q.u<.94){
       c.beginPath()
       for(let i=0;i<43;i++)c.lineTo(i*.115*C(i*.37),i*.115*S(i*.37))
       c.strokeStyle=iris;c.lineWidth=1.25;c.stroke()
     }else if(eyeClose>.81){
       stroke([-5.5,0],[5.5,0],1.92,iris,[0,(q.grin||q.voice)?-6.6:5.5])
     }else oval(0,0,5.45,5.55*(1-eyeClose),stripe?'#401f10':'#090909',0,iris,1.76)
     c.restore()
   }
   if(q.voice>.1&&front>-.16){
    oval(side*21,16,6*max(.55,front),7*q.voice,'#982b29',-.13)
    oval(side*21,18,4*max(.65,front),3.2*q.voice,'#f17c77')
   }
   if(q.waiting&&front>-.27)for(let i=0;i<10;i++){
    const r=i*TAU/10
    oval(10*side+6.2*C(r),-7+4.9*S(r),1.65,1.08,'rgba(255,255,255,'+(.24+((i+24-24*q.u)%10)*.08)+')',r)
   }
   c.restore()
 }
 if(black && !ball && q.fold<.4 && q.fall<.1 && facing>-.35){
    const k=side<0?0:1
    const base=roots[k],top=ears[k]
    c.beginPath();c.moveTo(base[0]-9,base[1]+2)
    c.bezierCurveTo(top[0]-5,top[1]+15,top[0]-1,top[1]+1,top[0]+3,top[1]+11)
    c.quadraticCurveTo(base[0]+5,base[1]-7,base[0]+8,base[1])
    c.strokeStyle='rgba(255,255,255,'+(.14*ease(.69,.96,zz))+')';c.lineWidth=.78;c.stroke()
 }
 if(black){
   for(const [i,l] of legs.entries()){
     const projected=l[1][2]>=chest[2]-2
     if(!projected&&!q.legs[i].active)continue
     if(q.legs[i].active||m.grip>.1&&i>=2||q.fall>.35){
       const dx=l[2][0]-l[0][0],dy=l[2][1]-l[0][1],norm=max(1,hypot(dx,dy))
       const off=v=>[v[0]+8.2*dy/norm,v[1]-8.2*dx/norm]
       stroke(off(blend(l[0],l[1],.32)),off(l[2]),.85,'#39393b',off(l[1]))
       if(q.legs[i].active && q.up>.38){
         const phi=Math.atan2(l[3][1]-l[2][1],l[3][0]-l[2][0])
         c.beginPath();c.arc(l[3][0],l[3][1],7.45,phi-1.5,phi+1.54)
         c.lineTo(l[2][0]-Math.sin(phi)*8,l[2][1]+Math.cos(phi)*8)
         c.lineWidth=.86;c.strokeStyle='#3a3939';c.stroke()
       }
     }else if(i>=2&&m.id==='sit'){
       const x=i===2?1:-1
       stroke([l[0][0]+7*x,l[0][1]+12],[l[2][0]+7*x,l[2][1]+3],.74,'#242428',[l[1][0]+12*x,l[1][1]])
     }
   }
   if(q.fold>.75)stroke([head[0]+14,head[1]+15],[hip[0]+3,hip[1]+15],.8,'#232324',[hip[0]-4,hip[1]+27])
 }
 if(stripe&&q.fold<.3&&!q.ball&&q.fall<.1){
    const k=side<0?0:1,base=roots[k],top=ears[k]
    c.beginPath();c.moveTo(base[0]-8,base[1]-2)
    c.quadraticCurveTo(top[0],top[1]-12,base[0]+8,base[1]-2)
    c.strokeStyle=ink;c.lineWidth=.84;c.stroke()
 }
 c.restore()
 // Accents are drawn after clipping the coat.
 const hx=head[0],hy=head[1]
 if(q.fold>.6&&q.blink>.45)for(let i=0;i<3;i++){
   c.globalAlpha=(.58+.39*S(q.t+i))*q.fold
   label('z',hx+21+6*i,hy-32-i*11+3*S(q.t+i),14+3*i,'#302e30')
 }
 c.globalAlpha=1
 if(q.slap>.8)for(const [i,l] of legs.entries())if(q.legs[i].active){
   for(let k=-1;k<=1;k++)stroke([l[3][0]+13*k,l[3][1]+12-abs(k)*4],[l[3][0]+18*k,l[3][1]+18-abs(k)*7],2.4,'#2c2521')
 }
 if(q.grin>.1){
   for(let i=0;i<3;i++)label('♥',hx+(i===0?-33:28+i*6),hy-26-i*8+5*S(q.t*2+i),14*q.grin,'#edb432')
   for(let k of [-1,1])for(let j=0;j<2;j++)stroke([k*(56+j*5),120],[k*(56+j*5),146],1.4,'#858585',[k*(61+j*5),133])
 }
 if(q.fall>.15)for(let i=0;i<5;i++)label('✦',hx+30*C(i*TAU/5+q.t*2),hy-54+S(i*TAU/5+q.t*2)*14,10*q.fall,'#ecb332')
 if(q.voice>.1){
   c.save();c.translate(hx+side*26,hy-71);c.scale(q.voice,q.voice)
   oval(0,0,46,16,'white',-.095,'#181618',2)
   oval(5,21,4.8,3,'white',.2,'#181618',1.4);oval(10,28,2.5,1.9,'white',0,'#181618',1.3)
   label('MEOW!',0,6,19,'#181618');c.restore()
 }
 if(bones){
   function chain(nodes,color){
     for(let k=1;k<nodes.length;k++)stroke(nodes[k-1],nodes[k],1.45,color)
     for(const n of nodes)oval(n[0],n[1],1.77,1.77,'white',0,color,.75)
   }
   chain(tail,'#7a3cdd');chain(trunk,'#e2aa25')
   for(let i=0;i<2;i++)chain([head,roots[i],ears[i]],'#4ad785')
   for(const [i,l] of legs.entries())chain(l,i%2?'#17bdfa':'#f93665')
 }
 c.restore()
}
globalThis.PawCursorArt={paint,pose}
})()
