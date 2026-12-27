import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialProgress,validate,type Progress} from '../src/academy/progress';
import {claimMission,companions,missionStatus,purchase,setOutfit,setStudio} from '../src/game/companions';
import {equip,stats} from '../src/game/rewards';
const day=new Date(2026,11,26,12);
function history(n=12):Progress{return {...initialProgress(),results:Array.from({length:n},()=>({lessonId:'r1',score:8,total:8,finishedAt:day.toISOString(),day:'2026-12-26',mode:'lesson' as const}))}}
test('1.1 preserves legacy balances and cosmetics; individual purchases are idempotent and equip freely',()=>{
 let p=history();p=equip(p,'mint');const balance=stats(p,day).coins,xp=stats(p,day).xp;
 p=purchase(p,'sasha:bandana');p=setOutfit(p,'sasha','neck','bandana');assert.equal(stats(p,day).coins,balance-15);
 assert.equal(companions(p).outfits.nieve.neck,undefined);assert.throws(()=>setOutfit(p,'nieve','neck','bandana'));
 p=purchase(p,'sasha:bandana');p=setOutfit(p,'sasha','neck',null);p=setOutfit(p,'sasha','neck','bandana');
 assert.equal(stats(p,day).coins,balance-15);assert.equal(stats(p,day).xp,xp);assert.equal(p.rewards?.equipped,'mint');
 p=equip(p,null);assert.equal(companions(p).outfits.sasha.neck,'bandana');assert.deepEqual(validate(p),p);
});
test('purchase cannot overspend, bypass mastery or equip a mismatched slot',()=>{
 assert.throws(()=>purchase(initialProgress(),'sasha:bandana'));assert.throws(()=>purchase(history(),'sasha:hunter'));
 let p=purchase(history(),'studio:bed');p=setStudio(p,'floor','bed');assert.equal(companions(p).studio.floor,'bed');
 assert.throws(()=>setStudio(p,'room','bed'));assert.throws(()=>setOutfit(p,'sasha','body','bandana'));
 const forged=structuredClone(p);forged.rewards!.companions!.owned.push('studio:pro-studio');assert.throws(()=>validate(forged));
 const foreign=structuredClone(p);foreign.rewards!.companions!.outfits.nieve.neck='bandana';assert.throws(()=>validate(foreign));
 const duplicate=structuredClone(p);duplicate.rewards!.companions!.owned.push('studio:bed');assert.throws(()=>validate(duplicate));
});
test('mission claims are backed by historical results, credited once and retained across date changes',()=>{
 let p=history(1);const start=stats(p,day).coins;const status=missionStatus(p,day);
 const daily=status.find(m=>m.id==='daily-session')!;assert.equal(daily.count,1);
 p=claimMission(p,daily.key,day);assert.equal(stats(p,day).coins,start+5);assert.throws(()=>claimMission(p,daily.key,day));
 assert.equal(missionStatus(p,new Date(2026,11,27,12)).find(m=>m.id==='daily-session')!.claimed,false);assert.deepEqual(validate(p),p);
 assert.throws(()=>claimMission(p,status.find(m=>m.id==='weekly-days')!.key,day));
 const forged=structuredClone(p);forged.rewards!.companions!.claims.push('weekly-days:2026-12-21');assert.throws(()=>validate(forged));
});
