import type {Lesson,Option,Question} from './curriculum';
import type {StereoMode,StereoScene} from '../audio/stereo';
const option=(id:string,label:string):Option=>({id,label,from:800,to:800,reference:800});
const lesson=(id:string,title:string,description:string,options:Option[]):Lesson=>({id,title,description,options,questions:9,world:'stereo',kind:'stereo'});
export const STEREO_LESSONS=[
 lesson('st1','Panorama','Localiza la señal en el campo estéreo.',[option('left','Izquierda'),option('center','Centro'),option('right','Derecha')]),
 lesson('st2','Ancho estéreo','Distingue la cantidad de información lateral.',[option('narrow','Estrecho'),option('medium','Medio'),option('wide','Amplio')]),
 lesson('st3','Polaridad relativa','Reconoce la inversión de un canal respecto al otro.',[option('normal','Normal'),option('inverted','Invertida')]),
 lesson('st4','Filtro de peine','Escucha la suma de una señal con una copia retardada.',[option('none','Sin retardo'),option('1','1 ms'),option('3','3 ms')]),
 lesson('st5','Compatibilidad mono','Compara la mezcla estéreo con su suma mono L+R / 2.',[option('compatible','Pérdida mínima'),option('partial','Pérdida parcial'),option('severe','Pérdida fuerte')]),
 lesson('st6','Tipo de distorsión','Distingue señal limpia, saturación suave y recorte duro.',[option('clean','Limpia'),option('soft','Saturación suave'),option('hard','Recorte duro')]),
 lesson('st7','Intensidad de saturación','Reconoce cuánto se modifica la forma de onda.',[option('low','Baja'),option('medium','Media'),option('high','Alta')]),
];
export type StereoContext={seed:number;difficulty:0|1|2};
export function stereoQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{return {frequency:800,correctId:id,stereo:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};}
export function validStereoQuestion(q:Question){return q.frequency===800&&q.eq===undefined&&q.feedback===undefined&&q.dynamics===undefined&&q.space===undefined&&!!q.stereo&&Number.isInteger(q.stereo.seed)&&q.stereo.seed>=0&&q.stereo.seed<=0xffffffff&&[0,1,2].includes(q.stereo.difficulty);}
const modes:StereoMode[]=['pan','width','polarity','comb','mono','distortion','drive'];
export function stereoExample(l:Lesson,q:Question):{scene:StereoScene;hint:string}{
 const idx=STEREO_LESSONS.findIndex(x=>x.id===l.id);
 if(idx<0||l.kind!=='stereo'||!validStereoQuestion(q)||!l.options.some(o=>o.id===q.correctId))throw Error('Ejercicio estéreo inválido');
 return {scene:{...q.stereo!,mode:modes[idx],value:q.correctId},hint:l.description};
}
