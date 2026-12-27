import {MIX_MAX_SECONDS,validateTracks} from "./multitrack";
import {excerpt,readRecordingWav,validateRecording,mixRecordings,SOURCE_RATE,type Recording} from './recordings';
import drums from './samples/drums.wav?url';
import bass from './samples/bass.wav?url';
import guitar from './samples/guitar.wav?url';
import electric from './samples/electric.wav?url';
import piano from './samples/piano.wav?url';
import voiceM from './samples/voice-m.wav?url';
import voiceF from './samples/voice-f.wav?url';
export const SAMPLE_BANK=[{id:'drums',label:'Batería · muestra generada',url:drums},{id:'bass',label:'Bajo · muestra generada',url:bass},{id:'guitar',label:'Guitarra · muestra generada',url:guitar},{id:'piano',label:'Piano acústico · muestra generada',url:piano},{id:'electric',label:'Guitarra eléctrica DI · muestra generada',url:electric},{id:'voice-m',label:'Voz masculina EN · muestra generada',url:voiceM},{id:'voice-f',label:'Voz femenina EN · muestra generada',url:voiceF}] as const;
export type SampleId=typeof SAMPLE_BANK[number]['id']|'mix'|'import';
const cache=new Map<string,Promise<Recording>>();
export function loadSample(id:Exclude<SampleId,'import'>):Promise<Recording>{
 const saved=cache.get(id);if(saved)return saved;
 const task=(async()=>{if(id==='mix')return mixRecordings(await Promise.all((['drums','bass','guitar','piano'] as const).map(id=>loadSample(id))));
  const s=SAMPLE_BANK.find(x=>x.id===id);if(!s)throw Error('Fuente no disponible.');const response=await fetch(s.url);if(!response.ok)throw Error('No se pudo cargar la muestra.');return readRecordingWav(await response.arrayBuffer(),s.label);
 })();cache.set(id,task);task.catch(()=>cache.delete(id));return task;
}
function db():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open('sonar-recordings',1);req.onupgradeneeded=()=>req.result.createObjectStore('sources');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Cierra otras ventanas para abrir tus grabaciones.'))})}
export async function readImported():Promise<Recording|null>{const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('sources','readonly'),r=tx.objectStore('sources').get('own');r.onsuccess=()=>{try{resolve(r.result?validateRecording(r.result):null)}catch(e){reject(e)}};r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
export async function saveImported(r:Recording|null){if(r)validateRecording(r);const d=await db();try{await new Promise<void>((resolve,reject)=>{const tx=d.transaction('sources','readwrite'),os=tx.objectStore('sources');if(r)os.put(r,'own');else os.delete('own');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
export async function importRecording(file:File):Promise<Recording>{
 if(!file.size||file.size>15_000_000)throw Error('El archivo debe pesar menos de 15 MB.');
 const Ctor=globalThis.OfflineAudioContext??(globalThis as typeof globalThis&{webkitOfflineAudioContext?:typeof OfflineAudioContext}).webkitOfflineAudioContext;if(!Ctor)throw Error('Decodificación de audio no disponible.');
 // User-selected file stays local. OfflineAudioContext cannot emit output.
 const ctx=new Ctor(1,1,SOURCE_RATE);const audio=await ctx.decodeAudioData(await file.arrayBuffer());
 if(audio.duration<.25||audio.duration>120||audio.numberOfChannels<1||audio.numberOfChannels>2)throw Error('Usa un archivo mono/estéreo de 0,25 a 120 s.');
 const data=new Float32Array(audio.length);for(let c=0;c<audio.numberOfChannels;c++){const ch=audio.getChannelData(c);for(let i=0;i<ch.length;i++)data[i]+=ch[i]/audio.numberOfChannels}
 return excerpt(data,audio.sampleRate,file.name);
}

export async function importMixTracks(files:File[],offset=0):Promise<Recording[]>{
 if(files.length<3||files.length>4||!Number.isFinite(offset)||offset<0||offset>114||files.some(f=>!f.size||f.size>15_000_000)||files.reduce((s,f)=>s+f.size,0)>45_000_000)throw Error('Selecciona 3 a 4 pistas (15 MB por pista, máximo 45 MB).');
 const Ctor=globalThis.OfflineAudioContext??(globalThis as typeof globalThis&{webkitOfflineAudioContext?:typeof OfflineAudioContext}).webkitOfflineAudioContext;if(!Ctor)throw Error('Decodificación no disponible.');
 const tracks:Recording[]=[];
 for(const f of files){
  const ctx=new Ctor(1,1,SOURCE_RATE),a=await ctx.decodeAudioData(await f.arrayBuffer());
  if(a.duration>120||a.duration-offset<.25||a.numberOfChannels<1||a.numberOfChannels>2)throw Error('Pistas mono/estéreo hasta 120 s, con audio en el intervalo seleccionado.');
  const start=Math.round(offset*a.sampleRate),n=Math.min(Math.round(a.sampleRate*MIX_MAX_SECONDS),a.length-start),data=new Float32Array(n);
  for(let c=0;c<a.numberOfChannels;c++){const x=a.getChannelData(c);for(let j=0;j<n;j++)data[j]+=x[start+j]/a.numberOfChannels;}
  tracks.push({rate:a.sampleRate,data,label:f.name.slice(0,120)});
 }
 return validateTracks(tracks);
}
export async function readMixTracks():Promise<Recording[]|null>{const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('sources','readonly'),r=tx.objectStore('sources').get('mix-tracks');r.onsuccess=()=>{try{resolve(r.result?validateTracks(r.result):null)}catch(e){reject(e)}};r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
export async function saveMixTracks(tracks:Recording[]|null){if(tracks)validateTracks(tracks);const d=await db();try{await new Promise<void>((resolve,reject)=>{const tx=d.transaction('sources','readwrite'),os=tx.objectStore('sources');if(tracks)os.put(tracks,'mix-tracks');else os.delete('mix-tracks');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
