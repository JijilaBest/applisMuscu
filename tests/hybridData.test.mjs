import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, goalProgress, monthly, parseData, withActivityIndicators, sportSummary, activityRate, withCompetitionCalendar, withCompetitionGoals, runningResults, runningRecords, formatRunTime, reportRange, shiftReportPeriod, reportComparisonRange, reportActivities, withGoalMilestones, milestoneProgress, strengthSummary, strengthVolume, exercisePresets } from '../src/store/hybridData.ts';
test('gauge for increasing and decreasing targets',()=>{
 const g={id:'g',title:'Test',category:'Force',unit:'rep',baseline:1,current:3,target:5,direction:'up'};
 assert.equal(goalProgress(g),50);
 assert.equal(goalProgress({...g,current:9}),100);
 assert.equal(goalProgress({...g,current:0}),0);
 assert.equal(goalProgress({...g,baseline:55,current:52.5,target:50,direction:'down'}),50);
 assert.equal(goalProgress({...g,baseline:null}),null);
 assert.equal(goalProgress({...g,current:null}),null);
});
test('monthly report uses actual sessions and filters year',()=>{
 const d=emptyData();
 d.activities=[{id:'a',date:'2027-01-03',sport:'Course',minutes:30,distance:5,note:''},{id:'b',date:'2027-01-04',sport:'Natation',minutes:20,distance:250,note:''},{id:'c',date:'2026-01-04',sport:'Force',minutes:60,note:''}];
 const m=monthly(d,'2027');
 assert.equal(m[0].minutes,50);
 assert.equal(m[0].sessions,2);
 assert.equal(m[0].sports.find(x=>x.sport==='Natation').distance,250);
 assert.equal(m[1].minutes,0);
});
test('backup validation rejects malformed records',()=>{
 const d=emptyData();
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
 assert.throws(()=>parseData({version:2}));
 assert.throws(()=>parseData({...d,activities:[{id:'x',date:'2027-02-31',sport:'Course',minutes:30,note:''}]}));
 assert.throws(()=>parseData({...d,goals:[d.goals[0],d.goals[0]]}));
});

test('one linked result updates all derived metrics and can be corrected or removed',()=>{
 const d=emptyData();
 const a={id:'a',date:'2027-01-05',sport:'Course',minutes:55,distance:10,benchmark:'10k',benchmarkMinutes:55,planKey:'2027-01-04:r1',note:''};
 const input={...d,activities:[a],plan:{[a.planKey]:{status:'missed'}}};
 const v=withActivityIndicators(input);
 assert.equal(v.plan[a.planKey].status,'done');
 assert.equal(v.goals.find(g=>g.id==='run10').current,55);
 assert.equal(v.measurements.find(m=>m.goalId==='run10').activityId,'a');
 assert.equal(activityRate(a),'5′30″/km');
 assert.equal(sportSummary(input.activities,'2027-01-01','2027-12-31').runKm,10);
 assert.equal(withActivityIndicators({...input,activities:[{...a,adapted:true}]}).plan[a.planKey].status,'adapted');
 assert.equal(withActivityIndicators({...input,activities:[]}).goals.find(g=>g.id==='run10').current,null);
 assert.equal(withActivityIndicators({...input,activities:[{...a,benchmark:undefined,benchmarkMinutes:undefined}]}).goals.find(g=>g.id==='run10').current,55);
 assert.equal(withActivityIndicators({...input,activities:[{...a,distance:11,benchmark:undefined,benchmarkMinutes:undefined}]}).goals.find(g=>g.id==='run10').current,null);
});
test('force and swimming metrics reflect only reported sets and continuous distance',()=>{
 const d=emptyData();
 d.activities=[{id:'a',date:'2027-01-05',sport:'Force',minutes:45,note:'',pullups:3,strengthSets:[{exercise:'Squat',reps:8,weight:25}]},{id:'b',date:'2027-01-06',sport:'Natation',minutes:30,distance:750,continuousSwim:100,note:''}];
 const stats=sportSummary(d.activities,'2027-01-01','2027-12-31');
 assert.equal(stats.volume,200);assert.equal(stats.reps,8);assert.equal(stats.swimM,750);
 assert.equal(withActivityIndicators(d).goals.find(g=>g.id==='swim').current,100);
 assert.equal(withActivityIndicators(d).goals.find(g=>g.id==='pull').current,3);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
});

