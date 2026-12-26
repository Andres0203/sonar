import {createProgressValidator,type Progress} from './progress';
type Reply={id:number;checked?:Progress;error?:string};
let worker:Worker|undefined,sequence=0;
const pending=new Map<number,{resolve:(value:Progress)=>void;reject:(error:Error)=>void}>();
const fallback=createProgressValidator();
function fail(message:string){
 worker?.terminate();worker=undefined;
 for(const call of pending.values())call.reject(new Error(message));
 pending.clear();
}
/** Validate snapshots in a worker so expensive FOH history replay cannot freeze the UI. */
export async function validateAsync(value:unknown):Promise<Progress>{
 if(typeof Worker==='undefined')return fallback(value);
 if(!worker){
  worker=new Worker(new URL('./validation.worker.ts',import.meta.url),{type:'module'});
  worker.onmessage=(event:MessageEvent<Reply>)=>{
   const {id,checked,error}=event.data,call=pending.get(id);if(!call)return;
   pending.delete(id);
   if(checked)call.resolve(checked);else call.reject(new Error(error??'Progreso inválido.'));
  };
  worker.onerror=()=>fail('No se pudo validar el historial. Reintenta sin borrar tus datos.');
  worker.onmessageerror=()=>fail('No se pudo recibir el historial validado.');
 }
 return new Promise((resolve,reject)=>{
  const id=++sequence;pending.set(id,{resolve,reject});
  try{worker!.postMessage({id,value});}catch(error){pending.delete(id);reject(error);}
 });
}
