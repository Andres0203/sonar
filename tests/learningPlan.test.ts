import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialProgress,validate,type Progress} from '../src/academy/progress';
import {learningProfile,personalizedPlan,weaknessMap} from '../src/academy/learningPlan';
import {stats} from '../src/game/rewards';
const at=(day:string)=>new Date(day+'T12:00:00');
const result=(day:string,score=8)=>({lessonId:'r1',score,total:8,finishedAt:at(day).toISOString(),day,mode:'lesson' as const});
const review=(p:Progress,day:string)=>learningProfile(p,at(day))[0];
test('spaced practice uses calendar days, no same-day acceleration, retains mastery and accommodates legacy history',()=>{
 let p:Progress={...initialProgress(),results:[result('2026-12-20'),result('2026-12-20')]};
 assert.equal(review(p,'2026-12-20').next,'2026-12-21');assert.equal(review(p,'2026-12-20').due,false);
 p={...p,results:[...p.results,result('2026-12-21'),result('2026-12-22')]};
 assert.equal(review(p,'2026-12-22').next,'2026-12-24');
 p={...p,results:[...p.results,result('2026-12-24')]};
 assert.equal(review(p,'2026-12-26').next,'2026-12-31');
 const before=stats(p,at('2026-12-26'));learningProfile(validate(p),at('2026-12-26'));assert.deepEqual(stats(p,at('2026-12-26')),before);
});
test('errors reset interval, weak exercise prioritized, other skills absent rather than zero, future dates ignored',()=>{
 let p:Progress={...initialProgress(),results:[result('2026-12-20'),result('2026-12-21',3),result('2027-01-01')]};
 let profile=learningProfile(p,at('2026-12-21'));assert.equal(profile[0].due,true);assert.equal(profile[0].attempts,2);assert.equal(profile[0].weak,true);
 assert.equal(personalizedPlan(profile,at('2026-12-21'))[0].skill.lesson.id,'r1');assert.equal(weaknessMap(profile).find(w=>w.world==='foh')!.accuracy,null);
 p={...p,results:[...p.results,result('2026-12-22')]};assert.equal(review(p,'2026-12-22').next,'2026-12-23');
 assert.equal(personalizedPlan(learningProfile(initialProgress(),at('2026-12-22')),at('2026-12-22')).length,1);
});