test('2027 competition preset updates legacy placeholders once and preserves user edits',()=>{
 const original={...emptyData(),competitionPreset:undefined,events:[{id:'may-half',title:'Semi-marathon de mai',date:'',month:'2027-05',done:false}]};
 const result=withCompetitionCalendar(original);
 assert.equal(result.events.length,5);
 assert.equal(result.events.find(e=>e.id==='may-half').date,'2027-05-16');
 assert.equal(result.events.find(e=>e.id==='urban-tours').date,'2027-03-14');
 assert.equal(result.events.find(e=>e.id==='aug-tri').tentative,true);
 const edited={...result,events:result.events.filter(e=>e.id!=='urban-tours')};
 assert.deepEqual(withCompetitionCalendar(edited),edited);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(result))),result);
});

test('race-linked activity establishes official result and milestone; generic profiles have no race preset',()=>{
 const d=withCompetitionGoals(withCompetitionCalendar(emptyData()));
 assert.equal(emptyData().events.length,0);
 const a={id:'race',date:'2027-05-23',sport:'Course',minutes:49.5,distance:10.12,note:'',eventId:'adidas-10k'};
 const v=withActivityIndicators({...d,activities:[a]});
 assert.equal(v.events.find(e=>e.id==='adidas-10k').done,true);
 assert.equal(v.goals.find(g=>g.id==='run10').current,49.5);
 assert.equal(v.goals.find(g=>g.id==='adidas-finish').current,1);
 assert.equal(withActivityIndicators(d).events.find(e=>e.id==='adidas-10k').done,false);
});

test('shorter-distance estimates use average pace and never exceed completed distance',()=>{
 const run={id:'a',sport:'Course',date:'2027-01-05',minutes:60,distance:10.6,note:''};
 const results=runningResults(run);
 assert.deepEqual(results.map(r=>r.distanceId),['run5','run10']);
 assert.equal(results[1].estimated,true);
 assert.equal(formatRunTime(results[1].minutes),'56 min 36 s');
 assert.deepEqual(runningResults({...run,distance:5.6}).map(r=>r.distanceId),['run5']);
 assert.deepEqual(runningResults({...run,distance:20,minutes:120}).map(r=>[r.distanceId,r.minutes,r.estimated]),[['run5',30,true],['run10',60,true],['run20',120,false]]);
 assert.equal(runningResults({...run,distance:21.0975,minutes:115}).at(-1).estimated,false);
 assert.equal(runningResults({...run,sport:'Vélo'}).length,0);
 const d=emptyData();
 assert.equal(withActivityIndicators({...d,activities:[run]}).goals.find(g=>g.id==='run10').current,null);
 const rec=runningRecords([run,{...run,id:'b',distance:10,minutes:58}]).find(r=>r.id==='run10');
 assert.equal(rec.measured.minutes,58);
 assert.equal(rec.estimated.minutes,60*10/10.6);
});

