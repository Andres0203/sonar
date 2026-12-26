import {applyEQ,fade,metrics,PEAK_LIMIT,rawSignal,TARGET_RMS,type Metrics} from './dsp';
export type StereoMode='pan'|'width'|'polarity'|'comb'|'mono'|'distortion'|'drive';
export type StereoScene={seed:number;difficulty:0|1|2;mode:StereoMode;value:string};
export type StereoBuffer=[Float32Array<ArrayBuffer>,Float32Array<ArrayBuffer>];
export type StereoPair={a:StereoBuffer;b:StereoBuffer;aMetrics:Metrics;bMetrics:Metrics;correlation:number;monoLossDb:number};
export const STEREO_VALUES:Record<StereoMode,readonly string[]>={pan:['left','center','right'],width:['narrow','medium','wide'],polarity:['normal','inverted'],comb:['none','1','3'],mono:['compatible','partial','severe'],distortion:['clean','soft','hard'],drive:['low','medium','high']};
export const STEREO_SECONDS=2;
export function stereoMetrics([l,r]:StereoBuffer):Metrics{
 if(l.length!==r.length)throw RangeError('Canales incompatibles');
 const a=metrics(l),b=metrics(r);return {rms:Math.sqrt((a.rms*a.rms+b.rms*b.rms)/2),peak:Math.max(a.peak,b.peak)};
}
export function stereoCorrelation([l,r]:StereoBuffer){let lr=0,ll=0,rr=0;for(let i=0;i<l.length;i++){lr+=l[i]*r[i];ll+=l[i]*l[i];rr+=r[i]*r[i];}return ll&&rr?Math.max(-1,Math.min(1,lr/Math.sqrt(ll*rr))):0;}
export function foldMono([l,r]:StereoBuffer):StereoBuffer{
 const m=l.map((x,i)=>(x+r[i])*.5);return [m,m.slice()];
}
export function panSignal(x:Float32Array,pan:number):StereoBuffer{
 if(!Number.isFinite(pan)||Math.abs(pan)>1)throw RangeError('Panorama inválido');
 const angle=(pan+1)*Math.PI/4;return [Float32Array.from(x,v=>v*Math.cos(angle)),Float32Array.from(x,v=>v*Math.sin(angle))];
}
function dual(x:Float32Array):StereoBuffer{return [Float32Array.from(x),Float32Array.from(x)];}
export function midSide(mid:Float32Array,side:Float32Array,width:number):StereoBuffer{
 if(mid.length!==side.length||!Number.isFinite(width)||width<0||width>4)throw RangeError('M/S inválido');
 return [mid.map((x,i)=>x+width*side[i]),mid.map((x,i)=>x-width*side[i])] as StereoBuffer;
}
export function sumDelayed(x:Float32Array,rate:number,ms:number):Float32Array<ArrayBuffer>{
 if(!Number.isFinite(ms)||ms<0||ms>20)throw RangeError('Retardo inválido');
 const delay=Math.round(rate*ms/1000);
 return Float32Array.from(x,(v,i)=>(v+(i>=delay?x[i-delay]:0))*.5);
}
export function shape(x:number,kind:'clean'|'soft'|'hard',drive:number){
 const v=x*drive;return kind==='clean'?x:kind==='soft'?Math.tanh(v):Math.max(-1,Math.min(1,v));
}
// 4x oversampled non-musical test signal. Windowed sinc lowpass before decimation.
export function distortionSignal(rate:number,seed:number,kind:'clean'|'soft'|'hard',drive:number):Float32Array<ArrayBuffer>{
 const n=Math.round(rate*STEREO_SECONDS),os=4,highRate=rate*os,f=330+(seed%91),length=n*os;
 const x=new Float32Array(length);
 for(let i=0;i<length;i++){const t=i/highRate;const v=(.65+.35*Math.sin(2*Math.PI*2.3*t))*Math.sin(2*Math.PI*f*t);x[i]=shape(v,kind,drive);}
 const half=48,cut=.105,kernel=Array.from({length:2*half+1},(_,i)=>{const k=i-half;return (k===0?2*cut:Math.sin(2*Math.PI*cut*k)/(Math.PI*k))*(.5+.5*Math.cos(Math.PI*k/half));});
 const total=kernel.reduce((a,b)=>a+b,0),out=new Float32Array(n);
 for(let i=0;i<n;i++){let y=0;for(let j=-half;j<=half;j++){const k=i*os+j;if(k>=0&&k<length)y+=x[k]*kernel[j+half];}out[i]=y/total;}
 return out;
}
function noise(rate:number,seed:number,d:number){const x=applyEQ(rawSignal(rate,{kind:'pink',frequency:800,seconds:STEREO_SECONDS,seed}),rate,{kind:'highpass',frequency:[120,160,220][d],gainDb:0,q:.707});const rms=metrics(x).rms;return x.map(v=>v/rms);}
function scale(s:StereoBuffer,g:number){for(const ch of s)for(let i=0;i<ch.length;i++)ch[i]*=g;}
export function prepareStereo(rate:number,scene:StereoScene):StereoPair{
 const {mode,value,seed,difficulty:d}=scene;
 if(!Number.isInteger(rate)||rate<8000||rate>192000||!Number.isInteger(seed)||seed<0||seed>0xffffffff||![0,1,2].includes(d)||!Object.hasOwn(STEREO_VALUES,mode)||!STEREO_VALUES[mode].includes(value))throw RangeError('Escena estéreo inválida');
 const x=noise(rate,seed,d),side=noise(rate,(seed^0x9e3779b9)>>>0,d);
 let a=dual(x),b=dual(x);
 if(mode==='pan')b=panSignal(x,value==='center'?0:(value==='left'?-1:1)*[.85,.65,.4][d]);
 if(mode==='width')b=midSide(x,side,value==='narrow'?[.15,.25,.35][d]:value==='medium'?.65:[1.5,1.25,1.05][d]);
 if(mode==='polarity')b=[x.slice(),x.map(v=>v*(value==='inverted'?-1:1))];
 if(mode==='comb')b=dual(sumDelayed(x,rate,value==='none'?0:Number(value)));
 if(mode==='mono'){a=midSide(x,side,value==='compatible'?.1:value==='partial'?1:3);b=foldMono(a);}
 if(mode==='distortion'||mode==='drive'){
  const kind=mode==='drive'?'soft':value as 'clean'|'soft'|'hard';
  const drive=mode==='drive'?(value==='low'?.75:value==='medium'?2:5):[3,2.5,2][d];
  a=dual(distortionSignal(rate,seed,'clean',1));b=dual(distortionSignal(rate,seed,kind,drive));
 }
 for(const ch of [...a,...b])fade(ch,rate);
 const ma=stereoMetrics(a),mb=stereoMetrics(b);
 const ga=TARGET_RMS/ma.rms,gb=mode==='mono'?ga:TARGET_RMS/mb.rms;
 const common=Math.min(1,PEAK_LIMIT/Math.max(ma.peak*ga,mb.peak*gb));
 scale(a,ga*common);scale(b,gb*common);
 const measured=mode==='mono'?a:b,loss=stereoMetrics(foldMono(measured)).rms/stereoMetrics(measured).rms;
 return {a,b,aMetrics:stereoMetrics(a),bMetrics:stereoMetrics(b),correlation:stereoCorrelation(measured),monoLossDb:loss>0?20*Math.log10(loss):-Infinity};
}
