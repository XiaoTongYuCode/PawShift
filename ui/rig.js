/* One articulated silhouette for all skins. Coordinates are in illustration
   space. Yaw projects lateral and longitudinal offsets onto the drawing plane. */
(() => {
const {cats,ink,path,ellipse,head,blend,gradient}=PawArt
const mix=(a,b,t)=>a+(b-a)*t
const ease=n=>(n=Math.max(0,Math.min(1,n)),n*n*(3-2*n))
const phase=(t,a,b)=>ease((t-a)/(b-a))
function handover(time,center){
 const enter=phase(time,.15,2.95),rise=phase(time,.65,2.05)
 const exit=phase(time,6.15,8.75),arrive=phase(time,8.15,10.60),sit=phase(time,10.22,11.72)
 const brace=phase(time,2.55,3.08)*(1-phase(time,5.9,6.35))
 const left=center-158,right=center+158
 return {
  outgoing:{x:mix(mix(center,right,rise),880,exit),stand:rise,yaw:mix(-rise,1,phase(time,5.97,6.75)),stride:(rise*2.5+exit*6)*Math.PI,arch:brace,weight:Math.sin(rise*Math.PI)+Math.sin(exit*Math.PI)},
  incoming:{x:mix(mix(-264,left,enter),center,arrive),stand:1-sit,yaw:1-sit,stride:(enter*6+arrive*2.6)*Math.PI,arch:brace,weight:Math.sin(enter*Math.PI)+Math.sin(arrive*Math.PI)}
 }
}
function shape(c,d,fill,edge){path(c,d,fill,edge,1.15)}
function clipped(c,d,fn){c.save();c.clip(new Path2D(d));fn();c.restore()}
function coat(c,p,top,bottom){const g=c.createLinearGradient(-45,top,43,bottom);g.addColorStop(0,p.light);g.addColorStop(.38,p.fur);g.addColorStop(1,blend(p.fur,p.shadow,.12));return g}
function limb(c,p,start,end,bend,width,far){
 const [sx,sy]=start,[ex,ey]=end,dx=ex-sx,dy=ey-sy,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len
 const mx=(sx+ex)*.5+nx*bend,my=(sy+ey)*.5+ny*bend,r=width*.78
 const d=`M${sx+nx*width} ${sy+ny*width} Q${mx+nx*width} ${my+ny*width} ${ex+nx*r} ${ey+ny*r} Q${ex+dx/len*12} ${ey+dy/len*12} ${ex-nx*r} ${ey-ny*r} Q${mx-nx*width*.8} ${my-ny*width*.8} ${sx-nx*width} ${sy-ny*width}Z`
 const skin=blend(p.fur,p.shadow,far?.30:0)
 const transparent=color=>color.replace('rgb(','rgba(').replace(')',',0)')
 const fill=gradient(c,sx,sy,ex,ey,[[0,transparent(skin)],[.17,skin],[1,skin]])
 path(c,d,fill)
 const contour=d.slice(0,-1),edge=blend(skin.startsWith('#')?skin:p.fur,p.shadow,.42)
 path(c,contour,null,gradient(c,sx,sy,ex,ey,[[0,transparent(edge)],[.26,transparent(edge)],[.52,edge],[1,edge]]),1.25)
 clipped(c,d,()=>{
   if(!far && p.pattern==='tabby')for(const f of [.45,.64]){const x=mix(sx,ex,f),y=mix(sy,ey,f);path(c,`M${x+nx*21} ${y+ny*21} Q${x} ${y+5} ${x-nx*12} ${y-ny*12}`,null,p.shadow,4)}
   const sock=p.pattern==='point'?p.shadow:p.pattern==='solid'?p.fur:p.bib
   if(!far&&p.pattern==='point'){
     const tip=gradient(c,sx,sy,ex,ey,[[0,transparent(p.shadow.startsWith('#')?blend(p.shadow,p.shadow,0):skin)],[.30,transparent(blend(p.shadow,p.shadow,0))],[.83,p.shadow],[1,p.shadow]])
     path(c,d,tip)
   }else if(!far&&p.pattern!=='solid'){
     const f=.66,cx=mix(sx,ex,f),cy=mix(sy,ey,f)
     path(c,`M${cx+nx*31} ${cy+ny*31} Q${cx} ${cy+2} ${cx-nx*31} ${cy-ny*31} L${ex-nx*35+dx*.4} ${ey-ny*35+dy*.4} L${ex+nx*35+dx*.4} ${ey+ny*35+dy*.4}Z`,p.bib)
   }
   ellipse(c,ex,ey+2,width*1.3,10,far?blend(sock,p.shadow,.35):sock)
 })
 if(!far && p.tufts){path(c,`M${ex-4} ${ey+1} l0 3 M${ex+3} ${ey+1} l0 3`,null,p.shadow,1)}
}
function draw(c,id,x,ground,q={}){
 const p=cats[id],t=q.t||0,stand=q.stand||0,arch=q.arch||0,yaw=q.yaw||0,side=Math.abs(yaw),front=Math.sqrt(Math.max(0,1-yaw*yaw)),stride=q.stride||0,weight=q.weight||0
 const reach=q.reach||0,build=p.build||1,breathe=Math.sin(t*1.55)*1.3
 const bounce=weight*Math.cos(stride*2)*2.3
 const hipX=-yaw*26-reach*9,neckX=yaw*(43+arch*6)-reach*52,hipY=mix(-38,-57,stand)+bounce,neckY=mix(-158,-96,stand)+breathe+bounce-arch*7
 const headX=neckX+yaw*(10+7*arch)-reach*12,headY=neckY+mix(-54,-24,stand)+arch*19-(q.caps?4:0)
 const breadth=build*(mix(69,48,stand)+side*6)
 c.save();c.translate(x,ground);const magnify=mix(1.18,1.46,stand);c.scale(magnify,magnify)
 // Tail originates at the rump in every pose; its raised tip leads the arch.
 const tailDir=-yaw,tx=mix(54,hipX-yaw*30,stand),ty=hipY+8
 const sway=Math.sin(t*1.42),endX=mix(144,hipX+tailDir*76,stand)+sway*4.8,endY=mix(-98,-162-arch*17,stand)+Math.sin(t*1.42+.44)*6.5
 const t1x=mix(tx+68,tx+tailDir*63,stand)+Math.sin(t*1.42-.8)*2.8,t1y=mix(ty+19,ty-26,stand)
 const t2x=mix(endX-43,endX-tailDir*27,stand),t2y=mix(endY-2,endY+55,stand)
 const tail=`M${tx} ${ty} C${t1x} ${t1y} ${t2x} ${t2y} ${endX} ${endY}`
 path(c,tail,null,blend(p.fur,p.shadow,.58),p.tufts?24:16);path(c,tail,null,p.fur,p.tufts?22:14)
 if(p.pattern==='tabby'||p.pattern==='point'){
    c.save();const curve=new Path2D(tail);c.strokeStyle=p.shadow;c.lineWidth=p.tufts?21:13;c.lineCap='butt';c.setLineDash(p.pattern==='point'?[200,600]:[8,15]);c.lineDashOffset=p.pattern==='point'?95:11;c.stroke(curve);c.restore()
 }
 const feet=[],shoulders=[]
 for(let i=0;i<4;i++){
   const fore=i>=2,k=i%2?1:-1,depth=fore?1:-1,z=k*(fore?30:56)*build
   const a=stride+((i===1||i===2)?Math.PI:0)
   shoulders.push([fore?neckX*.75+z*front*.87+yaw*(5+stand*13):hipX+z*front,fore?mix(-97,neckY+18,stand):hipY])
   let legX=mix(z,z*front+depth*yaw*40+Math.sin(a)*14*weight*yaw,stand)
   const behind=(yaw>=0?k===1:k===-1)
   legX+=(behind?-1:1)*yaw*6;let legY=mix(fore?-2:-10,behind?-8:0,stand)-Math.max(0,Math.cos(a))*12*weight
   if(fore&&q.paws){const xy=q.paws[i-2];legX=mix(legX,xy[0]/magnify,1-stand);legY=mix(legY,xy[1]/magnify,1-stand)}
   feet.push([legX,legY])
 }
 const farIndex=yaw>=0?1:0,nearIndex=1-farIndex
 function leg(i,far){limb(c,p,shoulders[i],feet[i],i<2?mix(4,-yaw*19,stand):mix(i%2?-4:4,yaw*6,stand),i<2?12:15,far)}
 leg(farIndex,true);leg(2+farIndex,side>.6)
 const left=Math.min(hipX-breadth,neckX-breadth*.62),right=Math.max(hipX+breadth,neckX+breadth*.62)
 const bottom=hipY+mix(32,20,stand),top=Math.min(neckY-14,hipY-30-arch*34)
 const faceDir=yaw<0?-1:1,blendPose=stand*side
 const P=(x0,y0,x1,y1)=>mix(x0,x1*faceDir,blendPose)+' '+mix(y0,y1,blendPose)
 // Preserve the order of the front, belly, rump and back landmarks throughout the turn.
 const rightX=faceDir>0?right:left,leftX=faceDir>0?left:right
 const d=`M${P(neckX,neckY-13,45,-106)}
 C${P(neckX+faceDir*37,neckY-12,68,-110)} ${P(rightX-3*faceDir,hipY-58,69,-75)} ${P(rightX,hipY-8,56,-55)}
 C${P(rightX+2*faceDir,bottom-1,48,-40)} ${P(hipX+faceDir*48,bottom+6,31,-49)} ${P(hipX+faceDir*25,bottom+5,13,-52)}
 Q${P(hipX,bottom+7,-6,-61)} ${P(hipX-35*faceDir,bottom+4,-32,-50)}
 C${P(leftX,bottom+4,-52,-46)} ${P(leftX-2*faceDir,hipY+4,-75,-48)} ${P(leftX,hipY-15,-75,-76)}
 C${P(leftX+7*faceDir,hipY-55,-74,-112-arch*41)} ${P(neckX-44*faceDir,neckY+12,-45,-117-arch*54)} ${P(neckX-34*faceDir,neckY-3,-12,-118-arch*37)}
 Q${P(neckX-24*faceDir,neckY-17,18,-119-arch*20)} ${P(neckX,neckY-13,45,-106)}Z`
 shape(c,d,coat(c,p,top,bottom),blend(p.fur,p.shadow,.50))
 clipped(c,d,()=>{
   const bx=neckX+yaw*18
   if(p.pattern!=='solid'&&p.pattern!=='point'){
     const end=hipX+yaw*15,margin=33*p.build
     path(c,`M${bx-margin-3} ${neckY-21} Q${bx+4} ${neckY-28} ${bx+margin} ${neckY-12} C${bx+margin-6} ${neckY+18} ${end+15} ${hipY-29} ${end+19} ${bottom+8} L${end-22} ${bottom+9} C${end-11} ${hipY-17} ${bx-margin+9} ${neckY+25} ${bx-margin-3} ${neckY-21}Z`,p.bib)
   }
   if(p.pattern==='tabby'){for(const k of [-1,1])for(let i=0;i<3;i++){
     const xx=k<0?left:right,yy=hipY-24+i*15;path(c,`M${xx-k*4} ${yy} Q${xx-k*10} ${yy+4} ${xx-k*21} ${yy+1} Q${xx-k*15} ${yy+10} ${xx} ${yy+10}Z`,p.shadow,null)}}
 })
 leg(nearIndex,false)
 if(side<.7){c.save();c.globalAlpha=1-ease((side-.4)/.3);leg(2+farIndex,false);c.restore()}
 leg(2+nearIndex,false)
 c.save();c.translate(headX,headY);const hs=mix(.95,.84,stand)
 c.scale(hs,hs);const look=q.look||[0,0]
 head(c,id,look[0],look[1],q.blink??1,reach*-.085+yaw*arch*.48,yaw,arch)
 c.restore();c.restore()
}
globalThis.PawRig={draw,handover}
})()