test('weekly and monthly reporting handles year boundaries and leap years',()=>{
 const w=reportRange('week',new Date(2027,0,1));
 assert.equal(w.from,'2026-12-28');assert.equal(w.to,'2027-01-03');
 const m=reportRange('month',new Date(2028,1,29));
 assert.equal(m.from,'2028-02-01');assert.equal(m.to,'2028-02-29');
 assert.equal(reportRange('month',shiftReportPeriod('month',new Date(2027,0,31),1)).from,'2027-02-01');
});
test('current period comparison uses elapsed days and clips at previous month end',()=>{
 const c=reportComparisonRange('month',new Date(2027,2,30),new Date(2027,2,30));
 assert.equal(c.current.to,'2027-03-30');assert.equal(c.previous.to,'2027-02-28');
 const w=reportComparisonRange('week',new Date(2027,0,6),new Date(2027,0,6));
 assert.equal(w.current.from,'2027-01-04');assert.equal(w.previous.to,'2026-12-30');
 const rows=[{id:'a',date:'2027-01-04',sport:'Course',minutes:40,distance:6,note:''},{id:'b',date:'2027-01-07',sport:'Course',minutes:30,distance:4,note:''}];
 assert.equal(reportActivities(rows,w.current.from,w.current.to).length,1);
});

test('2027 intermediate targets are optional and preserve editable milestones',()=>{
 const generic=emptyData();
 assert.equal(generic.goals.find(g=>g.id==='pull10').milestones,undefined);
 const d=withCompetitionGoals(withCompetitionCalendar(generic));
 const g=d.goals.find(g=>g.id==='pull10');
 assert.equal(g.dueDate,'2027-12-31');
 const june=g.milestones.find(m=>m.date==='2027-06-30');
 assert.equal(june.target,5);
 assert.equal(milestoneProgress({...g,baseline:1,current:5},june,[{date:'2027-06-20',goalId:g.id,value:5}],'2027-07-01').status,'on-time');
 assert.equal(milestoneProgress({...g,baseline:1,current:5},june,[{date:'2027-07-10',goalId:g.id,value:5}],'2027-07-15').status,'late');
 assert.equal(milestoneProgress({...g,baseline:1,current:3},june,[],'2027-07-01').progress,50);
 assert.equal(milestoneProgress({...g,baseline:1,current:3},june,[],'2027-07-01').status,'overdue');
 assert.deepEqual(withGoalMilestones(d),d);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
});

test('planned strength presets contain no fabricated actual loads',()=>{
 assert.equal(exercisePresets('Full body A').length,7);
 assert.equal(exercisePresets('Full body B').length,7);
 assert.ok(exercisePresets('Full body A').every(e=>e.sets>0&&!('weight' in e)));
});
test('strength stats separate assistance, timed sets and external loads; muscle allocation is unique',()=>{
 const d=emptyData();
 const sets=[
 {exercise:'Rowing',muscle:'Dos',mode:'external',reps:10,weight:14},
 {exercise:'Rowing',muscle:'Dos',mode:'external',reps:8,weight:16},
 {exercise:'Tractions assistées',muscle:'Dos',mode:'assisted',reps:6,weight:0,assistance:25},
 {exercise:'Gainage',muscle:'Abdominaux',mode:'timed',reps:0,weight:0,seconds:40},
 {exercise:'Presse à cuisses',muscle:'Quadriceps',mode:'external',reps:8,weight:40}
 ];
 d.activities=[{id:'a',sport:'Force',date:'2027-01-05',minutes:45,note:'',strengthSets:sets}];
 assert.equal(strengthVolume(sets[2]),0);
 assert.equal(strengthSummary(d.activities,'2027-01-01','2027-01-31').volume,588);
 const back=strengthSummary(d.activities,'2027-01-01','2027-01-31','Dos');
 assert.equal(back.volume,268);assert.equal(back.sessions,1);assert.equal(back.exercises[0].best.set.weight,16);
 assert.equal(strengthSummary(d.activities,'2027-02-01','2027-02-28').sets,0);
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
});
test('body weight measurements are optional, date-scoped and validated',()=>{
 const d={...emptyData(),bodyWeights:[{date:'2027-01-05',kg:70}],bodyWeightTarget:68};
 assert.deepEqual(parseData(JSON.parse(JSON.stringify(d))),d);
 assert.throws(()=>parseData({...d,bodyWeights:[{date:'2027-01-05',kg:-1}]}));
 assert.throws(()=>parseData({...d,bodyWeights:[...d.bodyWeights,...d.bodyWeights]}));
});

