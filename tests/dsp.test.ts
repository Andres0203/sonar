import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rawSignal,preparePair,applyEQ,metrics,dbfs,PEAK_LIMIT,FREQUENCIES} from '../src/audio/dsp';
function peakFrequency(data:Float32Array,rate:number){
  let crossings=0;
  for(let i=1;i<data.length;i++)if(data[i-1]<=0&&data[i]>0)crossings++;
  return crossings/(data.length/rate);
}
function bandEnergy(data:Float32Array,rate:number,lo:number,hi:number){
  // Sum DFT energies over 2-Hz frequency bins, with a Hann window to reduce leakage.
  const n=Math.min(data.length,rate/2|0);let total=0;
  for(let f=lo;f<hi;f+=2){
    let r=0,i=0;const w=2*Math.PI*f/rate;
    for(let j=0;j<n;j++){const x=data[j]*(.5-.5*Math.cos(2*Math.PI*j/(n-1)));r+=x*Math.cos(w*j);i+=x*Math.sin(w*j);}
    total+=r*r+i*i;
  }
  return total;
}
for(const rate of [44100,48000]){
  test('tones within 1 Hz at '+rate,()=>{
    for(const f of FREQUENCIES){
      const a=rawSignal(rate,{kind:'tone',frequency:f,seconds:1});
      assert.ok(Math.abs(peakFrequency(a,rate)-f)<=1,`wrong pitch ${f}`);
    }
  });
  test('white/pink deterministic, DC removed, spectral distinction at '+rate,()=>{
    const spec={kind:'pink' as const,frequency:800,seed:99,seconds:1};
    const pink=rawSignal(rate,spec), white=rawSignal(rate,{...spec,kind:'white'});
    assert.deepEqual(pink,rawSignal(rate,spec));
    assert.notDeepEqual(pink,rawSignal(rate,{...spec,seed:100}));
    assert.ok(Math.abs(pink.reduce((a,b)=>a+b,0)/pink.length)<1e-7);
    const low=bandEnergy(pink,rate,125,250),high=bandEnergy(pink,rate,500,1000);
    const lowW=bandEnergy(white,rate,125,250),highW=bandEnergy(white,rate,500,1000);
    assert.ok(Math.abs(10*Math.log10(high/low))<5,'pink octave energy differs excessively');
    assert.ok(10*Math.log10(highW/lowW)>3,'white noise lacks power growth across octaves');
  });
  test('EQ center gain and off-center response at '+rate,()=>{
    for(const gainDb of [-12,-6,0,6,12]){
      const a=rawSignal(rate,{kind:'tone',frequency:800,seconds:1});
      const b=applyEQ(a,rate,{frequency:800,gainDb,q:1.4});
      const ratio=dbfs(metrics(b.subarray(rate/2)).rms/metrics(a.subarray(rate/2)).rms);
      assert.ok(Math.abs(ratio-gainDb)<.02,`measured ${ratio}`);
    }
    const a=rawSignal(rate,{kind:'tone',frequency:100,seconds:1});
    const b=applyEQ(a,rate,{frequency:800,gainDb:6,q:2});
    assert.ok(Math.abs(dbfs(metrics(b.subarray(rate/2)).rms/metrics(a.subarray(rate/2)).rms))<.3);
  });
  test('matched RMS, finite peak, endpoints, repeatability at '+rate,()=>{
    for(const kind of ['pink','white','tone'] as const){
      for(const gainDb of [-12,0,12]){
        const pair=preparePair(rate,{kind,frequency:800,seed:34,seconds:.5},{frequency:125,gainDb,q:6});
        assert.ok(Math.abs(dbfs(pair.aMetrics.rms/pair.bMetrics.rms))<.001);
        for(const arr of [pair.a,pair.b]){
          assert.ok(Math.abs(arr[0])===0&&Math.abs(arr.at(-1)!)===0);
          assert.ok(metrics(arr).peak<=PEAK_LIMIT+1e-7);
          assert.ok(arr.length===Math.round(rate*.5));
        }
      }
    }
    assert.deepEqual(preparePair(rate,{kind:'tone',frequency:800}),preparePair(rate,{kind:'tone',frequency:800}));
  });
}
test('invalid controls fail closed',()=>{
  for(const frequency of [NaN,Infinity,0,24000]){
    assert.throws(()=>preparePair(44100,{kind:'tone',frequency}));
  }
  assert.throws(()=>preparePair(48000,{kind:'white',frequency:800,seconds:99}));
  assert.throws(()=>preparePair(48000,{kind:'white',frequency:800},{frequency:800,gainDb:30,q:1}));
  assert.throws(()=>preparePair(48000,{kind:'pink',frequency:800},{frequency:800,gainDb:3,q:0}));
  assert.throws(()=>metrics(new Float32Array([NaN])));
});
