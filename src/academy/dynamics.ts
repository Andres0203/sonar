import type {Lesson,Option,Question} from './curriculum';
import {type DynamicsScene,type DynamicsSettings} from '../audio/dynamics';
const option=(id:string,label:string):Option=>({id,label,from:800,to:800,reference:800});
const nums=(n:number[],unit:string)=>n.map(x=>option(String(x),x+unit));
const lesson=(id:string,title:string,description:string,options:Option[],questions:number):Lesson=>({id,title,description,options,questions,world:'dynamics',kind:'dynamics'});
export const DYNAMICS_LESSONS=[
 lesson('dy1','¿Hay compresión?','Reconoce la compresión aunque los niveles RMS estén igualados.',[option('bypass','Sin compresión'),option('compressor','Con compresión')],8),
 lesson('dy2','Threshold','Reconoce el umbral a partir de pasajes con diferentes amplitudes.',nums([-30,-20,-10],' dBFS'),9),
 lesson('dy3','Ratio','Distingue relaciones de compresión suaves, medias y fuertes.',nums([2,4,10],':1'),9),
 lesson('dy4','Attack','Escucha cuánto transitorio atraviesa el compresor.',nums([1,20,80],' ms'),9),
 lesson('dy5','Release','Escucha cómo se recupera la ganancia entre transitorios.',nums([30,120,400],' ms'),9),
 lesson('dy6','Gain Reduction','Estima la reducción de ganancia sostenida sobre una señal estable.',nums([3,6,9],' dB'),9),
 lesson('dy7','Compresor, limitador o expansor','Identifica el tipo de procesador de dinámica.',[option('bypass','Sin proceso'),option('compressor','Compresor'),option('limiter','Limitador'),option('expander','Expansor descendente')],12),
 lesson('dy8','Makeup Gain','Iguala el RMS de A y B con ganancia de compensación manual.',nums([3,6,9],' dB'),9),
];
export type DynamicsContext={seed:number;difficulty:0|1|2};
export function dynamicsQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{
 return {frequency:800,correctId:id,dynamics:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};
}
export function validDynamicsQuestion(q:Question){return q.frequency===800&&q.eq===undefined&&q.feedback===undefined&&!!q.dynamics&&Number.isInteger(q.dynamics.seed)&&q.dynamics.seed>=0&&q.dynamics.seed<=0xffffffff&&[0,1,2].includes(q.dynamics.difficulty);}
export function dynamicsExample(l:Lesson,q:Question):{scene:DynamicsScene;hint:string}{
 if(l.kind!=='dynamics'||!validDynamicsQuestion(q)||!l.options.some(o=>o.id===q.correctId))throw Error('Ejercicio de dinámica inválido');
 const {seed,difficulty:d}=q.dynamics!,id=q.correctId;
 const base:DynamicsSettings={kind:'compressor',thresholdDb:-22,ratio:4,attackMs:4,releaseMs:100};
 let settings={...base},source:DynamicsScene['source']='bursts',matchRms=true,hint='',targetRmsLossDb:number|undefined;
 switch(l.id){
 case 'dy1':settings={...base,kind:id==='bypass'?'bypass':'compressor',thresholdDb:[-28,-24,-20][d],ratio:[10,6,4][d]};hint='¿Se ha reducido la dinámica de la señal?';break;
 case 'dy2':settings.thresholdDb=Number(id);hint='Ratio 4:1 · ataque 4 ms · release 100 ms';break;
 case 'dy3':settings={...base,thresholdDb:-28,ratio:Number(id)};hint='Umbral −28 dBFS · ataque 4 ms · release 100 ms';break;
 case 'dy4':settings={...base,thresholdDb:-28,ratio:8,attackMs:Number(id),releaseMs:60};hint='Umbral −28 dBFS · ratio 8:1 · release 60 ms';break;
 case 'dy5':settings={...base,thresholdDb:-28,ratio:8,attackMs:2,releaseMs:Number(id)};hint='Umbral −28 dBFS · ratio 8:1 · ataque 2 ms';break;
 case 'dy6':source='sustain';matchRms=false;settings={...base,thresholdDb:20*Math.log10(.5)-Number(id)/.75,attackMs:4};hint='Compara el nivel sostenido. No se aplica makeup ni igualación automática.';break;
 case 'dy7':settings={...base,kind:id as DynamicsSettings['kind'],thresholdDb:id==='expander'?-26:id==='limiter'?-18:-27,ratio:id==='expander'?3:4,attackMs:id==='compressor'?25:2,releaseMs:100};hint='Escucha los transitorios y los pasajes suaves.';break;
 case 'dy8':matchRms=false;settings={...base,ratio:10,attackMs:2,releaseMs:80};targetRmsLossDb=Number(id);hint='Ajusta la compensación para igualar el nivel global. No se muestra ningún medidor antes de responder.';break;
 default:throw Error('Lección de dinámica desconocida');
 }
 return {scene:{seed,difficulty:d,source,settings,matchRms,targetRmsLossDb},hint};
}