import { normalizeAppleWorkout, classifyImported } from '../src/store/appleImport.ts';
const appleElement=(attributes,children=[],tagName='Workout')=>({tagName,children,getAttribute:k=>attributes[k]??null});
const workout=(attrs={},children=[])=>appleElement({workoutActivityType:'HKWorkoutActivityTypeRunning',startDate:'2026-12-10 08:00:00 +0100',endDate:'2026-12-10 08:30:00 +0100',duration:'30',durationUnit:'min',totalDistance:'5',totalDistanceUnit:'km',...attrs},children);
test('Apple workout normalizes units and date, rejects unsupported type',()=>{
 const a=normalizeAppleWorkout(workout());
 assert.equal(a.date,'2026-12-10');assert.equal(a.sport,'Course');assert.equal(a.minutes,30);assert.equal(a.distance,5);
 assert.equal(normalizeAppleWorkout(workout({workoutActivityType:'HKWorkoutActivityTypeYoga'})),null);
 assert.equal(normalizeAppleWorkout(workout({duration:'-1'})),null);
 const swim=normalizeAppleWorkout(workout({workoutActivityType:'HKWorkoutActivityTypeSwimming',totalDistance:null,totalDistanceUnit:null,duration:'1800',durationUnit:'s'},[appleElement({type:'HKQuantityTypeIdentifierDistanceSwimming',sum:'750',unit:'m'},[],'WorkoutStatistics')]));
 assert.equal(swim.distance,750);assert.equal(swim.minutes,30);assert.equal(swim.sport,'Natation');
 assert.deepEqual(parseData({...emptyData(),activities:[a,swim]}).activities,[a,swim]);
});
test('Apple import skips repeat and likely manual duplicate but allows separate timed sessions',()=>{
 const a=normalizeAppleWorkout(workout());
 const later=normalizeAppleWorkout(workout({startDate:'2026-12-10 18:00:00 +0100',endDate:'2026-12-10 18:30:00 +0100'}));
 assert.equal(classifyImported([a],[a]).accepted.length,0);
 assert.equal(classifyImported([{...a,id:'manual',minutes:29,distance:5.03}],[a]).skipped.length,1);
 assert.equal(classifyImported([a],[later]).accepted.length,1);
 assert.equal(classifyImported([],[a,a,later]).accepted.length,2);
});

import { activityOrigin, calorieSummary } from '../src/store/hybridData.ts';
import { prepareWorkouts, selectWorkouts } from '../supabase/functions/hybrid-apple-sync/workouts.ts';
test('activity origin and partial calorie totals are backward compatible',()=>{
 const rows=[{id:'manual',date:'2026-12-15',sport:'Course',minutes:30,note:''},{id:'apple-health:Course:1:2',date:'2026-12-15',sport:'Course',minutes:40,activeCalories:275,note:''},{id:'apple-health:Course:3:4:uuid',date:'2026-12-16',sport:'Course',minutes:40,activeCalories:0,note:''}];
 assert.deepEqual(rows.map(activityOrigin),['Saisie manuelle','Apple Santé · XML','Apple Santé · Raccourcis']);
 assert.deepEqual(calorieSummary(rows),{total:275,recorded:2,sessions:3});
 assert.deepEqual(parseData({...emptyData(),activities:rows}).activities,rows);
 assert.throws(()=>parseData({...emptyData(),activities:[{...rows[0],activeCalories:-1}]}));
});
test('Apple catch-up validates French units, accepts valid entries and skips exact repeats',()=>{
 const a={id:'d5f02446-8446-461d-9099-473840baa40a',sport:'Running',start_date:'2026-12-15T10:58:55+01:00',end_date:'2026-12-15T11:39:01+01:00',duration:'2 406,295 s',distance:'5 165,261 m',heart_rate:'133,587',calories:'274,727'};
 const b={...a,id:'d5f02446-8446-461d-9099-473840baa40b',start_date:'2026-12-15T18:00:00+01:00',end_date:'2026-12-15T18:41:00+01:00'};
 const p=prepareWorkouts([a,a,b,{...a,id:'bad'},{...a,sport:'Yoga'}]);
 assert.equal(p.valid.length,3);assert.deepEqual(p.invalid,[3]);assert.equal(p.unsupported,1);
 assert.ok(Math.abs(p.valid[0].distance-5.165261)<1e-8);assert.equal(p.valid[0].activeCalories,274.727);
 const selected=selectWorkouts([],p.valid);assert.equal(selected.accepted.length,2);assert.equal(selected.skipped,1);
 assert.equal(selectWorkouts(selected.accepted,p.valid).accepted.length,0);
 assert.equal(prepareWorkouts(a).batch,false);assert.throws(()=>prepareWorkouts(Array(31).fill(a)));
});

