import {applyEQ,fade,metrics,PEAK_LIMIT,TARGET_RMS,type Pair} from './dsp';
import {processDynamics} from './dynamics';
import {convolve,reverbImpulse,delayImpulse,type SpaceSettings} from './space';
export const SOURCE_RATE=32000, SOURCE_SECONDS=2.4;
export type Recording={rate:number;data:Float32Array<ArrayBuffer>;label:string};
export type RecordingMode='eq'|'dynamics'|'space'|'foh';
export const MODES={
 eq:[{id:'mud',label:'Turbidez · 250 Hz',hint:'Exceso de cuerpo; escucha cómo se nubla el detalle.'},{id:'box',label:'Caja · 500 Hz',hint:'Escucha el carácter cerrado o de caja.'},{id:'nasal',label:'Nasalidad · 800 Hz',hint:'Busca el cambio de carácter en los medios.'},{id:'harsh',label:'Dureza · 2,5 kHz',hint:'Identifica el aumento de agresividad o presencia.'},{id:'sibilance',label:'Brillo · 6,3 kHz',hint:'Busca el exceso de brillo y de las consonantes en una voz.'}],
 dynamics:[{id:'clean',label:'Sin compresión',hint:'Conserva los transitorios del original.'},{id:'compressed',label:'Compresión',hint:'Escucha la reducción del contraste de picos y cuerpo.'},{id:'heavy',label:'Compresión intensa',hint:'El ataque y la dinámica natural pierden relieve.'}],
 space:[{id:'dry',label:'Seco',hint:'No hay cola añadida.'},{id:'room',label:'Reverb de sala',hint:'Escucha las primeras reflexiones y la cola breve.'},{id:'hall',label:'Reverb larga',hint:'Escucha la cola tras detenerse el sonido.'},{id:'echo',label:'Delay',hint:'Se distinguen repeticiones discretas.'}],
 foh:[{id:'mud',label:'Exceso de graves medios',hint:'Un recorte ancho en 250 Hz puede recuperar claridad.'},{id:'compressed',label:'Compresión excesiva',hint:'Reduce ratio y revisa umbral para recuperar dinámica.'},{id:'echo',label:'Exceso de delay',hint:'Reduce el envío al efecto.'},{id:'combined',label:'EQ + delay',hint:'Primero identifica el exceso tonal y luego la repetición.'}],
} as const;
export type RecordingScene={mode:RecordingMode;id:string;difficulty:0|1|2;seed:number};
export function validateRecording(r:Recording,maxSeconds=SOURCE_SECONDS){
 if(!r||!Number.isInteger(r.rate)||r.rate<8000||r.rate>96000||!(r.data instanceof Float32Array)||r.data.length<r.rate*.25||r.data.length>r.rate*maxSeconds+1||typeof r.label!=='string'||!r.label||r.label.length>120)throw Error('Fuente de audio inválida.');
 const m=metrics(r.data);if(m.rms<1e-5||m.peak>1.01)throw Error('El fragmento está vacío, es demasiado silencioso o no es válido.');
 return r;
}
/** PCM16 mono WAV; chunk scanning avoids assuming a 44-byte header. */
export function readRecordingWav(bytes:ArrayBuffer,label:string):Recording{
 const v=new DataView(bytes);const tag=(i:number)=>String.fromCharCode(...new Uint8Array(bytes,i,4));
 if(v.byteLength<44||tag(0)!=='RIFF'||tag(8)!=='WAVE')throw Error('WAV inválido.');
 let rate=0,data:Float32Array<ArrayBuffer>|undefined;
 for(let i=12;i+8<=v.byteLength;){const size=v.getUint32(i+4,true),start=i+8;if(start+size>v.byteLength)throw Error('WAV truncado.');
  if(tag(i)==='fmt '){if(size<16||v.getUint16(start,true)!==1||v.getUint16(start+2,true)!==1||v.getUint16(start+14,true)!==16)throw Error('PCM mono requerido.');rate=v.getUint32(start+4,true);}
  if(tag(i)==='data'){if(size%2||size>96000*SOURCE_SECONDS*2+2)throw Error('Longitud WAV inválida.');data=new Float32Array(size/2);for(let j=0;j<data.length;j++)data[j]=v.getInt16(start+j*2,true)/32768;}
  i=start+size+(size%2);
 }
 if(!data)throw Error('WAV sin datos.');return validateRecording({rate,data,label});
}
/** Choose a bounded, highest-energy excerpt. The original file is never modified. */
export function excerpt(data:Float32Array,rate:number,label:string):Recording{
 if(!Number.isInteger(rate)||rate<8000||rate>96000||data.length<rate*.25||data.length>rate*120)throw Error('Usa un archivo de entre 0,25 y 120 segundos.');
 metrics(data);
 const n=Math.min(data.length,Math.round(rate*SOURCE_SECONDS)),step=Math.max(1,Math.round(rate*.2));
 let start=0,best=-1,sum=0;for(let i=0;i<n;i++)sum+=data[i]*data[i];best=sum;
 for(let i=1;i+n<=data.length;i++){sum+=data[i+n-1]**2-data[i-1]**2;if((i%step===0||i+n===data.length)&&sum>best){best=sum;start=i}}
 return validateRecording({rate,data:Float32Array.from(data.subarray(start,start+n)),label:label.slice(0,120)});
}
/** Windowed-sinc conversion prevents folding when the output rate is lower. */
export function resample(input:Recording,rate:number,maxSeconds=SOURCE_SECONDS):Float32Array<ArrayBuffer>{
 validateRecording(input,maxSeconds);if(!Number.isInteger(rate)||rate<8000||rate>192000)throw Error('Muestreo inválido.');
 if(rate===input.rate)return input.data.slice();
 const length=Math.round(input.data.length*rate/input.rate),out=new Float32Array(length),ratio=input.rate/rate,cut=Math.min(1,rate/input.rate)*.94,half=20;
 for(let i=0;i<length;i++){const t=i*ratio,base=Math.floor(t);let sum=0,norm=0;
  for(let k=base-half+1;k<=base+half;k++){const d=t-k;if(Math.abs(d)>=half)continue;const w=.5+.5*Math.cos(Math.PI*d/half),z=Math.PI*d*cut,h=cut*(Math.abs(z)<1e-9?1:Math.sin(z)/z)*w;norm+=h;if(k>=0&&k<input.data.length)sum+=h*input.data[k];}
  out[i]=sum/norm;
 }return out;
}
const FREQ:Record<string,number>={mud:250,box:500,nasal:800,harsh:2500,sibilance:6300};
export function prepareRecordingPair(rate:number,recording:Recording,scene:RecordingScene):Pair{
 if(!Object.hasOwn(MODES,scene.mode)||!(MODES[scene.mode] as readonly {id:string}[]).some(o=>o.id===scene.id)||![0,1,2].includes(scene.difficulty)||!Number.isInteger(scene.seed)||scene.seed<0||scene.seed>0xffffffff)throw Error('Escenario de práctica inválido.');
 const dry=resample(recording,rate),d=scene.difficulty,source=metrics(dry);
 if(source.rms<1e-5)throw Error('Fragmento silencioso.');
 // Calibrate the internal processor from the recording's own peak; output normalized later.
 for(let i=0;i<dry.length;i++)dry[i]*=.65/source.peak;
 let a=dry.slice(),b=dry.slice();const id=scene.id;
 if(FREQ[id]||id==='combined'){b=applyEQ(b,rate,{frequency:Math.min(FREQ[id]??250,rate*.4),gainDb:[12,9,6][d],q:[.7,1.4,2][d]});}
 if(id==='compressed'||id==='heavy'){
  const heavy=id==='heavy'||scene.mode==='foh';b=processDynamics(b,rate,{kind:'compressor',thresholdDb:heavy?-32:-22,ratio:heavy?[12,10,8][d]:[5,4,3][d],attackMs:heavy?1:12,releaseMs:heavy?170:90}).data;
 }
 if(['room','hall','echo','combined'].includes(id)){
  const echo=id==='echo'||id==='combined',s:SpaceSettings={kind:echo?'delay':'reverb',room:id==='hall'?'hall':'room',decay:id==='hall'?1.9:.55,preDelayMs:id==='hall'?35:8,mix:[.65,.45,.3][d],damping:.45,delayMs:echo?180:120,feedback:.38};
  const ir=echo?delayImpulse(rate,s):reverbImpulse(rate,s,scene.seed);const wet=convolve(b,ir),length=wet.length,orig=b;
  a=new Float32Array(length);a.set(dry);b=new Float32Array(length);const wetRms=metrics(wet).rms,scale=metrics(orig).rms*Math.sqrt(orig.length/length)/wetRms;
  if(!Number.isFinite(scale))throw Error('Efecto sin señal.');
  for(let i=0;i<length;i++)b[i]=(1-s.mix)*(orig[i]??0)+s.mix*scale*wet[i];
 }
 fade(a,rate);fade(b,rate);const ma=metrics(a),mb=metrics(b);
 if(ma.rms<1e-8||mb.rms<1e-8)throw Error('Procesamiento sin señal.');
 const ga=TARGET_RMS/ma.rms,gb=TARGET_RMS/mb.rms,common=Math.min(1,PEAK_LIMIT/Math.max(ma.peak*ga,mb.peak*gb));
 for(let i=0;i<a.length;i++){a[i]*=ga*common;b[i]*=gb*common}
 return {a,b,aMetrics:metrics(a),bMetrics:metrics(b)};
}
export function mixRecordings(inputs:readonly Recording[]):Recording{
 if(!inputs.length||inputs.length>4)throw Error('Mezcla inválida.');
 const data=new Float32Array(Math.round(SOURCE_RATE*SOURCE_SECONDS));for(const r of inputs){const x=resample(r,SOURCE_RATE),m=metrics(x);for(let i=0;i<Math.min(data.length,x.length);i++)data[i]+=x[i]/m.peak*.7/inputs.length;}
 return validateRecording({rate:SOURCE_RATE,data,label:'Mezcla de práctica generada'});
}
