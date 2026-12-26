/** Deterministic signal generation. No network, no microphone, no music. */
export const PEAK_LIMIT = 0.2;
export const TARGET_RMS = 0.035;
export const DEFAULT_SEED = 0x51a7;
export const FREQUENCIES = [63, 125, 250, 500, 630, 800, 1000, 1250, 2000, 4000, 8000] as const;
export type Signal = 'tone' | 'white' | 'pink';
export type SourceSpec = { kind: Signal; frequency: number; seconds?: number; seed?: number };
export type FilterKind = 'bell'|'highpass'|'lowpass'|'lowshelf'|'highshelf';
export type EQ = { frequency: number; gainDb: number; q: number; kind?:FilterKind };
export type Metrics = { rms: number; peak: number };
export type Pair = { a: Float32Array<ArrayBuffer>; b: Float32Array<ArrayBuffer>; aMetrics: Metrics; bMetrics: Metrics };
function between(value:number,min:number,max:number,label:string) {
  if (!Number.isFinite(value) || value<min || value>max) throw new RangeError(label);
}
export function metrics(data: Float32Array): Metrics {
  let sum=0,peak=0;
  if (!data.length) throw new RangeError('Señal vacía');
  for (const x of data) {
    if(!Number.isFinite(x)) throw new RangeError('Señal inválida');
    sum+=x*x; peak=Math.max(peak, Math.abs(x));
  }
  return {rms:Math.sqrt(sum/data.length),peak};
}
function random(seed:number) {
  let state=seed>>>0 || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0)/4294967296 * 2 - 1;
  };
}
export function rawSignal(rate:number,spec:SourceSpec): Float32Array<ArrayBuffer> {
  between(rate, 8000, 192000,'Frecuencia de muestreo');
  between(spec.seconds??1.5, .25, 4, 'Duración');
  between(spec.frequency,20,Math.min(20000,rate*.45),'Frecuencia');
  if (!['tone','white','pink'].includes(spec.kind)) throw new RangeError('Tipo de señal');
  between(spec.seed??DEFAULT_SEED,0,0xffffffff,'Semilla');
  const out=new Float32Array(Math.round(rate*(spec.seconds??1.5)));
  const rng=random(spec.seed??DEFAULT_SEED);
  // Voss-McCartney: octave-spaced random-value updates plus white component.
  const rows=new Float64Array(16);
  for(let i=0;i<rows.length;i++) rows[i]=rng();
  for(let i=0;i<out.length;i++){
    if(spec.kind==='tone') {out[i]=Math.sin(2*Math.PI*spec.frequency*i/rate);continue;}
    if(spec.kind==='white'){out[i]=rng();continue;}
    let n=(i+1)>>>0, row=0;
    while((n&1)===0 && row<rows.length-1){n>>>=1;row++;}
    rows[row]=rng();
    let sum=rng(); for(const v of rows) sum+=v;
    out[i]=sum/(rows.length+1);
  }
  // Remove DC from noise; not required for tones (preserves exact phase).
  if(spec.kind!=='tone'){
    let mean=0;for(const x of out)mean+=x;mean/=out.length;
    for(let i=0;i<out.length;i++)out[i]-=mean;
  }
  return out;
}
/** RBJ peaking EQ. Coefficients normalized by a0. */
export function peaking(rate:number, eq:EQ) {
  between(rate,8000,192000,'Muestreo');
  between(eq.frequency,20,Math.min(20000,rate*.45),'Frecuencia EQ');
  between(eq.gainDb,-12,12,'Ganancia EQ'); between(eq.q,.25,12,'Q');
  const A=Math.pow(10,eq.gainDb/40), w=2*Math.PI*eq.frequency/rate;
  const alpha=Math.sin(w)/(2*eq.q), c=-2*Math.cos(w), a0=1+alpha/A;
  return {b0:(1+alpha*A)/a0,b1:c/a0,b2:(1-alpha*A)/a0,a1:c/a0,a2:(1-alpha/A)/a0};
}
/** RBJ biquads; shelves use fixed slope S=1, pass filters use Q as damping. */
export function coefficients(rate:number,eq:EQ){
  const bell=peaking(rate,eq); // shared input bounds
  const kind=eq.kind??'bell';
  if(kind==='bell')return bell;
  const w=2*Math.PI*eq.frequency/rate,c=Math.cos(w),sn=Math.sin(w),alpha=sn/(2*eq.q);
  let b0:number,b1:number,b2:number,a0:number,a1:number,a2:number;
  if(kind==='highpass'||kind==='lowpass'){
    if(eq.gainDb!==0)throw new RangeError('Ganancia de filtro de paso');
    const high=kind==='highpass';b0=(1+(high?c:-c))/2;b1=(high?-2:2)*b0;b2=b0;
    a0=1+alpha;a1=-2*c;a2=1-alpha;
  }else if(kind==='lowshelf'||kind==='highshelf'){
    const A=10**(eq.gainDb/40), t=Math.sqrt(2*A)*sn,plus=A+1,minus=A-1;
    if(kind==='lowshelf'){
      b0=A*(plus-minus*c+t);b1=2*A*(minus-plus*c);b2=A*(plus-minus*c-t);
      a0=plus+minus*c+t;a1=-2*(minus+plus*c);a2=plus+minus*c-t;
    }else{
      b0=A*(plus+minus*c+t);b1=-2*A*(minus+plus*c);b2=A*(plus+minus*c-t);
      a0=plus-minus*c+t;a1=2*(minus-plus*c);a2=plus-minus*c-t;
    }
  }else throw new RangeError('Tipo de filtro');
  return {b0:b0/a0,b1:b1/a0,b2:b2/a0,a1:a1/a0,a2:a2/a0};
}
export function applyEQ(input:Float32Array,rate:number,eq:EQ):Float32Array<ArrayBuffer> {
  const {b0,b1,b2,a1,a2}=coefficients(rate,eq);
  const out=new Float32Array(input.length);
  let z1=0,z2=0;
  for(let i=0;i<input.length;i++){
    const x=input[i], y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;out[i]=y;
  }
  return out;
}
export function fade(data:Float32Array,rate:number){
  const n=Math.max(2,Math.min(Math.round(rate*.025),Math.floor(data.length/2)));
  for(let i=0;i<n;i++){const g=.5-.5*Math.cos(Math.PI*i/(n-1));data[i]*=g;data[data.length-1-i]*=g;}
}
/** Match digital RMS first; reduce both by a common gain to preserve the match and headroom. */
export function preparePair(rate:number,spec:SourceSpec,eq?:EQ,referenceEQ?:EQ):Pair {
  const raw=rawSignal(rate,spec),a=referenceEQ?applyEQ(raw,rate,referenceEQ):raw,b=eq?applyEQ(raw,rate,eq):raw.slice();
  fade(a,rate);fade(b,rate);
  const ma=metrics(a),mb=metrics(b);
  if(ma.rms<=1e-12||mb.rms<=1e-12)throw new RangeError('Señal silenciosa');
  const gainA=TARGET_RMS/ma.rms, gainB=TARGET_RMS/mb.rms;
  const common=Math.min(1, PEAK_LIMIT/Math.max(ma.peak*gainA,mb.peak*gainB));
  for(let i=0;i<a.length;i++){a[i]*=gainA*common;b[i]*=gainB*common;}
  return {a,b,aMetrics:metrics(a),bMetrics:metrics(b)};
}
export const dbfs=(v:number)=>v>0?20*Math.log10(v):-Infinity;