import { passwordConfirmationError } from '../src/store/passwordValidation.ts';
test('password confirmation rejects mismatches and short passwords',()=>{
 assert.ok(passwordConfirmationError('short','short'));
 assert.ok(passwordConfirmationError('example-password','Example-password'));
 assert.ok(passwordConfirmationError('example-password',''));
 assert.equal(passwordConfirmationError('example-password','example-password'),null);
});
test('daily fitness records are optional, validated and preserved during activity updates',()=>{
 const old=emptyData();
 assert.equal(parseData(old).fitnessChecks,undefined);
 const fitnessChecks=[{date:'2026-12-15',state:'tired',sleepHours:7.5,energy:2,stress:3,note:'Test'}];
 const next={...old,fitnessChecks};
 assert.deepEqual(parseData(withActivityIndicators(next)).fitnessChecks,fitnessChecks);
 assert.throws(()=>parseData({...next,fitnessChecks:[...fitnessChecks,...fitnessChecks]}));
 assert.throws(()=>parseData({...next,fitnessChecks:[{...fitnessChecks[0],energy:6}]}));
 assert.throws(()=>parseData({...next,fitnessChecks:[{...fitnessChecks[0],sleepHours:25}]}));
});

import { duelTotals, challenges, compareMetric, duelScore, annualEquivalents } from '../src/store/sportGame.ts';
test('duel pace uses only recorded positive distances, lower is better, missing pace is not a win',()=>{
 const rows=[{id:'a',sport:'Course',date:'2026-12-15',minutes:30,distance:5,note:''},{id:'b',sport:'Course',date:'2026-12-15',minutes:20,distance:5,note:''},{id:'c',sport:'Course',date:'2026-12-15',minutes:90,note:''}];
 const a=duelTotals(rows,'2026-12-01','2026-12-16');
 const b=duelTotals([{...rows[0],minutes:40}],'2026-12-01','2026-12-16');
 const empty=duelTotals([],'2026-12-01','2026-12-16');
 const metric=challenges.find(m=>m.id==='run-pace');
 assert.equal(a.runMinutes,50);assert.equal(a.runDistance,10);
 assert.equal(compareMetric(metric,a,b).winner,'left');
 assert.equal(compareMetric(metric,a,empty).winner,'pending');
 assert.equal(compareMetric(metric,a,a).winner,'tie');
 assert.deepEqual(duelScore([compareMetric(metric,a,b),compareMetric(metric,a,empty)]),{left:1,right:0,ties:0,pending:1});
});
test('annual adventures use cumulative quantities and do not invent completed trips',()=>{
 const t={sessions:3,minutes:1440,runKm:42.195,bikeKm:40075-42.195,swimM:34000,strengthSessions:1,volume:1000,reps:20};
 const eq=Object.fromEntries(annualEquivalents(t).map(c=>[c.id,c.value]));
 assert.equal(eq.marathons,1);assert.equal(eq.channel,1);assert.equal(eq.pools,680);assert.equal(eq.earth,1);assert.equal(eq.strength,1);assert.equal(eq.time,1);assert.equal(eq.atlantic,.0068);
});

