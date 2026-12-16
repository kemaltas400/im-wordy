// Local, curated English inflection data. No network or guessed irregular forms.
// Display convention: slash separates accepted variants, not extra tenses.
const IRREGULAR=`
be|was / were|been|am is are being
have|had|had|has having
do|did|done|does doing
arise|arose|arisen
awake|awoke|awoken
bear|bore|borne / born
beat|beat|beaten
become|became|become
begin|began|begun
bend|bent|bent
bet|bet|bet
bind|bound|bound
bite|bit|bitten
bleed|bled|bled
blow|blew|blown
break|broke|broken
breed|bred|bred
bring|brought|brought
build|built|built
burn|burned / burnt|burned / burnt
burst|burst|burst
buy|bought|bought
cast|cast|cast
catch|caught|caught
choose|chose|chosen
cling|clung|clung
come|came|come
cost|cost|cost
creep|crept|crept
cut|cut|cut
deal|dealt|dealt
dig|dug|dug
draw|drew|drawn
dream|dreamed / dreamt|dreamed / dreamt
drink|drank|drunk
drive|drove|driven
dwell|dwelt / dwelled|dwelt / dwelled
eat|ate|eaten
fall|fell|fallen
feed|fed|fed
feel|felt|felt
fight|fought|fought
find|found|found
fit|fit / fitted|fit / fitted
flee|fled|fled
fling|flung|flung
fly|flew|flown
forbid|forbade|forbidden
forecast|forecast / forecasted|forecast / forecasted
forget|forgot|forgotten
forgive|forgave|forgiven
freeze|froze|frozen
get|got|got / gotten
give|gave|given
go|went|gone|goes
grow|grew|grown
hang|hung|hung
hear|heard|heard
hide|hid|hidden
hit|hit|hit
hold|held|held
hurt|hurt|hurt
keep|kept|kept
kneel|knelt / kneeled|knelt / kneeled
know|knew|known
lay|laid|laid
lead|led|led
lean|leaned / leant|leaned / leant
leap|leaped / leapt|leaped / leapt
learn|learned / learnt|learned / learnt
leave|left|left
lend|lent|lent
let|let|let
lie|lay|lain|lying
light|lit / lighted|lit / lighted
lose|lost|lost
make|made|made
mean|meant|meant
meet|met|met
mistake|mistook|mistaken
overcome|overcame|overcome
overtake|overtook|overtaken
pay|paid|paid
prove|proved|proved / proven
put|put|put
quit|quit / quitted|quit / quitted
read|read|read
ride|rode|ridden
ring|rang|rung
rise|rose|risen
run|ran|run
say|said|said
see|saw|seen|seeing
seek|sought|sought
sell|sold|sold
send|sent|sent
set|set|set
sew|sewed|sewn / sewed
shake|shook|shaken
shed|shed|shed
shine|shone / shined|shone / shined
shoot|shot|shot
show|showed|shown / showed
shrink|shrank / shrunk|shrunk
shut|shut|shut
sing|sang|sung
sink|sank / sunk|sunk
sit|sat|sat
slay|slew|slain
sleep|slept|slept
slide|slid|slid
smell|smelled / smelt|smelled / smelt
sow|sowed|sown / sowed
speak|spoke|spoken
speed|sped / speeded|sped / speeded
spell|spelled / spelt|spelled / spelt
spend|spent|spent
spill|spilled / spilt|spilled / spilt
spin|spun|spun
spit|spat / spit|spat / spit
split|split|split
spread|spread|spread
spring|sprang / sprung|sprung
stand|stood|stood
steal|stole|stolen
stick|stuck|stuck
sting|stung|stung
stink|stank / stunk|stunk
stride|strode|stridden
strike|struck|struck / stricken
strive|strove / strived|striven / strived
swear|swore|sworn
sweep|swept|swept
swim|swam|swum
swing|swung|swung
take|took|taken
teach|taught|taught
tear|tore|torn
tell|told|told
think|thought|thought
throw|threw|thrown
thrust|thrust|thrust
tread|trod|trodden / trod
understand|understood|understood
undertake|undertook|undertaken
undo|undid|undone
upset|upset|upset
wake|woke|woken
wear|wore|worn
weave|wove|woven
weep|wept|wept
win|won|won
wind|wound|wound
withdraw|withdrew|withdrawn
withstand|withstood|withstood
wring|wrung|wrung
write|wrote|written
`.trim();
const REGULAR='inform surrender advance anticipate astonish behave betray collapse conclude confuse contain convince dare defeat defend delay demand deserve determine disappear disguise embrace emerge explore focus glance handle heal hesitate ignore inspire intend interrupt judge lack linger maintain occur persist persuade pretend recover regret remind rescue resolve ruin struggle succeed suffer suspect survive vanish wander whisper wonder yield translate pronounce rule review end abandon absorb accept accomplish achieve act adapt add admire admit adopt advise afford agree allow answer appear apply argue arrive ask avoid bake believe belong borrow call carry cause celebrate change check choose claim clean climb close collect compare complete consider continue cook copy count create cry dance decide deliver deny depend describe destroy develop die discover discuss divide doubt dream drop earn educate enjoy enter escape examine expect explain fail finish fix follow force found gather guess happen hate help hope identify imagine improve include increase insist introduce invent invite join jump kill kiss laugh like listen live look love manage marry matter measure mention miss move need notice obey observe offer open order own paint pass perform pick plan play point practice practise prefer prepare present prevent promise protect provide pull push question raise reach realize receive recognize reduce refuse remain remember remove repair repeat reply report request require reserve return reveal risk save search seem select serve share shop shout sign smile solve start stay stop study suggest support surprise talk taste thank touch train travel treat trust try turn type understand unite use visit wait walk want warn wash watch welcome wish work worry wound';
const doubled=new Set('admit drop plan prefer stop shop clap nod rob grab skip slip trip beg hug drag fit get run sit begin swim win forget put cut hit let set quit shut dig spin spit slip stir occur refer regret permit commit control'.split(' '));
const normalize=s=>String(s??'').trim().toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
const wordForm=/^[a-z]+(?:-[a-z]+)*(?: [a-z]+(?:-[a-z]+)*){0,2}$/;
const variants=s=>normalize(s).split(/\s*\/\s*/).filter(Boolean);
const formString=s=>{const parts=variants(s);return parts.length&&parts.length<=3&&parts.every(p=>p.length<=60&&wordForm.test(p))?[...new Set(parts)].join(' / '):'';};
const third=v=>v==='have'?'has':v==='be'?'is':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ies':/(?:s|x|z|ch|sh|o)$/.test(v)?v+'es':v+'s';
const ing=v=>v==='be'?'being':/ie$/.test(v)?v.slice(0,-2)+'ying':/[^e]e$/.test(v)&&!/(?:ye|oe)$/.test(v)?v.slice(0,-1)+'ing':doubled.has(v)?v+v.at(-1)+'ing':v+'ing';
const regularPast=v=>/e$/.test(v)?v+'d':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ied':doubled.has(v)?v+v.at(-1)+'ed':/c$/.test(v)?v+'ked':v+'ed';
const entries=IRREGULAR.split('\n').map(line=>{const [v1,v2,v3,extra='']=line.split('|');return {v1,v2,v3,extra:extra.split(' ').filter(Boolean)};});
for(const v1 of REGULAR.split(' '))if(!entries.some(e=>e.v1===v1))entries.push({v1,v2:regularPast(v1),v3:regularPast(v1),extra:[]});
entries.push({v1:'lie',v2:'lied',v3:'lied',extra:['lying']},{v1:'saw',v2:'sawed',v3:'sawn / sawed',extra:[]});
const modalPairs={can:'could',could:'can',may:'might',might:'may',will:'would',would:'will',shall:'should',should:'shall',must:'',ought:'',need:'',dare:''};
const modals=new Set(['can','could','may','might','will','would','shall','should','must','ought']);
const negatives={"can't":'can',"cannot":'can',"couldn't":'could',"won't":'will',"wouldn't":'would',"shan't":'shall',"shouldn't":'should',"mustn't":'must',"mightn't":'might',"mayn't":'may',"isn't":'is',"aren't":'are',"wasn't":'was',"weren't":'were',"haven't":'have',"hasn't":'has',"hadn't":'had',"don't":'do',"doesn't":'does',"didn't":'did',"needn't":'need',"daren't":'dare'};
export const isModalWord=word=>modals.has(negatives[normalize(word)]||normalize(word));
export function sanitizeVerbForms(input){
 if(!input||typeof input!=='object')return null;
 const v1=formString(input.v1);if(!v1||v1.includes(' / '))return null;
 if(input.modal===true){
  if(!/^(?:can|could|may|might|will|would|shall|should|must|ought|need|dare)(?: to)?$/.test(v1))return null;
  return {v1,v2:'',v3:'',modal:true,related:modalPairs[v1.split(' ')[0]]||''};
 }
 const v2=formString(input.v2),v3=formString(input.v3);
 if(!v2||!v3)return null;
 return {v1,v2,v3,modal:false};
}
const index=new Map();
for(const entry of entries){
 const {v1,v2,v3,extra}=entry;
 for(const surface of new Set([v1,...variants(v2),...variants(v3),third(v1),ing(v1),...extra])){
  const group=index.get(surface)||[];group.push(entry);index.set(surface,group);
 }
}
function appendParticle(forms,tail){
 if(!tail)return sanitizeVerbForms(forms);
 const add=s=>variants(s).map(v=>v+' '+tail).join(' / ');
 return sanitizeVerbForms({...forms,v1:add(forms.v1),v2:add(forms.v2),v3:add(forms.v3)});
}
const phrasalParticles=new Set('up down out in off on over away back through along around apart together by for with into after across about'.split(' '));
const phrasalOK=tail=>!tail||tail.split(' ').length<=2&&tail.split(' ').every(w=>phrasalParticles.has(w));
export function knownVerbForms(surface,{lemma='',past='',kind=''}={}){
 const value=normalize(surface).replace(/^[^a-z]+|[^a-z']+$/g,'');
 const [first,...tailParts]=value.split(' '),tail=tailParts.join(' ');
 if(!first||(!phrasalOK(tail)&&!(first==='ought'&&tail==='to')))return null;
 const simple=negatives[first]||first;
 if(modals.has(simple)||kind==='modal'&&['need','dare'].includes(simple)){
  if(tail&&!(simple==='ought'&&tail==='to'))return null;
  return sanitizeVerbForms({v1:simple,modal:true});
 }
 let options=index.get(simple)||[];
 const proposed=normalize(lemma).split(' ')[0];
 if(proposed&&options.length>1){options=options.filter(e=>e.v1===proposed);}
 if(options.length>1&&past){const p=variants(past)[0]?.split(' ')[0];options=options.filter(e=>variants(e.v2).includes(p));}
 // Homographs such as found (find/found) or saw (see/saw) need context.
 if(options.length!==1)return null;
 return appendParticle(options[0],tail);
}
export function resolveVerbForms(surface,hint={}){
 const known=knownVerbForms(surface,hint);if(known)return known;
 // If the model mistakenly identifies the lemma, do not replace known forms
 // with inconsistent model output.
 const [head,...rest]=normalize(surface).split(' ');
 if(index.has(negatives[head]||head)||isModalWord(head))return null;
 const proposed=sanitizeVerbForms({v1:hint.lemma||hint.v1,v2:hint.past||hint.v2,v3:hint.participle||hint.v3,modal:hint.modal});
 if(!proposed||proposed.modal)return null;
 const [base,...particles]=proposed.v1.split(' '),tail=particles.join(' ');
 if(tail!==rest.join(' ')||!phrasalOK(tail))return null;
 const canDouble=/[^aeiou][aeiou][b-df-hj-np-tv-z]$/.test(base)&&!/[wxy]$/.test(base);
 const allowed=new Set([regularPast(base),...(canDouble?[base+base.at(-1)+'ed']:[])]);
 const past=variants(proposed.v2),part=variants(proposed.v3);
 if(!past.length||past.join('/')!==part.join('/')||!past.every(v=>allowed.has(v.split(' ')[0])&&v.split(' ').slice(1).join(' ')===tail))return null;
 const valid=new Set([base,third(base),ing(base),...(canDouble?[base+base.at(-1)+'ing']:[]),...past.map(v=>v.split(' ')[0])]);
 return valid.has(head)?proposed:null;
}
export const formsLabel=forms=>forms?forms.modal?'Modal · V1 '+forms.v1+' · V2 — · V3 —'+(forms.related?' · İlişkili: '+forms.related:''):'V1 '+forms.v1+' · V2 '+forms.v2+' · V3 '+forms.v3:'';
