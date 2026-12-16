'use strict';
const KEY='a365', $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00:00'), br=s=>s.split('-').reverse().join('/');
const addDays=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date());
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return Number.isFinite(n)&&n>=0?n:null};
const fresh=()=>({v:1,cfg:{water:3000,protein:130,kcal:{},notify:false},workouts:{},food:{},water:{},body:[],cardio:[],daily:{}});
let S=fresh();
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.v===1)S={...fresh(),...r,cfg:{...fresh().cfg,...r.cfg}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Não foi possível salvar. Exporte um backup.')}}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,4000)}

/* fotos em IndexedDB */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('a365',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function photos(mode,fn){const db=await idb();return new Promise((ok,no)=>{const tx=db.transaction('photos',mode),q=fn(tx.objectStore('photos'));tx.oncomplete=()=>ok(q&&q.result);tx.onerror=()=>no(tx.error)})}
function shrink(file){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{const k=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.8))};i.onerror=no;i.src=u})}

/* plano */
const phaseOf=d=>PLAN.phases.find(p=>d>=p.a&&d<=p.b)||(d<PLAN.start?PLAN.phases[0]:PLAN.phases[6]);
const kindOf=d=>PLAN.week[date(d).getDay()];
const kindName=k=>PLAN.sessions[k]||(k==='run'?'Corrida leve':'Descanso');
const kcalGoal=p=>S.cfg.kcal[p.id]||p.kcal;
const exList=(k,d)=>PLAN.ex[k].map(e=>{const p=phaseOf(d);return {id:e[0],n:e[1],sets:p.sets?Math.min(p.sets,e[2]):e[2],lo:e[3],hi:e[4],rest:e[5],load:e[6],tip:e[7],inc:e[8]}});
const macros=(f,q)=>{const x=PLAN.foods[f],k=x[5]?q:q/100;return [x[1]*k,x[2]*k,x[3]*k,x[4]*k]};
const sum=a=>a.reduce((t,m)=>t.map((v,i)=>v+m[i]),[0,0,0,0]);
function items(meal,d){const adj=PLAN.adjust[phaseOf(d).id]||{},sw=S.food[d]?.sw||{};return meal.i.map(([f,q],i)=>{const key=meal.id+':'+i;q=adj[key]??q;const base=f;if(sw[key]&&PLAN.swaps[f]?.[sw[key]]){q=Math.round(q*PLAN.swaps[f][sw[key]]*10)/10;f=sw[key]}return{key,f,q,base}}).filter(x=>x.q>0)}
function eaten(d){const day=S.food[d];if(!day)return[0,0,0,0];return sum([...PLAN.meals.filter(m=>day.done?.[m.id]).map(m=>day.done[m.id]),...(day.extra||[]).map(e=>e.m)])}
const dayFood=d=>S.food[d]||(S.food[d]={done:{},sw:{},extra:[]});

/* sessão */
const wkey=(d,k)=>d+'|'+k;
function history(exId,before){return Object.entries(S.workouts).filter(([key,w])=>key.split('|')[0]<before&&w.ex[exId]?.some(s=>s.done)).sort().reverse().map(([key,w])=>({d:key.split('|')[0],sets:w.ex[exId].filter(s=>s.done),note:w.notes?.[exId]}))}
function suggest(e,h){if(!h.length)return e.load;const s=h[0].sets,max=Math.max(...s.map(x=>x.w??0));if(e.inc&&s.length>=e.sets&&s.every(x=>x.r>=e.hi&&(x.rir??0)>=1))return max+e.inc;return s.some(x=>x.w!=null)?max:e.load}
const setStr=s=>`${s.w??'–'}kg×${s.r??'–'}${s.rir!=null?' (RIR '+s.rir+')':''}`;