import { resultFor,trophies,canClose } from '../src/store/friendGame.ts';
test('palmares respects participant orientation and only counts closed challenges',()=>{
 const m={id:'a',creator_id:'one',friend_id:'two',mode:'coop',status:'finished',result:{outcome:'together'}};
 assert.equal(resultFor(m,'two'),'together');
 assert.equal(resultFor({...m,status:'accepted'},'two'),'pending');
 assert.equal(resultFor({...m,result:{outcome:'creator'}},'two'),'loss');
 assert.equal(resultFor({...m,result:{outcome:'creator'}},'one'),'win');
 assert.equal(trophies([m],'one').find(t=>t.title==='Duo de choc').earned,true);
 assert.equal(trophies([m],'third').some(t=>t.earned),false);
 assert.equal(canClose({...m,status:'accepted',ends_on:'2026-12-15'},'2026-12-16'),false);
 assert.equal(canClose({...m,status:'accepted',ends_on:'2026-12-15'},'2026-12-17'),true);
});

import { bikeProgression } from '../src/store/bikeProgression.ts';
test('optional 2027 bicycle progression preserves phased training ranges',()=>{
 assert.deepEqual(bikeProgression('2026-12-14'),{first:25});
 assert.deepEqual(bikeProgression('2027-01-25'),{first:45});
 assert.deepEqual(bikeProgression('2027-02-15'),{first:45});
 assert.deepEqual(bikeProgression('2027-04-19'),{first:60});
 assert.deepEqual(bikeProgression('2027-06-07'),{first:45,second:75});
 assert.deepEqual(bikeProgression('2027-07-26'),{first:75,second:120});
 assert.equal(bikeProgression('2027-09-06'),null);
});

import { personalSessions,suggestLink,attachActivity,coachAnswer,passport } from '../src/store/coach.ts';
test('personal plan respects days, duration and at least one rest day',()=>{const p={from:'2026-12-21',days:[1,3,6],sports:['Course','Vélo','Natation'],priority:'Vélo',levels:{Course:'beginner',Vélo:'regular',Natation:'beginner',Force:'beginner'},minutes:30};const rows=personalSessions(p,p.from);assert.equal(rows.filter(s=>s.sport!=='Repos').length,3);assert.equal(rows[1].sport,'Vélo');assert.ok(rows.every(s=>s.minutes<=30));assert.deepEqual(parseData({...emptyData(),athleteProfiles:[p]}).athleteProfiles,[p]);});
test('Apple linking is conservative and never creates a second activity',()=>{const s={id:'b1',day:2,sport:'Vélo',title:'Vélo',minutes:25};const a={id:'apple-health:Vélo:1:2:uuid',sport:'Vélo',date:'2026-12-16',minutes:50,distance:20,note:''};const c=suggestLink([a],{},s,'2026-12-14:b1',a.date,[s]);assert.equal(c.adapted,true);const d=attachActivity({...emptyData(),activities:[a]},c);assert.equal(d.activities.length,1);assert.equal(d.activities[0].planKey,c.key);assert.equal(suggestLink([a,{...a,id:'apple-health:other'}],{},s,c.key,a.date,[s]),null);assert.equal(suggestLink(d.activities,{},s,c.key,a.date,[s]),null);assert.equal(passport([a],'2026').find(b=>b.title==='Cap 20 km à vélo').value,20);assert.match(coachAnswer(s,'how',{date:a.date,state:'injury'}),/Reporter/);});

