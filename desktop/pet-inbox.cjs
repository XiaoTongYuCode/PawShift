// Only the active profile's own spool is observed. Importers submit an atomic rename.
// Process jobs serially. The result is committed only after preferences are saved.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
const pattern=/^((?:[a-f0-9]{32}-)?[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\.(pawcursor|result)\.json$/i
function readJob(file){
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK)
  try{
    const st=fs.fstatSync(fd)
    if(!st.isFile()||st.size>8192)throw Error('Expected a JSON file up to 8192 bytes')
    const data=Buffer.alloc(8193),n=fs.readSync(fd,data)
    if(n!==st.size)throw Error('File changed during import')
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,n)))
  }finally{fs.closeSync(fd)}
}
function watch(profile,accept){
  const dir=path.join(profile,'PetInbox')
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  if(!fs.lstatSync(dir).isDirectory())throw Error('Expected PetInbox directory')
  const warn=e=>console.warn('PetInbox',e.code||'unavailable')
  function processJob(job){
    const file=path.join(dir,job+'.pawcursor.json')
    const result=path.join(dir,job+'.result.json')
    if(!fs.existsSync(result)){
      let reply
      try{
        const skin=accept(readJob(file))
        reply={ok:true,skin}
      }catch(e){
        reply={ok:false,error:e instanceof SyntaxError?'Expected valid JSON':e.code?'Unable to read or save pet':e.message.slice(0,180)}
      }
      const tmp=path.join(dir,randomUUID()+'.tmp')
      fs.writeFileSync(tmp,JSON.stringify(reply)+'\n',{flag:'wx',mode:0o600})
      fs.renameSync(tmp,result)
    }
    // The harness keeps the original file. This is the per-request copy only.
    fs.unlinkSync(file)
  }
  function scan(){
    try{
      const jobs=[]
      for(const name of fs.readdirSync(dir)){
        const m=name.match(pattern)
        if(!m)continue
        try{
          const st=fs.lstatSync(path.join(dir,name))
          if(!st.isFile())continue
          if(m[2]==='pawcursor')jobs.push({job:m[1],time:st.mtimeMs})
          else if(Date.now()-st.mtimeMs>86400000)fs.unlinkSync(path.join(dir,name))
        }catch(e){if(e.code!=='ENOENT')warn(e)}
      }
      for(const {job} of jobs.sort((a,b)=>a.time-b.time)){
        try{processJob(job)}catch(e){warn(e)}
      }
    }catch(e){warn(e)}
  }
  let timer
  const watcher=fs.watch(dir,{persistent:false},(_,name)=>{
    if(name&&!name.endsWith('.pawcursor.json'))return
    if(!timer)timer=setTimeout(()=>{timer=null;scan()},45)
  })
  watcher.on('error',warn)
  scan()
  return ()=>{clearTimeout(timer);watcher.close()}
}
module.exports={watch}
