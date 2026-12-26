import {rawSignal,fade,metrics,PEAK_LIMIT,TARGET_RMS,type Pair} from './dsp';
export const SPACE_SECONDS=3.8;
export type SpaceKind='dry'|'reverb'|'delay';
export type RoomKind='room'|'hall'|'plate';
export type SpaceSettings={kind:SpaceKind;room:RoomKind;decay:number;preDelayMs:number;mix:number;damping:number;delayMs:number;feedback:number};
export type SpaceScene={seed:number;difficulty:0|1|2;settings:SpaceSettings};
const LN60=Math.log(1000);
const within=(n:number,min:number,max:number)=>Number.isFinite(n)&&n>=min&&n<=max;
export function validSpace(s:SpaceSettings){
 return !!s&&['dry','reverb','delay'].includes(s.kind)&&['room','hall','plate'].includes(s.room)&&within(s.decay,.25,2.6)&&within(s.preDelayMs,0,120)&&within(s.mix,0,1)&&within(s.damping,0,1)&&within(s.delayMs,60,320)&&within(s.feedback,0,.6);
}
function rateCheck(rate:number){if(!Number.isInteger(rate)||!within(rate,8000,192000))throw Error('Muestreo inválido');}
/** Radix-2 FFT; linear convolution with zero padding, not circular convolution. */
function fft(re:Float64Array,im:Float64Array,inverse=false){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let len=2;len<=n;len*=2){
  const angle=(inverse?2:-2)*Math.PI/len,wr=Math.cos(angle),wi=Math.sin(angle);
  for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){
   const a=i+j,b=a+len/2,br=re[b]*cr-im[b]*ci,bi=re[b]*ci+im[b]*cr,ar=re[a],ai=im[a];
   re[a]=ar+br;im[a]=ai+bi;re[b]=ar-br;im[b]=ai-bi;
   const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr;
  }}
 }
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}
export function convolve(input:Float32Array,ir:Float32Array):Float32Array<ArrayBuffer>{
 if(!input.length||!ir.length||input.length+ir.length-1>2**21)throw Error('Convolución fuera de límites');
 const length=input.length+ir.length-1;let n=1;while(n<length)n*=2;
 const ar=new Float64Array(n),ai=new Float64Array(n),br=new Float64Array(n),bi=new Float64Array(n);
 ar.set(input);br.set(ir);fft(ar,ai);fft(br,bi);
 for(let i=0;i<n;i++){const r=ar[i]*br[i]-ai[i]*bi[i];ai[i]=ar[i]*bi[i]+ai[i]*br[i];ar[i]=r;}
 fft(ar,ai,true);return Float32Array.from(ar.subarray(0,length));
}
const PROFILES={
 room:{taps:[0,7,13,23,34],gains:[.42,-.26,.18,.12,-.09],ramp:.004,tail:.65},
 hall:{taps:[0,19,32,53,78],gains:[.22,-.16,.12,.10,-.08],ramp:.027,tail:1},
 plate:{taps:[0,3,5,9,12],gains:[.09,-.08,.06,-.055,.04],ramp:.002,tail:1.1},
} as const;
/** Artificial mono impulse response: sparse early reflections and diffuse decaying noise.
 * The low-band envelope has nominal 60 dB decay; damping shortens the high-band envelope. */
