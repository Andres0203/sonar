import {createProgressValidator,initialProgress} from '../src/academy/progress';
import {FOH_CASES,suggestedFoh} from '../src/audio/foh';
import {fohAnswerId} from '../src/academy/foh';
import type {Question} from '../src/academy/curriculum';
import {performance} from 'node:perf_hooks';
const count=Number(process.argv[2]??24);
if(!Number.isInteger(count)||count<1||count>100)throw Error('Use 1–100 sessions');
const p=initialProgress();
for(let j=0;j<count;j++){
 const questions:Question[]=[],answers=[];
 for(let i=0;i<12;i++){const fault=FOH_CASES[i%6],seed=j*12+i,difficulty=0 as const;questions.push({frequency:800,correctId:fault,foh:{seed,difficulty}});answers.push({optionId:fohAnswerId(fault,suggestedFoh({seed,difficulty,fault})),correct:true});}
 p.results.push({lessonId:'foh1',total:12,score:12,finishedAt:'2026-12-26T12:00:00.000Z',mode:'diagnostic',questions,answers});
}
const check=createProgressValidator();
let start=performance.now();check(p);const cold=performance.now()-start;
start=performance.now();for(let i=0;i<10;i++)check(structuredClone(p));const warm=(performance.now()-start)/10;
console.log(JSON.stringify({sessions:count,answers:count*12,coldMs:Math.round(cold),warmMeanMs:Math.round(warm*100)/100,bytes:Buffer.byteLength(JSON.stringify(p))}));
