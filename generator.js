import {today,parse,monday,shift,defaultAvailability} from '../core/utils.js';
// Pure computation: no DOM, no Firebase. Each output has a stable plan ID.
export function generatePlan({profile,goals,startDate=today()}){
 const future=goals.filter(g=>g.date>=startDate).sort((a,b)=>a.date.localeCompare(b.date));
 const primary=future.find(g=>g.priority==='A')||future.find(g=>g.priority==='B');
 if(!primary)throw Error('Voeg eerst een toekomstig A- of B-doel toe.');
 const horizon=Math.round((parse(primary.date)-parse(startDate))/86400000);
 if(horizon<28)throw Error('Het hoofddoel ligt minder dan vier weken weg.');
 const first=monday(startDate),last=monday(primary.date),weeks=Math.floor((parse(last)-parse(first))/604800000)+1;
 const milestones=future.filter(g=>g.date<=primary.date&&g.id!==primary.id);
 const a=profile.availability||defaultAvailability(),runHr=Number(profile.runHr)||180,bikeHr=Number(profile.bikeHr)||175,ftp=Number(profile.ftp)||0;
 const runZ2=`Z2 ${Math.round(runHr*.65)}-${Math.round(runHr*.75)} bpm`,bikeZ2=`Z2 ${Math.round(bikeHr*.65)}-${Math.round(bikeHr*.75)} bpm`;
 const baseKm=Math.max(10,Math.min(65,Number(profile.runKm)||20)),planned=[],warnings=[],occupied=new Set();
 const add=(day,kind,title,details,minutes,w)=>{
  if(!day||!Number.isInteger(day.i))return;
  const date=shift(first,w*7+day.i);
  if(date>primary.date||date<startDate||occupied.has(`${date}|${kind}`))return;
  if(day.minutes<minutes){warnings.push(`${date}: ${title} past niet in ${day.minutes} min.`);return;}
  planned.push({id:crypto.randomUUID(),date,kind,title,details,done:false,notes:'',generated:true});occupied.add(`${date}|${kind}`);
 };
 for(let w=0;w<weeks;w++){
  const ws=shift(first,w*7),remaining=Math.max(0,Math.ceil((parse(primary.date)-parse(ws))/604800000));
  const taper=remaining<=2,recovery=w%4===3,phase=taper?'Afbouw':remaining<=8?'Wedstrijdspecifiek':remaining<=16?'Opbouw':'Basis';
  const km=Math.round(baseKm*(taper?.55:recovery?.75:Math.min(1.5,1+w*.018)));
  const days=a.map((d,i)=>({...d,i})).filter(d=>d.minutes>=20);
  const runners=days.filter(d=>d.sports.includes('run')),bikers=days.filter(d=>d.sports.includes('bike')),swimmers=days.filter(d=>d.sports.includes('swim')),strength=days.filter(d=>d.sports.includes('strength'));
  const milestone=milestones.find(g=>g.date>=ws&&g.date<=shift(ws,6));
  if(milestone)planned.push({id:crypto.randomUUID(),date:milestone.date,kind:'race',title:milestone.name,details:`Tussendoel ${milestone.priority}: ${milestone.type}, ${milestone.target||'op gevoel'}. Plan herstel.`,done:false,notes:'',generated:true});
  const long=runners.at(-1);
  if(long){const longKm=Math.min(primary.type==='10k'?14:primary.type==='half'?22:32,Math.max(6,Math.round(km*.34))),duration=Math.round(longKm*(profile.experience==='advanced'?5.5:6.3)),longDate=shift(first,w*7+long.i);
   if(!milestone||Math.abs((parse(milestone.date)-parse(longDate))/86400000)>2)add(long,'run',`${phase}: lange duurloop ${longKm} km`,`Rustig, ${runZ2}; circa ${duration} min.`,duration,w);
   const other=runners.filter(d=>d.i!==long.i);
   if(other.length){const quality=!recovery&&!taper&&!milestone&&w>1;add(other[0],'run',quality?`${phase}: tempoblokken`:'Rustige duurloop',quality?'10 min inlopen, 3 x 6 min stevig maar beheerst, 3 min rustig, uitlopen.':'40-50 min rustig, '+runZ2,quality?55:45,w);}
   for(const d of other.slice(1,3))add(d,'run',`${phase}: rustige duurloop`,`35-50 min ${runZ2}`,45,w);
  }
  const tri=primary.type==='70.3'||milestones.some(g=>g.type==='70.3'&&g.date>=ws);
  if(tri){for(const d of bikers.slice(0,2))add(d,'bike',`${phase}: duurfietsen`,`${bikeZ2}; ${ftp?Math.round(ftp*.56)+'-'+Math.round(ftp*.7)+' W; ':''}rustig fietsen.`,Math.min(d.minutes,remaining<=8?180:90),w);for(const d of swimmers.slice(0,2))add(d,'swim',`${phase}: zwemmen`,'1.200-2.500 m techniek en rustige duur, RPE 2-4.',Math.min(d.minutes,60),w);}else if(bikers.length)add(bikers[0],'bike','Rustige fietsduur',`45-75 min ${bikeZ2}`,Math.min(bikers[0].minutes,60),w);
  if(strength.length)add(strength[0],'strength','Loopgerichte kracht','25-30 min split squat, kuit, heupstabiliteit, dead bug en zijplank.',Math.min(strength[0].minutes,30),w);
 }
 planned.push({id:crypto.randomUUID(),date:primary.date,kind:'race',title:primary.name,details:`HOOFDDOEL ${primary.priority}: ${primary.type}. Richttijd ${primary.target||'niet ingevuld'}.`,done:false,notes:'',generated:true});
 return {primary,milestones,weeks,warnings,sessions:planned.sort((a,b)=>a.date.localeCompare(b.date)),start:first,end:primary.date};
}