export function reverbImpulse(rate:number,settings:SpaceSettings,seed:number):Float32Array<ArrayBuffer>{
 rateCheck(rate);if(!validSpace(settings)||!Number.isInteger(seed)||!within(seed,0,0xffffffff))throw Error('Reverb inválida');
 const p=PROFILES[settings.room],pre=Math.round(rate*settings.preDelayMs/1000);
 const n=Math.round(rate*(settings.decay+.12)),ir=new Float32Array(pre+n);
 const noise=rawSignal(rate,{kind:'white',frequency:800,seconds:n/rate,seed});
 // Three-pole spectral separation reduces high-band leakage from the slowly decaying low tail.
 const pole=Math.exp(-2*Math.PI*1800/rate),lowBand=new Float32Array(n),highBand=new Float32Array(n);
 let l1=0,l2=0,l3=0,h1=0,h2=0,h3=0;
 for(let i=0;i<n;i++){
  const x=noise[i];l1=pole*l1+(1-pole)*x;l2=pole*l2+(1-pole)*l1;l3=pole*l3+(1-pole)*l2;
  h1=pole*h1+(1-pole)*x;const v1=x-h1;h2=pole*h2+(1-pole)*v1;const v2=v1-h2;h3=pole*h3+(1-pole)*v2;
  lowBand[i]=l3;highBand[i]=v2-h3;
 }
 const lowSd=metrics(lowBand).rms,highSd=metrics(highBand).rms;
 const highDecay=settings.decay*(1-.75*settings.damping);
 const amp=p.tail*Math.sqrt(2*LN60/(rate*settings.decay));
 for(let i=0;i<n;i++){
  const t=i/rate,ramp=Math.min(1,t/p.ramp),end=Math.min(1,(n-i-1)/(rate*.025));
  ir[pre+i]=amp*ramp*end*(lowBand[i]/lowSd*Math.exp(-LN60*t/settings.decay)+highBand[i]/highSd*Math.exp(-LN60*t/highDecay));
 }
 for(let i=0;i<p.taps.length;i++)ir[pre+Math.round(rate*p.taps[i]/1000)]+=p.gains[i];
 const norm=metrics(ir).rms*Math.sqrt(ir.length);
 for(let i=0;i<ir.length;i++)ir[i]/=norm;
 return ir;
}
/** Finite echo taps (no recursion): first echo + at most seven feedback repetitions. */
export function delayImpulse(rate:number,s:SpaceSettings){
 rateCheck(rate);if(!validSpace(s))throw Error('Delay inválido');
 const step=Math.round(rate*s.delayMs/1000),ir=new Float32Array(8*step+1);
 for(let k=1;k<=8;k++)ir[k*step]=s.feedback**(k-1);
 return ir;
}
export function spaceSource(rate:number,scene:SpaceScene){
 rateCheck(rate);if(!Number.isInteger(scene.seed)||!within(scene.seed,0,0xffffffff)||![0,1,2].includes(scene.difficulty))throw Error('Fuente inválida');
 const n=Math.round(rate*.75),out=new Float32Array(n);
 const noise=rawSignal(rate,{kind:scene.difficulty===2&&scene.seed&4?'pink':'white',frequency:800,seconds:.75,seed:scene.seed});
 const shift=(scene.seed%7)*.003,starts=[.04,.25,.49].map(t=>t+shift),lengths=[.045,.065,.09];
 for(let i=0;i<n;i++){
  const t=i/rate;let envelope=0;
  for(let k=0;k<starts.length;k++){const dt=t-starts[k];if(dt>=0&&dt<lengths[k]){const attack=Math.min(1,dt/.003),release=Math.min(1,(lengths[k]-dt)/.012);envelope+=attack*release*Math.exp(-dt/.025);}}
  const tone=.32*Math.sin(2*Math.PI*(scene.difficulty===0?380:scene.seed%2?220:510)*t);
  out[i]=envelope*(noise[i]+tone);
 }
 return out;
}
export type SpacePair=Pair&{wetScale:number;mix:number;nominalDecay:number;highDecay:number;preDelayMs:number;delayMs:number;feedback:number};
/** Normalize full wet path energy to dry before linear mix, then equalize full-buffer RMS and apply shared ceiling. */
export function prepareSpace(rate:number,scene:SpaceScene):SpacePair{
 const s=scene.settings;if(!validSpace(s))throw Error('Espacio inválido');
 const source=spaceSource(rate,scene),length=Math.round(rate*SPACE_SECONDS);
 const a=new Float32Array(length);a.set(source);
 let b=a.slice(),wetScale=0;
 if(s.kind!=='dry'&&s.mix>0){
  const wet=new Float32Array(length);
  if(s.kind==='reverb'){
   const convolved=convolve(source,reverbImpulse(rate,s,(scene.seed^0x5a17)>>>0));
   if(convolved.length>length)throw Error('Cola fuera de límites');
   wet.set(convolved);
  }else{
   const step=Math.round(rate*s.delayMs/1000);
   for(let k=1;k<=8;k++)for(let i=0;i<source.length&&i+k*step<length;i++)wet[i+k*step]+=s.feedback**(k-1)*source[i];
  }
  wetScale=metrics(a).rms/metrics(wet).rms;
  if(!Number.isFinite(wetScale))throw Error('Señal wet inválida');
  for(let i=0;i<length;i++)b[i]=(1-s.mix)*a[i]+s.mix*wetScale*wet[i];
 }
 fade(a,rate);fade(b,rate);
 const ma=metrics(a),mb=metrics(b);
 if(ma.rms<=1e-12||mb.rms<=1e-12)throw Error('Señal silenciosa');
 const ga=TARGET_RMS/ma.rms,gb=TARGET_RMS/mb.rms,common=Math.min(1,PEAK_LIMIT/Math.max(ma.peak*ga,mb.peak*gb));
 for(let i=0;i<length;i++){a[i]*=ga*common;b[i]*=gb*common;}
 return {a,b,aMetrics:metrics(a),bMetrics:metrics(b),wetScale,mix:s.mix,nominalDecay:s.decay,highDecay:s.decay*(1-.75*s.damping),preDelayMs:s.preDelayMs,delayMs:s.delayMs,feedback:s.feedback};
}
