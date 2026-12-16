// Calendar-based study activity, independent of Chrome. Each card contributes
// at most one unit per local calendar day, even if studied in both modes.
export const DEFAULT_GOAL=10;
export function dayKey(value=Date.now()){
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return '';
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function normalizeGoal(value){const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=100?n:DEFAULT_GOAL;}
export function studyDays(card){
  const days=new Set(Array.isArray(card.studyDays)?card.studyDays.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)):[]);
  // Older versions stored only the most recent review date. Preserve that
  // known fact; do not reconstruct unknown historic activity.
  if(Number.isFinite(card.lastReview)){const old=dayKey(card.lastReview);if(old)days.add(old);}
  return [...days].sort();
}
export function recordStudy(card,now=Date.now()){
  const day=dayKey(now);if(!day)throw Error('Geçersiz çalışma tarihi.');
  const days=new Set(studyDays(card));days.add(day);
  return {...card,studyDays:[...days].sort().slice(-366)};
}
function dateOffset(now,offset){const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return d;}
export function activityStats(cards,now=Date.now()){
  const counts=new Map();
  for(const card of cards)for(const day of studyDays(card))counts.set(day,(counts.get(day)||0)+1);
  const today=dayKey(now);
  const week=Array.from({length:7},(_,i)=>{
    const date=dateOffset(now,i-6),day=dayKey(date);
    return {day,count:counts.get(day)||0,label:date.toLocaleDateString('tr-TR',{weekday:'short'}),date:date.toLocaleDateString('tr-TR',{day:'numeric',month:'long'})};
  });
  let streak=0,offset=counts.has(today)?0:-1;
  while(offset>=-366&&counts.has(dayKey(dateOffset(now,offset)))){streak++;offset--;}
  return {today:counts.get(today)||0,streak,week};
}
