/* Shared browser-side exercise interpreter and two-view renderer. */
(function(w){
'use strict';
const NS='http://www.w3.org/2000/svg', RULES=[
['rest',/отдых|восстановлен|дыхательн[а-яёa-z0-9_]+\s+пауза/,1],
['wall_pushup',/отжиман.{0,30}(?:стен|вертикальн)|(?:стен|вертикальн).{0,30}отжиман/,.96],
['chair_dip',/обратн[а-яёa-z0-9_]*\s+отжиман|отжиман.{0,20}(?:стул|диван)/,.95],
['knee_plank',/планк.{0,30}колен/,.96],
['forearm_plank',/планк.{0,30}(?:предплеч|локт)/,.96],
['pushup',/отжиман/,.91],['plank',/планк/,.78],
['bridge',/ягодичн[а-яёa-z0-9_]*\s+мост|мостик|подъ[её]м\s+таза\s+л[её]жа/,.96],
['bird_dog',/птиц[а-яёa-z0-9_]*[- ]собак|разноим[её]нн[а-яёa-z0-9_]+\s+рук.{0,20}ног/,.94],
['crunch',/скручиван|подъ[её]м.{0,20}(?:корпус|лопат)|велосипед/,.9],
['lunge',/выпад|зашагиван/,.92],['squat',/присед/,.93],
['calf_raise',/подъ[её]м.{0,20}на\s+носк|икронож|ходьб.{0,15}(?:пятках|носках)/,.88],
['march',/ходьб.{0,30}(?:месте|колен)|высок[а-яёa-z0-9_]+\s+колен|марширов/,.91],
['burpee',/бурпи|берпи/,.9],
['seated_knee',/колен.{0,20}к\s+груд.{0,20}сидя|подтягиван.{0,20}колен.{0,20}сидя/,.9],
['cat_cow',/кошач|кошка[- ]корова|прогиб.{0,20}четвереньк/,.9],
['lateral_bend',/боков[а-яёa-z0-9_]+\s+наклон|наклон.{0,20}в\s+сторон/,.88],
['row',/тяг.{0,30}(?:эспандер|резинк|гантел|к\s+живот)|гребл/,.82],
['curl',/бицепс|сгибан.{0,20}рук/,.82],
['overhead_press',/жим.{0,20}(?:над\s+голов|плеч)|армейск[а-яёa-z0-9_]+\s+жим/,.82],
['arm_raise',/разведен.{0,20}рук|подъ[её]м.{0,20}рук|махи.{0,20}рук/,.8],
['hinge',/доброе\s+утро|румынск|станов[а-яёa-z0-9_]+\s+тяг|наклон.{0,20}впер[её]д/,.82]
];
const POSES={
standing:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,116],[145,150],[145,184],[145,198]],
squat:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,132],[132,150],[164,168],[164,198]],
lunge:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,120],[142,148],[122,176],[122,198]],
wall_pushup:[[160,34],[160,54],[160,70],[196,82],[228,98],[160,120],[145,152],[145,184],[145,198]],
pushup:[[250,108],[232,118],[214,128],[184,142],[158,154],[145,160],[108,166],[72,182],[38,194]],
plank:[[250,108],[232,118],[214,128],[184,142],[158,154],[145,160],[108,166],[72,182],[38,194]],
knee_plank:[[250,108],[232,118],[214,128],[184,142],[158,154],[145,160],[108,166],[102,188],[102,198]],
forearm_plank:[[250,108],[232,118],[214,128],[184,158],[158,174],[145,160],[108,166],[72,182],[38,194]],
bridge:[[42,174],[60,174],[78,174],[96,176],[112,180],[152,176],[174,178],[206,164],[230,194]],
bird_dog:[[220,126],[202,132],[184,138],[164,140],[144,142],[130,146],[112,150],[92,150],[72,150]],
crunch:[[82,166],[98,164],[114,162],[124,148],[132,136],[160,178],[178,180],[208,170],[230,194]],
march:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,116],[145,150],[176,154],[176,184]],
calf_raise:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,116],[145,150],[145,184],[145,190]],
burpee:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,116],[145,150],[145,184],[145,198]],
seated_knee:[[160,34],[160,54],[160,70],[136,94],[128,112],[160,116],[180,138],[202,128],[210,154]],
cat_cow:[[220,116],[204,124],[188,132],[168,140],[148,148],[130,148],[112,150],[92,150],[72,150]],
lateral_bend:[[160,34],[160,54],[172,70],[142,94],[130,112],[160,116],[145,150],[145,184],[145,198]],
row:[[160,34],[160,54],[160,70],[130,92],[140,116],[160,116],[145,150],[145,184],[145,198]],
curl:[[160,34],[160,54],[160,70],[136,94],[132,68],[160,116],[145,150],[145,184],[145,198]],
overhead_press:[[160,34],[160,54],[160,70],[136,34],[136,12],[160,116],[145,150],[145,184],[145,198]],
arm_raise:[[160,34],[160,54],[160,70],[194,56],[218,42],[160,116],[145,150],[145,184],[145,198]],
hinge:[[210,70],[194,80],[178,90],[148,108],[124,126],[160,124],[145,154],[145,184],[145,198]],
chair_dip:[[160,34],[160,54],[160,70],[130,104],[128,138],[160,140],[184,142],[212,158],[220,194]]
};
function normalize(ex){
 ex=typeof ex==='string'?{title:ex}:(ex||{});
 const title=String(ex.title||ex.name||ex.exercise||'').trim(),technique=String(ex.technique||ex.instructions||ex.description||'').trim();
 const equipment=String(ex.propRaw||ex.equipment||ex.inventory||'').trim(),muscles=String(ex.targetMuscle||ex.muscleRaw||ex.muscles||ex.targetMuscles||'').trim();
 const titleText=title.toLocaleLowerCase('ru'),all=(title+' '+technique+' '+equipment).toLocaleLowerCase('ru');
 let hit=RULES.find(r=>r[1].test(titleText))||RULES.find(r=>r[1].test(all));
 const props=[['wall',/стен/],['chair',/стул|диван/],['band',/эспандер|резинк/],['dumbbell',/гантел/],['mat',/коврик|пол/]];
 const groups=[['chest',/груд/],['back',/спин|широчайш/],['core',/пресс|кор|живот/],['shoulders',/плеч/],['arms',/бицепс|трицепс|рук/],['glutes',/ягодиц/],['legs',/бедр|квадрицепс/],['calves',/икр|голен/]];
 const muscleRegions=parseMuscleRegions(muscles);
 return {title,technique,equipment,targetMuscle:muscles,family:hit&&POSES[hit[0]]?hit[0]:null,confidence:hit?hit[2]:0,supported:Boolean(hit&&POSES[hit[0]]),prop:(props.find(x=>x[1].test(equipment||all))||['none'])[0],muscles:groups.filter(x=>x[1].test(muscles||all)).map(x=>x[0]),muscleRegions};
}
function parseMuscleRegions(text){
 const t=String(text||'').toLocaleLowerCase('ru'), found=[];
 const rules=[
 ['chest',/грудн|грудь|большая грудн/],['front_shoulder',/передн.{0,18}дельт|передн.{0,18}плеч/],
 ['side_shoulder',/средн.{0,18}дельт|боков.{0,18}плеч|средн.{0,18}пуч/],['rear_shoulder',/задн.{0,18}(?:дельт|пуч|част.{0,8}плеч)/],
 ['upper_back',/трапец|ромбовид|верхн.{0,18}спин/],['lats',/широчайш|боков.{0,18}спин/],
 ['lower_back',/разгибател.{0,18}позвоноч|поясничн|нижн.{0,18}спин/],
 ['abs',/прям.{0,18}мышц.{0,18}живот|пресс|передн.{0,18}поверхност.{0,18}живот/],
 ['obliques',/кос.{0,18}мышц.{0,18}живот|боков.{0,18}(?:поверхност|област).{0,18}корпус/],
 ['biceps',/бицепс|передн.{0,18}поверхност.{0,18}плеча/],['triceps',/трицепс|задн.{0,18}поверхност.{0,18}плеча/],
 ['forearms',/предплеч/],['glutes',/ягодич/],['quads',/квадрицепс|передн.{0,18}поверхност.{0,18}бедра/],
 ['hamstrings',/бицепс.{0,10}бедра|задн.{0,18}поверхност.{0,18}бедра|полусухожил|полуперепончат/],
 ['adductors',/приводящ|внутренн.{0,18}поверхност.{0,18}бедра/],['abductors',/отводящ|наружн.{0,18}поверхност.{0,18}бедра/],
 ['calves',/икронож|камбаловид|задн.{0,18}поверхност.{0,18}голени/],['tibialis',/передн.{0,18}поверхност.{0,18}голени|передн.{0,18}большеберц/]
 ];
 rules.forEach(([id,re])=>{if(re.test(t))found.push(id);});
 return found;
}
function el(tag,attrs){const n=document.createElementNS(NS,tag);Object.keys(attrs||{}).forEach(k=>n.setAttribute(k,attrs[k]));return n;}
function mix(a,b,t){return a+(b-a)*t;}
function smooth(t){return t*t*(3-2*t);}
function makeSvg(label,front,color){
 const s=el('svg',{viewBox:'0 0 320 220',role:'img','aria-label':label});
 s.appendChild(el('line',{x1:14,y1:202,x2:306,y2:202,stroke:color,'stroke-opacity':'.35','stroke-dasharray':'5 5','stroke-width':2}));
 s.appendChild(el('ellipse',{cx:160,cy:202,rx:55,ry:4,fill:'#000','fill-opacity':'.35'}));
 const far=el('g',{fill:color,'fill-opacity':'.18',stroke:color,'stroke-width':1.2,'stroke-linejoin':'round','opacity':'.48'});
 const near=el('g',{fill:color,'fill-opacity':'.42',stroke:color,'stroke-width':1.6,'stroke-linejoin':'round'});
 s.appendChild(far);s.appendChild(near);
 const f={},b={};
 ['torso','neck','upperArm','foreArm','thigh','shin'].forEach(k=>{f[k]=el('path',{});near.appendChild(f[k]);});
 ['upperArm','foreArm','thigh','shin'].forEach(k=>{b[k]=el('path',{});far.appendChild(b[k]);});
 const head=el('circle',{r:10,fill:color,'fill-opacity':'.22',stroke:color,'stroke-width':2});near.appendChild(head);
 const dots=Array.from({length:6},()=>{const d=el('circle',{r:3.3,fill:color,stroke:'#06152d','stroke-width':1.2});near.appendChild(d);return d;});
 const zones={};['chest','front_shoulder','side_shoulder','rear_shoulder','upper_back','lats','lower_back','abs','obliques','biceps','triceps','forearms','glutes','quads','hamstrings','adductors','abductors','calves','tibialis'].forEach(id=>{zones[id]=el('path',{'data-region':id,fill:'#fb923c','fill-opacity':'0',stroke:'#fde68a','stroke-opacity':'0','stroke-width':'.8'});s.appendChild(zones[id]);});
 return {s,front,f,b,head,dots,zones};
}
function capsule(a,b,r1,r2){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const mx=(a[0]+b[0])*.5,my=(a[1]+b[1])*.5,rm=(r1+r2)*.55;
 const f=(x,y)=>Number(x).toFixed(1)+','+Number(y).toFixed(1);
 return 'M'+f(a[0]+nx*r1,a[1]+ny*r1)+' Q'+f(mx+nx*rm,my+ny*rm)+' '+f(b[0]+nx*r2,b[1]+ny*r2)+
 ' A'+r2+','+r2+' 0 0 1 '+f(b[0]-nx*r2,b[1]-ny*r2)+' Q'+f(mx-nx*rm,my-ny*rm)+' '+f(a[0]-nx*r1,a[1]-ny*r1)+
 ' A'+r1+','+r1+' 0 0 1 '+f(a[0]+nx*r1,a[1]+ny*r1)+' Z';
}
function offsetSegment(a,b,offset){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 return [[a[0]+nx*offset,a[1]+ny*offset],[b[0]+nx*offset,b[1]+ny*offset]];
}
function ellipsePath(cx,cy,rx,ry){
 return 'M'+(cx-rx)+','+cy+' a'+rx+','+ry+' 0 1 0 '+(2*rx)+',0 a'+rx+','+ry+' 0 1 0 '+(-2*rx)+',0 Z';
}
function draw(v,p){
 let q=p.map(x=>x.slice());
 if(v.front){
  const shoulder=q[2],elbow=q[3],wrist=q[4],pelvis=q[5],hip=q[6],knee=q[7],ankle=q[8];
  q[0]=[160,q[0][1]];q[1]=[160,q[1][1]];q[2]=[160,shoulder[1]];
  q[3]=[160-Math.max(13,Math.abs(elbow[0]-shoulder[0])*.65),elbow[1]];
  q[4]=[160-Math.max(22,Math.abs(wrist[0]-shoulder[0])*.8),wrist[1]];
  q[5]=[160,pelvis[1]];q[6]=[160-Math.max(12,Math.abs(hip[0]-pelvis[0])*.6),hip[1]];
  q[7]=[160-Math.max(15,Math.abs(knee[0]-hip[0])*.6),knee[1]];
  q[8]=[160-Math.max(15,Math.abs(ankle[0]-knee[0])*.6),ankle[1]];
 }
 const [h,n,sh,elbow,wrist,pelvis,hip,knee,ankle]=q,mirror=a=>[320-a[0],a[1]],line=(a,b)=>'M'+a[0]+','+a[1]+' L'+b[0]+','+b[1];
 v.f.torso.setAttribute('d',capsule(pelvis,sh,v.front?15:12,v.front?12:9));
 v.f.neck.setAttribute('d',capsule(sh,n,5,4));
 v.f.upperArm.setAttribute('d',capsule(sh,elbow,7,5));
 v.f.foreArm.setAttribute('d',capsule(elbow,wrist,5,3.8));
 v.f.thigh.setAttribute('d',capsule(pelvis,knee,v.front?10:9,6));
 v.f.shin.setAttribute('d',capsule(knee,ankle,6,3.8));
 v.b.upperArm.setAttribute('d',capsule(mirror(sh),mirror(elbow),7,5));
 v.b.foreArm.setAttribute('d',capsule(mirror(elbow),mirror(wrist),5,3.8));
 v.b.thigh.setAttribute('d',capsule(mirror(pelvis),mirror(knee),v.front?10:9,6));
 v.b.shin.setAttribute('d',capsule(mirror(knee),mirror(ankle),6,3.8));
 v.head.setAttribute('cx',h[0]);v.head.setAttribute('cy',h[1]);
 [sh,elbow,wrist,hip,knee,ankle].forEach((a,i)=>{v.dots[i].setAttribute('cx',a[0]);v.dots[i].setAttribute('cy',a[1]);});
 const m=a=>[320-a[0],a[1]];
 const zone=(id,a,b,r1,r2,offset=0)=>{
  const shifted=offset?offsetSegment(a,b,offset):[a,b];
  v.zones[id].setAttribute('d',capsule(shifted[0],shifted[1],r1,r2)+(v.front?' '+capsule(m(shifted[0]),m(shifted[1]),r1,r2):''));
 };
 const patch=(id,cx,cy,rx,ry)=>{
  const d=ellipsePath(cx,cy,rx,ry);
  v.zones[id].setAttribute('d',d+(v.front?' '+ellipsePath(320-cx,cy,rx,ry):''));
 };
 const mid=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 if(v.front){
  patch('chest',152,84,5.2,7.2);
  patch('abs',160,101,4.8,11);
  patch('obliques',145,100,2.3,9);
  patch('front_shoulder',151,73,4.1,6.2);
  patch('side_shoulder',146,77,2.8,4.4);
  zone('biceps',sh,elbow,2.8,2.1,-2.4);
  zone('forearms',elbow,wrist,2.4,1.8,-1.2);
  zone('quads',hip,knee,5.4,3.8,-1.4);
  zone('adductors',hip,knee,2.1,1.6,-3.6);
  zone('abductors',hip,knee,2.0,1.5,3.4);
  zone('calves',knee,ankle,2.8,2,-1.1);
  zone('tibialis',knee,ankle,1.8,1.3,2.1);
 }else{
  zone('chest',mid(sh,pelvis,.13),mid(sh,pelvis,.39),3.2,4,-4.2);
  zone('upper_back',mid(sh,pelvis,.08),mid(sh,pelvis,.47),3.8,4.8,3.4);
  zone('lats',mid(sh,pelvis,.36),mid(sh,pelvis,.76),3.7,3.1,5.2);
  zone('lower_back',mid(sh,pelvis,.57),pelvis,2.4,2,-2.2);
  zone('glutes',pelvis,hip,5.2,3.8,1.2);
  zone('quads',hip,knee,3.6,2.8,-2.2);
  zone('hamstrings',m(hip),m(knee),3.8,2.8,1.8);
  zone('calves',knee,ankle,2.5,1.8,1.4);
  zone('biceps',sh,elbow,2.5,1.8,-2.1);
  zone('triceps',m(sh),m(elbow),2.8,2,-2.4);
  zone('forearms',elbow,wrist,2,1.5,-1.4);
  zone('front_shoulder',sh,elbow,3.2,2.4,-2.5);
  zone('rear_shoulder',m(sh),m(elbow),3.2,2.4,-2.5);
  zone('obliques',mid(sh,pelvis,.48),mid(sh,pelvis,.82),1.9,1.8,-4.2);
  zone('adductors',hip,knee,1.8,1.3,-3.1);
  zone('abductors',m(hip),m(knee),1.8,1.3,-3.1);
  zone('tibialis',knee,ankle,1.6,1.2,-2.4);
 }
 }
}
function create(ex,opts){
 const model=normalize(ex),host=opts&&opts.host;if(!host)throw Error('ExerciseVisualizer.create requires host');
 const color=opts&&opts.theme==='gold'?'#fbbf24':'#38bdf8';host.innerHTML='';
 const wrap=document.createElement('div');wrap.className='bb-ev-views';
 const views=[makeSvg('Вид сбоку',false,color),makeSvg('Вид спереди',true,color)];
 views.forEach((v,i)=>{const panel=document.createElement('div');panel.className='bb-ev-panel';const cap=document.createElement('span');cap.className='bb-ev-caption';cap.textContent=i?'СПЕРЕДИ':'СБОКУ';panel.appendChild(cap);panel.appendChild(v.s);wrap.appendChild(panel);});
 const regionNames={chest:'Грудь',front_shoulder:'Передняя дельта',side_shoulder:'Средняя дельта',rear_shoulder:'Задняя дельта',upper_back:'Верх спины',lats:'Широчайшие',lower_back:'Поясница',abs:'Пресс',obliques:'Косые мышцы',biceps:'Бицепс',triceps:'Трицепс',forearms:'Предплечья',glutes:'Ягодичные',quads:'Квадрицепс',hamstrings:'Задняя поверхность бедра',adductors:'Внутренняя поверхность бедра',abductors:'Наружная поверхность бедра',calves:'Икроножные',tibialis:'Передняя поверхность голени'};
 if(model.muscleRegions.length){const legend=document.createElement('div');legend.className='bb-ev-legend';legend.textContent='Подсвеченные зоны: '+model.muscleRegions.map(id=>regionNames[id]).filter(Boolean).join(' · ');host.appendChild(legend);}
 const style=document.createElement('style');style.textContent='.bb-ev-views{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;height:100%;min-height:180px}.bb-ev-panel{position:relative;min-width:0;min-height:0;border:1px solid rgba(125,211,252,.2);border-radius:12px;background:linear-gradient(160deg,rgba(8,28,52,.9),rgba(2,8,23,.7));overflow:hidden}.bb-ev-panel svg{width:100%;height:100%;display:block}.bb-ev-caption{position:absolute;top:7px;left:8px;z-index:1;font:700 10px system-ui;letter-spacing:.12em;color:rgba(226,242,255,.7)}.bb-ev-legend{grid-column:1/-1;margin-top:6px;padding:7px 10px;border:1px solid rgba(251,146,60,.35);border-radius:8px;color:#fed7aa;background:rgba(124,45,18,.18);font:600 11px/1.45 system-ui}.bb-ev-status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:#fecaca;font:600 13px/1.45 system-ui;background:rgba(2,8,23,.82);z-index:3}@media(max-width:520px){.bb-ev-views{gap:4px}.bb-ev-caption{font-size:9px;top:5px;left:6px}}';
 host.appendChild(wrap);host.appendChild(style);
 let status=null;
 if(!model.supported||model.confidence<.72){status=document.createElement('div');status.className='bb-ev-status';status.textContent='Движение не распознано с достаточной уверенностью. Анимация отключена, чтобы не показывать неправильную технику.';host.appendChild(status);}
 const base=model.supported?POSES[model.family]:POSES.standing;
 const target=base.map(p=>p.slice());
 const tweaks={squat:[[5,1,14],[6,0,-9],[7,0,18],[7,1,-10]],lunge:[[5,1,8],[7,0,-16],[7,1,-6]],wall_pushup:[[3,0,-8],[4,0,-14]],pushup:[[3,0,8],[4,0,14]],plank:[[3,0,8],[4,0,14]],knee_plank:[[3,0,8]],forearm_plank:[[3,0,8]],bridge:[[5,1,-18],[6,1,-18]],calf_raise:[[8,1,-8]],march:[[7,1,-22],[7,0,12]],arm_raise:[[3,1,-18],[4,1,-35]],overhead_press:[[3,1,-15],[4,1,-25]],curl:[[4,1,-22]],hinge:[[0,0,16],[1,0,16],[2,0,12]],lateral_bend:[[0,0,16],[1,0,10],[2,0,8]],cat_cow:[[5,1,-7],[2,1,-7]],seated_knee:[[7,0,-18],[7,1,-18]]};
 (tweaks[model.family]||[]).forEach(a=>target[a[0]][a[1]]+=a[2]);
 function update(progress,effort,resting){
  if(status)return;const t=resting?0:smooth(Math.max(0,Math.min(1,progress||0)));
  const points=base.map((p,i)=>[mix(p[0],target[i][0],t),mix(p[1],target[i][1],t)]);views.forEach(v=>{draw(v,points);Object.entries(v.zones).forEach(([id,node])=>{const active=model.muscleRegions.includes(id);node.setAttribute('fill-opacity',active?'.72':'0');node.setAttribute('stroke-opacity',active?'.95':'0');});});
 }
 if(!status)update(0,0,false);
 return {model,update,destroy(){host.innerHTML='';}};
}
w.ExerciseVisualizer={version:'1.1.0',normalize,classify:normalize,create,parseMuscleRegions};
})(window);