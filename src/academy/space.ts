import type {Lesson,Option,Question} from './curriculum';
import type {RoomKind,SpaceScene,SpaceSettings} from '../audio/space';
const option=(id:string,label:string):Option=>({id,label,from:800,to:800,reference:800});
const nums=(n:number[],unit:string)=>n.map(x=>option(String(x),x+unit));
const lesson=(id:string,title:string,description:string,options:Option[],questions:number):Lesson=>({id,title,description,options,questions,world:'space',kind:'space'});
export const SPACE_LESSONS=[
 lesson('sp1','Reverb o delay','Distingue señal seca, reverberación difusa y repeticiones discretas.',[option('dry','Seca'),option('reverb','Reverb'),option('delay','Delay')],9),
 lesson('sp2','Tipo de reverb','Aprende los perfiles sintéticos Room, Hall y Plate.',[option('room','Room'),option('hall','Hall'),option('plate','Plate')],9),
 lesson('sp3','Decay','Distingue cuánto dura la cola de reverberación.',nums([.4,1.2,2.4],' s'),9),
 lesson('sp4','Pre-delay','Reconoce el intervalo entre señal directa y comienzo de la reverberación.',nums([0,40,100],' ms'),9),
 lesson('sp5','Reverb Wet/Dry','Estima la proporción de señal reverberada.',nums([15,35,65],' % wet'),9),
 lesson('sp6','Damping','Reconoce cuánto más rápido decaen los agudos en la cola.',[option('0.15','Bajo · cola brillante'),option('0.5','Medio'),option('0.85','Alto · cola oscura')],9),
 lesson('sp7','Tiempo de delay','Reconoce la separación temporal de los ecos.',nums([80,180,320],' ms'),9),
 lesson('sp8','Feedback de delay','Distingue cuánto persisten las repeticiones.',nums([0,35,60],' % feedback'),9),
 lesson('sp9','Delay Wet/Dry','Reconoce el nivel relativo del eco frente a la señal directa.',nums([15,35,65],' % wet'),9),
];
export type SpaceContext={seed:number;difficulty:0|1|2};
export function spaceQuestion(id:string,random:()=>number,difficulty:0|1|2=0):Question{
 return {frequency:800,correctId:id,space:{seed:Math.floor(random()*0x100000000)>>>0,difficulty}};
}
export function validSpaceQuestion(q:Question){return q.frequency===800&&q.eq===undefined&&q.feedback===undefined&&q.dynamics===undefined&&!!q.space&&Number.isInteger(q.space.seed)&&q.space.seed>=0&&q.space.seed<=0xffffffff&&[0,1,2].includes(q.space.difficulty);}
export function spaceExample(l:Lesson,q:Question):{scene:SpaceScene;hint:string}{
 if(l.kind!=='space'||!validSpaceQuestion(q)||!l.options.some(o=>o.id===q.correctId))throw Error('Ejercicio de espacio inválido');
 const {seed,difficulty:d}=q.space!,id=q.correctId;
 const base:SpaceSettings={kind:'reverb',room:'hall',decay:1.2,preDelayMs:20,mix:.5,damping:.4,delayMs:180,feedback:.35};
 let s={...base},hint='';
 switch(l.id){
 case 'sp1':s={...base,kind:id as SpaceSettings['kind'],mix:[.65,.5,.35][d],delayMs:320};hint='¿Escuchas cola difusa, ecos separados o solo señal directa?';break;
 case 'sp2':{const room=id as RoomKind;s={...base,room,decay:room==='room'?.55:room==='hall'?2.4:1.6,preDelayMs:room==='room'?7:room==='hall'?25:0,damping:room==='plate'?.15:.45};hint='Compara densidad, reflexiones tempranas y longitud de la cola.';break;}
 case 'sp3':s={...base,decay:Number(id),mix:[.65,.55,.45][d]};hint='Hall · pre-delay 20 ms. Escucha la desaparición de la cola.';break;
 case 'sp4':s={...base,preDelayMs:Number(id),decay:1.2,mix:[.65,.55,.45][d]};hint='Hall · decay 1,2 s. Escucha cuándo aparece la energía reverberada.';break;
 case 'sp5':s={...base,decay:1.6,mix:Number(id)/100};hint='Hall · decay 1,6 s. Estima la mezcla wet/dry.';break;
 case 'sp6':s={...base,decay:2.4,mix:.65,damping:Number(id)};hint='Hall · decay nominal de graves 2,4 s. Escucha los agudos de la cola.';break;
 case 'sp7':s={...base,kind:'delay',delayMs:Number(id),feedback:.35,mix:[.65,.55,.45][d]};hint='Feedback 35 %. Estima la separación de los ecos.';break;
 case 'sp8':s={...base,kind:'delay',delayMs:180,feedback:Number(id)/100,mix:.55};hint='Delay 180 ms. Escucha la persistencia de las repeticiones.';break;
 case 'sp9':s={...base,kind:'delay',delayMs:180,feedback:.35,mix:Number(id)/100};hint='Delay 180 ms · feedback 35 %. Estima la mezcla wet/dry.';break;
 default:throw Error('Lección de espacio desconocida');
 }
 return {scene:{seed,difficulty:d,settings:s},hint};
}
