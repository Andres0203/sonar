import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readRecordingWav} from '../src/audio/recordings';
import {assessMultitrack,prepareMultitrack,defaultMix,suggestedMix,mixFaults} from '../src/audio/multitrack';
import {PEAK_LIMIT,metrics} from '../src/audio/dsp';
const samples=['drums','bass','electric','voice-f'].map(id=>readRecordingWav(Uint8Array.from(readFileSync(new URL('../src/audio/samples/'+id+'.wav',import.meta.url))).buffer,id));
for(const rate of [44100,48000]){
 test('FOH multitrack: finite stereo, baseline invariant, correct and wrong channels distinct '+rate,()=>{
  for(const difficulty of [0,1,2] as const){
   const scene={seed:42+difficulty,difficulty},tracks=samples.slice(0,difficulty===2?4:3),defaults=defaultMix(tracks.length),fixed=suggestedMix(scene,tracks.length);
   const before=prepareMultitrack(rate,tracks,scene,defaults),after=prepareMultitrack(rate,tracks,scene,fixed);
   assert.deepEqual(before.a,before.b);assert.deepEqual(before.a,after.a);assert.notDeepEqual(after.a,after.b);
   for(const pair of [before,after,prepareMultitrack(rate,tracks,scene,fixed,1)])for(const pcm of [...pair.a,...pair.b]){assert.ok(metrics(pcm).peak<=PEAK_LIMIT+1e-6);assert.ok(metrics(pcm).rms>0);assert.equal(Math.abs(pcm[0]),0);assert.equal(Math.abs(pcm.at(-1)!),0)}
   assert.equal(assessMultitrack(tracks,scene,defaults).correct,false);
   assert.equal(assessMultitrack(tracks,scene,fixed).correct,true);
   const missing=structuredClone(fixed);const fault=mixFaults(scene,tracks.length).findIndex(f=>f.send>0||f.ratio>1);missing[fault]={...defaults[fault]};assert.equal(assessMultitrack(tracks,scene,missing).correct,false);
   const wrong=structuredClone(fixed);wrong[fault].gain=12;wrong[fault].frequency=500;assert.equal(assessMultitrack(tracks,scene,wrong).correct,false);
  }
 });
}
test('own source bounds, longer aligned buffers, invalid scene or adjustments are rejected',()=>{
 const long={label:'own 6s',rate:32000,data:Float32Array.from({length:192000},(_,i)=>.1*Math.sin(i*.2))};
 const tracks=[long,...samples.slice(0,2)],scene={seed:0,difficulty:2 as const},adj=suggestedMix(scene,3);
 const p=prepareMultitrack(48000,tracks,scene,adj);assert.equal(p.a[0].length,Math.round(6.32*48000));
 assert.equal(assessMultitrack(tracks,scene,adj).correct,true);
 assert.throws(()=>prepareMultitrack(48000,tracks,scene,adj,3));
 assert.throws(()=>prepareMultitrack(48000,tracks,scene,[...adj,{...adj[0]}]));
 assert.throws(()=>assessMultitrack(tracks,{...scene,seed:-1},adj));
 assert.throws(()=>prepareMultitrack(48000,[{...long,data:new Float32Array(192000)},...samples.slice(0,2)],scene,adj));
});