import { canAutoLink,detachActivity,sessionSteps } from '../src/store/coach.ts';
test('automatic association refuses different distance and duration; detach keeps activity',()=>{const s={id:'b1',day:2,sport:'Vélo',title:'Vélo',minutes:25,distanceKm:10};const a={id:'apple-health:Vélo:1:2:uuid',sport:'Vélo',date:'2026-12-16',minutes:25,distance:20,note:''};const c=suggestLink([a],{},s,'2026-12-14:b1',a.date,[s]);assert.equal(canAutoLink(a,s,c,{}),false);const d=detachActivity(attachActivity({...emptyData(),activities:[a]},c),a.id);assert.equal(d.activities.length,1);assert.equal(d.activities[0].planKey,undefined);assert.equal(d.activities[0].ignorePlanLink,true);assert.equal(suggestLink(d.activities,{},s,c.key,a.date,[s]),null);assert.equal(sessionSteps(s).reduce((n,x)=>n+x.minutes,0),25);});

import { recentSportReference } from '../src/store/coach.ts';
test('coach personal reference uses recorded past workouts without a speed target',()=>{
 const rows=[{id:'a',sport:'Vélo',date:'2026-12-16',minutes:50,distance:20,note:''},{id:'b',sport:'Vélo',date:'2026-12-17',minutes:30,distance:15,note:''}];
 assert.equal(recentSportReference(rows,'Vélo','2026-12-16').bikeSpeed,24);
 assert.equal(recentSportReference(rows,'Course','2026-12-16'),null);
 assert.equal(recentSportReference(rows,'Vélo','2026-12-15'),null);
});

import { localCoachReply,detectTopic } from '../src/store/localCoach.ts';
test('local chat answers from actual session, with no external model',()=>{
 const session={id:'b1',day:2,sport:'Vélo',title:'Endurance douce',minutes:40};
 const ctx={session,advice:'10 min faciles, 25 min endurance, 5 min retour au calme.',date:'2026-12-16',activities:[{id:'a',sport:'Vélo',date:'2026-12-15',minutes:50,distance:20,note:''}]};
 assert.match(localCoachReply('Détaille ma séance',ctx),/25 min endurance/);
 assert.equal(detectTopic('À quelle vitesse rouler ?'),'intensity');
 assert.match(localCoachReply('Je n’ai que 20 min',ctx),/20 min/);
 assert.match(localCoachReply('Je n’ai que 10 min',ctx),/repos/);
 assert.match(localCoachReply('Mes dernières performances ?',ctx),/24 km\/h/);
 assert.match(localCoachReply('Puis-je utiliser un vélo d’intérieur ?',ctx),/vélo d’intérieur/);
 assert.match(localCoachReply('Quelle distance prévue ?',ctx),/Aucune distance/);
 assert.match(localCoachReply('Bonjour',ctx),/assistant de séance local/);
 assert.match(localCoachReply('Comment courir avec une douleur thoracique ?',ctx),/urgences/);
 assert.match(localCoachReply('Comment faire ?', {...ctx,check:{date:ctx.date,state:'injury'}}),/reporter/);
 assert.match(localCoachReply('C’est quoi le 30/30 ?',ctx),/30 secondes/);
});

