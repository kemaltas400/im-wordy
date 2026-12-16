import test from 'node:test';
import assert from 'node:assert/strict';
import {recordStudy,activityStats,dayKey,normalizeGoal,studyDays} from '../extension/activity.js';
import {makeCard,schedule} from '../extension/core.js';
const date=(day,hour=12)=>new Date(2026,11,day,hour).getTime();
const create=(word,meaning)=>makeCard({word,meaning},date(1));
test('activity tracks distinct cards per local calendar day, not attempts',()=>{
 let a=create('curious','meraklı'),b=create('truth','gerçek');
 a=recordStudy(recordStudy(a,date(16,8)),date(16,20));b=recordStudy(b,date(16,9));
 assert.deepEqual(studyDays(a),['2026-12-16']);
 const stats=activityStats([a,b],date(16));assert.equal(stats.today,2);assert.equal(stats.week.at(-1).count,2);
 assert.equal(dayKey(date(16,23)),'2026-12-16');
});
test('practice can count toward goal without changing SM-2 fields',()=>{
 const a=schedule(create('curious','meraklı'),4,date(15));const b=recordStudy(a,date(16));
 for(const k of ['dueAt','ease','interval','repetitions','lastQuality','reviews','correct','lapses','lastReview'])assert.equal(a[k],b[k]);
 assert.equal(activityStats([b],date(16)).today,1);assert.equal(activityStats([b],date(16)).streak,2);
});
test('legacy cards only contribute their actual latest recorded review, no invented history',()=>{
 const legacy={...create('truth','gerçek'),lastReview:date(14),reviews:42,correct:40};
 const a=activityStats([legacy],date(16));
 assert.equal(a.today,0);assert.equal(a.week.reduce((n,d)=>n+d.count,0),1);
 const migrated=schedule(legacy,4,date(16));assert.deepEqual(studyDays(migrated),['2026-12-14','2026-12-16']);
});
test('weekly chart has exactly 7 local days; streak includes yesterday until gap',()=>{
 let a=create('hope','umut');for(const d of [12,13,14,15])a=recordStudy(a,date(d));
 let stats=activityStats([a],date(16));assert.equal(stats.week.length,7);assert.equal(stats.streak,4);
 assert.equal(activityStats([a],date(17)).streak,0);a=recordStudy(a,date(16));assert.equal(activityStats([a],date(16)).streak,5);
});
test('default goal and integer range validation',()=>{
 assert.equal(normalizeGoal(undefined),10);assert.equal(normalizeGoal(0),10);assert.equal(normalizeGoal(101),10);assert.equal(normalizeGoal(3.5),10);assert.equal(normalizeGoal('20'),20);
});
