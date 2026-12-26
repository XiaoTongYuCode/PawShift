const {test}=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {position,createCursor}=require('../desktop/cursor.cjs')
require('../ui/cursor/motion.js')
const {Kitten,actions}=PawMotion
test('pointer actions, wheel debounce, sleep and wake',()=>{
 const cat=new Kitten(0,0)
 for(const [button,id] of [[1,'left'],[2,'right'],[3,'both'],[6,'roll'],[7,'roll']]){
   cat.input({type:'button',button});assert.equal(cat.step(cat.now+.1).id,id)
 }
 assert.equal(cat.roll,-1)
 cat.move(200,100,2);cat.step(2.02)
 assert.equal(cat.step(2.05).id,'run')
 for(let i=1;i<900;i++)cat.step(2.05+i/60)
 assert.equal(cat.id,'sleep')
 cat.move(230,110,18)
 assert.equal(cat.step(18).id,'wake')
 assert.equal(Object.values(actions).reduce((acc,v)=>acc+v[2],0),446)
})
test('gentle and vigorous pointer sweeps',()=>{
 for(const [n,expected] of [[110,'happy'],[165,'dizzy']]){
   const c=new Kitten(0,0)
   for(let i=0;i<6;i++)c.move(i%2?n:1,2,i*.085)
   assert.equal(c.step(.47).id,expected)
 }
})
test('view stays on the correct work area with negative display origins',()=>{
 const area={x:-1440,y:-300,width:1440,height:860}
 for(const x of [-1440,-5,-740])for(const y of [-300,130,559]){
   const p=position({x,y},area)
   assert.ok(p.x>=-1440&&p.x+184<=0&&p.y>=-300&&p.y+184<=560)
 }
})
test('click through, filtered button feed and privacy, pause and lock gates',()=>{
 const sent=[],windows=[]
 class View extends EventEmitter{
   constructor(opts){super();this.opts=opts;this.webContents=new EventEmitter()
     this.webContents.send=(_,data)=>sent.push(data);windows.push(this)}
   setIgnoreMouseEvents(value){this.ignored=value}
   setVisibleOnAllWorkspaces(){} isDestroyed(){return !!this.gone}
   setPosition(x,y){this.position={x,y}} showInactive(){this.up=true}
   async loadFile(){this.webContents.emit('did-finish-load')}
   destroy(){this.gone=true;this.emit('closed')}
 }
 const view=createCursor({BrowserWindow:View,guard:()=>{},screen:{
   getCursorScreenPoint:()=>({x:123,y:300}),getDisplayNearestPoint:()=>({workArea:{x:0,y:0,width:1440,height:900}})
 }})
 const cfg={cursorEffect:true,cat:'cinder',reducedMotion:false}
 view.update({},false);assert.equal(windows.length,0)
 for(const gate of ['privacy','paused','blocked']){
   view.update(cfg,false)
   const w=windows.at(-1)
   assert.equal(w.ignored,true);assert.equal(w.opts.focusable,false)
   assert.equal(w.opts.webPreferences.sandbox,true);assert.equal(w.up,true)
   const n=sent.length
   view.input({type:'key'});view.input({type:'tap'});view.input({type:'button',button:4});assert.equal(sent.length,n)
   view.input({type:'button',button:3});assert.deepEqual(sent.at(-1),{button:3})
   view.update({...cfg,[gate]:true},gate==='blocked');assert.equal(w.gone,true)
 }
 view.stop()
})
test('settle in the last heading, sit, fold, keep sleeping and wake on a nudge',()=>{
 const c=new Kitten(0,0)
 c.move(150,0,0)
 const at=t=>{while(c.now<t-.018)c.step(c.now+1/60);return c.step(t).id}
 assert.equal(at(.08),'run');assert.equal(at(.17),'walk')
 assert.equal(at(.5),'idle')
 assert.ok(c.angle>1.33)
 assert.equal(at(1.08),'idle')
 assert.equal(at(1.14),'sit')
 assert.ok(c.transition<1)
 assert.equal(at(2.27),'lie')
 assert.equal(at(3.48),'lie')
 assert.equal(at(3.62),'sleep')
 assert.equal(at(84),'sleep')
 c.move(170,0,84.02)
 assert.equal(at(84.05),'wake')
 assert.equal(at(85.25),'wake')
 assert.equal(at(86.25),'idle')
})
test('click, chase, grip, release and wheel while asleep or playing',()=>{
 const c=new Kitten(0,0)
 c.step(4);assert.equal(c.id,'sleep')
 c.input({type:'button',button:1})
 assert.equal(c.step(4.03).id,'left')
 c.step(4.59);c.step(8.3);assert.equal(c.id,'sleep')
 for(let j=1;j<=15;j++){c.move(j*22,0,8.3+j/60);c.step(8.3+j/60)}
 assert.equal(c.id,'run')
 c.drag=true;c.forced=null;c.move(440,40,8.6)
 for(let i=0;i<16;i++)c.step(8.6+i/60)
 assert.equal(c.id,'stretch');assert.ok(c.grip>.97)
 c.drag=false;c.input({type:'button',button:6},9);c.step(9.1)
 assert.equal(c.id,'roll');assert.equal(c.roll,-1)
 c.input({type:'button',button:7},9.6);c.step(9.65)
 assert.equal(c.id,'roll');assert.equal(c.roll,1)
})
test('shake threshold accounts for travel and sample period',()=>{
 for(const [radius,steps,want] of [[23,5,null],[36,4,null],[55,7,'happy'],[54,4,'dizzy'],[195,4,'dizzy']]){
   const c=new Kitten(0,0)
   let t=0
   for(let i=0;i<7;i++){
     const start=c.tx,end=(i%2?1:-1)*radius
     for(let k=1;k<=steps;k++){
       t+=1/60;c.move(start+(end-start)*k/steps,0,t);c.step(t)
     }
   }
   assert.equal(c.forced||null,want)
 }
})
