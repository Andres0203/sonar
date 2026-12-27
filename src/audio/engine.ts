import {prepareMultitrack,type MixScene,type MixAdjustment} from './multitrack';
import {prepareRecordingPair,type Recording,type RecordingScene} from './recordings';
import {prepareFoh,type FohScene,type FohAdjustment} from "./foh";
import {prepareStereo,stereoMetrics,type StereoScene,type StereoPair} from "./stereo";
import {prepareSpace,type SpaceScene} from './space';
import {prepareDynamics,type DynamicsScene} from './dynamics';
import {prepareFeedback,type FeedbackScene} from './feedback';
import {PEAK_LIMIT,preparePair,type SourceSpec,type EQ,type Metrics,type Pair,metrics} from './dsp';
export const MAX_VOLUME=.5;
export const INITIAL_VOLUME=.2;
const RESUME_TIMEOUT_MS=2500;
const AUDIO_UNAVAILABLE="No se pudo activar el audio. Revisa la salida de sonido, el modo silencio y vuelve a tocar Reproducir.";

export type EngineStatus = 'idle' | 'preparing' | 'playing' | 'error';
export type EngineReport = {status:EngineStatus;sampleRate?:number;metrics?:Metrics;message?:string;variant?:'A'|'B'};
type Voice={source:AudioBufferSourceNode; gate:GainNode; start:number};
/** Only a single requested voice may start. A replacement starts after the old fade. */
export class SonarEngine {
  private context?:AudioContext;
  private master?:GainNode;
  private voice?:Voice;
  private generation=0;
  private volume=INITIAL_VOLUME;
  private report:(r:EngineReport)=>void;
  constructor(report:(r:EngineReport)=>void){this.report=report;}
  private ensure(){
    if(!this.context || this.context.state==='closed'){
      const AudioContextClass=globalThis.AudioContext??(globalThis as typeof globalThis&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!AudioContextClass)throw new Error('Este navegador no admite Web Audio.');
      const context=new AudioContextClass();
      this.context=context;
      this.master=context.createGain();
      this.master.gain.value=this.volume;
      this.master.connect(this.context.destination);
      context.addEventListener('statechange',()=>{
        // A suspended event emitted while resume() is pending must not cancel
        // that very request. Only an interrupted active voice is retired here.
        if(this.context===context&&context.state!=='running'&&this.voice){
          this.stop();
          this.report({status:'error',sampleRate:context.sampleRate,message:AUDIO_UNAVAILABLE});
        }
      });
    }
    return this.context;
  }
  setVolume(value:number){
    if(!Number.isFinite(value))return;
    this.volume=Math.max(0,Math.min(MAX_VOLUME,value));
    if(this.context&&this.master){
      const now=this.context.currentTime;
      if(typeof this.master.gain.cancelAndHoldAtTime==='function')this.master.gain.cancelAndHoldAtTime(now);
      else {const current=this.master.gain.value;this.master.gain.cancelScheduledValues(now);this.master.gain.setValueAtTime(current,now);}
      this.master.gain.linearRampToValueAtTime(this.volume,now+.02);
    }
    if(this.volume===0)this.stop();
  }
  private retire(){
    const voice=this.voice,ctx=this.context;
    if(!voice||!ctx)return;
    this.voice=undefined;
    const now=ctx.currentTime;
    if(voice.start>now){voice.source.stop(now);return;}
    voice.gate.gain.setValueAtTime(1,now);
    voice.gate.gain.linearRampToValueAtTime(0,now+.02);
    voice.source.stop(now+.025);
  }
  stop(){
    ++this.generation;
    this.retire();
    this.report({status:'idle',sampleRate:this.context?.sampleRate});
  }
  async play(spec:SourceSpec,eq:EQ|undefined,variant:'A'|'B',referenceEQ?:EQ){
    return this.playPair(rate=>preparePair(rate,spec,eq,referenceEQ),variant);
  }
  async playFeedback(scene:FeedbackScene,correction:readonly EQ[]|undefined,variant:'A'|'B'){
    return this.playPair(rate=>prepareFeedback(rate,scene,correction),variant);
  }
  async playDynamics(scene:DynamicsScene,makeup:number|undefined,variant:'A'|'B'){
    return this.playPair(rate=>prepareDynamics(rate,scene,makeup),variant);
  }
  async playSpace(scene:SpaceScene,variant:'A'|'B'){
    return this.playPair(rate=>prepareSpace(rate,scene),variant);
  }
  async playStereo(scene:StereoScene,variant:"A"|"B"){return this.playPair(rate=>prepareStereo(rate,scene),variant);}
  async playFoh(scene:FohScene,adjust:FohAdjustment,variant:"A"|"B",mono=false){return this.playPair(rate=>prepareFoh(rate,scene,adjust,mono),variant);}
  async playRecording(recording:Recording,scene:RecordingScene,variant:'A'|'B'){
    return this.playPair(rate=>prepareRecordingPair(rate,recording,scene),variant);
  }
  async playMultitrack(tracks:Recording[],scene:MixScene,adjust:MixAdjustment[],solo:number|null,variant:'A'|'B'){return this.playPair(rate=>prepareMultitrack(rate,tracks,scene,adjust,solo),variant);}
  private async playPair(prepare:(rate:number)=>Pair|StereoPair,variant:'A'|'B'){
    const id=++this.generation;
    this.retire();
    if(this.volume===0){this.report({status:'idle',message:'Sube el control de nivel desde cero.'});return;}
    this.report({status:'preparing'});
    try{
      // Safari can default Web Audio to the ambient session (silent switch).
      // Declare intentional media playback on supporting browsers, only from
      // the explicit play gesture. No microphone, autoplay or gain bypass.
      if(typeof navigator!=='undefined'){
        const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;
        if(session){try{session.type='playback';}catch{/* optional browser API */}}
      }
      const ctx=this.ensure();
      if(ctx.state!=='running'){
        let timer:ReturnType<typeof setTimeout>|undefined;
        try{
          // Call resume synchronously in the click's activation, then bound
          // the wait: some iOS interruptions leave this promise unresolved.
          await Promise.race([ctx.resume(),new Promise<never>((_,reject)=>{
            timer=setTimeout(()=>reject(new Error(AUDIO_UNAVAILABLE)),RESUME_TIMEOUT_MS);
          })]);
        }finally{if(timer!==undefined)clearTimeout(timer);}
      }
      if(id!==this.generation)return;
      if(ctx.state!=='running')throw new Error(AUDIO_UNAVAILABLE);
      const pair=prepare(ctx.sampleRate);
      const data=variant==='A'?pair.a:pair.b;
      const result=Array.isArray(data)?stereoMetrics(data):metrics(data);
      if(result.peak>PEAK_LIMIT+1e-7)throw new Error('Nivel digital fuera del límite.');
      const channels=Array.isArray(data)?data:[data];
      const buffer=ctx.createBuffer(channels.length,channels[0].length,ctx.sampleRate);
      channels.forEach((channel,index)=>{if(typeof buffer.copyToChannel==='function')buffer.copyToChannel(channel,index);else buffer.getChannelData(index).set(channel);});
      const source=ctx.createBufferSource(),gate=ctx.createGain();
      source.buffer=buffer;gate.gain.value=1;source.connect(gate);gate.connect(this.master!);
      const start=ctx.currentTime+.035;
      this.voice={source,gate,start};
      source.onended=()=>{
        source.disconnect();gate.disconnect();
        if(this.voice?.source===source){
          this.voice=undefined;
          if(id===this.generation)this.report({status:'idle',sampleRate:ctx.sampleRate,metrics:result});
        }
      };
      source.start(start);
      this.report({status:'playing',sampleRate:ctx.sampleRate,metrics:result,variant});
    }catch(error){
      if(id===this.generation){
        this.retire();
        this.report({status:'error',message:error instanceof Error?error.message:'Audio no disponible.'});
      }
    }
  }
  async dispose(){
    this.stop();
    if(this.context?.state!=='closed')await this.context?.close();
    this.context=undefined;this.master=undefined;
  }
}
