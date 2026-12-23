// Usage: node scripts/cut-hits.cjs <directory of authorised original files>
// Full videos use the published cut times. A matching .txt can specify a different start.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const {tracks}=loadTracks();
function loadTracks(){
  const window={};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'russian-hits.js'),'utf8'),{window});
  return window.RussianHits;
}
if(!process.argv[2])throw Error('Укажите папку с исходниками ru-hits-1.mp4, ru-hits-3.mp4 и т. д.');
const dir=fs.realpathSync(process.argv[2]),folder=path.join(root,'assets','private-hits');
const ff=process.env.FFMPEG_BINARY||'ffmpeg';
const names=fs.readdirSync(dir);
const sources=Object.entries(tracks).map(([id,t])=>{
  const choices=names.filter(name=>[id,t.id].includes(path.parse(name).name)&&/\.(mp4|mov|webm|mkv|m4v|mp3|wav|flac|m4a|ogg)$/i.test(name));
  if(!choices.length)return null;
  if(choices.length>1)throw Error('Два источника для '+id);
  const input=path.join(dir,choices[0]),override=path.join(dir,id+'.txt');
  const start=fs.existsSync(override)?Number(fs.readFileSync(override,'utf8').trim().replace(',','.')):t.at;
  if(!Number.isFinite(start)||start<0)throw Error('Неверное время '+id);
  return {input,start,id,video:/\.(mp4|mov|webm|mkv|m4v)$/i.test(input)};
}).filter(Boolean);
if(!sources.length)throw Error('Нет подходящих записей. Список имён в docs/russian-hits.md.');
fs.mkdirSync(folder,{recursive:true});
const manifestFile=path.join(folder,'index.json');
const manifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile,'utf8')):{};
const build=Date.now().toString(36);
for(const {input,start,id,video} of sources){
  const filename=id+'-'+build+(video?'.mp4':'.mp3'),output=path.join(folder,filename);
  const args=video?['-map','0:v:0','-vf',"scale='min(1280,iw)':-2:force_divisible_by=2,fps=25,format=yuv420p",'-c:v','libx264','-preset','fast','-crf','22','-c:a','aac','-movflags','+faststart']:['-vn','-c:a','libmp3lame'];
  cp.execFileSync(ff,['-nostdin','-v','error','-n','-ss',String(start),'-i',input,'-t','10',...args,'-map','0:a:0','-map_metadata','-1','-map_chapters','-1','-af','atrim=duration=10,loudnorm=I=-17:TP=-1.5:LRA=9,afade=in:d=0.05,afade=out:st=9.72:d=0.24','-ar','44100','-ac','2','-b:a','160k',output]);
  for(const stream of video?['0:a:0','0:v:0']:['0:a:0']){
    const progress=cp.execFileSync(ff,['-v','error','-xerror','-i',output,'-map',stream,'-progress','pipe:1','-f','null','-'],{encoding:'utf8'});
    if(!progress.split('\n').some(x=>x.startsWith('out_time_us=')&&Number(x.slice(12))>=9800000))throw Error('Слишком короткий фрагмент '+id);
  }
  manifest[id]=filename;
  console.log(id,start,start+10,filename);
}
fs.writeFileSync(manifestFile+'.tmp',JSON.stringify(manifest,null,2));
fs.renameSync(manifestFile+'.tmp',manifestFile);
