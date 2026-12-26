import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SonarEngine,MAX_VOLUME,INITIAL_VOLUME,type EngineReport} from '../src/audio/engine';
class Param{
  value=1;events:{value:number;time:number}[]=[];
  cancelAndHoldAtTime(_t:number){}
  setValueAtTime(v:number,t:number){this.events.push({value:v,time:t})}
  linearRampToValueAtTime(v:number,t:number){this.events.push({value:v,time:t})}
}
class Gain{
  gain=new Param();
  connect(_v:unknown){} disconnect(){}
}
class Source{
  buffer:unknown;onended?:()=>void;started?:number;stopped?:number;
  connect(_v:unknown){} disconnect(){}
  start(t:number){this.started=t}
  stop(t:number){this.stopped=t}
}
class Context{
  static last:Context;
  static suspendNext=false;static resumeGate:Promise<void>|undefined;
  state='running';currentTime=1;sampleRate=48000;destination={};sources:Source[]=[];gains:Gain[]=[];
  constructor(){Context.last=this;if(Context.suspendNext){this.state='suspended';Context.suspendNext=false}}
  createGain(){const node=new Gain();this.gains.push(node);return node}
  buffers:{channels:number;copied:number[]}[]=[];
  createBuffer(channels:number,length:number,_rate:number){const b={channels,copied:[] as number[]};this.buffers.push(b);return {copyToChannel(data:Float32Array,index:number){assert.equal(data.length,length);assert.ok(index<channels);b.copied.push(index)}}}
  createBufferSource(){const s=new Source();this.sources.push(s);return s}
  private stateListener?:()=>void;
  addEventListener(_event:string,callback:()=>void){this.stateListener=callback}
  emitState(state:string){this.state=state;this.stateListener?.()}
  async resume(){if(Context.resumeGate)await Context.resumeGate;this.state='running'}
  async close(){this.state='closed'}
}
Object.defineProperty(globalThis,'AudioContext',{value:Context,configurable:true});
const spec={kind:'pink' as const,frequency:800};
test('no audio until explicit play; stop retires scheduled voice',async()=>{
  const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));
  assert.equal(reports.length,0);
  await engine.play(spec,undefined,'A');
  const ctx=Context.last,s=ctx.sources[0];
  assert.equal(ctx.gains[0].gain.value,INITIAL_VOLUME);
  assert.equal(s.started,1.035);
  engine.stop();
  assert.equal(s.stopped,1);
  assert.equal(reports.at(-1)?.status,'idle');
  await engine.dispose();
});
test('switch fades old voice and starts new after the fade; late ended events ignored',async()=>{
  const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));
  await engine.play(spec,undefined,'A');
  const ctx=Context.last,first=ctx.sources[0];ctx.currentTime=1.1;
  await engine.play(spec,{frequency:800,gainDb:6,q:1.4},'B');
  const second=ctx.sources[1];
  assert.ok(first.stopped!<second.started!);
  assert.equal(ctx.gains[1].gain.events.at(-1)?.value,0);
  first.onended?.();
  assert.equal(reports.at(-1)?.variant,'B');
  second.onended?.();
  assert.equal(reports.at(-1)?.status,'idle');
  await engine.dispose();
});
test('digital output control is clamped, zero stops, invalid playback does not start',async()=>{
  const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));
  await engine.play(spec,undefined,'A');
  const ctx=Context.last;
  engine.setVolume(12);assert.equal(ctx.gains[0].gain.events.at(-1)?.value,MAX_VOLUME);
  engine.setVolume(-1);assert.equal(ctx.gains[0].gain.events.at(-1)?.value,0);
  assert.equal(reports.at(-1)?.status,'idle');
  const before=ctx.sources.length;
  await engine.play(spec,undefined,'B');assert.equal(ctx.sources.length,before);
  engine.setVolume(.2);
  await engine.play({...spec,frequency:NaN},undefined,'A');
  assert.equal(reports.at(-1)?.status,'error');
  assert.equal(ctx.sources.length,before);
  await engine.dispose();
});

test('B09 engine sends discrete left/right buffers and keeps legacy mono',async()=>{
 const engine=new SonarEngine(()=>{});await engine.playStereo({seed:3,difficulty:0,mode:'pan',value:'left'},'B');
 const ctx=Context.last;assert.deepEqual(ctx.buffers[0],{channels:2,copied:[0,1]});
 await engine.play(spec,undefined,'A');assert.deepEqual(ctx.buffers[1],{channels:1,copied:[0]});await engine.dispose();
});

test('B11 stop during asynchronous resume cannot start a stale source',async()=>{
 const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));let release!:()=>void;Context.suspendNext=true;Context.resumeGate=new Promise<void>(r=>release=r);
 const playing=engine.play(spec,undefined,'A');engine.stop();release();await playing;Context.resumeGate=undefined;
 assert.equal(Context.last.sources.length,0);assert.equal(reports.at(-1)?.status,'idle');await engine.dispose();
});


test('iOS suspended state notification during resume does not cancel a valid user gesture',async()=>{
 const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));
 let release!:()=>void;Context.suspendNext=true;Context.resumeGate=new Promise<void>(r=>release=r);
 try{
  const request=engine.play(spec,undefined,'A');const ctx=Context.last;
  ctx.emitState('suspended');release();await request;
  assert.equal(ctx.sources.length,1);assert.equal(reports.at(-1)?.status,'playing');
  ctx.emitState('interrupted');assert.equal(reports.at(-1)?.status,'error');
  assert.ok(ctx.sources[0].stopped!==undefined);
  Context.resumeGate=undefined;
  await engine.play(spec,undefined,'B');
  assert.equal(ctx.sources.length,2);assert.equal(reports.at(-1)?.status,'playing');
 }finally{Context.resumeGate=undefined;await engine.dispose();}
});

test('unresolved resume times out visibly and late resume cannot start sound',async()=>{
 const reports:EngineReport[]=[];const engine=new SonarEngine(r=>reports.push(r));
 let release!:()=>void;Context.suspendNext=true;Context.resumeGate=new Promise<void>(r=>release=r);
 try{
  await engine.play(spec,undefined,'A');
  assert.equal(reports.at(-1)?.status,'error');assert.match(reports.at(-1)?.message??'',/activar el audio/);
  assert.equal(Context.last.sources.length,0);
  release();await Promise.resolve();await Promise.resolve();
  assert.equal(Context.last.sources.length,0);
  Context.resumeGate=undefined;
  await engine.play(spec,undefined,'A');
  assert.equal(Context.last.sources.length,1);assert.equal(reports.at(-1)?.status,'playing');
 }finally{Context.resumeGate=undefined;await engine.dispose();}
});