import {reportOptions,moveSession,undoReport,applyRescheduledSessions} from '../src/store/reschedule.ts';
test('reporting preserves one session, does not complete it, and can undo across weeks',()=>{
 const s={id:'b1',day:2,sport:'Vélo',title:'Vélo',minutes:30};
 const source='2026-12-14:b1',d={...emptyData(),plan:{}};
 const option={date:'2026-12-22',week:'2026-12-21',day:1};
 const moved=moveSession(d,source,s,option,'2026-12-16','Facile');
 assert.ok(moved);
 assert.equal(applyRescheduledSessions([s],'2026-12-14',moved.plan).length,0);
 const target=applyRescheduledSessions([],'2026-12-21',moved.plan);
 assert.equal(target.length,1);assert.equal(target[0].day,1);assert.equal(target[0].minutes,30);
 assert.equal(moved.plan[moved.plan[source].rescheduledTo].status,undefined);
 assert.ok(parseData(moved));
 assert.equal(applyRescheduledSessions([s],'2026-12-14',undoReport(moved,source).plan).length,1);
 assert.equal(moveSession({...d,activities:[{id:'a',sport:'Vélo',date:'2026-12-16',minutes:30,note:'',planKey:source}]},source,s,option,'2026-12-16',''),null);
});
test('report choices exclude occupied days, competitions, and past days',()=>{
 const rows=[{key:'x',date:'2026-12-17',sport:'Course'}];
 const opts=reportOptions('source','2026-12-16','2026-12-16',rows,[{id:'a',date:'2026-12-18',sport:'Vélo',minutes:20,note:''}],[{id:'r',date:'2026-12-19',title:'Course',month:'2026-12',done:false}]);
 assert.ok(opts.some(o=>o.date==='2026-12-20'));assert.ok(opts.every(o=>!['2026-12-16','2026-12-17','2026-12-18','2026-12-19'].includes(o.date)));
});

test('moving a report again keeps only the last destination and blocks undo after completion',()=>{
 const s={id:'b1',day:2,sport:'Vélo',title:'Vélo',minutes:30},root='2026-12-14:b1';
 const first=moveSession(emptyData(),root,s,{date:'2026-12-19',week:'2026-12-14',day:5},'2026-12-16','Facile');
 const firstKey=first.plan[root].rescheduledTo;
 const row=applyRescheduledSessions([s],'2026-12-14',first.plan)[0];
 const next=moveSession(first,firstKey,row,{date:'2026-12-22',week:'2026-12-21',day:1},'2026-12-19','Facile');
 assert.equal(next.plan[firstKey],undefined);
 const key=next.plan[root].rescheduledTo;
 assert.equal(applyRescheduledSessions([s],'2026-12-14',next.plan).length,0);
 assert.equal(applyRescheduledSessions([],'2026-12-21',next.plan).length,1);
 assert.equal(undoReport({...next,plan:{...next.plan,[key]:{...next.plan[key],status:'done'}}},root),null);
 assert.equal(undoReport({...next,activities:[{id:'a',sport:'Vélo',date:'2026-12-22',minutes:30,note:'',planKey:key}]},root),null);
});

import {needsResults} from '../src/store/coach.ts';
test('completed workouts without recorded results stay visible until linked',()=>{
 const s={id:'a',sport:'Force',day:0,title:'Full body A',minutes:40},key='2026-12-14:a';
 assert.equal(needsResults(s,key,{[key]:{status:'done'}},[]),true);
 assert.equal(needsResults(s,key,{[key]:{status:'adapted'}},[]),true);
 assert.equal(needsResults(s,key,{[key]:{status:'missed'}},[]),false);
 assert.equal(needsResults(s,key,{},[]),false);
 assert.equal(needsResults(s,key,{[key]:{status:'done'}},[{id:'x',date:'2026-12-14',sport:'Force',minutes:40,note:'',planKey:key}]),false);
});

import {validPlace,weatherLabel,parseWeather,forecastURL} from '../src/store/weather.ts';
test('weather validates city and forecast without inventing rain probability',()=>{
 const p={name:'Tours',latitude:47.39,longitude:.69};assert.equal(validPlace(p),true);assert.equal(validPlace({...p,latitude:999}),false);assert.match(forecastURL(p),/forecast_days=1/);assert.equal(weatherLabel(95),'Orages');
 const raw={current:{temperature_2m:8,apparent_temperature:5,wind_speed_10m:14,weather_code:3,time:'2026-12-17T15:00'},daily:{time:['2026-12-17'],temperature_2m_min:[3],temperature_2m_max:[10],precipitation_probability_max:[null],sunset:['2026-12-17T17:10']}};
 assert.equal(parseWeather(raw).rain,null);assert.equal(parseWeather(raw).sunset,'17:10');assert.throws(()=>parseWeather({}));
});