/* gráfico de linha simples */
function chart(pts,unit){if(!pts.length)return'<p class="mut">Sem registros ainda.</p>';const ys=pts.map(p=>p[1]);let mn=Math.min(...ys),mx=Math.max(...ys);if(mn===mx){mn-=1;mx+=1}const W=320,H=130,t=d=>date(d).getTime(),x0=t(pts[0][0]),x1=t(pts.at(-1)[0]);const X=d=>x1===x0?W/2:36+(t(d)-x0)/(x1-x0)*(W-44),Y=v=>10+(mx-v)/(mx-mn)*(H-34);
return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução em ${esc(unit)}"><g fill="var(--mut)" font-size="10"><text x="0" y="14">${+mx.toFixed(1)}</text><text x="0" y="${H-22}">${+mn.toFixed(1)}</text><text x="36" y="${H-4}">${br(pts[0][0])}</text><text x="${W}" y="${H-4}" text-anchor="end">${br(pts.at(-1)[0])}</text></g><path d="M36 ${H-22}H${W}" stroke="var(--line)"/><polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${pts.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/>${pts.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="var(--acc)" data-tip="${br(p[0])}: ${p[1]} ${esc(unit)}"><title>${br(p[0])}: ${p[1]} ${esc(unit)}</title></circle>`).join('')}</svg><p class="mut">Último: ${ys.at(-1)} ${esc(unit)} · diferença desde o início: ${+(ys.at(-1)-ys[0]).toFixed(1)}</p>`}

/* indicadores */
const METRICS={peso:['Peso','kg'],cintura:['Cintura','cm'],abdomen:['Abdômen','cm'],torax:['Tórax','cm'],quadril:['Quadril','cm'],pescoco:['Pescoço','cm'],bracoD:['Braço D','cm'],bracoE:['Braço E','cm'],coxaD:['Coxa D','cm'],coxaE:['Coxa E','cm'],pantD:['Panturrilha D','cm'],pantE:['Panturrilha E','cm'],bf:['Gordura','%'],barras:['Barras fixas','reps'],flexoes:['Flexões','reps'],fcrep:['FC de repouso','bpm'],tornozelo:['Tornozelo à parede','cm']};
const series=k=>S.body.filter(b=>b[k]!=null).map(b=>[b.d,b[k]]).sort();
const doneCount=(a,b)=>new Set(Object.entries(S.workouts).filter(([k,w])=>{const d=k.split('|')[0];return d>=a&&d<=b&&Object.values(w.ex).some(s=>s.some(x=>x.done))}).map(([k])=>k)).size;
const monday=d=>addDays(d,-((date(d).getDay()+6)%7));
function advice(){const d=today(),p=phaseOf(d),w=series('cintura').filter(x=>x[0]>=addDays(d,-42));if(![2,5].includes(p.id)||w.length<2)return'';const a=w[0],b=w.at(-1);if((date(b[0])-date(a[0]))/864e5<28)return'';return b[1]>=a[1]?'A cintura não caiu em 4 semanas ou mais. Se a adesão foi boa, considere reduzir 150 kcal em Ajustes.':''}

let tab='inicio',sel={d:today(),k:null,m:'cintura',ex:'supino'};
const V={};
V.inicio=()=>{const d=today(),p=phaseOf(d),k=kindOf(d),g=kcalGoal(p),e=eaten(d),wat=S.water[d]||0;const total=Math.round((date(PLAN.end)-date(PLAN.start))/864e5)+1,n=Math.round((date(d)-date(PLAN.start))/864e5)+1;
let next=null;for(let i=0;i<10;i++){const x=addDays(d<PLAN.start?PLAN.start:d,i);if(PLAN.sessions[kindOf(x)]&&!S.workouts[wkey(x,kindOf(x))]?.finished){next=[x,kindOf(x)];break}}
const m=monday(d),w=series('cintura');
return `<section class="card"><p class="mut">${n<1?`O plano começa em ${1-n} dia(s), em ${br(PLAN.start)}`:`Dia ${Math.min(n,total)} de ${total}`}</p><div class="big">${esc(p.n)}</div><p class="mut">${esc(p.note)}</p><progress max="${total}" value="${Math.max(0,n)}"></progress></section>
<section class="card"><h2>Hoje: ${d<PLAN.start?'o plano ainda não começou':kindName(k)}</h2>${next?`<p>Próximo treino: <b>${kindName(next[1])}</b> · ${br(next[0])}</p><button class="pri" data-act="open" data-d="${next[0]===d?d:today()}" data-k="${next[1]}">Abrir treino</button>`:''}</section>
<section class="card"><h2>Metas de hoje</h2><p><b>${Math.round(e[0])}</b> de ${g} kcal · restam ${Math.round(g-e[0])}</p><progress max="${g}" value="${e[0]}"></progress><p class="mut">Proteína ${Math.round(e[1])}/${S.cfg.protein} g · Carboidrato ${Math.round(e[2])} g · Gordura ${Math.round(e[3])} g</p>
<p><b>Água:</b> ${wat} de ${S.cfg.water} ml</p><progress max="${S.cfg.water}" value="${wat}"></progress><div class="row"><button data-act="water" data-v="300">+300 ml</button><button data-act="water" data-v="500">+500 ml</button><button data-act="water" data-v="-300">−300</button></div></section>
<section class="card"><h2>Evolução</h2><div class="grid"><div><div class="big">${doneCount(m,addDays(m,6))}/4</div><span class="mut">treinos na semana</span></div><div><div class="big">${w.length?w.at(-1)[1]:93}</div><span class="mut">cintura (cm) · meta 85–87</span></div></div>${advice()?`<p class="warn">⚠ ${advice()}</p>`:''}</section>`};

V.treino=()=>{const d=sel.d,k=sel.k||(PLAN.sessions[kindOf(d)]?kindOf(d):'A'),w=S.workouts[wkey(d,k)],p=phaseOf(d);
const past=Object.keys(S.workouts).sort().reverse().slice(0,12);
return `<section class="card"><div class="grid"><label>Data<input type="date" id="wdate" value="${d}"></label><label>Sessão<select id="wkind">${Object.entries(PLAN.sessions).map(([i,n])=>`<option value="${i}" ${i===k?'selected':''}>${n}</option>`).join('')}</select></label></div><p class="mut">Aquecimento de 8 min: bicicleta ou corda, mobilidade e séries progressivas; nas pernas, 3×30s em um pé só. RIR alvo nesta fase: ${p.rir}. RIR = repetições que sobrariam. Nada até a falha.</p>${p.id>1?'<p class="warn">⚠ A ficha detalhada desta fase ainda não foi definida. Esta é a ficha base: ajuste as séries conforme a nota da fase.</p>':''}</section>`+
exList(k,d).map(e=>{const h=history(e.id,d),sug=suggest(e,h),cur=w?.ex[e.id]||[];return `<section class="card" data-ex="${e.id}"><h3>${esc(e.n)}</h3><p class="mut">${e.sets} × ${e.lo===e.hi?e.lo:e.lo+'–'+e.hi} · descanso ${e.rest}s · RIR ${p.rir} · ${sug!=null?'carga sugerida '+sug+' kg':'carga: ajustar pelo RIR'}<br>${esc(e.tip)}</p>${h.length?`<p class="mut">Última (${br(h[0].d)}): ${h[0].sets.map(setStr).join(', ')}${h[0].note?' · “'+esc(h[0].note)+'”':''}</p>`:''}
<div class="set mut"><span>#</span><span>kg</span><span>reps</span><span>RIR</span><span>ok</span></div>${Array.from({length:Math.max(e.sets,cur.length)},(_,i)=>{const s=cur[i]||{};return `<div class="set" data-i="${i}" data-rest="${e.rest}"><span>${i+1}</span><input inputmode="decimal" data-f="w" value="${s.w??''}" placeholder="${sug??''}" aria-label="carga série ${i+1}"><input inputmode="numeric" data-f="r" value="${s.r??''}" placeholder="${e.hi}" aria-label="repetições série ${i+1}"><input inputmode="numeric" data-f="rir" value="${s.rir??''}" aria-label="RIR série ${i+1}"><button data-act="set" class="${s.done?'on':''}" aria-pressed="${!!s.done}" aria-label="concluir série ${i+1}">✓</button></div>`}).join('')}
<div class="row"><button data-act="addset">+ série</button><button data-act="rest" data-v="${e.rest}">Descanso</button></div><label>Observações<input data-note value="${esc(w?.notes?.[e.id]||'')}"></label></section>`}).join('')+
`<section class="card"><button class="pri" data-act="finish">${w?.finished?'Treino concluído ✓':'Concluir treino'}</button></section>
<section class="card"><h2>Registrar cardio</h2><form id="cardio" class="grid"><label>Data<input type="date" name="d" value="${d}" required></label><label>Tipo<select name="t"><option>Corrida leve</option><option>Intervalado</option><option>Teste 5 km</option><option>Outro</option></select></label><label>Distância (km)<input name="km" inputmode="decimal"></label><label>Tempo (min)<input name="min" inputmode="decimal" required></label><label>FC média<input name="fc" inputmode="numeric"></label><label>Esforço 1–10<input name="rpe" inputmode="numeric"></label><button class="pri">Salvar</button></form>${S.cardio.slice().sort((a,b)=>b.d.localeCompare(a.d)).slice(0,8).map(c=>`<div class="row sp mut"><span>${br(c.d)} · ${esc(c.t)} · ${c.km??'–'} km · ${c.min} min${c.km?' · '+pace(c)+'/km':''}</span><button data-act="delcardio" data-v="${c.id}" aria-label="apagar">✕</button></div>`).join('')}</section>
<section class="card"><h2>Treinos anteriores</h2>${past.length?past.map(key=>{const[a,b]=key.split('|');return `<div class="row sp"><span>${br(a)} · ${kindName(b)} ${S.workouts[key].finished?'✓':''}</span><button data-act="open" data-d="${a}" data-k="${b}">Abrir</button></div>`}).join(''):'<p class="mut">Nenhum ainda.</p>'}</section>`};
const pace=c=>{const s=Math.round(c.min*60/c.km);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

V.nutri=()=>{const d=sel.d,day=S.food[d]||{done:{},sw:{},extra:[]},p=phaseOf(d),g=kcalGoal(p),e=eaten(d);
const planned=sum(PLAN.meals.flatMap(m=>items(m,d).map(x=>macros(x.f,x.q))));
return `<section class="card"><label>Data<input type="date" id="wdate" value="${d}"></label><p><b>${Math.round(e[0])}</b> / ${g} kcal consumidas</p><progress max="${g}" value="${e[0]}"></progress><p class="mut">P ${Math.round(e[1])}/${S.cfg.protein} · C ${Math.round(e[2])} · G ${Math.round(e[3])} g<br>Cardápio desta fase: ${Math.round(planned[0])} kcal, ${Math.round(planned[1])} g de proteína. Valores aproximados. Marcar refeições é opcional.</p></section>`+
PLAN.meals.map(m=>{const it=items(m,d);if(!it.length)return'';const t=sum(it.map(x=>macros(x.f,x.q))),done=day.done[m.id];return `<section class="card"><div class="row sp"><h3>${m.t} · ${m.n}</h3><button data-act="meal" data-v="${m.id}" class="${done?'on':''}">${done?'Comi ✓':'Comi'}</button></div>${it.map(x=>{const opts=PLAN.swaps[x.base];const unit=PLAN.foods[x.f][5]?'un.':x.f==='leite'?'ml':'g';return `<div class="row sp"><span>${x.q} ${unit} · ${PLAN.foods[x.f][0]}</span>${opts?`<select style="width:auto" data-swap="${x.key}" aria-label="substituir ${PLAN.foods[x.base][0]}">${[x.base,...Object.keys(opts)].map(o=>`<option value="${o}" ${o===x.f?'selected':''}>${PLAN.foods[o][0]}</option>`).join('')}</select>`:''}</div>`}).join('')}<p class="mut">${Math.round(t[0])} kcal · P ${Math.round(t[1])} · C ${Math.round(t[2])} · G ${Math.round(t[3])}</p></section>`}).join('')+
`<section class="card"><h2>Outro alimento</h2><form id="extra" class="grid"><label>Nome<input name="n" required></label><label>kcal<input name="k" inputmode="decimal" required></label><label>Proteína g<input name="p" inputmode="decimal"></label><label>Carbo g<input name="c" inputmode="decimal"></label><label>Gordura g<input name="g" inputmode="decimal"></label><button class="pri">Adicionar</button></form>${day.extra.map((x,i)=>`<div class="row sp mut"><span>${esc(x.n)} · ${x.m[0]} kcal</span><button data-act="delextra" data-v="${i}" aria-label="apagar">✕</button></div>`).join('')}</section>
<section class="card"><h2>Histórico</h2><table><tr><th>Data</th><th>kcal</th><th>Proteína</th><th>Água</th></tr>${[...new Set([...Object.keys(S.food),...Object.keys(S.water)])].sort().reverse().slice(0,14).map(x=>{const t=eaten(x);return `<tr><td>${br(x)}</td><td>${Math.round(t[0])}</td><td>${Math.round(t[1])} g</td><td>${S.water[x]||0} ml</td></tr>`}).join('')}</table></section>
<details class="card"><summary>Lista de compras semanal</summary><table>${PLAN.shopping.map(s=>`<tr><td>${s[0]}</td><td>${s[1]}</td></tr>`).join('')}</table></details>
<details class="card"><summary>Suplementos, dias corridos e fora de casa</summary><p>Creatina 3–5 g por dia (avise o médico: eleva a creatinina no exame). Whey só para completar a proteína. Café como já toma, evitando à tarde e à noite.</p><p>Dia corrido: leite, whey, banana e aveia batidos, ou pão com queijo e ovo. Restaurante: arroz, feijão, carne grelhada e metade do prato de salada.</p></details>`};

V.evol=()=>{const m=sel.m,exIds=Object.values(PLAN.ex).flat(),load=[],seen={};history(sel.ex,'9999').reverse().forEach(h=>{const w=Math.max(...h.sets.map(s=>s.w??0));if(w>0)load.push([h.d,w])});
const runs=S.cardio.filter(c=>c.km>0).map(c=>[c.d,+(c.min/c.km).toFixed(2)]).sort();
const rows=Object.entries(METRICS).map(([k,v])=>{const a=series(k).filter(x=>x[0]<=sel.d1),b=series(k).filter(x=>x[0]<=sel.d2);if(!a.length||!b.length)return'';return `<tr><td>${v[0]}</td><td>${a.at(-1)[1]}</td><td>${b.at(-1)[1]}</td><td>${+(b.at(-1)[1]-a.at(-1)[1]).toFixed(1)} ${v[1]}</td></tr>`}).join('');
return `<section class="card"><h2>Novo registro</h2><form id="body" class="grid"><label>Data<input type="date" name="d" value="${today()}" required></label>${Object.entries(METRICS).map(([k,v])=>`<label>${v[0]} (${v[1]})<input name="${k}" inputmode="decimal"></label>`).join('')}<button class="pri">Salvar</button></form><p class="mut">Preencha só o que mediu. Mensal: medidas e fotos.</p></section>
<section class="card"><h2>Gráfico</h2><select id="metric">${Object.entries(METRICS).map(([k,v])=>`<option value="${k}" ${k===m?'selected':''}>${v[0]}</option>`).join('')}</select>${chart(series(m),METRICS[m][1])}</section>
<section class="card"><h2>Carga por exercício</h2><select id="exsel">${exIds.map(e=>`<option value="${e[0]}" ${e[0]===sel.ex?'selected':''}>${e[1]}</option>`).join('')}</select>${chart(load,'kg')}</section>
<section class="card"><h2>Ritmo de corrida (min/km, menor é melhor)</h2>${chart(runs,'min/km')}</section>
<section class="card"><h2>Comparar períodos</h2><div class="grid"><label>Até<input type="date" id="d1" value="${sel.d1}"></label><label>Até<input type="date" id="d2" value="${sel.d2}"></label></div>${rows?`<table><tr><th></th><th>Antes</th><th>Depois</th><th>Diferença</th></tr>${rows}</table>`:'<p class="mut">Faltam registros nas duas datas.</p>'}</section>
<section class="card"><h2>Fotos</h2><p class="mut">Ficam só neste aparelho. Mesma luz, distância e posição.</p><input type="file" accept="image/*" id="photo"><div class="photos" id="gallery"></div></section>
<section class="card"><h2>Sono e disposição</h2><form id="daily" class="grid"><label>Data<input type="date" name="d" value="${today()}"></label><label>Horas de sono<input name="sono" inputmode="decimal"></label><label>Disposição 1–5<input name="disp" inputmode="numeric"></label><label>Fadiga 1–5<input name="fad" inputmode="numeric"></label><button class="pri">Salvar</button></form><table><tr><th>Data</th><th>Sono</th><th>Disp.</th><th>Fadiga</th></tr>${Object.keys(S.daily).sort().reverse().slice(0,7).map(x=>`<tr><td>${br(x)}</td><td>${S.daily[x].sono??'–'}</td><td>${S.daily[x].disp??'–'}</td><td>${S.daily[x].fad??'–'}</td></tr>`).join('')}</table></section>`};

V.plano=()=>{const d=today(),m=monday(d<PLAN.start?PLAN.start:d);
return `<section class="card"><h2>${d<PLAN.start?'Primeira semana':'Semana atual'}</h2>${Array.from({length:14},(_,i)=>{const x=addDays(m,i),k=kindOf(x);return `${i===7?'<h3>Próxima semana</h3>':''}<div class="row sp"><span>${x===d?'▶ ':''}${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][date(x).getDay()]} ${br(x).slice(0,5)} · ${kindName(k)}</span>${PLAN.sessions[k]?`<button data-act="open" data-d="${x}" data-k="${k}">Ver</button>`:''}</div>`}).join('')}</section>
<section class="card"><h2>Ano</h2>${PLAN.phases.map(p=>`<h3>${p===phaseOf(d)&&d>=PLAN.start?'▶ ':''}${p.id}. ${p.n}</h3><p class="mut">${br(p.a)} a ${br(p.b)} · ${kcalGoal(p)} kcal<br>${p.note}</p>`).join('')}</section>
<section class="card"><h2>Avaliações</h2><p>Na primeira semana de cada mês: cintura, medidas e fotos. Testes completos na preparação, em cada troca de fase e no fim.</p><p class="mut">Sinais para reduzir: queda em 2 sessões, sono pior ou dor persistente → um terço a menos de séries por uma semana. Dor no peito, desmaio, urina escura ou pouca urina: pare e procure atendimento.</p></section>`};

V.ajustes=()=>`<section class="card"><h2>Metas</h2><form id="cfg" class="grid"><label>Água (ml)<input name="water" inputmode="numeric" value="${S.cfg.water}"></label><label>Proteína (g)<input name="protein" inputmode="numeric" value="${S.cfg.protein}"></label>${PLAN.phases.map(p=>`<label>kcal · ${p.n}<input name="k${p.id}" inputmode="numeric" value="${kcalGoal(p)}"></label>`).join('')}<button class="pri">Salvar metas</button></form><p class="mut">Mudar a meta de kcal não altera as porções do cardápio. Dados corporais são atualizados em Evolução.</p></section>
<section class="card"><h2>Seus dados</h2><p class="mut">Tudo fica neste aparelho, sem servidor. Limpar os dados do navegador apaga tudo: faça backup todo mês.</p><div class="row"><button class="pri" data-act="backup">Baixar backup (JSON)</button><button data-act="csv">Exportar CSV</button></div><label>Restaurar backup<input type="file" accept=".json,application/json" id="restore"></label></section>
<section class="card"><h2>Lembretes</h2><button data-act="notify">${S.cfg.notify?'Desativar':'Ativar'} lembretes das 10h e 15h30</button><p class="mut">Só funcionam com o app aberto ou em segundo plano recente, pois não há servidor. Para um aviso garantido, use o alarme do celular.</p></section>`;

const TABS=[['inicio','Início'],['treino','Treino'],['nutri','Comida'],['evol','Evolução'],['plano','Plano'],['ajustes','Ajustes']];
sel.d1=PLAN.start;sel.d2=today();
function render(){$('#hdr').textContent=phaseOf(today()).n+' · '+br(today());$('#view').innerHTML=V[tab]();$('#nav').innerHTML=TABS.map(([i,n])=>`<a href="#${i}" class="${i===tab?'on':''}">${n}</a>`).join('');if(tab==='evol')gallery()}
async function gallery(){try{const l=await photos('readonly',s=>s.getAll())||[];const g=$('#gallery');if(!g)return;g.innerHTML=l.sort((a,b)=>b.d.localeCompare(a.d)).map(p=>`<figure style="margin:0"><img src="${esc(p.data)}" alt="Foto de ${br(p.d)}"><figcaption class="mut">${br(p.d)} <button data-act="delphoto" data-v="${esc(p.id)}" aria-label="apagar foto">✕</button></figcaption></figure>`).join('')}catch(e){toast('Fotos indisponíveis neste navegador.')}}

/* cronômetro */
let end=0,iv;
function startTimer(s){end=Date.now()+s*1000;clearInterval(iv);$('#timer').hidden=false;iv=setInterval(tick,250);tick()}
function tick(){const s=Math.max(0,Math.ceil((end-Date.now())/1000));$('#tleft').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(!s){clearInterval(iv);navigator.vibrate?.([300,150,300]);toast('Descanso terminado');$('#timer').hidden=true}}

function session(){const d=sel.d,k=sel.k||(PLAN.sessions[kindOf(d)]?kindOf(d):'A');return S.workouts[wkey(d,k)]||(S.workouts[wkey(d,k)]={ex:{},notes:{}})}
function readRow(row){const id=row.closest('[data-ex]').dataset.ex,w=session(),arr=w.ex[id]||(w.ex[id]=[]),i=+row.dataset.i;while(arr.length<=i)arr.push({});row.querySelectorAll('input').forEach(n=>arr[i][n.dataset.f]=num(n.value));return arr[i]}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function csv(){const q=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s)&&!/^-?\d/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const r=[['tipo','data','item','valor1','valor2','valor3']];
for(const[k,w]of Object.entries(S.workouts)){const[d]=k.split('|');for(const[e,sets]of Object.entries(w.ex))sets.forEach(s=>s.done&&r.push(['serie',d,e,s.w,s.r,s.rir]))}
S.cardio.forEach(c=>r.push(['cardio',c.d,c.t,c.km,c.min,c.fc]));S.body.forEach(b=>Object.keys(METRICS).forEach(k=>b[k]!=null&&r.push(['corpo',b.d,k,b[k]])));
Object.entries(S.water).forEach(([d,v])=>r.push(['agua',d,'ml',v]));Object.keys(S.food).forEach(d=>{const t=eaten(d);r.push(['comida',d,'kcal/P/C',Math.round(t[0]),Math.round(t[1]),Math.round(t[2])])});
return '﻿'+r.map(x=>x.map(q).join(';')).join('\n')}

