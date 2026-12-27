import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MODES,prepareRecordingPair,readRecordingWav,excerpt,resample,mixRecordings,type RecordingMode} from '../src/audio/recordings';
import {metrics,PEAK_LIMIT,TARGET_RMS} from '../src/audio/dsp';
const samples=['drums','bass','guitar'].map(id=>{const bytes=readFileSync(new URL('../src/audio/samples/'+id+'.wav',import.meta.url));return readRecordingWav(Uint8Array.from(bytes).buffer,id)});
for(const rate of [44100,48000]){
 test('1.1 real material: every mode and difficulty is deterministic, RMS matched, tapered and bounded '+rate,()=>{
  for(const recording of [samples[0],mixRecordings(samples)])for(const [mode,options] of Object.entries(MODES))for(const o of options)for(const difficulty of [0,1,2] as const){
   const scene={mode:mode as RecordingMode,id:o.id,difficulty,seed:42},p=prepareRecordingPair(rate,recording,scene);
   assert.equal(p.a.length,p.b.length);for(const x of [p.a,p.b]){const m=metrics(x);assert.ok(m.rms>0&&m.rms<=TARGET_RMS+1e-6&&m.peak<=PEAK_LIMIT+1e-6);assert.equal(Math.abs(x[0]),0);assert.equal(Math.abs(x.at(-1)!),0)}
   assert.ok(Math.abs(p.aMetrics.rms-p.bMetrics.rms)<1e-6);
   if(o.id!=='clean'&&o.id!=='dry')assert.ok(p.a.some((v,i)=>Math.abs(v-p.b[i])>1e-6),mode+':'+o.id);
  }
  const s={mode:'eq' as const,id:'nasal',difficulty:2 as const,seed:1};assert.deepEqual(prepareRecordingPair(rate,samples[2],s),prepareRecordingPair(rate,samples[2],s));
 });
}
test('bandlimited resampling, malformed file rejection and excerpt selection',()=>{
 const rate=48000, data=Float32Array.from({length:rate},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/rate));const r={rate,data,label:'tone'};
 const out=resample(r,32000);assert.equal(out.length,32000);assert.ok(Math.abs(metrics(out).rms-metrics(data).rms)<.001);
 const high={rate,data:Float32Array.from({length:rate},(_,i)=>.1*Math.sin(2*Math.PI*19000*i/rate)),label:'high'};assert.ok(metrics(resample(high,24000)).rms<.002);
 assert.throws(()=>readRecordingWav(new ArrayBuffer(50),'bad'));assert.throws(()=>excerpt(new Float32Array(rate),rate,'silent'));
 const long=new Float32Array(rate*5);long.set(data,rate*3);const e=excerpt(long,rate,'owned');assert.ok(metrics(e.data).rms>.04);
 assert.throws(()=>prepareRecordingPair(48000,r,{mode:'eq',id:'fake',difficulty:0,seed:1}));
});
test('new dry practice assets decode and remain audible and bounded in all DSP families',()=>{
 for(const name of ['piano','electric','voice-m','voice-f']){
  const r=readRecordingWav(Uint8Array.from(readFileSync(new URL('../src/audio/samples/'+name+'.wav',import.meta.url))).buffer,name);
  assert.ok(metrics(r.data).rms>.005&&metrics(r.data).peak<1);
  for(const rate of [44100,48000])for(const [mode,id] of [['eq','box'],['dynamics','heavy'],['space','room'],['foh','combined']] as const){
   const p=prepareRecordingPair(rate,r,{mode,id,difficulty:2,seed:33});
   assert.ok(p.aMetrics.rms>.002&&p.bMetrics.rms>.002&&Math.abs(p.aMetrics.rms-p.bMetrics.rms)<1e-6);
   assert.ok(p.aMetrics.peak<=PEAK_LIMIT+1e-6&&p.bMetrics.peak<=PEAK_LIMIT+1e-6);
  }
 }
});
