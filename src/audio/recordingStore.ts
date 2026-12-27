import {excerpt,readRecordingWav,validateRecording,mixRecordings,SOURCE_RATE,type Recording} from './recordings';
import drums from './samples/drums.wav?url';
import bass from './samples/bass.wav?url';
import guitar from './samples/guitar.wav?url';
export const SAMPLE_BANK=[{id:'drums',label:'Batería · muestra generada',url:drums},{id:'bass',label:'Bajo · muestra generada',url:bass},{id:'guitar',label:'Guitarra · muestra generada',url:guitar}] as const;
export type SampleId=typeof SAMPLE_BANK[number]['id']|'mix'|'import';
const cache=new Map<string,Promise<Recording>>();
export function loadSample(id:Exclude<SampleId,'import'>):Promise<Recording>{
 const saved=cache.get(id);if(saved)return saved;
 const task=(async()=>{if(id==='mix')return mixRecordings(await Promise.all(SAMPLE_BANK.map(s=>loadSample(s.id))));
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