const ACT={
 open:b=>{sel.d=b.dataset.d;sel.k=b.dataset.k;tab='treino';history_(tab);render();scrollTo(0,0)},
 water:b=>{const d=today();S.water[d]=Math.max(0,(S.water[d]||0)+ +b.dataset.v);save();render()},
 set:b=>{const s=readRow(b.parentElement),row=b.parentElement;s.done=!s.done;if(s.done){const wi=row.querySelector('[data-f=w]'),ri=row.querySelector('[data-f=r]');if(s.w==null)s.w=num(wi.placeholder);if(s.r==null)s.r=num(ri.placeholder);wi.value=s.w??'';ri.value=s.r??'';startTimer(+row.dataset.rest)}b.classList.toggle('on',s.done);b.setAttribute('aria-pressed',s.done);save()},
 addset:b=>{const c=b.closest('[data-ex]'),rows=c.querySelectorAll('.set[data-i]'),last=rows[rows.length-1],n=last.cloneNode(true);n.dataset.i=rows.length;n.firstElementChild.textContent=rows.length+1;n.querySelectorAll('input').forEach(i=>i.value='');n.querySelector('button').className='';last.after(n)},
 rest:b=>startTimer(+b.dataset.v),
 tadd:()=>{end+=30000;tick()},tstop:()=>{clearInterval(iv);$('#timer').hidden=true},
 finish:()=>{const w=session();if(!Object.values(w.ex).some(a=>a.some(s=>s.done)))return toast('Marque ao menos uma série antes.');w.finished=true;save();render();toast('Treino salvo.')},
 delcardio:b=>{if(confirm('Apagar este registro?')){S.cardio=S.cardio.filter(c=>c.id!==+b.dataset.v);save();render()}},
 meal:b=>{const d=sel.d,day=dayFood(d),id=b.dataset.v;if(day.done[id])delete day.done[id];else day.done[id]=sum(items(PLAN.meals.find(m=>m.id===id),d).map(x=>macros(x.f,x.q)));save();render()},
 delextra:b=>{dayFood(sel.d).extra.splice(+b.dataset.v,1);save();render()},
 delphoto:async b=>{if(confirm('Apagar esta foto?')){await photos('readwrite',s=>s.delete(b.dataset.v));gallery()}},
 backup:async()=>{let p=[];try{p=await photos('readonly',s=>s.getAll())}catch(e){}download(`athletic365-${today()}.json`,JSON.stringify({app:'athletic365',data:S,photos:p}),'application/json')},
 csv:()=>download(`athletic365-${today()}.csv`,csv(),'text/csv'),
 notify:async()=>{if(!S.cfg.notify){if(!('Notification'in window)||await Notification.requestPermission()!=='granted')return toast('Notificações não autorizadas.')}S.cfg.notify=!S.cfg.notify;save();render()}
};
function history_(t){window.history.replaceState(null,'','#'+t)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){ACT[b.dataset.act](b);return}const t=e.target.dataset?.tip;if(t)toast(t)});
document.addEventListener('input',e=>{const t=e.target,row=t.closest('.set[data-i]');if(row){readRow(row);save()}else if(t.hasAttribute('data-note')){session().notes[t.closest('[data-ex]').dataset.ex]=t.value;save()}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='wdate'&&t.value){sel.d=t.value;sel.k=null;render()}
 else if(t.id==='wkind'){sel.k=t.value;render()}
 else if(t.id==='metric'){sel.m=t.value;render()}
 else if(t.id==='exsel'){sel.ex=t.value;render()}
 else if(t.id==='d1'||t.id==='d2'){sel[t.id]=t.value;render()}
 else if(t.dataset.swap){const day=dayFood(sel.d),[mid]=t.dataset.swap.split(':');day.sw[t.dataset.swap]=t.value;if(day.done[mid])day.done[mid]=sum(items(PLAN.meals.find(m=>m.id===mid),sel.d).map(x=>macros(x.f,x.q)));save();render()}
 else if(t.id==='photo'&&t.files[0]){try{const data=await shrink(t.files[0]);await photos('readwrite',s=>s.put({id:String(Date.now()),d:today(),data}));gallery();t.value=''}catch(err){toast('Não foi possível salvar a foto.')}}
 else if(t.id==='restore'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());const d=j.data;if(j.app!=='athletic365'||d?.v!==1||!['workouts','food','water','daily','cfg'].every(k=>d[k]&&typeof d[k]==='object')||!Array.isArray(d.body)||!Array.isArray(d.cardio))throw 0;
   if(!confirm('Substituir os dados atuais pelo backup?'))return;const clean=JSON.parse(JSON.stringify(d),(k,v)=>typeof v==='string'?v.replace(/[<>"]/g,''):v);S={...fresh(),...clean,cfg:{...fresh().cfg,...clean.cfg}};save();
   await photos('readwrite',s=>{s.clear();(j.photos||[]).filter(p=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.data)&&/^\d{4}-\d\d-\d\d$/.test(p.d)).forEach(p=>s.put(p))});render();toast('Backup restaurado.')}catch(err){toast('Arquivo de backup inválido.')}}
});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,o=Object.fromEntries(new FormData(f));
 if(f.id==='cardio'){const min=num(o.min);if(!min)return toast('Informe o tempo.');S.cardio.push({id:Date.now(),d:o.d,t:o.t,km:num(o.km),min,fc:num(o.fc),rpe:num(o.rpe)})}
 else if(f.id==='extra'){dayFood(sel.d).extra.push({n:o.n,m:[num(o.k)||0,num(o.p)||0,num(o.c)||0,num(o.g)||0]})}
 else if(f.id==='body'){const rec=S.body.find(b=>b.d===o.d)||{d:o.d};let n=0;Object.keys(METRICS).forEach(k=>{const v=num(o[k]);if(v!=null){rec[k]=v;n++}});if(!n)return toast('Preencha ao menos um valor.');if(!S.body.includes(rec))S.body.push(rec);sel.d2=today()}
 else if(f.id==='daily'){S.daily[o.d]={sono:num(o.sono),disp:num(o.disp),fad:num(o.fad)}}
 else if(f.id==='cfg'){S.cfg.water=num(o.water)||3000;S.cfg.protein=num(o.protein)||130;PLAN.phases.forEach(p=>S.cfg.kcal[p.id]=num(o['k'+p.id])||p.kcal)}
 save();render();toast('Salvo.')});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(V[h]){tab=h;if(h!=='treino'){sel.d=today();sel.k=null}render();scrollTo(0,0)}});
setInterval(()=>{if(!S.cfg.notify||Notification.permission!=='granted')return;const n=new Date(),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'),msg={'10:00':'Pré-treino: pão, queijo e fruta.','15:30':'Hora do lanche.'}[hm],key=today()+hm;if(msg&&S.lastNote!==key){S.lastNote=key;save();navigator.serviceWorker?.ready.then(r=>r.showNotification('Athletic 365',{body:msg,icon:'icon-192.png'}))}},20000);
if(V[location.hash.slice(1)])tab=location.hash.slice(1);
render();
navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
