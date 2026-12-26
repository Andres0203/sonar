import {createProgressValidator} from './progress';
const validate=createProgressValidator();
self.addEventListener('message',(event:MessageEvent<{id:number;value:unknown}>)=>{
 const {id,value}=event.data;
 try{const checked=validate(value);self.postMessage({id,checked});}
 catch(e){self.postMessage({id,error:e instanceof Error?e.message:'Copia inválida.'});}
});
