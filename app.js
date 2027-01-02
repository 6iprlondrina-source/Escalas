{
// ---------- constantes ----------
const CH={DR:'Del Rey',GP:'Guilherme Pires'};
const BASE_ROLES=[
 {k:'pregador',l:'Pregador',hi:1,d:'Liderança'},{k:'ceia',l:'Ceia',hi:1,d:'Liderança'},{k:'professor',l:'Professor',hi:1,d:'Liderança'},{k:'direcao',l:'Direção',hi:1,d:'Liderança'},{k:'abertura',l:'Abertura',d:'Liderança'},
 {k:'ministro',l:'Ministro de louvor',d:'Louvor'},{k:'backs',l:'Backs (vocais)',x:'Vocais',max:3,f:1,n:3,d:'Louvor'},
 {k:'violao',l:'Violão',d:'Louvor',inst:1},{k:'baixo',l:'Baixo',d:'Louvor',inst:1},{k:'teclado',l:'Teclado',d:'Louvor',inst:1},{k:'bateria',l:'Bateria',d:'Louvor',inst:1},{k:'guitarra',l:'Guitarra',d:'Louvor',inst:1},
 {k:'musicos',l:'Bateria e músicos',x:'Instrumental',max:8,n:0,d:'Louvor',inst:1},
 {k:'multimidia',l:'Multimídia',max:3,d:'Mídia'},
 {k:'diaconia',l:'Diaconia',d:'Recepção'},{k:'colaborador',l:'Colaborador(a)',d:'Recepção'},{k:'mesa',l:'Mesa',d:'Recepção'},
 {k:'kids',l:'Kids',d:'Infantil'},{k:'infanto',l:'Juniores',d:'Infantil'},{k:'cafe',l:'Café',max:3,n:2,d:'Cozinha'}];
const DEPS=['Liderança','Louvor','Mídia','Recepção','Infantil','Cozinha'];
let ROLES=BASE_ROLES.filter(r=>!['mesa','musicos'].includes(r.k)),R=Object.fromEntries(BASE_ROLES.map(r=>[r.k,r]));
// funções retiradas: somem das listas e de eventos novos; só aparecem onde ainda há alguém escalado
const OFF_ROLES=new Set(['mesa','musicos']);
const offList=c=>Array.isArray(c&&c.offRoles)?c.offRoles:['mesa','musicos'];
function buildRoles(){const ex=(S.cfg&&S.cfg.extraRoles)||[];OFF_ROLES.clear();for(const k of offList(S.cfg))OFF_ROLES.add(k);const all=[...BASE_ROLES,...ex.filter(r=>r&&r.k&&!BASE_ROLES.some(b=>b.k===r.k))];R=Object.fromEntries(all.map(r=>[r.k,r]));ROLES=all.filter(r=>!OFF_ROLES.has(r.k))}
const isMusic=k=>R[k]?.d==='Louvor';
const deps=()=>[...DEPS,...new Set(ROLES.map(r=>r.d).filter(d=>d&&!DEPS.includes(d)))];
const backsF=ch=>{const v=cfg().backsF;return v&&ch in v?!!v[ch]:ch==='DR'};
const TYPES={
 culto:{l:'Culto',roles:['pregador','abertura','ministro','backs','violao','baixo','teclado','bateria','guitarra','multimidia','diaconia','colaborador','kids','cafe']},
 estudo:{l:'Estudo bíblico',roles:['professor','diaconia','colaborador','kids']},
 oracao:{l:'Reunião de oração',roles:['direcao','colaborador']},
 mulheres:{l:'Culto de mulheres',roles:['pregador','colaborador','diaconia','kids'],lab:{pregador:'Pregadora'}},
 jovens:{l:'Oficina de jovens',roles:['direcao','colaborador','multimidia']},
 ensaio:{l:'Ensaio',roles:['ministro','backs','violao','baixo','teclado','bateria','guitarra']},
 outro:{l:'Outro evento',roles:['direcao','colaborador']}};
const WD=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const MO=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DEF_CFG={reminders:{DR:['Cada integrante é totalmente responsável pelo dia em que está escalado.','Colaborador(a): chegar com 30 minutos de antecedência.','Louvor: chegar 15 minutos antes do início do ensaio (8h).','Trocas: faça com a máxima antecedência e avise o líder do ministério.','Particularidades de cada ministério: repassar ao Victor até o dia 20.'],GP:['Cada integrante é totalmente responsável pelo dia em que está escalado.','Colaborador(a): chegar com 30 minutos de antecedência.','Trocas: faça com a máxima antecedência e avise o líder do ministério.']},
 culto:{DR:'Manhã',GP:'Noite'},estudoDia:{DR:4,GP:3},estudoHora:{DR:'20h',GP:'20h'},limite:4};

// ---------- utilitários ----------
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const fd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const dd=s=>s.slice(8,10), mm=s=>s.slice(5,7);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const today=new Date();
// dias indisponíveis informados pela própria pessoa no link (resp/{token}.a, chave off|AAAA-MM-DD)
const pidCache=new WeakMap();
function pidOfP(P){if(P.id&&S.people[P.id])return P.id;if(pidCache.has(P))return pidCache.get(P);for(const[id,x]of Object.entries(S.people))pidCache.set(x,id);return pidCache.get(P)||''}
function vOff(pid){const t=S.links?.[pid]?.t,a=t&&S.resp?.[t]?.a;if(!a)return [];return Object.keys(a).filter(k=>k.startsWith('off|')&&a[k]?.s==='off').map(k=>k.slice(4)).sort()}
const offE=(P,d,ch)=>[...(P.off||[]),...vOff(pidOfP(P))].map(x=>{const[dt,sc,c]=x.split('|');return{dt,sc:sc||'all',ch:c||''}}).filter(o=>o.dt===d&&(!o.ch||!ch||o.ch===ch));
const isOff=(P,d,k,ch)=>offE(P,d,ch).some(o=>o.sc==='all'||(o.sc==='louvor'&&isMusic(k)));
const offScope=(P,d,ch)=>{const o=offE(P,d,ch);return o.some(x=>x.sc==='all')?'all':o.length?'louvor':null};

// ---------- estado ----------
let S={people:{},events:{},teams:{},songs:{},contacts:{},cfg:null};
let mode='loading', db=null, readOnly=false;
let saved={};try{saved=JSON.parse(localStorage.getItem('esc-ui')||'{}')}catch(e){}
const hot=window.claude?.hot;
const ui=Object.assign({tab:'escala',church:'DR',ym:'2027-01',q:'',roleF:''},saved,hot?.data?.ui||{});
hot?.snapshot?.(()=>({ui}));
const keepUI=()=>{try{localStorage.setItem('esc-ui',JSON.stringify(ui))}catch(e){}};
const cfg=()=>Object.assign({},DEF_CFG,S.cfg||{});

// ---------- persistência ----------
const queues={};
let pendW=0,pendT=null;
function pendShow(){const el=$('savest');if(!el)return;clearTimeout(pendT);
  if(pendW>0){el.hidden=false;el.className='savest';el.textContent='Salvando…';pendT=setTimeout(()=>{if(pendW>0){el.className='savest warn';el.textContent='Sem conexão: as alterações estão guardadas no aparelho e serão enviadas quando a internet voltar. Não apague o app.'}},8000)}
  else{el.className='savest ok';el.textContent='✓ Salvo';pendT=setTimeout(()=>{el.hidden=true},1500)}}
function write(kind,id,obj,patch){
  if(obj)S[kind][id]=obj;else delete S[kind][id];
  if(mode==='local'){try{localStorage.setItem('esc-data',JSON.stringify({people:S.people,events:S.events,teams:S.teams,songs:S.songs,contacts:S.contacts,cfg:S.cfg}))}catch(e){}return}
  if(!db)return;
  const path=kind+'/'+id;
  pendW++;pendShow();
  // patch: grava só os campos alterados, para não desfazer o que outra pessoa mudou no mesmo evento
  queues[path]=(queues[path]||Promise.resolve()).then(()=>obj?(patch?db.doc(path).update(patch).catch(e=>e?.code==='not-found'?db.doc(path).set(obj):Promise.reject(e)):db.doc(path).set(obj)):db.doc(path).delete()).then(()=>{pendW--;pendShow()},e=>{pendW--;pendShow();throw e}).catch(e=>{
    if(e?.code==='permission-denied'){readOnly=true;toast('Você só tem permissão de leitura nesta escala.')}
    else if(e?.code==='resource-exhausted')toast('O banco de dados está cheio. Apague eventos antigos.');
    else toast('Não consegui salvar agora. Tente de novo.');});
}
const saveP=(id,o)=>write('people',id,o), saveE=(id,o)=>write('events',id,o);
function saveCfg(c){S.cfg=c;if(mode==='local')return write('people','__',null);if(db)db.doc('config/main').set(c).catch(()=>toast('Não consegui salvar os ajustes.'));}
let undo=null;
function snapEvents(ids){return ids.map(id=>[id,S.events[id]?JSON.parse(JSON.stringify(S.events[id])):null])}
function setUndo(list,msg){undo=list;toast(msg,true)}
function doUndo(){if(!undo)return;for(const[id,o]of undo)saveE(id,o);undo=null;toast('Desfeito.');render()}

function startLocal(){
  mode='local';
  try{const d=JSON.parse(localStorage.getItem('esc-data')||'{}');S.people=d.people||{};S.events=d.events||{};S.teams=d.teams||{};S.songs=d.songs||{};S.contacts=d.contacts||{};S.cfg=d.cfg||null}catch(e){}
  $('banner').innerHTML='<div class="banner">Modo offline: as alterações ficam salvas só neste aparelho.</div>';
  render();
}
let loaded={people:0,events:0,cfg:0};


// ---------- consultas ----------
const people=()=>Object.entries(S.people).map(([id,p])=>({id,...p})).sort((a,b)=>norm(a.name).localeCompare(norm(b.name)));
const pname=(id,k)=>{const p=S.people[id];if(!p)return '?';return (p.title&&k&&R[k]?.d==='Liderança'?p.title+' ':'')+p.name};
const monthEvents=(ym,church)=>Object.entries(S.events).map(([id,e])=>({id,...e})).filter(e=>e.date?.startsWith(ym)&&(church==='ALL'||!church||e.church===church))
  .sort((a,b)=>a.date.localeCompare(b.date)||(a.church==='DR'?-1:1)-(b.church==='DR'?-1:1)||Object.keys(TYPES).indexOf(a.type)-Object.keys(TYPES).indexOf(b.type));
const roleLabel=(e,k)=>TYPES[e.type]?.lab?.[k]||R[k]?.l||k;
const evRoles=e=>(e.roles||TYPES[e.type]?.roles||[]).filter(k=>!OFF_ROLES.has(k)||(e.a?.[k]||[]).length);
function evTitle(e){
  const d=pd(e.date);
  if(e.title)return e.title;
  if(e.type==='culto'&&d.getDay()===0)return Math.ceil(d.getDate()/7)+'º Domingo';
  return TYPES[e.type]?.l||'Evento';
}
function evSub(e){
  const d=pd(e.date);
  if(e.type==='culto'&&!e.title&&d.getDay()===0)return 'Culto · '+(e.time||'');
  return WD[d.getDay()]+(e.time?' · '+e.time:'');
}
function countMonth(ym){const c={};for(const e of monthEvents(ym,'ALL')){const seen=new Set();for(const k of evRoles(e))for(const p of e.a?.[k]||[]){seen.add(p);c[p+'|'+k]=(c[p+'|'+k]||0)+1}for(const p of seen)c[p]=(c[p]||0)+1}return c}

// ---------- conflitos ----------
function issues(ym,church){
  const all=monthEvents(ym,'ALL'), out=[], byDate={};
  for(const e of all){byDate[e.date]=byDate[e.date]||[];byDate[e.date].push(e)}
  for(const e of all){
    if(church!=='ALL'&&e.church!==church)continue;
    const per={};
    for(const k of evRoles(e))for(const p of e.a?.[k]||[]){(per[p]=per[p]||[]).push(k)}
    for(const[p,ks]of Object.entries(per)){
      const P=S.people[p];if(!P)continue;
      {const fk=ks.find(k=>isOff(P,e.date,k,e.church));if(fk)out.push({e,p,k:fk,lv:3,c:'folga',t:offScope(P,e.date,e.church)==='louvor'?'está de folga do louvor neste dia':'está de folga neste dia'})}
      if(ks.includes('backs')&&P.sex==='M'&&backsF(e.church))out.push({e,p,k:'backs',lv:3,c:'backs',t:'backs são só mulheres'});
      const other=ks.some(k=>!['pregador','ceia'].includes(k))?byDate[e.date].filter(x=>x.church!==e.church&&Object.entries(x.a||{}).some(([r,v])=>!['pregador','ceia'].includes(r)&&v.includes(p))):[];
      if(other.length){const same=other.some(x=>(x.time||'')===(e.time||''));out.push({e,p,k:ks[0],lv:same?2:1,c:'2ig',t:same?'escalado(a) no '+other[0].church+' no mesmo horário':'também serve no '+other[0].church+' no mesmo dia'+(other[0].time?' ('+other[0].time+')':'')})}
      const nonMusic=ks.filter(k=>!isMusic(k));
      if(ks.length>1&&(nonMusic.length>1||(nonMusic.length&&ks.some(k=>isMusic(k)))||ks.includes('kids')))
        out.push({e,p,k:ks[0],lv:1,c:'acum',t:'acumula '+ks.map(k=>roleLabel(e,k)).join(' + ')});
    }
  }
  const c=countMonth(ym),lim=cfg().limite||4;
  for(const P of people())if((c[P.id]||0)>lim&&(church==='ALL'||(P.churches||[]).includes(church)))out.push({e:null,p:P.id,lv:1,t:'escalado(a) '+c[P.id]+' vezes no mês (limite '+lim+')'});
  for(const x of out)x.ok=!!(x.e&&(x.e.ok||[]).includes(x.p+'|'+x.c));
  return out.sort((a,b)=>b.lv-a.lv);
}
function issueMap(list){const m={};for(const x of list)if(x.e&&!x.ok){const key=x.e.id+'|'+x.p;m[key]=Math.max(m[key]||0,x.lv)}return m}

// ---------- render ----------
function render(force){
  buildRoles();
  if(typeof lim!=='undefined'&&lim&&(lim.escalas||[]).length&&(ui.tab==='ajustes'||(ui.tab==='igreja'&&document.body.classList.contains('lime-noig'))))ui.tab='escala';
  for(const c of['DR','GP','ALL'])$('c-'+c).setAttribute('aria-pressed',ui.church===c);
  const[y,m]=ui.ym.split('-').map(Number);$('mlabel').textContent=MO[m-1]+' '+y;
  document.querySelectorAll('nav.tabs button').forEach(b=>b.dataset.t===ui.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const iss=issues(ui.ym,ui.church),bad=iss.filter(x=>x.lv>=2&&!x.ok).length;
  $('nbad').hidden=!bad;$('nbad').textContent=bad;
  keepUI();
  if(mode==='login')return;
  if(mode==='loading'&&!Object.keys(S.events).length&&!Object.keys(S.people).length)return;
  if(ui.tab==='alertas')ui.tab='painel';
  const v={escala:vEscala,pessoas:vPessoas,culto:vCulto,igreja:vIgreja,painel:vPainel,ajustes:vAjustes}[ui.tab]||vEscala;
  const focused=document.activeElement?.closest?.('#main');
  if(!force&&focused&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&ui.tab!=='escala')return;
  $('main').innerHTML=v(iss);
  if(openSheet&&!document.activeElement?.closest?.('#sheet input,#sheet textarea'))openSheet();
}
function evCard(e,im){
  const roles=evRoles(e);
  const rows=roles.map(k=>{
    const ps=e.a?.[k]||[];
    const val=ps.length?ps.map(p=>'<span class="nm w'+(im[e.id+'|'+p]||0)+'">'+esc(pname(p,k))+respMark(p,e.id)+'</span>').join(' · '):'<span class="emp">definir</span>';
    return '<button class="rw" data-ev="'+e.id+'" data-role="'+k+'"><span class="lb">'+esc(roleLabel(e,k))+'</span><span class="vl'+(R[k]?.hi?' hi':'')+'">'+val+'</span></button>'}).join('');
  return '<article class="ev"><button class="eh '+e.type+'" data-edit="'+e.id+'"><span class="dt">'+dd(e.date)+'<small>/'+mm(e.date)+'</small></span><span class="et"><b>'+esc(evTitle(e))+'</b><span>'+esc(evSub(e))+'</span></span>'+(ui.church==='ALL'?'<span class="ch">'+e.church+'</span>':'')+(e.tag?'<span class="tag">'+esc(e.tag)+'</span>':'')+'</button>'+(e.obs?'<div class="obs">'+esc(e.obs)+'</div>':'')+rows+'</article>';
}
function vEscala(iss){
  const evs=monthEvents(ui.ym,ui.church),im=issueMap(iss);
  const act='<div class="actions"><button class="btn pri" id="a-add">+ Evento</button><button class="btn" id="a-gen">Gerar mês</button><button class="btn" id="a-sug">Sugerir nomes</button><button class="btn" id="a-art">Arte</button><button class="btn" id="a-img">Imagem p/ WhatsApp</button><button class="btn" id="a-txt">Copiar texto</button></div>';
  if(!evs.length)return act+'<div class="empty"><b>Nenhum evento neste mês</b>Toque em <b style="display:inline">Gerar mês</b> para criar os cultos de domingo e os estudos da semana de '+(ui.church==='ALL'?'cada igreja':CH[ui.church])+', ou adicione um evento.</div>';
  const sun=evs.filter(e=>e.type==='culto'),oth=evs.filter(e=>e.type!=='culto');
  return act+'<div class="legend"><span class="nm w3">folga ou regra</span><span class="nm w2">duas igrejas no mesmo horário</span><span class="nm w1">acumula funções</span></div>'+
   (sun.length?'<h3 class="sec">Cultos</h3><div class="grid">'+sun.map(e=>evCard(e,im)).join('')+'</div>':'')+
   (oth.length?'<h3 class="sec">Estudos e reuniões</h3><div class="grid">'+oth.map(e=>evCard(e,im)).join('')+'</div>':'');
}
function vPessoas(){
  const c=countMonth(ui.ym),q=norm(ui.q);
  const list=people().filter(p=>(!q||norm(p.name).includes(q))&&(!ui.roleF||(p.roles||[]).includes(ui.roleF))&&(ui.church==='ALL'||!(p.churches||[]).length||(p.churches||[]).includes(ui.church)));
  return '<div class="actions"><button class="btn pri" id="p-add">+ Pessoa</button></div><input class="i" id="pq" placeholder="Buscar pessoa" value="'+esc(ui.q)+'"><div class="chips hs" style="margin:10px 0 14px"><button class="chip" data-rf="" aria-pressed="'+!ui.roleF+'">Todas</button>'+ROLES.map(r=>'<button class="chip" data-rf="'+r.k+'" aria-pressed="'+(ui.roleF===r.k)+'">'+esc(r.l)+'</button>').join('')+'</div>'+
   (list.length?list.map(p=>'<button class="prow" data-person="'+p.id+'"><span class="pn">'+esc(p.name)+'<small>'+esc((p.roles||[]).map(k=>R[k]?.l||k).join(', ')||'Sem funções')+((p.off||[]).some(d=>d.startsWith(ui.ym))?' · folga no mês':'')+(lastOf(p.id)?' · última escala '+lastOf(p.id):'')+'</small></span><span class="cnt">'+(c[p.id]||0)+'<small>no mês</small></span></button>'+(c[p.id]&&waNum(phoneOf(p.id))?'<a class="wq" target="_blank" rel="noopener" href="'+esc(waLink(p.id,phoneOf(p.id)))+'">Enviar escala no WhatsApp</a>':'')).join(''):'<div class="empty"><b>Ninguém aqui</b>Cadastre as pessoas e marque as funções que cada uma faz.</div>');
}
function vAlertas(all){
  const iss=all.filter(x=>!x.ok),acc=all.filter(x=>x.ok);
  const card=(x,j)=>'<div class="al '+(x.lv==3?'r':x.lv==2?'o':'')+'"><button class="alb" '+(x.e?'data-ev="'+x.e.id+'" data-role="'+x.k+'"':'data-person="'+x.p+'"')+'><b>'+esc(pname(x.p))+' '+esc(x.t)+'</b><span>'+(x.e?dd(x.e.date)+'/'+mm(x.e.date)+' · '+x.e.church+' · '+esc(evTitle(x.e)):'Mês inteiro')+'</span></button>'+(x.e?'<button class="btn sm" data-okev="'+x.e.id+'" data-okk="'+esc(x.p+'|'+x.c)+'">'+(x.ok?'Voltar a alertar':'Permitir')+'</button>':'')+'</div>';
  return (iss.length?'<p class="note">Toque num alerta para trocar a pessoa, ou em Permitir se for de propósito.</p>'+iss.map(card).join(''):'<div class="empty"><b>Tudo certo em '+MO[+ui.ym.slice(5)-1]+'</b>Nenhum conflito de folga, igreja ou função.</div>')+
   (acc.length?'<h3 class="sec">Exceções permitidas</h3>'+acc.map(card).join(''):'');
}
function vAjustes(){['members','pray','visitors','kids','docs'].forEach(subColl);subFin();
  const c=cfg();
  return '<h3 class="sec">Lembretes da imagem</h3>'+['DR','GP'].map(k=>'<label class="f" for="rem-'+k+'">'+CH[k]+' (um por linha)</label><textarea class="i" id="rem-'+k+'">'+esc((c.reminders?.[k]||[]).join('\n'))+'</textarea>').join('')+
  '<h3 class="sec">Horários padrão</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">'+
  ['DR','GP'].map(k=>'<div><label class="f" for="ct-'+k+'">Culto '+k+'</label><input class="i" id="ct-'+k+'" value="'+esc(c.culto?.[k]||'')+'"></div><div><label class="f" for="ed-'+k+'">Estudo '+k+'</label><select class="i" id="ed-'+k+'">'+WD.map((w,i)=>'<option value="'+i+'"'+(+c.estudoDia?.[k]===i?' selected':'')+'>'+w+'</option>').join('')+'</select></div><div><label class="f" for="eh-'+k+'">Hora estudo '+k+'</label><input class="i" id="eh-'+k+'" value="'+esc(c.estudoHora?.[k]||'')+'"></div>').join('')+
  '<div><label class="f" for="lim">Limite de escalas por pessoa no mês</label><input class="i" id="lim" type="number" min="1" max="31" value="'+(c.limite||4)+'"></div></div>'+
  '<h3 class="sec">Regras por igreja</h3>'+['DR','GP'].map(k=>'<label class="ckl"><input type="checkbox" id="bf-'+k+'"'+(backsF(k)?' checked':'')+'> '+CH[k]+': backs só mulheres</label><label class="ckl"><input type="checkbox" id="ji-'+k+'"'+(joinInst(k)?' checked':'')+'> '+CH[k]+': juntar instrumentos numa linha na imagem</label>').join('')+
  '<div class="foot"><button class="btn pri" id="cfg-save">Salvar ajustes</button></div>'+
  vFuncoes()+vTimes()+
  vAgendaAdj()+vAcl()+'<h3 class="sec">Backup</h3><p class="note">Copie todos os dados (pessoas, eventos, times, músicas, telefones e ajustes) para guardar uma cópia, ou importe um backup.</p><div class="foot"><button class="btn" id="bk-copy">Copiar backup</button><button class="btn" id="bk-imp">Importar backup</button></div>'+
  '<h3 class="sec">Conta</h3><p class="note">Conectado como '+esc(fbUser?.email||'')+'. Os dados ficam salvos na nuvem (Firebase) e aparecem em qualquer aparelho em que você entrar com esta conta.</p><div class="foot"><button class="btn" id="g-out2">Sair</button></div>';
}

// ---------- folhas (sheets) ----------
let openSheet=null;
function sheet(fn){openSheet=fn;fn()}
function closeSheet(){openSheet=null;$('sheet').innerHTML=''}
function shell(title,sub,body){
  $('sheet').innerHTML='<div class="sheetbg" id="sbg"><div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="shd"><div><h2>'+esc(title)+'</h2><div class="sub">'+sub+'</div></div><button class="x" id="sx" aria-label="Fechar">×</button></div>'+body+'</div></div>';
}

// escolher pessoas para uma função
function pickRole(evId,k){
  let q='';
  const draw=()=>{
    const e=S.events[evId];if(!e){closeSheet();return}
    const E={id:evId,...e},sel=e.a?.[k]||[],max=R[k]?.max||1,c=countMonth(e.date.slice(0,7));
    const sameDay=monthEvents(e.date.slice(0,7),'ALL').filter(x=>x.date===e.date&&x.id!==evId);
    const nq=norm(q);
    const cands=people().filter(p=>!nq||norm(p.name).includes(nq)).map(p=>{
      const fl=[];let score=0;
      const has=(p.roles||[]).includes(k),inCh=!(p.churches||[]).length||(p.churches||[]).includes(e.church);
      if(!has)score+=100; if(!inCh)score+=50;
      if(isOff(p,e.date,k,e.church)){fl.push(['r',offScope(p,e.date,e.church)==='louvor'?'folga do louvor':'folga']);score+=200}
      if(R[k]?.f&&p.sex==='M'&&backsF(e.church)){fl.push(['r','só mulheres']);score+=300}
      const oth=sameDay.filter(x=>x.church!==e.church&&Object.values(x.a||{}).some(v=>v.includes(p.id)));
      if(oth.length){fl.push(['o','no '+oth[0].church+' neste dia']);score+=30}
      const mine=evRoles(E).filter(r=>r!==k&&(e.a?.[r]||[]).includes(p.id));
      if(mine.length){fl.push(['y','já: '+mine.map(r=>roleLabel(E,r)).join(', ')]);score+=10}
      return {p,fl,score:score+(c[p.id+'|'+k]||0),has,inCh,n:c[p.id+'|'+k]||0}
    }).sort((a,b)=>(sel.includes(b.p.id)-sel.includes(a.p.id))||a.score-b.score||norm(a.p.name).localeCompare(norm(b.p.name)));
    const exact=people().some(p=>norm(p.name)===nq);
    const same=monthEvents(e.date.slice(0,7),e.church).filter(x=>x.type===e.type&&x.id!==evId&&evRoles(x).includes(k));
    shell(roleLabel(E,k),dd(e.date)+'/'+mm(e.date)+' · '+esc(evTitle(E))+' · '+CH[e.church]+(max>1?' · até '+max+' pessoas':''),
     roleInfoHTML(k)+'<div class="sel">'+(sel.length?sel.map(p=>'<button class="chip" data-rm="'+p+'">'+esc(pname(p))+' ×</button>').join(''):'<span class="note">Ninguém escolhido ainda.</span>')+'</div>'+
     '<input class="i" id="pkq" placeholder="Buscar ou cadastrar nome" value="'+esc(q)+'" autocomplete="off">'+
     (q&&!exact?'<button class="btn" id="pk-new" style="margin-top:8px;width:100%">+ Cadastrar “'+esc(q)+'” como '+esc(R[k]?.l||k)+'</button>':'')+
     '<div class="plist">'+cands.map(x=>'<button class="pi'+(x.score>=100&&!sel.includes(x.p.id)?' off':'')+'" data-pk="'+x.p.id+'" aria-pressed="'+sel.includes(x.p.id)+'"><span class="ck">'+(sel.includes(x.p.id)?'✓':'')+'</span><span class="pn">'+esc(x.p.name)+'<small>'+(x.has?x.n+'× nesta função no mês':'não faz '+esc(R[k]?.l||k))+(x.inCh?'':' · outra igreja')+'</small>'+(x.fl.length?'<span class="fls">'+x.fl.map(f=>'<span class="fl '+f[0]+'">'+esc(f[1])+'</span>').join('')+'</span>':'')+'</span></button>').join('')+'</div>'+
     '<div class="foot">'+(same.length&&sel.length?'<button class="btn" id="pk-all">Repetir em todos os '+(e.type==='culto'?'cultos':'eventos “'+esc(TYPES[e.type].l)+'”')+' do mês</button>':'')+'<button class="btn" id="pk-clear">Limpar</button><button class="btn pri" id="pk-ok">Pronto</button></div>');
    const qi=$('pkq');qi.oninput=()=>{q=qi.value;draw();const n=$('pkq');n.focus();n.setSelectionRange(n.value.length,n.value.length)};
    const set=list=>{const ne=JSON.parse(JSON.stringify(e));ne.a=ne.a||{};ne.a[k]=list;write('events',evId,ne,{['a.'+k]:list});render();draw()};
    $('sheet').querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const id=b.dataset.pk;if(sel.includes(id))set(sel.filter(x=>x!==id));else if(max===1){set([id]);closeSheet()}else if(sel.length<max)set([...sel,id]);else toast('Máximo de '+max+' pessoas nesta função.')});
    $('sheet').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>set(sel.filter(x=>x!==b.dataset.rm)));
    $('pk-clear').onclick=()=>set([]);
    $('pk-ok').onclick=closeSheet;
    if($('pk-new'))$('pk-new').onclick=()=>{const id=uid('p');saveP(id,{name:q.trim(),sex:R[k]?.f?'F':'',roles:[k],churches:[e.church],off:[]});q='';const s2=e.a?.[k]||[];set(max===1?[id]:[...s2,id].slice(0,max));if(max===1)closeSheet()};
    if($('pk-all'))$('pk-all').onclick=()=>{const u=snapEvents(same.map(x=>x.id));for(const x of same){const ne=JSON.parse(JSON.stringify(S.events[x.id]));ne.a=ne.a||{};ne.a[k]=[...sel];saveE(x.id,ne)}closeSheet();render();setUndo(u,roleLabel(E,k)+' repetido em '+same.length+' eventos.')};
  };
  sheet(draw);
}

// editar/criar evento
function editEvent(evId,preset){
  const isNew=!evId;
  let e=isNew?{church:ui.church==='ALL'?'DR':ui.church,date:preset||(ui.ym+'-01'),type:'culto',time:'',title:'',tag:'',a:{}}:JSON.parse(JSON.stringify(S.events[evId]));
  if(!e.roles)e.roles=[...(TYPES[e.type]?.roles||[])];
  let confirmDel=false;
  const draw=()=>{
    shell(isNew?'Novo evento':'Editar evento',isNew?'Escolha igreja, data e tipo':esc(evTitle(e))+' · '+CH[e.church],
    '<label class="f">Igreja</label><div class="chips">'+['DR','GP'].map(c=>'<button class="chip" data-ec="'+c+'" aria-pressed="'+(e.church===c)+'">'+CH[c]+'</button>').join('')+'</div>'+
    '<label class="f" for="ed">Data</label><input class="i" type="date" id="ed" value="'+e.date+'">'+
    '<label class="f">Tipo</label><div class="chips">'+Object.entries(TYPES).map(([k,t])=>'<button class="chip" data-et="'+k+'" aria-pressed="'+(e.type===k)+'">'+t.l+'</button>').join('')+'</div>'+
    '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px"><div><label class="f" for="etm">Horário</label><input class="i" id="etm" value="'+esc(e.time)+'" placeholder="20h"></div><div><label class="f" for="etg">Destaque</label><input class="i" id="etg" value="'+esc(e.tag)+'" placeholder="Ceia"></div></div>'+
    '<label class="f" for="eob">Observação (aparece no cartão)</label><input class="i" id="eob" value="'+esc(e.obs||'')+'" placeholder="Ex.: Infantil faz apresentação">'+'<label class="f" for="epi">Texto na agenda dos membros (opcional)</label><input class="i" id="epi" value="'+esc(e.pubInfo||'')+'" placeholder="Ex.: Local: chácara, traga um prato"><label class="ckl"><input type="checkbox" id="ehd"'+(e.hide?' checked':'')+'> Não mostrar na agenda dos membros</label>'+
    '<label class="f" for="ett">Título (opcional)</label><input class="i" id="ett" value="'+esc(e.title)+'" placeholder="'+esc(TYPES[e.type].l)+'">'+
    '<label class="f">Funções deste evento</label><div class="chips">'+ROLES.map(r=>'<button class="chip" data-er="'+r.k+'" aria-pressed="'+e.roles.includes(r.k)+'">'+esc(roleLabel(e,r.k))+'</button>').join('')+'</div>'+
    (isNew?'':teamsBlock(e))+'<div class="foot">'+(isNew?'':'<button class="btn dan" id="ev-del">'+(confirmDel?'Toque de novo para apagar':'Apagar evento')+'</button><button class="btn" id="ev-dup">Duplicar</button>')+'<button class="btn pri" id="ev-ok">Salvar</button></div>');
    const grab=()=>{e.date=$('ed').value||e.date;e.time=$('etm').value.trim();e.tag=$('etg').value.trim();e.title=$('ett').value.trim();e.obs=$('eob').value.trim();e.pubInfo=$('epi').value.trim();e.hide=$('ehd').checked};
    $('sheet').querySelectorAll('[data-ec]').forEach(b=>b.onclick=()=>{grab();e.church=b.dataset.ec;draw()});
    $('sheet').querySelectorAll('[data-et]').forEach(b=>b.onclick=()=>{grab();e.type=b.dataset.et;e.roles=[...TYPES[e.type].roles];if(isNew)e.time=defTime(e);draw()});
    $('sheet').querySelectorAll('[data-er]').forEach(b=>b.onclick=()=>{grab();const k=b.dataset.er;e.roles=e.roles.includes(k)?e.roles.filter(x=>x!==k):ROLES.map(r=>r.k).filter(x=>x===k||e.roles.includes(x));draw()});
    $('ev-ok').onclick=()=>{grab();if(!/^\d{4}-\d\d-\d\d$/.test(e.date))return toast('Escolha uma data.');saveE(evId||uid('e'),e);if(e.date.slice(0,7)!==ui.ym)ui.ym=e.date.slice(0,7);closeSheet();render()};
    if($('ev-del'))$('ev-del').onclick=()=>{if(!confirmDel){confirmDel=true;draw();return}const u=snapEvents([evId]);saveE(evId,null);closeSheet();render();setUndo(u,'Evento apagado.')};
    bindTeams(evId,e,grab,draw);
    if($('ev-dup'))$('ev-dup').onclick=()=>{grab();const n=JSON.parse(JSON.stringify(e));const d=pd(n.date);d.setDate(d.getDate()+7);n.date=fd(d);const id=uid('e');saveE(id,n);closeSheet();render();toast('Duplicado para '+dd(n.date)+'/'+mm(n.date)+'.')};
  };
  if(isNew)e.time=defTime(e);
  openSheet=null;draw();
}
function defTime(e){const c=cfg();return e.type==='culto'?(c.culto?.[e.church]||''):e.type==='ensaio'?'':'20h'}

// pessoa
function editPerson(pid){
  const isNew=!pid;
  let p=isNew?{name:'',sex:'',roles:[],churches:ui.church==='ALL'?['DR','GP']:[ui.church],off:[],phone:'',obs:''}:JSON.parse(JSON.stringify(S.people[pid]));
  p.off=p.off||[];p.roles=p.roles||[];p.churches=p.churches||[];p.phone=phoneOf(pid)||p.phone||'';const ph0=p.phone;
  let confirmDel=false;
  const draw=()=>{
    const evs=pid?monthEvents(ui.ym,'ALL').filter(e=>Object.values(e.a||{}).some(v=>v.includes(pid))):[];
    shell(isNew?'Nova pessoa':p.name||'Pessoa',isNew?'Cadastre nome, funções e folgas':evs.length+' escala(s) em '+MO[+ui.ym.slice(5)-1],
    '<label class="f" for="pn">Nome</label><input class="i" id="pn" value="'+esc(p.name)+'" placeholder="Como aparece na escala">'+
    '<label class="f" for="ptt">Título na liderança (opcional)</label><input class="i" id="ptt" value="'+esc(p.title||'')+'" placeholder="Presb., Pr., Diác."><p class="note">Aparece antes do nome só quando a pessoa prega, ministra a ceia, dá aula ou dirige.</p>'+
    '<label class="f">Sexo</label><div class="chips">'+[['F','Mulher'],['M','Homem']].map(([v,l])=>'<button class="chip" data-sx="'+v+'" aria-pressed="'+(p.sex===v)+'">'+l+'</button>').join('')+'</div>'+
    '<label class="f">Igrejas</label><div class="chips">'+['DR','GP'].map(c=>'<button class="chip" data-pc="'+c+'" aria-pressed="'+p.churches.includes(c)+'">'+CH[c]+'</button>').join('')+'</div>'+
    '<label class="f">Funções</label><div class="chips">'+ROLES.map(r=>'<button class="chip" data-pr="'+r.k+'" aria-pressed="'+p.roles.includes(r.k)+'">'+esc(r.l)+'</button>').join('')+'</div>'+
    '<label class="f" for="poff">Folgas e ausências</label><div style="display:flex;gap:8px"><input class="i" type="date" id="poff" style="flex:1"><button class="btn" id="poff-add">Adicionar</button></div><label class="ckl"><input type="checkbox" id="poff-l"> Folga só do louvor (pode servir em outras funções)</label><label class="f" for="poff-c">Vale para</label><select class="i" id="poff-c"><option value="">As duas igrejas</option><option value="DR">Só Del Rey</option><option value="GP">Só Guilherme Pires</option></select><div class="chips" style="margin-top:8px">'+p.off.slice().sort().map(d=>'<button class="chip" data-od="'+esc(d)+'">'+dd(d)+'/'+mm(d)+'/'+d.slice(2,4)+(d.split('|')[1]==='louvor'?' · só louvor':'')+(d.split('|')[2]?' · '+esc(d.split('|')[2]):'')+' ×</button>').join('')+'</div>'+(pid&&vOff(pid).filter(d=>d>=fd(today)).length?'<p class="note" style="margin-top:6px"><b>Informados pela pessoa no link:</b> '+vOff(pid).filter(d=>d>=fd(today)).map(d=>dd(d)+'/'+mm(d)).join(', ')+'. Já contam como folga ao sugerir nomes.</p>':'')+
    '<label class="f" for="pph">WhatsApp (opcional)</label><input class="i" id="pph" inputmode="tel" placeholder="(43) 90000-0000" value="'+esc(p.phone)+'"><p class="note">O telefone fica guardado à parte: só a coordenação (administradores) consegue ver.</p>'+(pid&&evs.length&&waNum(p.phone)?'<a class="btn wa" target="_blank" rel="noopener" href="'+esc(waLink(pid,p.phone))+'">Enviar escala de '+MO[+ui.ym.slice(5)-1]+' no WhatsApp</a>':'')+
    (pid?linkBlock(pid):'')+'<label class="f" for="pob">Observações</label><input class="i" id="pob" value="'+esc(p.obs)+'">'+
    (evs.length?'<label class="f">Escalas no mês</label>'+evs.map(e=>'<div class="note">'+dd(e.date)+'/'+mm(e.date)+' · '+e.church+' · '+esc(evTitle(e))+': '+esc(evRoles(e).filter(k=>(e.a?.[k]||[]).includes(pid)).map(k=>roleLabel(e,k)).join(', '))+'</div>').join(''):'')+
    '<div class="foot">'+(isNew?'':'<button class="btn dan" id="pdel">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>')+'<button class="btn pri" id="pok">Salvar</button></div>');
    const grab=()=>{p.name=$('pn').value.trim();p.title=$('ptt').value.trim();p.phone=(typeof lim!=='undefined'&&lim)?ph0:$('pph').value.trim();p.obs=$('pob').value.trim()};
    if(pid)bindLink(pid);
    $('sheet').querySelectorAll('[data-sx]').forEach(b=>b.onclick=()=>{grab();p.sex=b.dataset.sx;draw()});
    $('sheet').querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{grab();const c=b.dataset.pc;p.churches=p.churches.includes(c)?p.churches.filter(x=>x!==c):[...p.churches,c];draw()});
    $('sheet').querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{grab();const k=b.dataset.pr;p.roles=p.roles.includes(k)?p.roles.filter(x=>x!==k):[...p.roles,k];draw()});
    $('sheet').querySelectorAll('[data-od]').forEach(b=>b.onclick=()=>{grab();p.off=p.off.filter(x=>x!==b.dataset.od);draw()});
    $('poff-add').onclick=()=>{grab();let v=$('poff').value;const oc=$('poff-c').value;if(v&&($('poff-l').checked||oc))v+='|'+($('poff-l').checked?'louvor':'all')+(oc?'|'+oc:'');if(v&&!p.off.includes(v))p.off.push(v);draw()};
    $('pok').onclick=()=>{grab();if(!p.name)return toast('Digite o nome.');if(R.backs&&p.roles.includes('backs')&&p.sex==='M')toast('Atenção: backs são só mulheres.');const id=pid||uid('p'),ph=p.phone;p.phone='';saveP(id,p);if(ph!==ph0||(ph&&!S.contacts[id]))write('contacts',id,ph?{phone:ph}:null);closeSheet();render()};
    if($('pdel'))$('pdel').onclick=()=>{if(!confirmDel){confirmDel=true;draw();return}
      for(const[id,e]of Object.entries(S.events)){if(Object.values(e.a||{}).some(v=>v.includes(pid))){const ne=JSON.parse(JSON.stringify(e));for(const k in ne.a)ne.a[k]=ne.a[k].filter(x=>x!==pid);saveE(id,ne)}}
      saveP(pid,null);if(S.contacts[pid])write('contacts',pid,null);closeSheet();render();toast('Pessoa apagada.')};
  };
  openSheet=null;draw();
}

// ---------- ações em lote ----------
function genMonth(){
  if(readOnly)return toast('Somente leitura.');
  const[y,m]=ui.ym.split('-').map(Number),c=cfg(),created=[];
  for(const ch of ui.church==='ALL'?['DR','GP']:[ui.church]){
    const have=new Set(monthEvents(ui.ym,ch).map(e=>e.date));
    for(let d=new Date(y,m-1,1);d.getMonth()===m-1;d.setDate(d.getDate()+1)){
      const ds=fd(d);if(have.has(ds))continue;
      let type=null;if(d.getDay()===0)type='culto';else if(d.getDay()===+c.estudoDia[ch])type='estudo';
      if(!type)continue;
      const id=uid('e');created.push(id);
      saveE(id,{church:ch,date:ds,type,time:type==='culto'?c.culto[ch]:c.estudoHora[ch],title:'',tag:'',roles:TYPES[type].roles.flatMap(r=>r==='kids'&&ch==='GP'&&type==='culto'?['kids','infanto']:[r]),a:{}});
    }
  }
  render();
  if(created.length)setUndo(created.map(id=>[id,null]),created.length+' eventos criados.');else toast('O mês já tem os cultos e estudos.');
}
function suggest(){
  if(readOnly)return toast('Somente leitura.');
  const evs=monthEvents(ui.ym,ui.church);if(!evs.length)return toast('Gere o mês primeiro.');
  const u=snapEvents(evs.map(e=>e.id)),c=countMonth(ui.ym),all=monthEvents(ui.ym,'ALL');let filled=0;
  const ppl=people();
  for(const e of evs){
    const ne=JSON.parse(JSON.stringify(S.events[e.id]));ne.a=ne.a||{};
    for(const k of evRoles(e)){
      const want=R[k]?.n??1,cur=ne.a[k]||[];
      if(cur.length>=want||want===0)continue;
      const busy=new Set(Object.entries(ne.a).filter(([r])=>!(isMusic(r)&&isMusic(k))).flatMap(([,v])=>v));
      const otherCh=new Set(all.filter(x=>x.date===e.date&&x.church!==e.church).flatMap(x=>Object.values(S.events[x.id]?.a||{}).flat()));
      const cands=ppl.filter(p=>(p.roles||[]).includes(k)&&(!(p.churches||[]).length||p.churches.includes(e.church))&&!isOff(p,e.date,k,e.church)&&!(R[k]?.f&&p.sex==='M'&&backsF(e.church))&&!busy.has(p.id)&&!otherCh.has(p.id)&&!cur.includes(p.id))
        .map(p=>({p,s:(c[p.id+'|'+k]||0)*10+(c[p.id]||0)+Math.random()})).sort((a,b)=>a.s-b.s);
      while(cur.length<want&&cands.length){const x=cands.shift().p;cur.push(x.id);busy.add(x.id);c[x.id+'|'+k]=(c[x.id+'|'+k]||0)+1;c[x.id]=(c[x.id]||0)+1;filled++}
      ne.a[k]=cur;
    }
    if(JSON.stringify(ne)!==JSON.stringify(S.events[e.id]))saveE(e.id,ne);
  }
  render();
  filled?setUndo(u,filled+' vagas preenchidas. Confira e ajuste.'):toast('Nenhuma vaga vazia com gente disponível. Marque as funções das pessoas.');
}
function waText(){
  const evs=monthEvents(ui.ym,ui.church);if(!evs.length)return toast('Nada para copiar.');
  const[y,m]=ui.ym.split('-');
  let t='*Escala de '+MO[+m-1]+' '+y+'*'+(ui.church!=='ALL'?' · '+CH[ui.church]:'')+'\n';
  for(const e of evs){
    t+='\n*'+dd(e.date)+'/'+mm(e.date)+' · '+evTitle(e)+'*'+(ui.church==='ALL'?' ('+e.church+')':'')+(e.tag?' · '+e.tag:'')+'\n_'+evSub(e)+'_\n'+(e.obs?e.obs+'\n':'');
    for(const k of evRoles(e)){const v=(e.a?.[k]||[]).map(x=>pname(x,k)).join(', ');if(v)t+=roleLabel(e,k)+': '+v+'\n'}
  }
  navigator.clipboard.writeText(t).then(()=>toast('Texto copiado. Cole no WhatsApp.'),()=>{shell('Copiar texto','Selecione e copie','<textarea class="i" style="min-height:50vh">'+esc(t)+'</textarea>');openSheet=null});
}

// ---------- imagem ----------
function exportDialog(){
  let ch=ui.church==='ALL'?'DR':ui.church,part='domingos',split=true;
  const draw=()=>{
    shell('Imagem para WhatsApp',MO[+ui.ym.slice(5)-1]+' '+ui.ym.slice(0,4),
    '<label class="f">Igreja</label><div class="chips">'+['DR','GP'].map(c=>'<button class="chip" data-xc="'+c+'" aria-pressed="'+(ch===c)+'">'+CH[c]+'</button>').join('')+'</div>'+
    '<label class="f">O que incluir</label><div class="chips">'+[['domingos','Cultos de domingo'],['semana','Estudos e reuniões'],['tudo','Tudo']].map(([v,l])=>'<button class="chip" data-xp="'+v+'" aria-pressed="'+(part===v)+'">'+l+'</button>').join('')+'</div>'+
    '<label class="f">Formato</label><div class="chips">'+[[true,'Dividida em 2'],[false,'Uma imagem só']].map(([v,l])=>'<button class="chip" data-xs="'+v+'" aria-pressed="'+(split===v)+'">'+l+'</button>').join('')+'</div>'+
    '<div class="foot"><button class="btn pri" id="xgo">Gerar imagem</button></div><div class="prev" id="xprev"></div>');
    $('sheet').querySelectorAll('[data-xc]').forEach(b=>b.onclick=()=>{ch=b.dataset.xc;draw()});
    $('sheet').querySelectorAll('[data-xp]').forEach(b=>b.onclick=()=>{part=b.dataset.xp;draw()});
    $('sheet').querySelectorAll('[data-xs]').forEach(b=>b.onclick=()=>{split=b.dataset.xs==='true';draw()});
    $('xgo').onclick=()=>makeImage(ch,part,split);
  };
  sheet(draw);openSheet=null;
}
const XG={culto:'linear-gradient(100deg,#4a62f2,#6b4fd6)',estudo:'linear-gradient(100deg,#4a62f2,#6b4fd6)',oracao:'linear-gradient(100deg,#5f6782,#7d86a3)',outro:'linear-gradient(100deg,#5f6782,#7d86a3)',mulheres:'linear-gradient(100deg,#d4569a,#9d50d2)',jovens:'linear-gradient(100deg,#0f9f9a,#2d6be6)',ensaio:'linear-gradient(100deg,#e08a12,#e35d3a)'};
function xCard(e,full){
  let rl=evRoles(e);const ji=joinInst(e.church)&&rl.some(k=>R[k]?.inst);const inst=rl.filter(k=>R[k]?.inst).flatMap(k=>e.a?.[k]||[]).filter((v,i,a)=>a.indexOf(v)===i);
  if(ji){const at=rl.findIndex(k=>R[k]?.inst);rl=rl.filter(k=>!R[k]?.inst);rl.splice(at,0,'__inst')}
  const rows=rl.map((k,i)=>{const v=k==='__inst'?inst.map(pname):(e.a?.[k]||[]).map(x=>pname(x,k));if(!v.length)return '';
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 22px;border-top:1px solid #c9cee3;background:'+(i%2?'#eceef7':'#f5f6fb')+'"><span style="flex:none;width:196px;padding-right:12px;box-sizing:border-box;font:700 20px/1.2 Montserrat;letter-spacing:.4px;color:#6b7290;text-transform:uppercase">'+esc(k==='__inst'?'Instrumental':R[k]?.x||roleLabel(e,k))+'</span><span style="flex:1;min-width:0;font:700 30px/1.2 Montserrat;text-align:right;overflow-wrap:break-word;color:'+(R[k]?.hi?'#3346d6':'#151a2e')+'">'+v.map(n=>'<span>'+esc(n).replace(/ /g,'&nbsp;').replace(/^((?:Pr|Presb|Presbítero|Pastor|Pastora|Irmão|Irmã|Diác|Diácono|Diaconisa|Ev|Evangelista|Missionário|Missionária)\.?)&nbsp;/,'$1 ')+'</span>').join(' · ')+'</span></div>'}).join('');
  return '<div style="background:#f5f6fb;border-radius:22px;overflow:hidden;'+(full?'grid-column:1/-1;justify-self:center;width:calc(50% - 14px)':'')+'"><div style="background:'+(XG[e.type]||XG.culto)+';color:#fff;display:flex;align-items:center;gap:20px;padding:20px 24px"><span style="font:800 60px/1 Montserrat;letter-spacing:-1px">'+dd(e.date)+'<span style="font-size:24px;opacity:.85">/'+mm(e.date)+'</span></span><span style="flex:1;line-height:1.2"><b style="display:block;font:800 25px/1.15 Montserrat;letter-spacing:1.5px;text-transform:uppercase">'+esc(evTitle(e))+'</b><span style="font:600 17px Montserrat;letter-spacing:3px;text-transform:uppercase;opacity:.9;white-space:nowrap">'+esc(evSub(e))+'</span>'+(e.tag?'<span style="display:inline-block;margin-left:12px;background:#ffd24a;color:#3a2a00;font:800 13px/1 Montserrat;letter-spacing:2px;padding:5px 12px;border-radius:99px;text-transform:uppercase;vertical-align:1px">'+esc(e.tag)+'</span>':'')+'</span></div>'+(e.obs?'<div style="padding:10px 22px;font:600 21px/1.4 Montserrat;color:#4a5270;background:#fff6d6">'+esc(e.obs)+'</div>':'')+rows+'</div>';
}
function xSection(title,evs){
  if(!evs.length)return '';
  return (title?'<div style="display:flex;align-items:center;gap:20px;margin:34px 0 20px"><span style="font:800 19px Montserrat;letter-spacing:5px;color:#fff;white-space:nowrap">'+title+'</span><span style="flex:1;height:2px;background:#3a4166"></span></div>':'<div style="height:28px"></div>')+
   '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">'+evs.map((e,i)=>xCard(e,evs.length%2===1&&i===evs.length-1)).join('')+'</div>';
}
async function makeImage(ch,part,split){
  const evs=monthEvents(ui.ym,ch);
  const sun=evs.filter(e=>e.type==='culto'),est=evs.filter(e=>e.type==='estudo'),oth=evs.filter(e=>e.type!=='culto'&&e.type!=='estudo');
  const[y,m]=ui.ym.split('-'),c=cfg(),dia=WD[+c.estudoDia[ch]].toLowerCase();
  const sub=part==='domingos'?'Cultos de domingo · '+y:part==='semana'?dia.charAt(0).toUpperCase()+dia.slice(1)+'s de estudo e reuniões · '+y:'Programação do mês · '+y;
  const secs=(part==='domingos'?[['',sun]]:part==='semana'?[[dia.toUpperCase()+'S DE ESTUDO',est],['REUNIÕES ESPECIAIS',oth]]:[['CULTOS',sun],['ESTUDOS E REUNIÕES',[...est,...oth]]]).filter(s=>s[1].length);
  if(!secs.length)return toast('Não há eventos para essa imagem.');
  const rem=c.reminders?.[ch]||[],logo=$('logo').src;
  // blocos: título de seção, linha de 1 ou 2 cartões, lembretes
  const blocks=[];
  for(const[t,list]of secs){
    blocks.push({k:'t',h:t?'<div style="display:flex;align-items:center;gap:20px;padding:34px 0 20px"><span style="font:800 19px Montserrat;letter-spacing:5px;color:#fff;white-space:nowrap">'+t+'</span><span style="flex:1;height:2px;background:#3a4166"></span></div>':'<div style="height:28px"></div>'});
    for(let i=0;i<list.length;i+=2){const two=list.slice(i,i+2);blocks.push({k:'r',h:'<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;padding-bottom:28px">'+two.map(e=>xCard(e,two.length===1)).join('')+'</div>'})}
  }
  const remH=rem.length?'<div style="padding-top:12px"><div style="background:#232842;border:1px solid #343b5e;border-radius:22px;padding:26px 30px"><div style="font:800 17px Montserrat;letter-spacing:5px;color:#8f9dff;margin-bottom:12px">LEMBRETES</div>'+rem.map((r,i)=>'<div style="font:500 22px/1.6 Montserrat;color:#e4e7f7">'+(i+1)+'. '+esc(r)+'</div>').join('')+'</div></div>':'';
  const head=(i,n)=>'<div style="display:flex;align-items:center;gap:30px"><img src="'+logo+'" style="width:104px;height:113px"><div style="flex:1"><div style="font:800 21px Montserrat;letter-spacing:7px;color:#8f9dff">VI IPR LONDRINA</div><div style="font:700 68px/1.1 \'Playfair Display\',serif">Escala de '+MO[+m-1]+'</div><div style="font:600 23px Montserrat;letter-spacing:1.5px;color:#dfe3ff">'+esc(sub)+'</div></div><div style="align-self:flex-start;display:flex;flex-direction:column;align-items:flex-end;gap:12px"><div style="background:#fff;color:#151a2e;font:800 19px Montserrat;letter-spacing:3px;padding:12px 26px;border-radius:99px;text-transform:uppercase">'+CH[ch]+'</div>'+(n>1?'<div style="font:800 17px Montserrat;letter-spacing:3px;color:#8f9dff;text-transform:uppercase">Parte '+(i+1)+' de '+n+'</div>':'')+'</div></div>';
  const foot='<div style="display:flex;justify-content:center;align-items:center;gap:14px;margin-top:30px"><img src="'+logo+'" style="width:26px;height:28px"><span style="font:700 16px Montserrat;letter-spacing:5px;color:#9aa3c7">VI IGREJA PRESBITERIANA RENOVADA DE LONDRINA</span></div>';
  // A4 em pé (210×297): altura = largura × 1,4142. Se o conteúdo passar da folha, a página fica mais larga até caber.
  const page=(i,n,inner,w)=>'<div class="xpage" style="width:'+(w||1080)+'px;'+(w?'min-height:'+Math.round(w*Math.SQRT2)+'px;display:flex;flex-direction:column;box-sizing:border-box;':'')+'padding:56px 48px 40px;background:linear-gradient(160deg,#161c34,#10142a 60%,#1b1840);color:#fff;font-family:Montserrat">'+head(i,n)+'<div style="flex:1">'+inner+'</div>'+foot+'</div>';
  const pv=$('xprev');if(pv)pv.innerHTML='<p class="note">Gerando…</p>';
  try{
    await document.fonts.ready;
    if(!window.html2canvas)throw new Error('lib');
    let pages;
    if(!split)pages=[blocks.map(b=>b.h).join('')+remH];
    else{
      // mede cada bloco e monta páginas de até ~1920px de altura (tela de celular)
      $('stage').innerHTML='<div style="width:1080px">'+page(0,2,'')+blocks.map(b=>'<div class="xb">'+b.h+'</div>').join('')+(remH?'<div class="xb">'+remH+'</div>':'')+'</div>';
      const base=$('stage').querySelector('.xpage').offsetHeight,hs=[...$('stage').querySelectorAll('.xb')].map(d=>d.offsetHeight);
      // no máximo 2 imagens, com alturas parecidas; título de seção nunca fica sozinho no fim
      const rh=remH?hs[hs.length-1]:0,tot=hs.slice(0,blocks.length).reduce((a,b)=>a+b,0)+rh;
      let best=0,bv=1e9;
      if(tot>Math.round(1080*Math.SQRT2)-base)for(let k=1;k<blocks.length;k++){if(blocks[k-1].k==='t')continue;const a=hs.slice(0,k).reduce((x,y)=>x+y,0),v=Math.max(a,tot-a);if(v<bv){bv=v;best=k}}
      let cont='<div style="height:28px"></div>';if(best){let t=-1;for(let k=best-1;k>=0;k--)if(blocks[k].k==='t'){t=k;break}if(t>=0&&secs.find(x=>x[0])&&blocks[t].h.includes('<span'))cont=blocks[t].h.replace(/(letter-spacing:5px;color:#fff;white-space:nowrap">)([^<]*)/,'$1$2 (continuação)')}
      pages=best?[blocks.slice(0,best).map(b=>b.h),[cont,...blocks.slice(best).map(b=>b.h),remH]]:[[...blocks.map(b=>b.h),remH]];
      pages=pages.map(p=>p.join(''));
    }
    const urls=[];
    for(let i=0;i<pages.length;i++){
      // procura a folha mais estreita em que tudo cabe: quanto mais estreita, maior a letra na impressão
      let lo=760,hi=760,fit=null;
      const tryW=w=>{$('stage').innerHTML=page(i,pages.length,pages[i],w);return $('stage').firstChild.offsetHeight<=Math.round(w*Math.SQRT2)+1};
      if(tryW(lo))fit=lo;else{hi=1080;while(!tryW(hi))hi=Math.ceil(hi*1.25);fit=hi;while(fit-lo>12){const m=Math.round((lo+fit)/2);if(tryW(m))fit=m;else lo=m}}
      const w=fit;tryW(w);
      const cv=await html2canvas($('stage').firstChild,{scale:2480/w,width:w,height:Math.round(w*Math.SQRT2),backgroundColor:'#10142a',useCORS:true,logging:false});
      urls.push(cv.toDataURL('image/png'));
    }
    $('stage').innerHTML='';
    const base='escala-'+MO[+m-1].toLowerCase()+'-'+ch+'-'+part;
    const names=urls.map((u,i)=>base+(urls.length>1?'-parte'+(i+1):'')+'.png');
    const p=$('xprev');if(!p)return;
    const files=urls.map((u,i)=>new File([dataBlob(u)],names[i],{type:'image/png'}));
    const canShare=!!(navigator.canShare&&navigator.canShare({files}));
    p.innerHTML=(canShare?'<div class="foot" style="margin-top:0;margin-bottom:10px"><button class="btn pri" id="xshare">'+(urls.length>1?'Compartilhar as '+urls.length+' imagens':'Compartilhar imagem')+'</button></div>':'')+
      '<p class="note">'+(urls.length>1?'A escala foi dividida em '+urls.length+' imagens. ':'')+'Toque e segure uma imagem para salvar ou compartilhar.</p>'+
      urls.map((u,i)=>'<div style="margin-bottom:16px">'+(urls.length>1?'<label class="f">Parte '+(i+1)+' de '+urls.length+'</label>':'')+'<img alt="Escala gerada, parte '+(i+1)+'" src="'+u+'"><a class="btn" style="margin-top:6px" download="'+names[i]+'" href="'+u+'">Baixar'+(urls.length>1?' parte '+(i+1):' imagem')+'</a></div>').join('');
    if(canShare)$('xshare').onclick=()=>navigator.share({files}).catch(()=>{});
  }catch(err){$('stage').innerHTML='';if($('xprev'))$('xprev').innerHTML='<p class="note">Não consegui gerar a imagem agora. Tente de novo.</p>'}
}

// ---------- funções, times, whatsapp ----------
const joinInst=ch=>{const v=cfg().joinInst;return v&&ch in v?!!v[ch]:ch==='DR'};
function schedTag(pid){const t=fd(today);const ds=Object.values(S.events).filter(e=>Object.values(e.a||{}).some(v=>v.includes(pid))).map(e=>e.date).sort();if(!ds.length)return '';const nx=ds.find(d=>d>=t);return nx?'próxima '+dd(nx)+'/'+mm(nx):'última '+dd(ds[ds.length-1])+'/'+mm(ds[ds.length-1])}
const lastOf=schedTag;
function roleInfoHTML(k){const i=cfg().roleInfo?.[k];if(!i||(!i.desc&&!(i.check||[]).length))return '';return '<details class="ri"><summary>O que essa função faz</summary>'+(i.desc?'<p>'+esc(i.desc)+'</p>':'')+((i.check||[]).length?'<ul>'+i.check.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'</details>'}
const waNum=ph=>{let d=String(ph||'').replace(/\D/g,'');if(d.length===10||d.length===11)d='55'+d;return /^55\d{10,11}$/.test(d)?d:''};
const phoneOf=pid=>pid?(S.contacts[pid]?.phone||S.people[pid]?.phone||''):'';
function waLink(pid,ph){
  const p=S.people[pid],evs=monthEvents(ui.ym,'ALL').filter(e=>Object.values(e.a||{}).some(v=>v.includes(pid)));
  let t='Olá, '+(p?.name||'').replace(/^(Pr|Presb)\.\s*/,'').split(' ')[0]+'! Sua escala de '+MO[+ui.ym.slice(5)-1]+':\n';
  const ks=new Set();
  for(const e of evs){const rs=evRoles(e).filter(k=>(e.a?.[k]||[]).includes(pid));rs.forEach(k=>ks.add(k));t+='\n• '+dd(e.date)+'/'+mm(e.date)+' ('+WD[pd(e.date).getDay()]+') · '+CH[e.church]+' · '+evTitle(e)+': '+rs.map(k=>roleLabel(e,k)).join(', ')}
  const inf=cfg().roleInfo||{};for(const k of ks){const c=inf[k]?.check||[];if(c.length)t+='\n\n'+(R[k]?.l||k)+':\n'+c.map(x=>'✔ '+x).join('\n')}
  const lk=linkOf(pid,ui.ym);if(lk)t+='\n\nConfirme sua presença ou peça troca por aqui: '+lk;
  return 'https://wa.me/'+waNum(ph)+'?text='+encodeURIComponent(t);
}
function teamsBlock(e){
  const ts=Object.entries(S.teams).filter(([,t])=>!t.church||t.church===e.church);
  return '<label class="f">Times</label>'+(ts.length?'<div class="chips">'+ts.map(([id,t])=>'<button class="chip" data-tm="'+id+'">Aplicar '+esc(t.name)+'</button>').join('')+'</div>':'<p class="note">Nenhum time salvo ainda para '+CH[e.church]+'.</p>')+
   '<div style="display:flex;gap:8px;margin-top:8px"><input class="i" id="tmn" placeholder="Nome do time (ex.: Louvor A)" style="flex:1"><button class="btn" id="tm-save">Salvar como time</button></div>';
}
function bindTeams(evId,e,grab,draw){
  $('sheet').querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>{grab();const t=S.teams[b.dataset.tm];if(!t)return;e.a=e.a||{};for(const[k,v]of Object.entries(t.a||{})){if(OFF_ROLES.has(k))continue;if(!e.roles.includes(k))e.roles=ROLES.map(r=>r.k).filter(x=>x===k||e.roles.includes(x));e.a[k]=[...v]}draw();toast('Time '+t.name+' aplicado. Toque em Salvar.')});
  const sv=$('tm-save');if(sv)sv.onclick=()=>{grab();const n=$('tmn').value.trim();if(!n)return toast('Dê um nome ao time.');const a={};for(const[k,v]of Object.entries(e.a||{}))if(v.length&&['Louvor','Mídia'].includes(R[k]?.d))a[k]=[...v];if(!Object.keys(a).length)return toast('Escale o louvor ou a mídia antes de salvar o time.');write('teams',uid('t'),{name:n,church:e.church,a});toast('Time '+n+' salvo.')};
}
function vFuncoes(){
  const inf=cfg().roleInfo||{};
  return '<h3 class="sec">Departamentos e funções</h3><p class="note">Toque numa função para escrever o que se espera dela e o checklist. Isso aparece na hora de escalar e vai junto na mensagem do WhatsApp.</p>'+
   deps().map(d=>{const rs=ROLES.filter(r=>r.d===d);if(!rs.length)return '';return '<div class="dep"><b>'+esc(d)+'</b><div class="chips">'+rs.map(r=>'<button class="chip" data-role-ed="'+r.k+'">'+esc(r.l)+((inf[r.k]?.check||[]).length?' ✓':'')+'</button>').join('')+'</div></div>'}).join('')+
   (()=>{const off=[...OFF_ROLES].filter(k=>R[k]);return off.length?'<div class="dep"><b>Funções apagadas</b><p class="note">Não aparecem mais nos eventos nem nas sugestões. Toque para restaurar.</p><div class="chips">'+off.map(k=>'<button class="chip" data-role-res="'+k+'">↺ '+esc(R[k].l)+'</button>').join('')+'</div></div>':''})()+
   '<div class="foot"><button class="btn" id="role-add">+ Nova função</button></div>';
}
function vTimes(){
  const ts=Object.entries(S.teams);
  return '<h3 class="sec">Times</h3><p class="note">Para criar um time, abra um evento já escalado (toque no topo do cartão) e use “Salvar como time”. O time guarda o louvor e a mídia daquele dia. Depois é só aplicar em outro evento.</p>'+
   ts.map(([id,t])=>'<div class="al" style="border-left-color:var(--ac)"><span class="alb"><b>'+esc(t.name)+' · '+esc(t.church||'')+'</b><span>'+esc(Object.entries(t.a||{}).map(([k,v])=>(R[k]?.l||k)+': '+v.map(pname).join(', ')).join(' · '))+'</span></span><button class="btn sm dan" data-tmdel="'+id+'">'+(ui.tmdel===id?'Confirmar':'Apagar')+'</button></div>').join('');
}
function editRole(k){
  const c=JSON.parse(JSON.stringify(cfg()));c.roleInfo=c.roleInfo||{};c.extraRoles=c.extraRoles||[];
  const isBase=k&&BASE_ROLES.some(r=>r.k===k),ex=c.extraRoles.find(r=>r.k===k);
  const r=k?R[k]:{l:'',d:'Liderança'},info=c.roleInfo[k]||{};
  shell(k?r.l:'Nova função',isBase?'Função padrão':'Função criada por vocês',
   (isBase?'':'<label class="f" for="rl-n">Nome</label><input class="i" id="rl-n" value="'+esc(r.l)+'"><label class="f" for="rl-d">Departamento</label><input class="i" id="rl-d" list="rl-dl" value="'+esc(r.d||'')+'"><datalist id="rl-dl">'+deps().map(d=>'<option value="'+esc(d)+'">').join('')+'</datalist><label class="f" for="rl-m">Quantas pessoas no máximo</label><input class="i" id="rl-m" type="number" min="1" max="10" value="'+(r.max||1)+'">')+
   '<label class="f" for="rl-desc">O que se espera</label><textarea class="i" id="rl-desc" placeholder="Ex.: Chegar 30 min antes e receber as pessoas na porta">'+esc(info.desc||'')+'</textarea>'+
   '<label class="f" for="rl-ck">Checklist (um item por linha)</label><textarea class="i" id="rl-ck" placeholder="Conferir água do púlpito&#10;Ligar ar-condicionado">'+esc((info.check||[]).join('\n'))+'</textarea>'+
   '<div class="foot">'+(k?'<button class="btn dan" id="rl-del">Apagar função</button>':'')+'<button class="btn pri" id="rl-ok">Salvar</button></div>');
  openSheet=null;
  $('rl-ok').onclick=()=>{
    let key=k;
    if(!isBase){const n=$('rl-n').value.trim();if(!n)return toast('Digite o nome.');const d=$('rl-d').value.trim()||'Outros',mx=Math.max(1,+$('rl-m').value||1);
      if(!key)key='x_'+norm(n).replace(/[^a-z0-9]+/g,'_').slice(0,20)+'_'+Math.random().toString(36).slice(2,5);
      const o={k:key,l:n,d,max:mx};const i=c.extraRoles.findIndex(x=>x.k===key);if(i>=0)c.extraRoles[i]=o;else c.extraRoles.push(o)}
    c.roleInfo[key]={desc:$('rl-desc').value.trim(),check:$('rl-ck').value.split('\n').map(x=>x.trim()).filter(Boolean)};
    saveCfg(c);closeSheet();render();toast('Função salva.')};
  if($('rl-del'))$('rl-del').onclick=()=>{const b=$('rl-del');
    if(!b.dataset.ok){const today=new Date().toISOString().slice(0,10),fut=Object.values(S.events).filter(e=>e.date>=today&&(e.a?.[k]||[]).length).length;
      b.dataset.ok=1;b.textContent='Confirmar: apagar';toast(fut?'Ainda há '+fut+' evento(s) futuro(s) com alguém nessa função. Eles continuam mostrando a pessoa até você tirá-la.':'Toque de novo para confirmar.');return}
    const o=offList(c).filter(x=>x!==k);o.push(k);c.offRoles=o;saveCfg(c);closeSheet();render();toast('Função apagada. Dá para restaurar em Ajustes.')};
}

// ---------- cronograma e repertório ----------
const PT={titulo:'Título',aviso:'Aviso',musica:'Música',texto:'Texto bíblico',midia:'Mídia',livre:'Item livre'};
const PD={titulo:'Separador',aviso:'Comunicados e ofertas',musica:'Escolher do repertório',texto:'Pregação ou palavra',midia:'Vídeo, imagem ou áudio',livre:'Item não específico'};
function parseT(s){const m=/(\d{1,2})\s*[h:]\s*(\d{2})?/i.exec(s||'');return m?(+m[1])*60+(+(m[2]||0)):null}
const hhmm=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
function curEvent(){const evs=monthEvents(ui.ym,ui.church);return evs.find(e=>e.id===ui.pev)||evs.find(e=>e.date>=fd(today))||evs[0]}
function vCulto(){
  const sub='<div class="seg2">'+[['plan','Cronograma do culto'],['rep','Repertório']].map(([k,l])=>'<button data-cv="'+k+'" aria-pressed="'+((ui.cv||'plan')===k)+'">'+l+'</button>').join('')+'</div>';
  if(ui.cv==='rep')return sub+vRep();
  const evs=monthEvents(ui.ym,ui.church);
  if(!evs.length)return sub+'<div class="empty"><b>Nenhum evento neste mês</b>Crie os eventos na aba Escala.</div>';
  const ev=curEvent(),plan=ev.plan||[];let t0=parseT(ev.time);
  const sec=s=>{const its=plan.map((x,i)=>[x,i]).filter(([x])=>x.sec===s);let tt=s==='durante'?t0:null;
    return '<div class="psec"><div class="psh"><b>'+(s==='antes'?'Antes':'Durante')+'</b><span>'+its.length+' itens'+(its.reduce((a,[x])=>a+(+x.min||0),0)?' · '+its.reduce((a,[x])=>a+(+x.min||0),0)+' min':'')+'</span></div>'+
    its.map(([x,i])=>{const st=tt!=null&&x.t!=='titulo'?hhmm(tt):'';if(tt!=null)tt+=(+x.min||0);const so=x.t==='musica'&&S.songs[x.song];
      if(x.t==='titulo')return '<div class="pit pt"><button class="pb" data-pi="'+i+'"><b>'+esc(x.title||'Título')+'</b></button>'+mv(i)+'</div>';
      return '<div class="pit"><button class="pb" data-pi="'+i+'"><span class="ptm">'+st+'</span><span class="pc"><small>'+PT[x.t]+(x.min?' · '+x.min+' min':'')+(x.resp?' · '+esc(x.resp):'')+'</small><b>'+esc(so?so.title:x.title||PT[x.t])+'</b>'+(so?'<span>'+esc([so.artist,so.tom?'Tom '+so.tom:''].filter(Boolean).join(' · '))+'</span>':'')+(x.det?'<span>'+esc(x.det)+'</span>':'')+'</span></button>'+mv(i)+'</div>'}).join('')+
    '<button class="btn sm" data-padd="'+s+'">+ Adicionar</button></div>'};
  const mv=i=>'<span class="mv"><button data-pup="'+i+'" aria-label="Subir">↑</button><button data-pdn="'+i+'" aria-label="Descer">↓</button></span>';
  return sub+'<div class="chips hs" style="margin-bottom:12px">'+evs.map(e=>'<button class="chip" data-pev="'+e.id+'" aria-pressed="'+(e.id===ev.id)+'">'+dd(e.date)+'/'+mm(e.date)+(ui.church==='ALL'?' '+e.church:'')+' · '+esc(evTitle(e))+'</button>').join('')+'</div>'+
   '<div class="ev" style="margin-bottom:14px"><div class="eh '+ev.type+'"><span class="dt">'+dd(ev.date)+'<small>/'+mm(ev.date)+'</small></span><span class="et"><b>Cronograma</b><span>'+esc(CH[ev.church]+' · '+evSub(ev))+'</span></span></div></div>'+
   (t0==null?'<p class="note">Coloque o horário do evento (ex.: 19h00) para o app calcular a hora de cada item.</p>':'')+
   sec('antes')+sec('durante')+'<div class="foot"><button class="btn" id="pl-copy">Copiar cronograma</button>'+(plan.length?'':'<button class="btn" id="pl-tpl">Usar modelo de culto</button>')+'</div>';
}
function planText(ev){const plan=ev.plan||[];let t='*Cronograma · '+dd(ev.date)+'/'+mm(ev.date)+' · '+CH[ev.church]+'*\n_'+evSub(ev)+'_\n';let tt=parseT(ev.time);
  for(const s of['antes','durante']){const its=plan.filter(x=>x.sec===s);if(!its.length)continue;t+='\n*'+(s==='antes'?'ANTES':'DURANTE')+'*\n';let c=s==='durante'?tt:null;
    for(const x of its){if(x.t==='titulo'){t+='\n_'+x.title+'_\n';continue}const so=x.t==='musica'&&S.songs[x.song];t+=(c!=null?hhmm(c)+' ':'')+'• '+(so?so.title+(so.tom?' ('+so.tom+')':''):x.title||PT[x.t])+(x.resp?' – '+x.resp:'')+(x.det?' – '+x.det:'')+'\n';if(c!=null)c+=(+x.min||0)}}
  return t}
function editItem(evId,idx,secName){
  const e0=S.events[evId];if(!e0)return;const isNew=idx==null;
  let x=isNew?{sec:secName,t:null,title:'',det:'',min:'',resp:'',song:''}:Object.assign({},e0.plan[idx]);
  const draw=()=>{
    if(!x.t){shell('O que você quer adicionar?',secName==='antes'?'Antes do culto':'Durante o culto','<div class="plist">'+Object.keys(PT).map(k=>'<button class="pi" data-ty="'+k+'"><span class="pn">'+PT[k]+'<small>'+PD[k]+'</small></span><span>›</span></button>').join('')+'</div>');
      $('sheet').querySelectorAll('[data-ty]').forEach(b=>b.onclick=()=>{x.t=b.dataset.ty;draw()});return}
    const songs=Object.entries(S.songs).sort((a,b)=>norm(a[1].title).localeCompare(norm(b[1].title)));
    const detL={texto:'Referência (ex.: João 3.16)',midia:'Link ou nome do arquivo',aviso:'Texto do aviso',musica:'Observação (ex.: só refrão)',livre:'Detalhe',titulo:''}[x.t];
    shell(PT[x.t],isNew?'Novo item':'Editar item',
     (x.t==='musica'?'<label class="f" for="it-s">Música do repertório</label><select class="i" id="it-s"><option value="">Escolher…</option>'+songs.map(([id,s])=>'<option value="'+id+'"'+(x.song===id?' selected':'')+'>'+esc(s.title)+(s.artist?' – '+esc(s.artist):'')+(s.tom?' ('+esc(s.tom)+')':'')+'</option>').join('')+'</select>'+(songs.length?'':'<p class="note">O repertório está vazio. Cadastre músicas na aba Culto › Repertório, ou escreva o nome abaixo.</p>'):'')+
     '<label class="f" for="it-t">'+(x.t==='musica'?'Ou escreva o nome':'Título')+'</label><input class="i" id="it-t" value="'+esc(x.title)+'">'+
     (x.t==='titulo'?'':'<label class="f" for="it-d">'+detL+'</label><input class="i" id="it-d" value="'+esc(x.det)+'"><div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="it-m">Duração (min)</label><input class="i" id="it-m" type="number" min="0" max="240" value="'+esc(x.min)+'"></div><div><label class="f" for="it-r">Responsável</label><input class="i" id="it-r" list="it-rl" value="'+esc(x.resp)+'"><datalist id="it-rl">'+people().map(p=>'<option value="'+esc(p.name)+'">').join('')+'</datalist></div></div>')+
     '<div class="foot">'+(isNew?'':'<button class="btn dan" id="it-del">Apagar</button>')+'<button class="btn pri" id="it-ok">Salvar</button></div>');
    $('it-ok').onclick=()=>{x.title=$('it-t').value.trim();if($('it-s'))x.song=$('it-s').value;if($('it-d')){x.det=$('it-d').value.trim();x.min=$('it-m').value;x.resp=$('it-r').value.trim()}
      const e=JSON.parse(JSON.stringify(S.events[evId]));e.plan=e.plan||[];if(isNew){x.id=uid('i');const last=e.plan.map(y=>y.sec).lastIndexOf(x.sec);e.plan.splice(last<0?(x.sec==='antes'?0:e.plan.length):last+1,0,x)}else e.plan[idx]=x;saveE(evId,e);closeSheet();render()};
    if($('it-del'))$('it-del').onclick=()=>{const e=JSON.parse(JSON.stringify(S.events[evId]));e.plan.splice(idx,1);saveE(evId,e);closeSheet();render()};
  };
  openSheet=null;draw();
}
function movePlan(evId,i,d){const e=JSON.parse(JSON.stringify(S.events[evId]));const p=e.plan||[];const j=i+d;if(j<0||j>=p.length)return;if(p[j].sec!==p[i].sec){p[i].sec=p[j].sec}else{[p[i],p[j]]=[p[j],p[i]]}saveE(evId,e);render()}
function songPlays(){const m={};for(const e of Object.values(S.events))for(const x of e.plan||[])if(x.song){const o=m[x.song]=m[x.song]||{n:0,last:''};o.n++;if(e.date>o.last)o.last=e.date}return m}
function vRep(){
  const q=norm(ui.sq),pl=songPlays();
  const list=Object.entries(S.songs).filter(([,s])=>(!q||norm(s.title+' '+s.artist+' '+(s.tags||'')).includes(q))&&(ui.sf!=='fav'||s.fav)).sort((a,b)=>norm(a[1].title).localeCompare(norm(b[1].title)));
  return '<div class="actions"><button class="btn pri" id="song-add">+ Música</button></div><input class="i" id="sq" placeholder="Pesquisar música no repertório" value="'+esc(ui.sq||'')+'"><div class="chips" style="margin:10px 0 14px">'+[['','Todas'],['fav','Favoritas']].map(([k,l])=>'<button class="chip" data-sf="'+k+'" aria-pressed="'+((ui.sf||'')===k)+'">'+l+'</button>').join('')+'</div>'+
   (list.length?list.map(([id,s])=>{const p=pl[id];return '<button class="prow" data-song="'+id+'"><span class="pn">'+(s.fav?'★ ':'')+esc(s.title)+'<small>'+esc([s.artist,s.tom?'Tom '+s.tom:'',s.bpm?s.bpm+' bpm':'',s.tags].filter(Boolean).join(' · '))+'</small></span><span class="cnt">'+(p?p.n:0)+'<small>'+(p?'últ. '+dd(p.last)+'/'+mm(p.last):'vezes')+'</small></span></button>'}).join(''):'<div class="empty"><b>Nenhuma música'+(q||ui.sf?' encontrada':' no repertório')+'</b>Cadastre as músicas com tom, BPM e o link da cifra ou do vídeo.</div>');
}
function editSong(id){
  const s=id?Object.assign({},S.songs[id]):{title:'',artist:'',tom:'',bpm:'',link:'',tags:'',fav:false,obs:''};
  shell(id?s.title:'Nova música','Repertório',
   '<label class="f" for="sg-t">Título</label><input class="i" id="sg-t" value="'+esc(s.title)+'"><label class="f" for="sg-a">Artista</label><input class="i" id="sg-a" value="'+esc(s.artist)+'">'+
   '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="sg-k">Tom</label><input class="i" id="sg-k" value="'+esc(s.tom)+'" placeholder="G"></div><div><label class="f" for="sg-b">BPM</label><input class="i" id="sg-b" type="number" value="'+esc(s.bpm)+'"></div></div>'+
   '<label class="f" for="sg-l">Link da cifra ou vídeo</label><input class="i" id="sg-l" type="url" value="'+esc(s.link)+'" placeholder="https://">'+(/^https:\/\//.test(s.link||'')?'<a class="btn" style="margin-top:8px;display:inline-flex;align-items:center" href="'+esc(s.link)+'" target="_blank" rel="noopener">Abrir link</a>':'')+
   '<label class="f" for="sg-g">Tags</label><input class="i" id="sg-g" value="'+esc(s.tags)+'" placeholder="Adoração, Ceia, Páscoa">'+
   '<label class="f" for="sg-o">Observações</label><input class="i" id="sg-o" value="'+esc(s.obs)+'">'+
   '<label class="ckl"><input type="checkbox" id="sg-f"'+(s.fav?' checked':'')+'> Favorita</label>'+
   '<div class="foot">'+(id?'<button class="btn dan" id="sg-del">Apagar</button>':'')+'<button class="btn pri" id="sg-ok">Salvar</button></div>');
  openSheet=null;
  $('sg-ok').onclick=()=>{const o={title:$('sg-t').value.trim(),artist:$('sg-a').value.trim(),tom:$('sg-k').value.trim(),bpm:$('sg-b').value,link:$('sg-l').value.trim(),tags:$('sg-g').value.trim(),obs:$('sg-o').value.trim(),fav:$('sg-f').checked};if(!o.title)return toast('Digite o título.');write('songs',id||uid('s'),o);closeSheet();render()};
  if($('sg-del'))$('sg-del').onclick=()=>{write('songs',id,null);closeSheet();render();toast('Música apagada.')};
}
const TPL=[['antes','livre','Oração com a equipe',10],['antes','livre','Passagem de som',20],['durante','livre','Abertura e boas-vindas',5],['durante','titulo','Louvor',0],['durante','musica','',5],['durante','musica','',5],['durante','musica','',5],['durante','aviso','Avisos e ofertas',10],['durante','texto','Pregação',40],['durante','livre','Oração final e bênção',5]];

// ---------- painel ----------
function vPainel(iss){
  const evs=monthEvents(ui.ym,ui.church),c=countMonth(ui.ym);let want=0,got=0;const dep={};
  for(const e of evs)for(const k of evRoles(e)){const w=R[k]?.n??1;if(!w)continue;const g=Math.min(w,(e.a?.[k]||[]).length);want+=w;got+=g;const d=R[k]?.d||'Outros';dep[d]=dep[d]||[0,0];dep[d][0]+=w;dep[d][1]+=g}
  const ppl=people().filter(p=>ui.church==='ALL'||(p.churches||[]).includes(ui.church));
  const used=ppl.filter(p=>c[p.id]).sort((a,b)=>c[b.id]-c[a.id]),idle=ppl.filter(p=>!c[p.id]&&(p.roles||[]).length);
  const mx=Math.max(1,...used.map(p=>c[p.id])),lim=cfg().limite||4,pc=want?Math.round(got*100/want):0;
  const bad=iss.filter(x=>!x.ok&&x.lv>=2).length;
  return '<div class="kpis">'+[[evs.length,'eventos no mês'],[pc+'%','vagas preenchidas',got+' de '+want],[used.length,'pessoas escaladas'],[bad,'alertas importantes']].map(([v,l,s])=>'<div class="kpi"><b>'+v+'</b><span>'+l+'</span>'+(s?'<small>'+s+'</small>':'')+'</div>').join('')+'</div>'+
   '<h3 class="sec">Vagas por departamento</h3>'+Object.entries(dep).map(([d,[w,g]])=>'<div class="hb"><span>'+esc(d)+'</span><i><em style="width:'+Math.round(g*100/w)+'%"></em></i><b>'+g+'/'+w+'</b></div>').join('')+
   '<h3 class="sec">Quem mais serve em '+MO[+ui.ym.slice(5)-1]+'</h3>'+(used.length?used.slice(0,15).map(p=>'<div class="hb'+(c[p.id]>lim?' over':'')+'"><span>'+esc(p.name)+'</span><i><em style="width:'+Math.round(c[p.id]*100/mx)+'%"></em></i><b>'+c[p.id]+'</b></div>').join(''):'<p class="note">Ninguém escalado ainda.</p>')+
   (idle.length?'<h3 class="sec">Sem escala no mês ('+idle.length+')</h3><div class="chips">'+idle.map(p=>'<button class="chip" data-person="'+p.id+'">'+esc(p.name)+'</button>').join('')+'</div>':'')+
   vRespostas()+'<h3 class="sec">Alertas</h3>'+vAlertas(iss);
}

// ---------- toast ----------
let tt;
function toast(msg,withUndo){clearTimeout(tt);$('toast').innerHTML='<div class="toast" role="status"><span>'+esc(msg)+'</span>'+(withUndo?'<button id="tundo">Desfazer</button>':'')+'</div>';if(withUndo)$('tundo').onclick=()=>{doUndo();$('toast').innerHTML=''};tt=setTimeout(()=>$('toast').innerHTML='',withUndo?7000:3500)}

// ---------- eventos ----------
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{ui.church=b.dataset.c;render()});
document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>{ui.tab=b.dataset.t;render();scrollTo(0,0)});
const shiftM=n=>{const[y,m]=ui.ym.split('-').map(Number);const d=new Date(y,m-1+n,1);ui.ym=fd(d).slice(0,7);render()};
$('mprev').onclick=()=>shiftM(-1);$('mnext').onclick=()=>shiftM(1);
$('main').addEventListener('click',ev=>{
  const t=ev.target.closest('button');if(!t)return;
  if(readOnly&&(t.dataset.role||t.dataset.edit||/^(a-add|a-gen|a-sug|p-add)$/.test(t.id)))return toast('Somente leitura.');
  if(t.dataset.role&&t.dataset.ev)return pickRole(t.dataset.ev,t.dataset.role);
  if(t.dataset.okev){const e=JSON.parse(JSON.stringify(S.events[t.dataset.okev]||null));if(!e)return;const k=t.dataset.okk;e.ok=e.ok||[];e.ok=e.ok.includes(k)?e.ok.filter(x=>x!==k):[...e.ok,k];saveE(t.dataset.okev,e);toast(e.ok.includes(k)?'Exceção permitida. O alerta não aparece mais.':'Alerta reativado.');return render()}
  if(t.dataset.edit)return editEvent(t.dataset.edit);
  if(t.dataset.cv){ui.cv=t.dataset.cv;return render()}
  if(t.dataset.pev){ui.pev=t.dataset.pev;return render()}
  if(t.dataset.padd){if(readOnly)return toast('Somente leitura.');return editItem(curEvent().id,null,t.dataset.padd)}
  if(t.dataset.pi)return editItem(curEvent().id,+t.dataset.pi);
  if(t.dataset.pup)return movePlan(curEvent().id,+t.dataset.pup,-1);
  if(t.dataset.pdn)return movePlan(curEvent().id,+t.dataset.pdn,1);
  if(t.dataset.song)return editSong(t.dataset.song);
  if('sf' in t.dataset){ui.sf=t.dataset.sf;return render()}
  if(t.dataset.roleEd)return editRole(t.dataset.roleEd);
  if(t.dataset.roleRes){const c=JSON.parse(JSON.stringify(cfg()));c.offRoles=offList(c).filter(x=>x!==t.dataset.roleRes);saveCfg(c);render();return toast('Função restaurada.')}
  if(t.dataset.tmdel){if(ui.tmdel!==t.dataset.tmdel){ui.tmdel=t.dataset.tmdel;return render()}write('teams',t.dataset.tmdel,null);ui.tmdel='';toast('Time apagado.');return render()}
  if(t.dataset.person)return editPerson(t.dataset.person);
  if('rf' in t.dataset){ui.roleF=t.dataset.rf;return render()}
  ({'song-add':()=>editSong(null),'role-add':()=>editRole(null),'pl-copy':()=>{const ev=curEvent();if(!ev)return;const t=planText(ev);navigator.clipboard.writeText(t).then(()=>toast('Cronograma copiado.'),()=>{shell('Cronograma','Selecione e copie','<textarea class="i" style="min-height:50vh">'+esc(t)+'</textarea>');openSheet=null})},'pl-tpl':()=>{const ev=curEvent();if(!ev)return;const e=JSON.parse(JSON.stringify(S.events[ev.id]));e.plan=TPL.map(([sec,t,title,min])=>({id:uid('i'),sec,t,title,det:'',min:min||'',resp:'',song:''}));saveE(ev.id,e);render();toast('Modelo aplicado. Edite à vontade.')},'a-add':()=>editEvent(null),'a-gen':genMonth,'a-sug':suggest,'a-img':exportDialog,'a-txt':waText,'p-add':()=>editPerson(null),
    'cfg-save':()=>{const c=JSON.parse(JSON.stringify(cfg()));for(const k of['DR','GP']){c.reminders[k]=$('rem-'+k).value.split('\n').map(s=>s.trim()).filter(Boolean);c.culto[k]=$('ct-'+k).value.trim();c.estudoDia[k]=+$('ed-'+k).value;c.estudoHora[k]=$('eh-'+k).value.trim()}c.limite=Math.max(1,+$('lim').value||4);c.backsF={DR:$('bf-DR').checked,GP:$('bf-GP').checked};c.joinInst={DR:$('ji-DR').checked,GP:$('ji-GP').checked};saveCfg(c);toast('Ajustes salvos.');render()},
    'g-out2':()=>firebase.auth().signOut().then(()=>location.reload()),
    'bk-copy':()=>{const t=JSON.stringify({people:S.people,events:S.events,teams:S.teams,songs:S.songs,contacts:S.contacts,members:S.members,pray:S.pray,visitors:S.visitors,kids:S.kids,docs:S.docs,fin:S.fin,ext:S.ext,cfg:S.cfg});navigator.clipboard.writeText(t).then(()=>toast('Backup copiado.'),()=>{shell('Backup','Selecione e copie','<textarea class="i" style="min-height:50vh">'+esc(t)+'</textarea>');openSheet=null})},
    'bk-imp':()=>importSheet(),
  }[t.id]||(()=>{}))();
});
$('main').addEventListener('input',ev=>{const id=ev.target.id;if(id==='pq'||id==='sq'){if(id==='pq')ui.q=ev.target.value;else ui.sq=ev.target.value;const pos=ev.target.selectionStart;render(true);const n=$(id);n.focus();n.setSelectionRange(pos,pos)}});
$('sheet').addEventListener('click',ev=>{if(ev.target.id==='sbg'||ev.target.closest('#sx'))closeSheet()});
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('sheet').innerHTML)closeSheet()});

// ---------- versão web (Firebase) ----------
S.links={};S.resp={};S.pub={};
const ADMINS=(window.ESC_CFG?.admins||[]).map(s=>s.toLowerCase());
const APP_URL=()=>location.origin+location.pathname;
let fbUser=null,pubReady=false,linksReady=false;
const linkOf=(pid,ym)=>S.links[pid]?.t?APP_URL()+'#v='+S.links[pid].t+(ym?'&m='+ym:''):'';
const newTok=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function respOf(pid,evId){const t=S.links[pid]?.t;return t?S.resp[t]?.a?.[evId]||null:null}
function respMark(pid,evId){const r=respOf(pid,evId);if(!r||!r.s)return '';return r.s==='ok'?'<i class="rk ok" title="Confirmou">✓</i>':'<i class="rk tr" title="Pediu troca">⇄</i>'}

function fbInit(){
  if(!window.firebase||!window.ESC_CFG?.firebase?.apiKey){$('main').innerHTML='<div class="empty"><b>App ainda não configurado</b>Falta a configuração do Firebase.</div>';return null}
  if(!firebase.apps.length)firebase.initializeApp(ESC_CFG.firebase);
  const fs=firebase.firestore();
  if(ESC_CFG.emulator){fs.useEmulator('127.0.0.1',8080);firebase.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}
  // área de gestão: guarda no aparelho as alterações ainda não enviadas, para não se perderem se o app for fechado
  if(!/^#(v=|agenda|cadastro)/.test(location.hash)&&!fbInit.p){fbInit.p=1;try{fs.enablePersistence({synchronizeTabs:true}).catch(e=>console.warn('persist',e.code))}catch(e){}}
  return fs;
}

function bootAdmin(){
  const fs=fbInit();if(!fs)return;
  firebase.auth().onAuthStateChanged(u=>{
    fbUser=u;
    if(!u)return showLogin();
    const em=(u.email||'').toLowerCase();
    if(ADMINS.includes(em))return startDb(fs);
    const deny=()=>showLogin('A conta '+em+' não tem acesso a esta área. Se você é voluntário, use o link pessoal que recebeu pelo WhatsApp.');
    fs.doc('acl/'+em).get().then(d=>{if(!d.exists)return deny();const a=d.data(),o={name:a.name||''};let any=false;for(const k of['escalas','visitors','kids','docs','fin']){o[k]=(Array.isArray(a[k])?a[k]:[]).filter(c=>c==='DR'||c==='GP');if(o[k].length)any=true}any?startLim(fs,o):deny()},deny);
  });
}
function showLogin(msg){
  mode='login';
  document.body.classList.add('nologin');
  $('main').innerHTML='<div class="login"><h2>Área da coordenação</h2><p>Entre com a conta Google de administrador para montar e editar as escalas.</p>'+(msg?'<p class="warn">'+esc(msg)+'</p>':'')+'<button class="btn pri" id="g-in">Entrar com Google</button>'+(fbUser?'<button class="btn" id="g-out">Sair desta conta</button>':'')+'<p class="note">Voluntários não precisam entrar aqui: cada um recebe um link pessoal com a própria escala.</p></div>';
  $('g-in').onclick=async()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});try{await firebase.auth().signInWithPopup(p)}catch(e){if(/popup/.test(e?.code||''))firebase.auth().signInWithRedirect(p);else toast('Não consegui entrar: '+(e?.code||'erro'))}};
  if($('g-out'))$('g-out').onclick=()=>firebase.auth().signOut();
}
function startDb(fs,limited){
  if(db)return;
  db=fs;mode='loading';document.body.classList.remove('nologin');
  $('main').innerHTML='<div class="empty"><b>Carregando escalas…</b>Conectando ao banco de dados.</div>';
  const t=setTimeout(()=>{if(mode==='loading')$('main').innerHTML='<div class="empty"><b>Ainda conectando…</b>Verifique a internet. Os dados aparecem assim que o banco responder.</div>'},10000);
  const err=e=>{clearTimeout(t);if(e?.code==='permission-denied')$('main').innerHTML='<div class="empty"><b>Sem permissão</b>As regras de segurança do Firebase ainda não liberam esta conta. Confira o passo das regras.</div>';else toast('Conexão com o banco interrompida.')};
  const done=k=>{loaded[k]=1;if(loaded.people&&loaded.events&&loaded.cfg){clearTimeout(t);if(mode==='loading')mode='db';render();schedPub()}else if(mode==='loading'&&loaded.people&&loaded.events)render()};
  const coll=k=>db.collection(k).onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=Object.assign({},d.data());S[k]=o;if(!s.metadata.fromCache)done(k);else render();schedPub()},err);
  coll('people');coll('events');
  for(const k of(limited?['teams','songs','resp']:['teams','songs','contacts','resp']))db.collection(k).onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=Object.assign({},d.data());S[k]=o;render()},()=>{});
  db.collection('links').onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=Object.assign({},d.data());S.links=o;if(!s.metadata.fromCache)linksReady=true;schedPub()},()=>{});
  db.collection('pub').onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=JSON.stringify(d.data().items||[])+'|'+(d.data().name||'')+'|'+JSON.stringify(d.data().info||{})+'|'+(d.data().churches||[]).join(',');S.pub=o;if(!s.metadata.fromCache)pubReady=true;schedPub()},()=>{});
  if(limited)extReady=true;else subOn.ext=1;if(!limited)db.collection('ext').onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=Object.assign({},d.data());S.ext=o;if(!s.metadata.fromCache)extReady=true;schedPub();if(ui.tab==='igreja')render()},()=>{});
  db.doc('config/main').onSnapshot(s=>{S.cfg=s.exists?Object.assign({},s.data()):null;if(!s.metadata.fromCache)done('cfg');schedPub()},()=>done('cfg'));
}

// página pública de cada voluntário: só a escala dele, sem telefones
function pubFor(pid){
  const P=S.people[pid];if(!P)return null;
  const from=fd(new Date(today.getFullYear(),today.getMonth(),1));
  const evs=Object.entries(S.events).map(([id,e])=>({id,...e})).filter(e=>e.date>=from&&Object.values(e.a||{}).some(v=>v.includes(pid))).sort((a,b)=>a.date.localeCompare(b.date));
  const info={},inf=cfg().roleInfo||{};
  const items=evs.map(e=>{
    const rk=evRoles(e).filter(k=>(e.a?.[k]||[]).includes(pid));
    for(const k of rk){const i=inf[k];if(i&&(i.desc||(i.check||[]).length))info[k]={l:R[k]?.l||k,desc:i.desc||'',check:i.check||[]}}
    return {id:e.id,date:e.date,church:e.church,title:evTitle(e),sub:evSub(e),time:e.time||'',obs:e.obs||'',tag:e.tag||'',type:e.type,rk,roles:rk.map(k=>roleLabel(e,k)),
      team:evRoles(e).filter(k=>(e.a?.[k]||[]).length).map(k=>({l:roleLabel(e,k),n:(e.a[k]||[]).map(p=>pname(p,k))}))};
  });
  return {name:P.name,first:(P.name||'').replace(/^(Pr|Presb)\.\s*/,'').split(' ')[0],items,info,churches:(P.churches||[]).filter(c=>c==='DR'||c==='GP')};
}
let pubT=null,pubBusy=false;
function schedPub(){clearTimeout(pubT);pubT=setTimeout(syncPub,1500)}
async function syncPub(){
  if(mode!=='db'||(lim&&!(lim.escalas||[]).length)||!pubReady||!linksReady||!extReady||pubBusy||!db)return;
  pubBusy=true;
  try{
    let b=db.batch(),n=0;
    const flush=async()=>{if(n){await b.commit();b=db.batch();n=0}};
    for(const pid of Object.keys(S.people)){
      let t=S.links[pid]?.t;
      if(!t){t=newTok();S.links[pid]={t};b.set(db.doc('links/'+pid),{t});n++}
      const p=pubFor(pid);const key=JSON.stringify(p.items)+'|'+p.name+'|'+JSON.stringify(p.info)+'|'+p.churches.join(',');
      if(S.pub[t]!==key){b.set(db.doc('pub/'+t),{...p,upd:Date.now()});S.pub[t]=key;n++}
      if(n>=400)await flush();
    }
    if(lim){await flush();pubBusy=false;return}
    {const items=agendaItems(),key=JSON.stringify(items)+'||{}';if(S.pub[AG_ID]!==key){b.set(db.doc('pub/'+AG_ID),{items,upd:Date.now()});S.pub[AG_ID]=key;n++}}
    // links de pessoas apagadas
    const live=new Set(Object.values(S.links).map(x=>x.t));
    for(const[pid,l]of Object.entries(S.links))if(!S.people[pid]){b.delete(db.doc('links/'+pid));b.delete(db.doc('pub/'+l.t));live.delete(l.t);n+=2}
    for(const t of Object.keys(S.pub))if(!live.has(t)&&t!==AG_ID){b.delete(db.doc('pub/'+t));n++}
    await flush();
  }catch(e){console.warn('pub',e)}
  pubBusy=false;
}
function resetLink(pid){
  const old=S.links[pid]?.t;const t=newTok();S.links[pid]={t};
  const b=db.batch();b.set(db.doc('links/'+pid),{t});if(old){b.delete(db.doc('pub/'+old));b.delete(db.doc('resp/'+old))}
  b.commit().then(()=>{schedPub();toast('Novo link criado. O link antigo deixou de funcionar.')},()=>toast('Não consegui criar o link.'));
}
function linkBlock(pid){
  const l=linkOf(pid,ui.ym);
  if(!l)return '<label class="f">Link pessoal</label><p class="note">O link é criado em alguns segundos.</p>';
  return '<label class="f">Link pessoal</label><p class="note">Por este link a pessoa vê só a própria escala, confirma ou pede troca, sem criar conta.</p><div class="linkbox">'+esc(l)+'</div><div class="foot" style="margin-top:8px"><button class="btn" id="lk-copy">Copiar link</button><button class="btn" id="lk-new">Gerar novo link</button></div>';
}
function bindLink(pid){
  if($('lk-copy'))$('lk-copy').onclick=()=>navigator.clipboard.writeText(linkOf(pid,ui.ym)).then(()=>toast('Link copiado.'),()=>toast('Selecione e copie o link.'));
  if($('lk-new'))$('lk-new').onclick=()=>{if($('lk-new').dataset.c){resetLink(pid);closeSheet();return}$('lk-new').dataset.c=1;$('lk-new').textContent='Toque de novo para confirmar'};
}

// respostas no painel
function vRespostas(){
  const ym=ui.ym,rows=[];
  for(const[pid,l]of Object.entries(S.links)){const a=S.resp[l.t]?.a||{};for(const[eid,r]of Object.entries(a)){const e=S.events[eid];if(!e||!r?.s||!e.date.startsWith(ym))continue;if(ui.church!=='ALL'&&e.church!==ui.church)continue;if(!Object.values(e.a||{}).some(v=>v.includes(pid)))continue;rows.push({pid,eid,e,r})}}
  const tr=rows.filter(x=>x.r.s==='troca').sort((a,b)=>a.e.date.localeCompare(b.e.date)),ok=rows.filter(x=>x.r.s==='ok');
  let tot=0;for(const e of monthEvents(ym,ui.church))for(const v of Object.values(e.a||{}))tot+=v.length;
  return '<h3 class="sec">Respostas dos voluntários</h3><p class="note">'+ok.length+' confirmação(ões) de '+tot+' escala(s) no mês. ✓ confirmou · ⇄ pediu troca.</p>'+
    (tr.length?tr.map(x=>'<div class="al o"><button class="alb" data-edit="'+x.eid+'"><b>'+esc(pname(x.pid))+' pediu troca</b><span>'+dd(x.e.date)+'/'+mm(x.e.date)+' · '+x.e.church+' · '+esc(evTitle(x.e))+(x.r.m?' · “'+esc(x.r.m)+'”':'')+'</span></button></div>').join(''):'<p class="note">Nenhum pedido de troca neste mês.</p>');
}

// ---------- página do voluntário ----------
function bootVol(tok,ym){
  document.body.classList.add('vol');
  const fs=fbInit();if(!fs)return;
  $('main').innerHTML='<div class="empty"><b>Carregando sua escala…</b></div>';
  let P=null,A={},AG=[],um=null;
  const offBlock=m=>{
    // dias em que a pessoa não pode servir: guardados em resp/{token}.a com a chave off|AAAA-MM-DD
    const t0=fd(today),cm=t0.slice(0,7);um=um||(m<cm?cm:m);
    const[y,mo]=um.split('-').map(Number),first=new Date(y,mo-1,1),nd=new Date(y,mo,0).getDate(),pad=first.getDay();
    const lim=fd(new Date(today.getFullYear(),today.getMonth()+4,1)).slice(0,7);
    const ev=new Set(AG.filter(x=>x.date.startsWith(um)&&(!P.churches||!P.churches.length||P.churches.includes(x.church)||x.church==='ALL')).map(x=>x.date));
    const cells=[];for(let i=0;i<pad;i++)cells.push('<span></span>');
    for(let d=1;d<=nd;d++){const ds=um+'-'+String(d).padStart(2,'0'),off=A['off|'+ds]?.s==='off',past=ds<t0;
      cells.push('<button class="uc'+(off?' off':'')+(ev.has(ds)?' ev':'')+'" data-uo="'+ds+'"'+(past?' disabled':'')+' aria-pressed="'+off+'" aria-label="'+d+(off?' indisponível':'')+'">'+d+'</button>')}
    const n=Object.keys(A).filter(k=>k.startsWith('off|'+um)&&A[k]?.s==='off').length;
    return '<h3 class="sec">Dias em que não posso servir</h3><p class="note">Toque nos dias em que você não estará disponível. A coordenação vê isso ao montar a escala. Os dias com ponto têm culto ou reunião.</p>'+
     '<div class="ucal"><div class="uh"><button class="btn sm" data-um="-1"'+(um<=cm?' disabled':'')+' aria-label="Mês anterior">‹</button><b>'+MO[mo-1]+' '+y+'</b><button class="btn sm" data-um="1"'+(um>=lim?' disabled':'')+' aria-label="Próximo mês">›</button></div>'+
     '<div class="ug">'+['D','S','T','Q','Q','S','S'].map(x=>'<i>'+x+'</i>').join('')+cells.join('')+'</div><p class="note" style="margin:8px 0 0">'+(n?n+' dia(s) marcado(s) em '+MO[mo-1]+'.':'Nenhum dia marcado em '+MO[mo-1]+'.')+'</p></div>';
  };
  const draw=()=>{
    if(!P){$('main').innerHTML='<div class="empty"><b>Link inválido ou desatualizado</b>Peça um novo link para a coordenação das escalas.</div>';return}
    const t0=fd(today);
    // só o mês do link; link antigo (sem mês) mostra o mês da próxima escala
    const m=ym||(P.items.filter(x=>x.date>=t0).map(x=>x.date).sort()[0]||t0).slice(0,7);
    const its=P.items.filter(x=>x.date.startsWith(m)),up=its.filter(x=>x.date>=t0),past=its.filter(x=>x.date<t0);
    const card=(x,old)=>{const r=A[x.id]||{};const d=pd(x.date);
      return '<article class="ev vc'+(old?' old':'')+'"><div class="eh '+esc(x.type)+'"><span class="dt">'+dd(x.date)+'<small>/'+mm(x.date)+'</small></span><span class="et"><b>'+esc(x.title)+'</b><span>'+esc(WD[d.getDay()]+' · '+(CH[x.church]||x.church)+(x.time?' · '+x.time:''))+'</span></span>'+(x.tag?'<span class="tag">'+esc(x.tag)+'</span>':'')+'</div>'+
      '<div class="vb"><div class="you">Você: <b>'+esc(x.roles.join(', '))+'</b></div>'+(x.obs?'<div class="note">'+esc(x.obs)+'</div>':'')+
      (old?'':'<div class="st">'+(r.s==='ok'?'<span class="pill ok">✓ Presença confirmada</span>':r.s==='troca'?'<span class="pill tr">⇄ Troca pedida'+(r.m?': '+esc(r.m):'')+'</span>':'<span class="pill">Aguardando sua resposta</span>')+'</div>'+
       '<div class="foot"><button class="btn pri" data-ok="'+esc(x.id)+'"'+(r.s==='ok'?' disabled':'')+'>Confirmar presença</button><button class="btn" data-tr="'+esc(x.id)+'">'+(r.s==='troca'?'Editar pedido':'Preciso de troca')+'</button></div><div id="tf-'+esc(x.id)+'"></div>')+
      '<details class="ri"><summary>Equipe do dia</summary>'+x.team.map(t=>'<div class="tm"><span>'+esc(t.l)+'</span><b>'+esc(t.n.join(' · '))+'</b></div>').join('')+'</details>'+
      x.rk.filter(k=>P.info?.[k]).map(k=>'<details class="ri"><summary>O que faz: '+esc(P.info[k].l)+'</summary>'+(P.info[k].desc?'<p>'+esc(P.info[k].desc)+'</p>':'')+(P.info[k].check.length?'<ul>'+P.info[k].check.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul>':'')+'</details>').join('')+
      '</div></article>'};
    $('main').innerHTML='<div class="vh"><h1>Olá, '+esc(P.first||P.name)+'!</h1><p>'+(up.length?'Esta é a sua escala de '+MO[+m.slice(5)-1]+'. Confirme cada dia ou peça troca com antecedência.':'Você não tem escalas a confirmar em '+MO[+m.slice(5)-1]+'.')+'</p></div>'+
      (up.length?'<div class="grid">'+up.map(x=>card(x)).join('')+'</div>':'')+
      (past.length?'<h3 class="sec">Já passaram</h3><div class="grid">'+past.map(x=>card(x,1)).join('')+'</div>':'')+
      offBlock(m)+
      '<div class="lgpd"><b>Privacidade</b><p>A VI IPR Londrina usa seu nome, telefone e suas escalas somente para organizar o serviço voluntário. Seu telefone fica visível só para a coordenação e não é compartilhado com ninguém. Para corrigir ou apagar seus dados, fale com a coordenação das escalas.</p><p>Este link é pessoal. Não encaminhe para outras pessoas.</p></div>';
  };
  const save=(id,s,m)=>{const a=Object.assign({},A,{[id]:{s,m:m||'',at:Date.now()}});A=a;draw();fs.doc('resp/'+tok).set({a,at:Date.now()}).then(()=>toast(s==='ok'?'Presença confirmada. Obrigado!':'Pedido de troca enviado para a coordenação.'),()=>toast('Não consegui enviar. Verifique a internet e tente de novo.'))};
  $('main').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.um){const[y,mo]=um.split('-').map(Number);um=fd(new Date(y,mo-1+(+b.dataset.um),1)).slice(0,7);return draw()}
    if(b.dataset.uo){const k='off|'+b.dataset.uo,a=Object.assign({},A);if(a[k]?.s==='off')delete a[k];else a[k]={s:'off',at:Date.now()};A=a;draw();
      fs.doc('resp/'+tok).set({a,at:Date.now()}).then(()=>toast(a[k]?'Dia marcado como indisponível.':'Dia liberado.'),()=>toast('Não consegui salvar. Verifique a internet e tente de novo.'));return}
    if(b.dataset.ok)return save(b.dataset.ok,'ok');
    if(b.dataset.tr){const id=b.dataset.tr,box=$('tf-'+id);if(box.innerHTML){box.innerHTML='';return}box.innerHTML='<label class="f" for="tm-'+esc(id)+'">Motivo ou sugestão de quem pode trocar (opcional)</label><textarea class="i" id="tm-'+esc(id)+'" maxlength="300">'+esc(A[id]?.m||'')+'</textarea><div class="foot"><button class="btn pri" data-trs="'+esc(id)+'">Enviar pedido de troca</button></div>';return}
    if(b.dataset.trs){const id=b.dataset.trs;return save(id,'troca',($('tm-'+id)?.value||'').trim().slice(0,300))}
  });
  const tm=setTimeout(()=>{if(!P)$('main').innerHTML='<div class="empty"><b>Ainda carregando…</b>Verifique a internet.</div>'},10000);
  fs.doc('pub/'+tok).onSnapshot(s=>{clearTimeout(tm);P=s.exists?s.data():null;draw()},()=>{clearTimeout(tm);P=null;draw()});
  fs.doc('pub/'+AG_ID).get().then(s=>{AG=s.exists?(s.data().items||[]):[];if(P)draw()},()=>{});
  fs.doc('resp/'+tok).get().then(s=>{if(s.exists){A=Object.assign({},s.data().a||{});if(P)draw()}},()=>{});
}

// ---------- aba Igreja: visitantes, crianças, estudos e documentos ----------
S.visitors={};S.kids={};S.docs={};
const subOn={};
function subColl(k){if(subOn[k]||!db)return;subOn[k]=1;
  const err=()=>toast('Não consegui carregar os dados.');
  if(!lim){db.collection(k).onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=Object.assign({},d.data());S[k]=o;if(ui.tab==='igreja')render()},err);return}
  const chs=[...(lim[k]||[]),...((lim[k]||[]).length&&k!=='fin'?['ALL']:[])];
  for(const ch of chs)db.collection(k).where('church','==',ch).onSnapshot(s=>{for(const id of Object.keys(S[k]))if(S[k][id].church===ch)delete S[k][id];for(const d of s.docs)S[k][d.id]=Object.assign({},d.data());if(ui.tab==='igreja')render()},err);
}
const VST={novo:'Novo',contato:'Contatado',voltou:'Voltou',membro:'Virou membro'};
const chOk=c=>ui.church==='ALL'||!c||c===ui.church||c==='ALL';
const chLabel=c=>c==='ALL'||!c?'Ambas':CH[c]||c;
const ageOf=b=>{if(!/^\d{4}-\d\d-\d\d$/.test(b||''))return null;const d=pd(b);let a=today.getFullYear()-d.getFullYear();if(today.getMonth()<d.getMonth()||(today.getMonth()===d.getMonth()&&today.getDate()<d.getDate()))a--;return a};
const brDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?dd(s)+'/'+mm(s)+'/'+s.slice(0,4):'';
const okUrl=u=>/^https:\/\//i.test(u||'');
const chSel=(id,v,mod)=>'<label class="f" for="'+id+'">Igreja</label><select class="i" id="'+id+'">'+[['DR','Del Rey'],['GP','Guilherme Pires'],['ALL','Ambas']].filter(([k])=>!lim||!mod||(k==='ALL'?modCh(mod).length===2:modCh(mod).includes(k))).map(([k,l])=>'<option value="'+k+'"'+((v||'DR')===k?' selected':'')+'>'+l+'</option>').join('')+'</select>';
const defCh=(m)=>{const c=ui.church==='ALL'?'DR':ui.church;return lim&&m&&!modCh(m).includes(c)?modCh(m)[0]:c};
const fld=(id,l,v,extra)=>'<label class="f" for="'+id+'">'+l+'</label><input class="i" id="'+id+'" value="'+esc(v||'')+'"'+(extra||'')+'>';
const val=id=>($(id)?.value||'').trim();

const MODS=[['mem','members','Membros'],['vis','visitors','Visitantes'],['kids','kids','Crianças'],['docs','docs','Estudos e docs'],['fin','fin','Financeiro'],['ext','ext','Agenda']];
const modOk=c=>!lim||(c!=='ext'&&c!=='members'&&(lim[c]||[]).length>0);
function vIgreja(){
  const mods=MODS.filter(m=>modOk(m[1]));
  if(!mods.length)return '<div class="empty"><b>Nenhuma área liberada</b></div>';
  let cur=ui.ig||mods[0][0];if(!mods.some(m=>m[0]===cur))cur=mods[0][0];
  subColl(MODS.find(m=>m[0]===cur)[1]);
  const head=lim?'<div class="vh"><h1>Olá'+(lim.name?', '+esc(lim.name.split(' ')[0]):'')+'!</h1><p>Conectado como '+esc(fbUser?.email||'')+' · <button class="lnk" id="g-out3">Sair</button></p></div>':'';
  const sub=mods.length>1?'<div class="seg2 sc">'+mods.map(([k,,l])=>'<button data-ig="'+k+'" aria-pressed="'+(cur===k)+'">'+l+'</button>').join('')+'</div>':'';
  return head+sub+({mem:vMem,vis:vVisitantes,kids:vKids,docs:vDocs,fin:vFin,ext:vExt}[cur])();
}
const modCh=c=>lim?(lim[c]||[]):['DR','GP'];
// visitantes
function vVisitantes(){
  const q=norm(ui.vq||''),f=ui.vf||'';
  const all=Object.entries(S.visitors).map(([id,v])=>({id,...v})).filter(v=>chOk(v.church));
  const list=all.filter(v=>(!q||norm(v.name).includes(q))&&(!f||(v.status||'novo')===f)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const cnt=k=>all.filter(v=>(v.status||'novo')===k).length;
  return '<div class="actions"><button class="btn pri" id="vis-add">+ Visitante</button></div><input class="i" id="vq" placeholder="Buscar visitante" value="'+esc(ui.vq||'')+'">'+
   '<div class="chips hs" style="margin:10px 0 14px"><button class="chip" data-vf="" aria-pressed="'+!f+'">Todos ('+all.length+')</button>'+Object.entries(VST).map(([k,l])=>'<button class="chip" data-vf="'+k+'" aria-pressed="'+(f===k)+'">'+l+' ('+cnt(k)+')</button>').join('')+'</div>'+
   (list.length?list.map(v=>'<button class="prow" data-vis="'+v.id+'"><span class="pn">'+esc(v.name)+'<small>'+esc([brDate(v.date)&&'Visitou em '+brDate(v.date),chLabel(v.church),v.invited&&'convidado por '+v.invited].filter(Boolean).join(' · '))+'</small></span><span class="fl '+({novo:'o',contato:'y',voltou:'g',membro:'g'}[v.status||'novo'])+'">'+VST[v.status||'novo']+'</span></button>').join('')
   :'<div class="empty"><b>Nenhum visitante'+(f||q?' encontrado':' cadastrado')+'</b>Toque em + Visitante para cadastrar quem visitou a igreja.</div>');
}
function welcomeLink(v){const n=waNum(v.phone);if(!n)return '';const t='Olá, '+(v.name||'').split(' ')[0]+'! Foi uma alegria ter você conosco na VI IPR Londrina'+(v.church&&v.church!=='ALL'?' ('+CH[v.church]+')':'')+'. Volte sempre! Se precisar de oração ou quiser conhecer mais, conte com a gente.';return 'https://wa.me/'+n+'?text='+encodeURIComponent(t)}
function editVisitor(id){
  const v=id?JSON.parse(JSON.stringify(S.visitors[id])):{name:'',phone:'',church:defCh('visitors'),date:fd(today),invited:'',obs:'',status:'novo',log:[]};
  v.log=v.log||[];let confirmDel=false;
  const draw=()=>{
    shell(id?v.name:'Novo visitante','Visitantes',
     fld('v-n','Nome',v.name)+fld('v-p','WhatsApp',v.phone,' inputmode="tel" placeholder="(43) 90000-0000"')+
     '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+chSel('v-c',v.church,'visitors')+'</div><div>'+fld('v-d','Data da visita',v.date,' type="date"')+'</div></div>'+
     fld('v-i','Quem convidou (opcional)',v.invited)+
     '<label class="f">Situação</label><div class="chips">'+Object.entries(VST).map(([k,l])=>'<button class="chip" data-vs="'+k+'" aria-pressed="'+((v.status||'novo')===k)+'">'+l+'</button>').join('')+'</div>'+
     (welcomeLink(v)?'<a class="btn wa" style="margin-top:12px" target="_blank" rel="noopener" href="'+esc(welcomeLink(v))+'">Enviar boas-vindas no WhatsApp</a>':'')+
     '<label class="f" for="v-o">Observações (pedidos de oração, família, interesses)</label><textarea class="i" id="v-o">'+esc(v.obs)+'</textarea>'+
     '<label class="f" for="v-l">Acompanhamento</label><div style="display:flex;gap:8px"><input class="i" id="v-l" placeholder="Ex.: liguei, vai voltar domingo" style="flex:1"><button class="btn" id="v-la">Anotar</button></div>'+
     v.log.slice().reverse().map(x=>'<div class="note">'+esc(brDate(x.d))+' · '+esc(x.t)+'</div>').join('')+
     '<p class="note">Os dados do visitante ficam visíveis só para a coordenação e servem apenas para o acolhimento.</p>'+
     '<div class="foot">'+(id?'<button class="btn dan" id="v-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="v-ok">Salvar</button></div>');
    const grab=()=>{v.name=val('v-n');v.phone=val('v-p');v.church=val('v-c');v.date=val('v-d');v.invited=val('v-i');v.obs=val('v-o')};
    $('sheet').querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{grab();v.status=b.dataset.vs;draw()});
    $('v-la').onclick=()=>{const t=val('v-l');grab();if(t){v.log.push({d:fd(new Date()),t});if(v.status==='novo')v.status='contato'}draw()};
    $('v-ok').onclick=()=>{grab();if(!v.name)return toast('Digite o nome.');write('visitors',id||uid('v'),v);closeSheet();render();toast('Visitante salvo.')};
    if($('v-del'))$('v-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('visitors',id,null);closeSheet();render();toast('Visitante apagado.')};
  };
  openSheet=null;draw();
}

// crianças
function kidGroup(a){if(a==null)return 'Sem data de nascimento';if(a<=5)return 'Kids pequenos (0 a 5 anos)';if(a<=8)return 'Kids (6 a 8 anos)';if(a<=12)return 'Juniores (9 a 12 anos)';return 'Adolescentes (13+)'}
function vKids(){
  const q=norm(ui.kq||'');
  const all=Object.entries(S.kids).map(([id,k])=>({id,...k,age:ageOf(k.birth)})).filter(k=>chOk(k.church));
  const list=all.filter(k=>!q||norm(k.name+' '+(k.guardians||'')).includes(q)).sort((a,b)=>norm(a.name).localeCompare(norm(b.name)));
  const m=ui.ym.slice(5),bday=all.filter(k=>(k.birth||'').slice(5,7)===m).sort((a,b)=>(a.birth||'').slice(8).localeCompare((b.birth||'').slice(8)));
  const groups={};for(const k of list)(groups[kidGroup(k.age)]=groups[kidGroup(k.age)]||[]).push(k);
  const order=['Kids pequenos (0 a 5 anos)','Kids (6 a 8 anos)','Juniores (9 a 12 anos)','Adolescentes (13+)','Sem data de nascimento'];
  return '<div class="actions"><button class="btn pri" id="kid-add">+ Criança</button></div><input class="i" id="kq" placeholder="Buscar criança ou responsável" value="'+esc(ui.kq||'')+'">'+
   (bday.length?'<h3 class="sec">Aniversariantes de '+MO[+m-1]+'</h3><div class="chips">'+bday.map(k=>'<button class="chip" data-kid="'+k.id+'">🎂 '+dd(k.birth)+'/'+mm(k.birth)+' · '+esc(k.name.split(' ')[0])+' faz '+(+ui.ym.slice(0,4)-+k.birth.slice(0,4))+'</button>').join('')+'</div>':'')+
   (list.length?order.filter(g=>groups[g]).map(g=>'<h3 class="sec">'+g+' ('+groups[g].length+')</h3>'+groups[g].map(k=>'<button class="prow" data-kid="'+k.id+'"><span class="pn">'+esc(k.name)+'<small>'+esc([k.age!=null&&k.age+' anos',k.guardians&&'Resp.: '+k.guardians,ui.church==='ALL'&&chLabel(k.church)].filter(Boolean).join(' · '))+'</small></span>'+(k.allergy?'<span class="fl r">Alergia</span>':'')+(!k.consent?'<span class="fl o">Sem autorização</span>':'')+'</button>').join('')).join('')
   :'<div class="empty"><b>Nenhuma criança '+(q?'encontrada':'cadastrada')+'</b>Toque em + Criança para cadastrar.</div>');
}
function editKid(id){
  const k=id?JSON.parse(JSON.stringify(S.kids[id])):{name:'',birth:'',church:defCh('kids'),guardians:'',phone:'',allergy:'',pickup:'',obs:'',consent:false};
  let confirmDel=false;
  const draw=()=>{
    const a=ageOf(k.birth);
    shell(id?k.name:'Nova criança',a!=null?a+' anos · '+kidGroup(a):'Crianças',
     fld('k-n','Nome da criança',k.name)+
     '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+fld('k-b','Nascimento',k.birth,' type="date"')+'</div><div>'+chSel('k-c',k.church,'kids')+'</div></div>'+
     fld('k-g','Responsáveis',k.guardians,' placeholder="Mãe, pai ou responsável"')+fld('k-p','WhatsApp do responsável',k.phone,' inputmode="tel" placeholder="(43) 90000-0000"')+
     (waNum(k.phone)?'<a class="btn wa" style="margin-top:10px" target="_blank" rel="noopener" href="https://wa.me/'+waNum(k.phone)+'">Falar com o responsável</a>':'')+
     '<label class="f" for="k-a">Alergias, restrições ou cuidados</label><textarea class="i" id="k-a" style="min-height:70px" placeholder="Ex.: alergia a amendoim">'+esc(k.allergy)+'</textarea>'+
     fld('k-u','Quem pode buscar a criança',k.pickup,' placeholder="Nomes autorizados"')+
     '<label class="f" for="k-o">Observações</label><input class="i" id="k-o" value="'+esc(k.obs)+'">'+
     '<label class="ckl"><input type="checkbox" id="k-ok"'+(k.consent?' checked':'')+'> O responsável autorizou o cadastro dos dados da criança</label>'+
     '<p class="note">LGPD: dados de crianças só podem ser guardados com autorização de um responsável e ficam visíveis só para a coordenação.</p>'+
     '<div class="foot">'+(id?'<button class="btn dan" id="k-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="k-sv">Salvar</button></div>');
    const grab=()=>{k.name=val('k-n');k.birth=val('k-b');k.church=val('k-c');k.guardians=val('k-g');k.phone=val('k-p');k.allergy=val('k-a');k.pickup=val('k-u');k.obs=val('k-o');k.consent=$('k-ok').checked};
    $('k-b').onchange=()=>{grab();draw()};
    $('k-sv').onclick=()=>{grab();if(!k.name)return toast('Digite o nome.');if(!k.consent)toast('Salvo. Lembre de pegar a autorização do responsável.');write('kids',id||uid('k'),k);closeSheet();render()};
    if($('k-del'))$('k-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('kids',id,null);closeSheet();render();toast('Cadastro apagado.')};
  };
  openSheet=null;draw();
}

// estudos e documentos (links do Google Drive)
const DK={estudo:'Estudos bíblicos',pregacao:'Pregações',doc:'Documentos da igreja'};
function vDocs(){
  const q=norm(ui.dq||''),kind=ui.dk||'estudo';
  const list=Object.entries(S.docs).map(([id,d])=>({id,...d})).filter(d=>(d.kind||'estudo')===kind&&chOk(d.church)&&(!q||norm(d.title+' '+(d.folder||'')+' '+(d.obs||'')+' '+(d.who||'')+' '+(d.ref||'')).includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||norm(a.title).localeCompare(norm(b.title)));
  const groups={};for(const d of list)(groups[d.folder||'Sem pasta']=groups[d.folder||'Sem pasta']||[]).push(d);
  return '<div class="chips" style="margin-bottom:12px">'+Object.entries(DK).map(([k,l])=>'<button class="chip" data-dk="'+k+'" aria-pressed="'+(kind===k)+'">'+l+'</button>').join('')+'</div>'+
   '<div class="actions"><button class="btn pri" id="doc-add">+ '+({estudo:'Estudo',pregacao:'Pregação',doc:'Documento'}[kind])+'</button></div><input class="i" id="dq" placeholder="Buscar por título, pasta ou assunto" value="'+esc(ui.dq||'')+'">'+
   '<p class="note">Suba o arquivo no Google Drive da igreja, toque em Compartilhar e em Copiar link, depois cole o link aqui.</p>'+
   (list.length?Object.keys(groups).sort((a,b)=>a==='Sem pasta'?1:b==='Sem pasta'?-1:/^\d{4}$/.test(a)&&/^\d{4}$/.test(b)?b.localeCompare(a):a.localeCompare(b)).map(g=>'<h3 class="sec">📁 '+esc(g)+'</h3>'+groups[g].map(d=>'<div class="drow">'+(okUrl(d.url)?'<a class="dopen" href="'+esc(d.url)+'" target="_blank" rel="noopener">':'<span class="dopen">')+'<b>'+esc(d.title)+'</b><small>'+esc([brDate(d.date),d.who,d.ref,ui.church==='ALL'&&chLabel(d.church),d.obs].filter(Boolean).join(' · '))+'</small>'+(okUrl(d.url)?'</a>':'</span>')+'<button class="btn sm" data-doc="'+d.id+'">Editar</button></div>').join('')).join('')
   :'<div class="empty"><b>Nada '+(q?'encontrado':'cadastrado')+' em '+DK[kind]+'</b>Toque no botão acima para adicionar o link de um arquivo.</div>');
}
function editDoc(id){
  const d=id?Object.assign({},S.docs[id]):{title:'',kind:ui.dk||'estudo',church:defCh('docs'),folder:'',url:'',date:fd(today),obs:''};
  const folders=[...new Set(Object.values(S.docs).map(x=>x.folder).filter(Boolean))].sort();
  let confirmDel=false;
  const draw=()=>{
    shell(id?d.title:'Novo arquivo',DK[d.kind]||'',
     fld('d-t','Título',d.title,' placeholder="Ex.: Estudo de Romanos 8"')+
     '<label class="f" for="d-k">Tipo</label><select class="i" id="d-k">'+Object.entries(DK).map(([k,l])=>'<option value="'+k+'"'+(d.kind===k?' selected':'')+'>'+l+'</option>').join('')+'</select>'+
     '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+chSel('d-c',d.church,'docs')+'</div><div>'+fld('d-d','Data',d.date,' type="date"')+'</div></div>'+
     (d.kind==='pregacao'?'<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+fld('d-w','Pregador(a)',d.who||'')+'</div><div>'+fld('d-r','Texto bíblico',d.ref||'',' placeholder="Ex.: João 3.16"')+'</div></div>':'')+fld('d-f','Pasta',d.folder,' list="d-fl" placeholder="Ex.: Série Romanos, Atas, Estatuto"')+'<datalist id="d-fl">'+folders.map(f=>'<option value="'+esc(f)+'">').join('')+'</datalist>'+
     fld('d-u',d.kind==='pregacao'?'Link (Drive, YouTube ou áudio)':'Link do Google Drive',d.url,' type="url" placeholder="https://..."')+
     (okUrl(d.url)?'<a class="btn" style="margin-top:8px" href="'+esc(d.url)+'" target="_blank" rel="noopener">Abrir arquivo</a>':'')+
     fld('d-o','Descrição (opcional)',d.obs)+
     '<p class="note">No Drive, deixe o arquivo como "Qualquer pessoa com o link" só se puder ser visto por qualquer um. Documentos internos devem ficar restritos à liderança.</p>'+
     '<div class="foot">'+(id?'<button class="btn dan" id="d-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="d-ok">Salvar</button></div>');
    const grab=()=>{d.title=val('d-t');d.kind=val('d-k');d.church=val('d-c');d.date=val('d-d');d.folder=val('d-f');d.url=val('d-u');d.obs=val('d-o');if($('d-w')){d.who=val('d-w');d.ref=val('d-r')}};
    $('d-k').onchange=()=>{grab();draw()};
    $('d-ok').onclick=()=>{grab();if(!d.title)return toast('Digite o título.');if(d.url&&!okUrl(d.url))return toast('O link precisa começar com https://');write('docs',id||uid('d'),d);ui.dk=d.kind;closeSheet();render();toast('Salvo.')};
    if($('d-del'))$('d-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('docs',id,null);closeSheet();render();toast('Apagado.')};
  };
  openSheet=null;draw();
}
$('main').addEventListener('click',ev=>{
  const t=ev.target.closest('button');if(!t||ui.tab!=='igreja')return;
  if(t.dataset.ig){ui.ig=t.dataset.ig;return render()}
  if('vf' in t.dataset){ui.vf=t.dataset.vf;return render()}
  if(t.dataset.dk){ui.dk=t.dataset.dk;return render()}
  if(t.dataset.vis)return editVisitor(t.dataset.vis);
  if(t.dataset.kid)return editKid(t.dataset.kid);
  if(t.dataset.doc)return editDoc(t.dataset.doc);
  if(t.id==='vis-add')return editVisitor(null);
  if(t.id==='kid-add')return editKid(null);
  if(t.id==='doc-add')return editDoc(null);
  if(t.id==='g-out3')return firebase.auth().signOut().then(()=>location.reload());
});
$('main').addEventListener('input',ev=>{const id=ev.target.id;if(ui.tab!=='igreja'||!['vq','kq','dq'].includes(id))return;ui[id]=ev.target.value;const pos=ev.target.selectionStart;render(true);const n=$(id);if(n){n.focus();n.setSelectionRange(pos,pos)}});

// ---------- financeiro ----------
S.fin={};S.acl={};
let lim=null; // null = admin; objeto de acessos = responsável
const FT={dizimo:'Dízimo',oferta:'Oferta',entrada:'Outras entradas',conta:'Saída',saldo:'Saldo inicial'};
const FPAY=['Pix','Dinheiro','Cartão','Transferência','Boleto'];
const FCAT=['Contas fixas','Reformas','Manutenções','Diaconia','Combustível','Ajuda de custo','Auxílio pastoral','Outros'];
const brl=c=>(c<0?'-':'')+'R$ '+(Math.abs(c)/100).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const parseBRL=s=>{s=String(s||'').replace(/[^\d,.-]/g,'');if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const v=Math.round(parseFloat(s)*100);return isFinite(v)?v:0};
const finChurches=()=>modCh('fin');
function subFin(){subColl('fin');if(!lim&&db&&!subOn.acl){subOn.acl=1;db.collection('acl').onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=d.data();S.acl=o;if(ui.tab==='ajustes')render()},()=>{})}}
const finAll=()=>Object.entries(S.fin).map(([id,f])=>({id,...f})).filter(f=>finChurches().includes(f.church)&&(ui.church==='ALL'||f.church===ui.church));
const isOut=f=>f.type==='conta';
const isIn=f=>['dizimo','oferta','entrada'].includes(f.type);
const finNet=f=>isIn(f)?(+f.amount||0):(isOut(f)&&f.paid?-(+f.amount||0):0);
// saldo: parte do último "saldo inicial" informado até o fim do mês e soma o que entrou e saiu depois dele
function finBal(chs,ym){
  const st=ym+'-01',en=ym+'-31';let r=null;
  for(const ch of chs){
    const all=Object.values(S.fin).filter(f=>f.church===ch);
    const an=all.filter(f=>f.type==='saldo'&&f.date&&f.date<=en).sort((a,b)=>b.date.localeCompare(a.date))[0];if(!an)continue;
    let end=+an.amount||0,mon=0;
    for(const f of all){if(f.type==='saldo')continue;const d=finDate(f)||'';if(d<an.date||d>en)continue;const v=finNet(f);end+=v;if(d>=st)mon+=v}
    r=r||{start:0,end:0,n:0};r.start+=end-mon;r.end+=end;r.n++;
  }
  return r;
}
const finDate=f=>f.type==='conta'?(f.paid?(f.paidAt||f.due):f.due):f.date;
const finTitle=f=>f.type==='saldo'?'Saldo inicial':f.type==='conta'?(f.desc||f.cat||'Saída'):f.type==='entrada'?(f.desc||'Outra entrada'):(f.name||(f.type==='oferta'?'Oferta':'Dízimo'));
const OLDCAT={'Aluguel':'Contas fixas','Água':'Contas fixas','Luz':'Contas fixas','Internet e telefone':'Contas fixas','Impostos e taxas':'Contas fixas','Manutenção':'Manutenções','Limpeza':'Manutenções','Ajuda social':'Diaconia'};
const outCat=f=>FCAT.includes(f.cat)?f.cat:(OLDCAT[f.cat]||'Outros');
const ATT_MAX=1000000;

function vFin(){
  subFin();
  const ym=ui.ym,all=finAll(),t0=fd(today);
  const mon=all.filter(f=>(finDate(f)||'').startsWith(ym));
  const sum=a=>a.reduce((s,f)=>s+(+f.amount||0),0);
  const ins=mon.filter(isIn),paid=mon.filter(f=>isOut(f)&&f.paid);
  const ent=sum(ins),sai=sum(paid);
  const pend=all.filter(f=>isOut(f)&&!f.paid).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
  const late=pend.filter(f=>f.due&&f.due<t0),soon=pend.filter(f=>f.due>=t0&&f.due<=fd(new Date(today.getFullYear(),today.getMonth(),today.getDate()+15)));
  const flt=ui.ff||'';
  const list=mon.filter(f=>!flt||(flt==='in'?isIn(f):flt==='out'?isOut(f):f.type===flt)).sort((a,b)=>(finDate(b)||'').localeCompare(finDate(a)||''));
  const row=f=>'<button class="prow" data-fin="'+f.id+'"><span class="pn">'+esc(finTitle(f))+((f.att||[]).length?' 📎':'')+'<small>'+esc([brDate(finDate(f)),isOut(f)?(f.cat||'Saída'):FT[f.type],!isOut(f)&&f.pay,ui.church==='ALL'&&f.church,isOut(f)&&(f.paid?'paga':'vence '+brDate(f.due))].filter(Boolean).join(' · '))+'</small></span><b class="amt'+(isOut(f)?' out':'')+'">'+(isOut(f)?'- ':'')+brl(+f.amount||0)+'</b></button>';
  const bal=finBal(ui.church==='ALL'?finChurches():[ui.church],ym);
  const byT=t=>sum(ins.filter(f=>f.type===t));
  const cats={};for(const f of paid){const c=outCat(f);cats[c]=(cats[c]||0)+(+f.amount||0)}
  const yr=ym.slice(0,4),giv={};for(const f of all)if(f.type==='dizimo'&&(f.date||'').startsWith(yr)&&f.name){const k=f.name.trim();giv[k]=(giv[k]||0)+(+f.amount||0)}
  return ''+
   '<div class="actions"><button class="btn pri" id="fin-in">+ Entrada</button><button class="btn pri" id="fin-out">+ Saída</button><button class="btn" id="fin-sal">Saldo inicial</button><button class="btn" id="fin-rep">Copiar relatório</button></div>'+
   '<div class="kpis">'+[[brl(ent),'entradas no mês','Dízimos '+brl(byT('dizimo'))+' · Ofertas '+brl(byT('oferta'))+' · Outras '+brl(byT('entrada'))],[brl(sai),'saídas no mês',paid.length+' pagamento(s)'],...(bal?[[brl(bal.start),'saldo anterior','transportado do mês passado'],[brl(ent-sai),'resultado do mês',''],[brl(bal.end),'saldo a transportar','para o próximo mês']]:[[brl(ent-sai),'saldo do mês','Toque em “Saldo inicial” para ver o saldo a transportar']]),(()=>{const pm=pend.filter(f=>(f.due||'').startsWith(ym)),old=pend.filter(f=>(f.due||'')<ym+'-01');return [brl(sum(pm)),'a pagar no mês',pm.length+' conta(s)'+(old.length?' · '+old.length+' de meses anteriores ('+brl(sum(old))+')':'')]})()].map(([v,l,s])=>'<div class="kpi"><b>'+v+'</b><span>'+l+'</span>'+(s?'<small>'+esc(s)+'</small>':'')+'</div>').join('')+'</div>'+
   (Object.keys(cats).length?'<details class="ri" style="margin-bottom:12px"><summary>Saídas por categoria</summary>'+Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([n,v])=>'<div class="tm"><span style="text-transform:none;font-size:14px;color:var(--ink);font-weight:600">'+esc(n)+'</span><b>'+brl(v)+'</b></div>').join('')+'</details>':'')+
   (late.length||soon.length?'<h3 class="sec">Contas para pagar</h3>'+late.map(f=>'<div class="al r"><button class="alb" data-fin="'+f.id+'"><b>Atrasada: '+esc(finTitle(f))+' · '+brl(+f.amount||0)+'</b><span>Venceu em '+brDate(f.due)+' · '+f.church+'</span></button><button class="btn sm" data-finpay="'+f.id+'">Marcar paga</button></div>').join('')+soon.map(f=>'<div class="al"><button class="alb" data-fin="'+f.id+'"><b>'+esc(finTitle(f))+' · '+brl(+f.amount||0)+'</b><span>Vence em '+brDate(f.due)+' · '+f.church+'</span></button><button class="btn sm" data-finpay="'+f.id+'">Marcar paga</button></div>').join(''):'')+
   '<h3 class="sec">Lançamentos de '+MO[+ym.slice(5)-1]+'</h3><div class="chips hs" style="margin-bottom:12px">'+[['','Todos'],['in','Entradas'],['out','Saídas'],['dizimo','Dízimos'],['oferta','Ofertas']].map(([k,l])=>'<button class="chip" data-ff="'+k+'" aria-pressed="'+(flt===k)+'">'+l+'</button>').join('')+'</div>'+
   (list.length?list.map(row).join(''):'<div class="empty"><b>Nenhum lançamento neste mês</b>Use os botões acima para registrar entradas e saídas.</div>')+
   (Object.keys(giv).length?'<details class="ri" style="margin-top:16px"><summary>Dízimos por pessoa em '+yr+'</summary>'+Object.entries(giv).sort((a,b)=>b[1]-a[1]).map(([n,v])=>'<div class="tm"><span style="text-transform:none;font-size:14px;color:var(--ink);font-weight:600">'+esc(n)+'</span><b>'+brl(v)+'</b></div>').join('')+'</details>':'')+
   '<p class="note" style="margin-top:16px">Os lançamentos com nome e os comprovantes são dados sensíveis: só a coordenação e os tesoureiros autorizados veem esta área.</p>';
}
function finReport(){
  const ym=ui.ym,all=finAll(),sum=a=>a.reduce((s,f)=>s+(+f.amount||0),0);
  let t='Relatório financeiro · '+MO[+ym.slice(5)-1]+' '+ym.slice(0,4)+'\nGestão 6ª IPR Londrina\n';
  for(const ch of (ui.church==='ALL'?finChurches():[ui.church])){
    const m=all.filter(f=>f.church===ch&&(finDate(f)||'').startsWith(ym));
    const d=sum(m.filter(f=>f.type==='dizimo')),o=sum(m.filter(f=>f.type==='oferta')),x=sum(m.filter(f=>f.type==='entrada')),p=m.filter(f=>isOut(f)&&f.paid);
    const cats={};for(const f of p){const c=outCat(f);cats[c]=(cats[c]||0)+(+f.amount||0)}
    const ab=all.filter(f=>f.church===ch&&isOut(f)&&!f.paid&&(f.due||'').startsWith(ym));
    const bl=finBal([ch],ym);
    t+='\n'+CH[ch]+(bl?'\nSaldo anterior: '+brl(bl.start):'')+'\nENTRADAS\n  • Dízimos: '+brl(d)+'\n  • Ofertas: '+brl(o)+'\n  • Outras: '+brl(x)+'\nTotal de entradas: '+brl(d+o+x)+'\nSAÍDAS'+(Object.keys(cats).length?'\n'+FCAT.filter(c=>cats[c]).map(c=>'  • '+c+': '+brl(cats[c])).join('\n'):'')+'\nTotal de saídas: '+brl(sum(p))+'\n'+(bl?'Resultado do mês':'Saldo do mês')+': '+brl(d+o+x-sum(p))+(bl?'\nSaldo a transportar: '+brl(bl.end):'')+'\nContas a pagar no mês: '+brl(sum(ab))+' ('+ab.length+')\n';
  }
  return t;
}
// comprovantes: foto (comprimida) ou PDF guardados na coleção finatt; links do Drive ficam no próprio lançamento
function readData(file){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})}
async function shrinkImg(file){
  const url=URL.createObjectURL(file);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    let side=1600,q=.72,out='';
    for(let k=0;k<8;k++){const s=Math.min(1,side/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);
      if(out.length<=ATT_MAX*.8)return out;side*=.8;q=Math.max(.45,q-.07)}
    return out.length<=ATT_MAX?out:null}
  finally{URL.revokeObjectURL(url)}
}
function dataBlob(d){const [h,b]=d.split(',');const bin=atob(b);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:(h.match(/data:([^;]+)/)||[])[1]||'application/octet-stream'})}
async function openAtt(a,pendData,back){
  if(a.k==='link'){window.open(a.u,'_blank','noopener');return}
  let d=pendData;
  if(!d){toast('Abrindo comprovante…');try{const s=await db.doc('finatt/'+a.id).get();d=s.exists?s.data().data:null}catch(e){d=null}}
  if(!d)return toast('Não consegui abrir este comprovante.');
  const u=URL.createObjectURL(dataBlob(d));
  shell(a.n||'Comprovante','Comprovante',(a.k==='img'?'<img src="'+u+'" alt="" style="width:100%;border-radius:12px;border:1px solid var(--line)">':'<p class="note">Arquivo PDF.</p>')+
    '<div class="foot"><a class="btn" href="'+u+'" download="'+esc(a.n||'comprovante')+'">Baixar</a><a class="btn pri" href="'+u+'" target="_blank" rel="noopener">Abrir</a>'+(back?'<button class="btn" id="att-back">Voltar</button>':'')+'</div>');
  openSheet=null;if(back&&$('att-back'))$('att-back').onclick=back;
}
function editFin(id,type){
  const f=id?JSON.parse(JSON.stringify(S.fin[id])):{type,church:ui.church==='ALL'?finChurches()[0]:ui.church,date:fd(today),amount:0,name:'',pay:'Pix',desc:'',cat:type==='conta'?'Contas fixas':'',due:fd(today),paid:type==='conta',paidAt:fd(today),obs:'',att:[]};
  if(!f.att)f.att=[];
  if(!finChurches().includes(f.church))f.church=finChurches()[0];
  const fid=id||uid('f'),oldAtt=(f.att||[]).filter(a=>a.k!=='link').map(a=>a.id),oldCh=f.church,pend={};
  const names=[...new Set([...Object.values(S.fin).map(x=>x.name).filter(Boolean),...(lim?[]:Object.values(S.people).map(p=>p.name))])].sort((a,b)=>norm(a).localeCompare(norm(b)));
  let confirmDel=false,rep=1,addLink=false,busy=false;
  const draw=()=>{
    const c=f.type==='conta';
    const cats=FCAT.includes(f.cat)||!f.cat?FCAT:[...FCAT,f.cat];
    shell(id?(finTitle(f)+' · '+brl(+f.amount||0)):(c?'Nova saída':'Nova entrada'),'Financeiro',
     '<label class="f" for="f-c">Igreja</label><select class="i" id="f-c">'+finChurches().map(k=>'<option value="'+k+'"'+(f.church===k?' selected':'')+'>'+CH[k]+'</option>').join('')+'</select>'+
     (c?'':'<label class="f" for="f-t">Tipo de entrada</label><select class="i" id="f-t">'+['dizimo','oferta','entrada'].map(k=>'<option value="'+k+'"'+(f.type===k?' selected':'')+'>'+FT[k]+'</option>').join('')+'</select>')+
     fld('f-v','Valor (R$)',f.amount?(f.amount/100).toFixed(2).replace('.',','):'',' inputmode="decimal" placeholder="0,00"')+
     (c?'<label class="f" for="f-k">Categoria</label><select class="i" id="f-k">'+cats.map(k=>'<option'+(f.cat===k?' selected':'')+'>'+esc(k)+'</option>').join('')+'</select>'+
        fld('f-d','Descrição',f.desc,' placeholder="Ex.: Conta de luz, gasolina da van"')+
        '<label class="ckl"><input type="checkbox" id="f-pd"'+(f.paid?' checked':'')+'> Já foi paga</label>'+
        (f.paid?fld('f-pa','Data do pagamento',f.paidAt||fd(today),' type="date"'):fld('f-due','Vencimento',f.due,' type="date"')+
          (id?'':'<label class="f" for="f-r">Repetir todo mês</label><select class="i" id="f-r">'+[1,3,6,12].map(n=>'<option value="'+n+'"'+(rep===n?' selected':'')+'>'+(n===1?'Não repetir':'Por '+n+' meses')+'</option>').join('')+'</select>'))
       :(f.type==='entrada'?fld('f-d','De onde veio',f.desc,' placeholder="Ex.: Cantina, bazar, doação"'):'')+
        fld('f-n',f.type==='dizimo'?'Nome de quem dizimou':f.type==='oferta'?'Nome de quem ofertou (opcional)':'Nome (opcional)',f.name,' list="f-nl" autocomplete="off"')+'<datalist id="f-nl">'+names.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+
        '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+fld('f-dt','Data',f.date,' type="date"')+'</div><div><label class="f" for="f-p">Forma</label><select class="i" id="f-p">'+FPAY.map(k=>'<option'+(f.pay===k?' selected':'')+'>'+k+'</option>').join('')+'</select></div></div>')+
     '<label class="f" for="f-o">Observação</label><input class="i" id="f-o" value="'+esc(f.obs||'')+'">'+
     '<label class="f">Notas fiscais, recibos e outros</label>'+
     (f.att.length?f.att.map((a,i)=>'<div class="drow"><button class="dopen" data-atto="'+i+'"><b>'+(a.k==='img'?'🖼️ ':a.k==='pdf'?'📄 ':'🔗 ')+esc(a.n||'Comprovante')+'</b><small>'+(a.k==='link'?'Link':a.k==='img'?'Foto':'PDF')+(pend[a.id]?' · será enviado ao salvar':'')+'</small></button><button class="btn sm dan" data-attx="'+i+'">Tirar</button></div>').join(''):'<p class="note">Nenhum comprovante anexado.</p>')+
     (addLink?fld('f-ln','Nome do comprovante','',' placeholder="Ex.: Nota fiscal"')+fld('f-lu','Link do Google Drive','',' type="url" placeholder="https://drive.google.com/…"')+'<div class="foot" style="margin-top:6px"><button class="btn sm pri" id="f-lok">Adicionar link</button></div>'
       :'<div class="actions" style="margin-top:6px"><label class="btn" for="f-file">📎 Foto ou PDF</label><button class="btn" id="f-lnk">+ Link do Drive</button></div><input type="file" id="f-file" accept="image/*,application/pdf" hidden>'+
        '<p class="note">Fotos são reduzidas automaticamente. PDF até 700 KB; arquivos maiores, salve no Google Drive e use o link.</p>')+
     '<div class="foot">'+(id?'<button class="btn dan" id="f-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="f-ok">Salvar</button></div>');
    const grab=()=>{f.church=val('f-c');f.amount=parseBRL(val('f-v'));f.obs=val('f-o');
      if(c){f.desc=val('f-d');f.cat=val('f-k');f.paid=$('f-pd').checked;if($('f-pa')){f.paidAt=val('f-pa')||fd(today);f.due=f.due||f.paidAt}if($('f-due'))f.due=val('f-due');if($('f-r'))rep=+$('f-r').value}
      else{if($('f-t'))f.type=val('f-t');f.name=val('f-n');f.date=val('f-dt');f.pay=val('f-p');if($('f-d'))f.desc=val('f-d')}};
    if($('f-pd'))$('f-pd').onchange=()=>{grab();if(f.paid&&!f.paidAt)f.paidAt=fd(today);draw()};
    if($('f-t'))$('f-t').onchange=()=>{grab();draw()};
    if($('f-lnk'))$('f-lnk').onclick=()=>{grab();addLink=true;draw()};
    if($('f-lok'))$('f-lok').onclick=()=>{const u=val('f-lu');if(!okUrl(u))return toast('Cole um link que comece com https://');const n=val('f-ln')||'Comprovante';grab();f.att.push({id:uid('a'),n,k:'link',u});addLink=false;draw()};
    if($('f-file'))$('f-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;grab();
      if(!db)return toast('Os comprovantes só funcionam com o app conectado.');
      const isPdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name),isImg=/^image\//.test(file.type);
      if(!isPdf&&!isImg)return toast('Escolha uma foto ou um PDF.');
      toast('Preparando o arquivo…');
      let d=null;try{d=isPdf?await readData(file):await shrinkImg(file)}catch(err){d=null}
      if(!d)return toast(isImg?'Não consegui ler esta foto. Tente tirar a foto de novo.':'Não consegui ler o arquivo.');
      if(d.length>ATT_MAX)return toast('O PDF é grande demais. Salve no Google Drive e use "+ Link do Drive".');
      const a={id:uid('a'),n:(file.name||'comprovante').replace(/\.[^.]+$/,'')||'Comprovante',k:isPdf?'pdf':'img'};pend[a.id]=d;f.att.push(a);draw()};
    for(const b of document.querySelectorAll('[data-attx]'))b.onclick=()=>{grab();const a=f.att.splice(+b.dataset.attx,1)[0];if(a)delete pend[a.id];draw()};
    for(const b of document.querySelectorAll('[data-atto]'))b.onclick=()=>{grab();openAtt(f.att[+b.dataset.atto],pend[f.att[+b.dataset.atto].id],draw)};
    $('f-ok').onclick=async()=>{if(busy)return;grab();if(!f.amount||f.amount<=0)return toast('Digite o valor.');if(f.type==='dizimo'&&!f.name)return toast('Digite o nome de quem dizimou.');if(c&&!f.paid&&!f.due)return toast('Escolha o vencimento.');
      if(c&&f.paid){f.paidAt=f.paidAt||fd(today);if(!f.due)f.due=f.paidAt}if(!c){delete f.cat;delete f.due;delete f.paid;delete f.paidAt}
      busy=true;$('f-ok').textContent='Salvando…';
      try{
        const now=f.att.filter(a=>a.k!=='link').map(a=>a.id);
        for(const a of f.att)if(pend[a.id])await db.doc('finatt/'+a.id).set({church:f.church,fin:fid,n:a.n,k:a.k,data:pend[a.id],at:Date.now()});
        for(const aid of oldAtt)if(!now.includes(aid))await db.doc('finatt/'+aid).delete().catch(()=>{});
        if(f.church!==oldCh)for(const aid of oldAtt)if(now.includes(aid))await db.doc('finatt/'+aid).update({church:f.church}).catch(()=>{});
      }catch(e){busy=false;$('f-ok').textContent='Salvar';return toast('Não consegui enviar o comprovante. Tente de novo.')}
      if(!id&&c&&!f.paid&&rep>1){const d0=pd(f.due);for(let i=0;i<rep;i++){const d=new Date(d0.getFullYear(),d0.getMonth()+i,Math.min(d0.getDate(),28));write('fin',i?uid('f'):fid,Object.assign({},f,{due:i?fd(d):f.due,att:i?[]:f.att}))}toast(rep+' contas criadas.')}
      else{write('fin',fid,f);toast('Lançamento salvo.')}
      closeSheet();render()};
    if($('f-del'))$('f-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}for(const aid of oldAtt)db?.doc('finatt/'+aid).delete().catch(()=>{});write('fin',id,null);closeSheet();render();toast('Lançamento apagado.')};
  };
  openSheet=null;draw();
}
const ACLM=[['escalas','Escalas'],['visitors','Visitantes'],['kids','Crianças'],['docs','Estudos e docs'],['fin','Financeiro']];
function vAcl(){
  return '<h3 class="sec">Acessos dos responsáveis</h3><p class="note">Cada responsável entra neste mesmo endereço com a conta Google dele e vê só as áreas e igrejas marcadas. Escalas, telefones e ajustes continuam só com você.</p>'+
   Object.entries(S.acl).map(([em,a])=>'<div class="drow"><span class="dopen"><b>'+esc(a.name||em)+'</b><small>'+esc(em)+'</small><small>'+esc(ACLM.filter(([k])=>(a[k]||[]).length).map(([k,l])=>l+' ('+a[k].join(', ')+')').join(' · ')||'Sem áreas')+'</small></span><button class="btn sm" data-acled="'+esc(em)+'">Editar</button><button class="btn sm dan" data-acldel="'+esc(em)+'">Remover</button></div>').join('')+
   '<div class="foot"><button class="btn" id="acl-new">+ Responsável</button></div>';
}
function editAcl(em){
  const a=em?JSON.parse(JSON.stringify(S.acl[em]||{})):{name:''};
  shell(em?(a.name||em):'Novo responsável','Marque o que esta pessoa pode ver e editar',
   fld('acl-n','Nome',a.name,' placeholder="Iago"')+fld('acl-e','Gmail',em||'',' type="email" placeholder="nome@gmail.com"'+(em?' disabled':''))+
   '<table class="acl"><thead><tr><th></th><th>Del Rey</th><th>Guilherme Pires</th></tr></thead><tbody>'+ACLM.map(([k,l])=>'<tr><td>'+l+'</td>'+['DR','GP'].map(c=>'<td><input type="checkbox" id="acl-'+k+'-'+c+'" aria-label="'+l+' '+c+'"'+((a[k]||[]).includes(c)?' checked':'')+'></td>').join('')+'</tr>').join('')+'</tbody></table>'+
   '<p class="note">Dados de crianças e do financeiro são sensíveis: libere só para quem cuida dessas áreas.</p><div class="foot"><button class="btn pri" id="acl-save">Salvar</button></div>');
  openSheet=null;
  $('acl-save').onclick=()=>{const e=(em||val('acl-e')).toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))return toast('Digite um e-mail válido.');
    const o={name:val('acl-n')};for(const[k]of ACLM)o[k]=['DR','GP'].filter(c=>$('acl-'+k+'-'+c).checked);
    if(!ACLM.some(([k])=>o[k].length))return toast('Marque pelo menos uma área.');
    S.acl[e]=o;write('acl',e,o);closeSheet();render();toast('Acesso salvo para '+(o.name||e)+'.')};
}
function bindFin(){
  $('main').addEventListener('click',ev=>{
    const t=ev.target.closest('button');if(!t)return;
    if(t.dataset.fin)return S.fin[t.dataset.fin]?.type==='saldo'?editSaldo(t.dataset.fin):editFin(t.dataset.fin);
    if('ff' in t.dataset){ui.ff=t.dataset.ff;return render()}
    if(t.dataset.finpay){const f=Object.assign({},S.fin[t.dataset.finpay]);f.paid=true;f.paidAt=fd(today);write('fin',t.dataset.finpay,f);toast('Conta marcada como paga.');return render()}
    if(t.dataset.acldel){if(t.dataset.c!=='1'){t.dataset.c='1';t.textContent='Confirmar';return}write('acl',t.dataset.acldel,null);delete S.acl[t.dataset.acldel];toast('Acesso removido.');return render()}
    const map={'fin-in':()=>editFin(null,'dizimo'),'fin-out':()=>editFin(null,'conta'),'fin-sal':()=>editSaldo(null),
      'fin-rep':()=>{const t=finReport();navigator.clipboard.writeText(t).then(()=>toast('Relatório copiado.'),()=>{shell('Relatório','Selecione e copie','<textarea class="i" style="min-height:50vh">'+esc(t)+'</textarea>');openSheet=null})},
      'acl-new':()=>editAcl(null)};
    if(t.dataset.acled)return editAcl(t.dataset.acled);
    if(map[t.id])map[t.id]();
  });
}
bindFin();
function startLim(fs,acl){
  if((acl.escalas||[]).length){
    // responsável pelas escalas: abas Escala, Pessoas, Culto e Painel (sem Ajustes nem telefones)
    lim=acl;document.body.classList.remove('nologin');document.body.classList.add('lime');
    if(!['visitors','kids','docs','fin'].some(k=>(acl[k]||[]).length))document.body.classList.add('lime-noig');
    const chs=['DR','GP'].filter(c=>ACLM.some(([k])=>(acl[k]||[]).includes(c)));
    const ech=acl.escalas;if(!ech.includes(ui.church))ui.church=ech.length>1?'ALL':ech[0];
    for(const c of['DR','GP'])$('c-'+c).hidden=!chs.includes(c);$('c-ALL').hidden=chs.length<2;
    if(ui.tab==='ajustes'||ui.tab==='igreja')ui.tab='escala';
    return startDb(fs,true);
  }
  lim=acl;db=fs;mode='db';document.body.classList.remove('nologin');document.body.classList.add('lim');
  const chs=['DR','GP'].filter(c=>ACLM.some(([k])=>(acl[k]||[]).includes(c)));
  if(!chs.includes(ui.church))ui.church=chs.length>1?'ALL':chs[0];
  for(const c of['DR','GP'])$('c-'+c).hidden=!chs.includes(c);$('c-ALL').hidden=chs.length<2;
  ui.tab='igreja';render();
}

function editSaldo(id){
  const f=id?JSON.parse(JSON.stringify(S.fin[id])):{type:'saldo',church:ui.church==='ALL'?finChurches()[0]:ui.church,date:ui.ym+'-01',amount:0,obs:''};
  if(!finChurches().includes(f.church))f.church=finChurches()[0];
  const prev=Object.entries(S.fin).filter(([,x])=>x.type==='saldo'&&finChurches().includes(x.church)).sort((a,b)=>b[1].date.localeCompare(a[1].date));
  let confirmDel=false;
  const draw=()=>{
    shell(id?'Saldo inicial · '+brl(+f.amount||0):'Saldo inicial','Financeiro',
     '<p class="note">Informe quanto havia em caixa (conta e dinheiro) no começo do dia escolhido. A partir dele o app calcula o saldo anterior e o saldo a transportar de cada mês. Se precisar acertar depois, lance um novo saldo numa data mais recente: vale sempre o mais recente.</p>'+
     '<label class="f" for="s-c">Igreja</label><select class="i" id="s-c">'+finChurches().map(k=>'<option value="'+k+'"'+(f.church===k?' selected':'')+'>'+CH[k]+'</option>').join('')+'</select>'+
     fld('s-dt','Data do saldo',f.date,' type="date"')+
     fld('s-v','Valor em caixa (R$)',f.amount?(f.amount<0?'-':'')+(Math.abs(f.amount)/100).toFixed(2).replace('.',','):'',' inputmode="decimal" placeholder="0,00"')+
     '<label class="f" for="s-o">Observação</label><input class="i" id="s-o" value="'+esc(f.obs||'')+'" placeholder="Ex.: saldo transportado de 2026">'+
     (!id&&prev.length?'<p class="note">Saldos já informados: '+prev.slice(0,4).map(([,x])=>esc(x.church)+' '+brDate(x.date)+' '+brl(+x.amount||0)).join(' · ')+'</p>':'')+
     '<div class="foot">'+(id?'<button class="btn dan" id="s-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="s-ok">Salvar</button></div>');
    const grab=()=>{f.church=val('s-c');f.date=val('s-dt');f.amount=parseBRL(val('s-v'));f.obs=val('s-o')};
    $('s-ok').onclick=()=>{grab();if(!f.date)return toast('Escolha a data.');if(!val('s-v'))return toast('Digite o valor (pode ser 0).');write('fin',id||uid('f'),f);closeSheet();render();toast('Saldo inicial salvo.')};
    if($('s-del'))$('s-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('fin',id,null);closeSheet();render();toast('Saldo apagado.')};
  };
  draw();
}

// ---------- agenda pública + eventos externos ----------
const AG_ID='agenda-publica-vi-ipr-londrina';
S.ext={};let extReady=false;
const tkey=t=>{t=t||'';const m=t.match(/(\d{1,2})(?:[h:](\d{2}))?/);return m?m[1].padStart(2,'0')+(m[2]||'00'):/manh/i.test(t)?'0900':/tarde/i.test(t)?'1500':/noite/i.test(t)?'1900':'9999'};
const agTitle=e=>e.title||TYPES[e.type]?.l||'Evento';
const agSort=(a,b)=>a.date.localeCompare(b.date)||tkey(a.time).localeCompare(tkey(b.time));
function agendaItems(){
  const from=fd(new Date(today.getFullYear(),today.getMonth()-1,1)),to=fd(new Date(today.getFullYear(),today.getMonth()+8,0));
  const own=Object.values(S.events).filter(e=>e.date>=from&&e.date<=to&&e.type!=='ensaio'&&!e.hide)
    .map(e=>({date:e.date,church:e.church,title:agTitle(e),time:e.time||'',tag:e.tag||'',type:e.type||'outro',info:e.pubInfo||''}));
  const ext=Object.values(S.ext).filter(x=>x.date&&(x.end||x.date)>=from&&x.date<=to)
    .map(x=>({date:x.date,end:x.end||'',church:'EXT',host:x.host||'',title:x.title,time:x.time||'',place:x.place||'',info:x.info||'',link:okUrl(x.link)?x.link:'',type:'ext',tag:''}));
  return [...own,...ext].sort(agSort);
}
const agendaLink=()=>APP_URL()+'#agenda';
function vAgendaAdj(){
  return '<h3 class="sec">Agenda para os membros</h3><p class="note">Página sem login com a programação das duas igrejas e os eventos de outras igrejas que você divulgar, em visão semanal e mensal. Ela atualiza sozinha quando você muda os eventos. Ensaios e nomes da escala não aparecem.</p><div class="linkbox">'+esc(agendaLink())+'</div><div class="foot" style="margin-top:8px"><button class="btn" id="ag-copy">Copiar link</button><a class="btn wa" style="flex:1" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('Confira a programação da VI IPR Londrina: '+agendaLink())+'">Compartilhar no WhatsApp</a></div>';
}

// aba de eventos externos (admin)
function vExt(){
  const t0=fd(today),all=Object.entries(S.ext).map(([id,x])=>({id,...x}));
  const up=all.filter(x=>(x.end||x.date||'')>=t0).sort(agSort),past=all.filter(x=>(x.end||x.date||'')<t0).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);
  const row=x=>'<button class="prow" data-ext="'+x.id+'"><span class="pn">'+esc(x.title)+'<small>'+esc([brDate(x.date)+(x.end&&x.end!==x.date?' a '+brDate(x.end):''),x.time,x.host,x.place].filter(Boolean).join(' · '))+'</small></span></button>';
  return '<p class="note">Eventos de outras igrejas que você quer divulgar. Eles aparecem na agenda dos membros com o nome da igreja que organiza.</p><div class="actions"><button class="btn pri" id="ext-add">+ Evento externo</button><button class="btn" id="ag-copy">Copiar link da agenda</button></div>'+
   (up.length?'<h3 class="sec">Próximos</h3>'+up.map(row).join(''):'<div class="empty"><b>Nenhum evento externo programado</b>Toque em + Evento externo para divulgar um congresso, culto ou conferência de outra igreja.</div>')+
   (past.length?'<h3 class="sec">Já passaram</h3>'+past.map(row).join(''):'');
}
function editExt(id){
  const x=id?Object.assign({},S.ext[id]):{title:'',host:'',date:fd(today),end:'',time:'',place:'',info:'',link:''};
  let confirmDel=false;
  const draw=()=>{
    shell(id?x.title:'Novo evento externo','Divulgação na agenda',
     fld('x-t','Nome do evento',x.title,' placeholder="Ex.: Congresso de jovens"')+fld('x-h','Igreja que organiza',x.host,' placeholder="Ex.: IPR Cambé"')+
     '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div>'+fld('x-d','Data',x.date,' type="date"')+'</div><div>'+fld('x-e','Até (se durar mais de um dia)',x.end,' type="date"')+'</div></div>'+
     fld('x-hr','Horário',x.time,' placeholder="19h30"')+fld('x-p','Local / endereço',x.place,' placeholder="Rua, número, cidade"')+
     '<label class="f" for="x-i">Descrição (opcional)</label><textarea class="i" id="x-i" style="min-height:70px" placeholder="Preletor, inscrições, valor…">'+esc(x.info)+'</textarea>'+
     fld('x-l','Link (inscrição, Instagram, mapa)',x.link,' type="url" placeholder="https://"')+
     '<div class="foot">'+(id?'<button class="btn dan" id="x-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="x-ok">Salvar</button></div>');
    const grab=()=>{x.title=val('x-t');x.host=val('x-h');x.date=val('x-d');x.end=val('x-e');x.time=val('x-hr');x.place=val('x-p');x.info=val('x-i');x.link=val('x-l')};
    $('x-ok').onclick=()=>{grab();if(!x.title)return toast('Digite o nome do evento.');if(!x.date)return toast('Escolha a data.');if(x.end&&x.end<x.date)x.end='';if(x.link&&!okUrl(x.link))return toast('O link precisa começar com https://');write('ext',id||uid('x'),x);closeSheet();render();schedPub();toast('Evento salvo e enviado para a agenda.')};
    if($('x-del'))$('x-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('ext',id,null);closeSheet();render();schedPub();toast('Evento apagado.')};
  };
  openSheet=null;draw();
}
$('main').addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t)return;
  if(t.id==='ag-copy')return navigator.clipboard.writeText(agendaLink()).then(()=>toast('Link copiado.'),()=>toast('Selecione e copie o link.'));
  if(t.id==='ext-add')return editExt(null);
  if(t.dataset.ext)return editExt(t.dataset.ext);
});

// página pública
function bootAgenda(){
  document.body.classList.add('vol','agenda');document.querySelector('.brand b').textContent='Agenda';document.title='Agenda VI IPR Londrina';
  const fs=fbInit();if(!fs)return;
  $('main').innerHTML='<div class="empty"><b>Carregando a programação…</b></div>';
  const ls=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},ss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  let A=null,ch=ls('ag-ch','ALL'),view=ls('ag-v','sem'),wk=0,mo=0,sel='';
  const t0=fd(today);
  const onDay=(x,d)=>x.date===d||(x.end&&x.date<=d&&x.end>=d);
  const filt=()=>A.filter(x=>ch==='ALL'||x.church===ch);
  const item=(x,d)=>{const dt=pd(d||x.date);return '<div class="agr'+((d||x.date)===t0?' hoje':'')+'"><div class="agd '+esc(x.type)+'"><b>'+dd(d||x.date)+'</b><span>'+WD[dt.getDay()].slice(0,3)+'</span></div><div class="agt"><b>'+esc(x.title)+'</b><small>'+esc([x.time,x.church==='EXT'?(x.host||'Outra igreja'):(CH[x.church]||x.church)].filter(Boolean).join(' · '))+'</small>'+(x.end&&x.end!==x.date?'<small>De '+dd(x.date)+'/'+mm(x.date)+' a '+dd(x.end)+'/'+mm(x.end)+'</small>':'')+(x.place?'<small>📍 '+esc(x.place)+'</small>':'')+(x.info?'<small>'+esc(x.info)+'</small>':'')+(x.link&&/^https:\/\//i.test(x.link)?'<a class="aglk" href="'+esc(x.link)+'" target="_blank" rel="noopener">Mais informações</a>':'')+'</div>'+(x.church==='EXT'?'<span class="tag ext">Convite</span>':x.tag?'<span class="tag">'+esc(x.tag)+'</span>':'')+'</div>'};
  const weekView=()=>{
    const s=new Date(today.getFullYear(),today.getMonth(),today.getDate()-today.getDay()+7*wk),days=[...Array(7)].map((_,i)=>fd(new Date(s.getFullYear(),s.getMonth(),s.getDate()+i)));
    const its=filt(),body=days.map(d=>its.filter(x=>onDay(x,d)).map(x=>item(x,d)).join('')).join('');
    return '<div class="agnav"><button data-agw="-1" aria-label="Semana anterior">‹</button><b>'+(wk===0?'Esta semana':wk===1?'Próxima semana':wk===-1?'Semana passada':'Semana')+'<small>'+dd(days[0])+'/'+mm(days[0])+' a '+dd(days[6])+'/'+mm(days[6])+'</small></b><button data-agw="1" aria-label="Próxima semana">›</button></div>'+
      (body||'<div class="empty"><b>Nenhum evento nesta semana</b></div>');
  };
  const monthView=()=>{
    const f=new Date(today.getFullYear(),today.getMonth()+mo,1),ym=fd(f).slice(0,7),n=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),its=filt();
    let cells='';for(let i=0;i<f.getDay();i++)cells+='<span></span>';
    for(let i=1;i<=n;i++){const d=ym+'-'+String(i).padStart(2,'0'),xs=its.filter(x=>onDay(x,d));cells+='<button class="agc'+(d===t0?' hoje':'')+(d===sel?' sel':'')+(xs.length?' tem':'')+'" data-agd="'+d+'" aria-label="'+i+', '+xs.length+' evento(s)"><b>'+i+'</b><i>'+xs.slice(0,3).map(x=>'<em class="'+esc(x.type)+'"></em>').join('')+'</i></button>'}
    const daySel=sel&&sel.startsWith(ym);
    const list=daySel?its.filter(x=>onDay(x,sel)).map(x=>item(x,sel)):its.filter(x=>x.date.startsWith(ym)||(x.end&&x.date<ym+'-01'&&x.end>=ym+'-01')).map(x=>item(x));
    return '<div class="agnav"><button data-agm="-1" aria-label="Mês anterior">‹</button><b>'+MO[f.getMonth()]+' '+f.getFullYear()+'</b><button data-agm="1" aria-label="Próximo mês">›</button></div>'+
      '<div class="agcal">'+['D','S','T','Q','Q','S','S'].map(w=>'<span class="agw">'+w+'</span>').join('')+cells+'</div>'+
      (daySel?'<h3 class="sec">'+dd(sel)+'/'+mm(sel)+' · '+WD[pd(sel).getDay()]+' · <button class="lnk" data-agd="">ver o mês todo</button></h3>':'<h3 class="sec">Todos os eventos do mês</h3>')+
      (list.length?list.join(''):'<div class="empty"><b>Nenhum evento '+(daySel?'neste dia':'neste mês')+'</b></div>');
  };
  const draw=()=>{
    if(!A){$('main').innerHTML='<div class="empty"><b>Agenda indisponível</b>Tente de novo mais tarde.</div>';return}
    $('main').innerHTML='<div class="vh"><h1>Programação</h1><p>Cultos, estudos e eventos da VI IPR Londrina e convites de outras igrejas.</p></div>'+
     '<div class="seg2">'+[['sem','Semanal'],['mes','Mensal']].map(([k,l])=>'<button data-agv="'+k+'" aria-pressed="'+(view===k)+'">'+l+'</button>').join('')+'</div>'+
     '<div class="chips hs" style="margin-bottom:12px">'+[['ALL','Todas'],['DR','Del Rey'],['GP','Guilherme Pires'],['EXT','Outras igrejas']].map(([k,l])=>'<button class="chip" data-agc="'+k+'" aria-pressed="'+(ch===k)+'">'+l+'</button>').join('')+'</div>'+
     (view==='sem'?weekView():monthView())+
     '<p class="note" style="margin-top:22px;text-align:center">Dica: no iPhone, toque em Compartilhar e em "Adicionar à Tela de Início" para ter a agenda sempre à mão.</p>';
  };
  $('main').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.agc){ch=d.agc;ss('ag-ch',ch)}else if(d.agv){view=d.agv;ss('ag-v',view)}else if(d.agw)wk+=+d.agw;else if(d.agm){mo+=+d.agm;sel=''}else if('agd' in d)sel=d.agd===sel?'':d.agd;else return;draw()});
  const tm=setTimeout(()=>{if(!A)$('main').innerHTML='<div class="empty"><b>Ainda carregando…</b>Verifique a internet.</div>'},10000);
  fs.doc('pub/'+AG_ID).onSnapshot(s=>{clearTimeout(tm);A=s.exists?(s.data().items||[]):null;draw()},()=>{clearTimeout(tm);A=null;draw()});
}
// ---------- membros e cuidado pastoral (só admin) ----------
S.members={};
const MARITAL=['Solteiro(a)','Casado(a)','União estável','Divorciado(a)','Viúvo(a)'];
const MHOW=['WhatsApp','Ligação','Visita','Conversa na igreja','Oração'];
const daysSince=d=>/^\d{4}-\d\d-\d\d$/.test(d||'')?Math.round((pd(fd(today))-pd(d))/864e5):null;
const lastC=m=>(m.care||[]).reduce((a,c)=>c.d>a?c.d:a,'');
const careTag=m=>{const n=daysSince(lastC(m));return n===null?['r','Nunca']:n<=30?['g',n===0?'Hoje':'há '+n+' dia'+(n>1?'s':'')]:n<=90?['y','há '+n+' dias']:['r','há '+n+' dias']};
const bdayTxt=b=>/^\d\d-\d\d$/.test(b||'')?b.slice(3)+'/'+b.slice(0,2):'';
// idade atual a partir do ano (byear) e do dia/mês (bday)
const ageM=m=>{const y=+m.byear;if(!y||y<1900)return null;let a=today.getFullYear()-y;if(/^\d\d-\d\d$/.test(m.bday||'')){const mo=+m.bday.slice(0,2),d=+m.bday.slice(3);if(today.getMonth()+1<mo||(today.getMonth()+1===mo&&today.getDate()<d))a--}return a>=0?a:null};
const ageTxt=m=>{const a=ageM(m);return a===null?'':a+(a===1?' ano':' anos')};
const memAll=()=>Object.entries(S.members).map(([id,m])=>({id,...m})).filter(m=>ui.church==='ALL'||m.church===ui.church);
function memWa(m,kind){const n=waNum(m.phone);if(!n)return '';const f=(m.name||'').split(' ')[0];
  const t=kind==='bday'?'Feliz aniversário, '+f+'! Que Deus abençoe sua vida com saúde, paz e alegria. Com carinho, VI IPR Londrina.':'Olá, '+f+'! ';
  return 'https://wa.me/'+n+'?text='+encodeURIComponent(t)}
function addCare(id,c){const m=JSON.parse(JSON.stringify(S.members[id]));m.care=[c,...(m.care||[])].slice(0,100);write('members',id,m)}
function vMem(){
  const all=memAll(),q=norm(ui.mq||''),f=ui.mf||'care',mon=ui.ym.slice(5);
  const nb=all.filter(m=>!m.bap),afs=all.filter(m=>m.away),late=all.filter(m=>!m.away&&(daysSince(lastC(m))??999)>60),bd=all.filter(m=>(m.bday||'').startsWith(mon+'-'));
  let list=all.filter(m=>!q||norm(m.name).includes(q));
  const kidsIn=Object.entries(S.members).filter(([id,m])=>id.startsWith('m_cr_')||/^criança$/i.test((m.obs||'').trim()));
  const kidBox=kidsIn.length?'<div class="al"><span class="alb"><b>'+kidsIn.length+' criança(s) cadastrada(s) em Membros</b><span>'+esc(kidsIn.map(([,m])=>m.name.split(' ')[0]).join(', '))+'</span></span><button class="btn sm pri" id="kid-move">Mover para Crianças</button></div>':'';
  const head0=()=>kidBox+'<div class="actions"><button class="btn pri" id="mem-add">+ Membro</button></div>'+
   '<div class="kpis">'+[[all.length,'membros',(all.length-nb.length)+' batizados · '+nb.length+' não batizados'],[late.length,'sem contato há 60+ dias','Toque em Cuidado pastoral'],[bd.length,'aniversariantes em '+MO[+mon-1],''],[afs.length,'afastados','']].map(([v,l,s])=>'<div class="kpi"><b>'+v+'</b><span>'+l+'</span>'+(s?'<small>'+esc(s)+'</small>':'')+'</div>').join('')+'</div>'+
   wkBox+'<input class="i" id="mq" placeholder="Buscar membro" value="'+esc(ui.mq||'')+'">'+
   '<div class="chips hs" style="margin:10px 0 14px">'+[['care','Cuidado pastoral'],['pray','Oração'],['sig','Cadastros'+(Object.keys(S.signup||{}).length?' ('+Object.keys(S.signup).length+')':'')],['bday','Aniversariantes ('+bd.length+')'],['all','Todos ('+all.length+')'],['nb','Não batizados ('+nb.length+')'],['away','Afastados ('+afs.length+')']].map(([k,l])=>'<button class="chip" data-mf="'+k+'" aria-pressed="'+(f===k)+'">'+l+'</button>').join('')+'</div>';
  if(f==='care')list=list.filter(m=>!m.away).sort((a,b)=>(lastC(a)||'0').localeCompare(lastC(b)||'0')||norm(a.name).localeCompare(norm(b.name)));
  else if(f==='bday')list=list.filter(m=>(m.bday||'').startsWith(mon+'-')).sort((a,b)=>a.bday.localeCompare(b.bday));
  else if(f==='nb')list=list.filter(m=>!m.bap);
  else if(f==='away')list=list.filter(m=>m.away);
  if(f!=='care'&&f!=='bday')list.sort((a,b)=>norm(a.name).localeCompare(norm(b.name)));
  const row=m=>{const [c,l]=careTag(m),wa=memWa(m,f==='bday'?'bday':'');
    return '<div class="mrow"><button class="prow" data-mem="'+m.id+'"><span class="pn">'+esc(m.name)+'<small>'+esc([f==='bday'?'Aniversário '+bdayTxt(m.bday)+(m.byear?' · faz '+(+ui.ym.slice(0,4)-m.byear)+' anos':''):ageTxt(m),ui.church==='ALL'&&m.church,!m.bap&&'não batizado(a)',m.away&&'afastado(a)',(m.care||[])[0]?.note&&f==='care'?'Último: '+m.care[0].note:''].filter(Boolean).join(' · '))+'</small></span>'+(f==='bday'?'':'<span class="fl '+c+'">'+l+'</span>')+'</button>'+
      '<div class="mact">'+(wa?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+esc(wa)+'" data-mwa="'+m.id+'">'+(f==='bday'?'Dar parabéns':'WhatsApp')+'</a>':'<span class="note">Sem telefone</span>')+'<button class="btn sm" data-mok="'+m.id+'">✓ Registrar contato</button></div></div>'};
  const wk=[];for(let i=0;i<7;i++){const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i),k=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');for(const m of all)if(m.bday===k&&!m.away)wk.push([i,m])}
  const wkBox=wk.length?'<h3 class="sec">Aniversariantes da semana</h3>'+wk.map(([i,m])=>{const wa=memWa(m,'bday');return '<div class="al"><button class="alb" data-mem="'+m.id+'"><b>'+esc(m.name)+'</b><span>'+(i===0?'Hoje':i===1?'Amanhã':'Dia '+bdayTxt(m.bday))+(ui.church==='ALL'?' · '+m.church:'')+'</span></button>'+(wa?'<a class="btn sm wa" target="_blank" rel="noopener" href="'+esc(wa)+'" data-mwa="'+m.id+'" data-bd="1">Parabéns</a>':'')+'</div>'}).join(''):'';
  if(f==='pray')return head0()+vPray();
  if(f==='sig')return head0()+vSignups();
  return head0()+
   (f==='care'?'<p class="note">Quem está há mais tempo sem contato aparece primeiro. Ao tocar em WhatsApp, o contato de hoje é registrado sozinho.</p>':'')+
   (list.length?list.map(row).join(''):'<div class="empty"><b>Ninguém aqui</b>'+(f==='bday'?'Nenhum aniversariante neste mês.':'Toque em + Membro para cadastrar.')+'</div>')+
   '<p class="note" style="margin-top:16px">Os dados dos membros são pessoais: só a coordenação vê esta área. CPF e endereço não são guardados.</p>';
}
function careSheet(id,back){
  const m=S.members[id];let how='WhatsApp';
  shell('Registrar contato',m.name,'<label class="f" for="c-d">Data</label><input class="i" id="c-d" type="date" value="'+fd(today)+'">'+
    '<label class="f" for="c-h">Como foi</label><select class="i" id="c-h">'+MHOW.map(h=>'<option>'+h+'</option>').join('')+'</select>'+
    fld('c-n','Anotação (opcional)','',' placeholder="Ex.: Está bem, pediu oração pela mãe"')+'<div class="foot">'+(back?'<button class="btn" id="c-back">Voltar</button>':'')+'<button class="btn pri" id="c-ok">Salvar</button></div>');
  openSheet=null;if(back)$('c-back').onclick=back;
  $('c-ok').onclick=()=>{const d=val('c-d');if(!/^\d{4}-\d\d-\d\d$/.test(d))return toast('Escolha a data.');addCare(id,{d,how:val('c-h'),note:val('c-n')});toast('Contato registrado.');back?back():(closeSheet(),render())};
}
function editMem(id){
  const m=id?JSON.parse(JSON.stringify(S.members[id])):{name:'',church:ui.church==='ALL'?'DR':ui.church,phone:'',bday:'',bap:true,bapDate:'',bapNote:'',away:false,prayer:'',obs:'',care:[]};
  let confirmDel=false;
  const draw=()=>{const [bm,bdd]=[(m.bday||'').slice(0,2),(m.bday||'').slice(3)];
    shell(id?m.name:'Novo membro','Membros',
     fld('m-n','Nome',m.name)+'<label class="f" for="m-c">Igreja</label><select class="i" id="m-c">'+['DR','GP'].map(k=>'<option value="'+k+'"'+(m.church===k?' selected':'')+'>'+CH[k]+'</option>').join('')+'</select>'+
     fld('m-p','WhatsApp',m.phone,' inputmode="tel" placeholder="(43) 90000-0000"')+
     '<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="m-ms">Estado civil</label><select class="i" id="m-ms"><option value="">—</option>'+MARITAL.map(x=>'<option'+(m.marital===x?' selected':'')+'>'+x+'</option>').join('')+'</select></div><div>'+fld('m-jb','Profissão',m.job,' maxlength="60"')+'</div></div>'+
     '<label class="f">Data de nascimento'+(ageTxt(m)?' · '+ageTxt(m):'')+'</label><div class="grid" style="grid-template-columns:1fr 1.6fr 1.2fr;gap:8px"><select class="i" id="m-bd" aria-label="Dia"><option value="">Dia</option>'+Array.from({length:31},(_,i)=>String(i+1).padStart(2,'0')).map(d=>'<option'+(d===bdd?' selected':'')+'>'+d+'</option>').join('')+'</select><select class="i" id="m-bm" aria-label="Mês"><option value="">Mês</option>'+MO.map((l,i)=>{const v=String(i+1).padStart(2,'0');return '<option value="'+v+'"'+(v===bm?' selected':'')+'>'+l+'</option>'}).join('')+'</select><input class="i" id="m-by" inputmode="numeric" maxlength="4" placeholder="Ano" aria-label="Ano" value="'+(m.byear||'')+'"></div>'+
     '<label class="ckl"><input type="checkbox" id="m-b"'+(m.bap?' checked':'')+'> Batizado(a)</label>'+
     (m.bap?fld('m-bdt','Data do batismo (se souber)',m.bapDate,' type="date"')+fld('m-bn','Sobre o batismo',m.bapNote,' placeholder="Ex.: Batizado pelo Pr. Rocha"'):'<p class="note">Aparece na lista de não batizados.</p>')+
     '<label class="ckl"><input type="checkbox" id="m-a"'+(m.away?' checked':'')+'> Afastado(a) da igreja</label>'+
     '<label class="f" for="m-pr">Pedido de oração</label><textarea class="i" id="m-pr" style="min-height:70px">'+esc(m.prayer||'')+'</textarea>'+
     '<label class="f" for="m-o">Observações</label><textarea class="i" id="m-o" style="min-height:70px">'+esc(m.obs||'')+'</textarea>'+
     (id?'<label class="f">Cuidado pastoral</label>'+((m.care||[]).length?m.care.slice(0,20).map(c=>'<div class="tm"><span style="text-transform:none;font-size:14px;color:var(--ink)"><b>'+brDate(c.d)+'</b> · '+esc(c.how||'')+(c.note?'<br><small style="color:var(--mut)">'+esc(c.note)+'</small>':'')+'</span></div>').join(''):'<p class="note">Nenhum contato registrado ainda.</p>')+'<div class="actions" style="margin-top:6px"><button class="btn" id="m-care">✓ Registrar contato</button></div>':'')+
     '<div class="foot">'+(id?'<button class="btn dan" id="m-del">'+(confirmDel?'Toque de novo para apagar':'Apagar')+'</button>':'')+'<button class="btn pri" id="m-ok">Salvar</button></div>');
    const grab=()=>{m.name=val('m-n');m.church=val('m-c');m.phone=val('m-p');m.marital=val('m-ms');m.job=val('m-jb');const d=$('m-bd').value,mo=$('m-bm').value;m.bday=d&&mo?mo+'-'+d:'';const y=parseInt(val('m-by'),10);if(y>=1900&&y<=today.getFullYear())m.byear=y;else delete m.byear;m.bap=$('m-b').checked;if($('m-bdt')){m.bapDate=val('m-bdt');m.bapNote=val('m-bn')}m.away=$('m-a').checked;m.prayer=$('m-pr').value.trim();m.obs=$('m-o').value.trim()};
    $('m-b').onchange=()=>{grab();draw()};
    if($('m-care'))$('m-care').onclick=()=>{grab();careSheet(id,()=>{m.care=JSON.parse(JSON.stringify(S.members[id].care||[]));draw()})};
    $('m-ok').onclick=()=>{grab();if(!m.name)return toast('Digite o nome.');if(m.phone&&!waNum(m.phone))return toast('Confira o telefone com DDD.');write('members',id||uid('m'),m);closeSheet();render();toast('Membro salvo.')};
    if($('m-del'))$('m-del').onclick=()=>{if(!confirmDel){grab();confirmDel=true;draw();return}write('members',id,null);closeSheet();render();toast('Membro apagado.')};
  };
  openSheet=null;draw();
}
$('main').addEventListener('click',ev=>{
  if(ui.tab!=='igreja')return;
  const a=ev.target.closest('a[data-mwa]');if(a){const id=a.dataset.mwa;const last=lastC(S.members[id]||{});if(last!==fd(today)||!(S.members[id].care||[]).some(c=>c.d===fd(today)&&c.how==='WhatsApp'))addCare(id,{d:fd(today),how:'WhatsApp',note:(ui.mf==='bday'||a.dataset.bd)?'Parabéns pelo aniversário':''});setTimeout(()=>render(),300);return}
  const t=ev.target.closest('button');if(!t)return;
  if(t.dataset.mem)return editMem(t.dataset.mem);
  if(t.dataset.mok)return careSheet(t.dataset.mok);
  if(t.dataset.mf){ui.mf=t.dataset.mf;return render()}
  if(t.id==='mem-add')return editMem(null);
  if(t.id==='kid-move'){
    // passa para a área Crianças com os dados que já foram preenchidos na ficha e tira de Membros
    let n=0;for(const[id,m]of Object.entries(S.members)){if(!(id.startsWith('m_cr_')||/^criança$/i.test((m.obs||'').trim())))continue;
      const birth=m.byear&&/^\d\d-\d\d$/.test(m.bday||'')?m.byear+'-'+m.bday:'';
      const obs=[(m.obs||'').trim().replace(/^criança$/i,''),m.prayer&&('Pedido de oração: '+m.prayer)].filter(Boolean).join('\n');
      write('kids',id.replace(/^m_/,'k_'),{name:m.name,birth,church:m.church||'GP',guardians:'',phone:m.phone||'',allergy:'',pickup:'',obs,consent:false});write('members',id,null);n++}
    render();return toast(n+' criança(s) movida(s) para a área Crianças.');}
});
$('main').addEventListener('input',ev=>{if(ui.tab!=='igreja'||ev.target.id!=='mq')return;ui.mq=ev.target.value;const pos=ev.target.selectionStart;render(true);const n=$('mq');if(n){n.focus();n.setSelectionRange(pos,pos)}});
// ---------- lista de oração semanal (coleção pray, doc list; só admin) ----------
S.pray={};
const PDAYS=['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'];
const prayList=()=>{const l=S.pray.list?.days||[];return PDAYS.map((_,i)=>({fam:l[i]?.fam||[],top:l[i]?.top||[]}))};
function memByName(){const ix={};for(const[id,m]of Object.entries(S.members)){const k=norm(m.name||'').trim().replace(/\s+/g,' ');if(k)ix[k]=id}return ix}
function findMem(name,ix){const k=norm(name).trim().replace(/\s+/g,' ');if(ix[k])return ix[k];const t=k.split(' ');if(t.length<2)return '';
  const c=Object.keys(ix).filter(x=>{const y=x.split(' ');return y[0]===t[0]&&y[y.length-1]===t[t.length-1]});return c.length===1?ix[c[0]]:''}
function vPray(){
  subColl('pray');
  const L=prayList(),ix=memByName(),todayI=(today.getDay()+6)%7,used=new Set();
  if(!S.pray.list)return '<div class="empty"><b>A lista de oração ainda não foi carregada</b>Importe o arquivo lista-oracao.json em Ajustes → Importar backup, ou use o botão abaixo.</div><div class="foot" style="justify-content:center"><button class="btn pri" id="pr-imp">Importar lista de oração</button></div>';
  const names=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
  const day=(d,i)=>'<div class="pday'+(i===todayI?' now':'')+'"><div class="pdh"><b>'+(i===todayI?'Hoje · ':'')+PDAYS[i]+'</b><button class="btn sm" data-pred="'+i+'">Editar</button></div>'+
    d.fam.map(f=>'<div class="pfam">'+names(f).map(n=>{const id=findMem(n,ix);if(id)used.add(id);const m=id&&S.members[id];
      return id?'<button class="lnk" data-mem="'+id+'">'+esc(n)+(m.prayer?' 🙏':'')+'</button>':'<span>'+esc(n)+'</span>'}).join(', ')+
      names(f).map(n=>{const id=findMem(n,ix);return id&&S.members[id].prayer?'<small>'+esc(n.split(' ')[0])+': '+esc(S.members[id].prayer)+'</small>':''}).join('')+'</div>').join('')+
    (d.top.length?'<div class="chips" style="margin-top:8px">'+d.top.map(t=>'<span class="chip" style="cursor:default">'+esc(t)+'</span>').join('')+'</div>':'')+'</div>';
  const order=[...PDAYS.keys()].map(k=>(k+todayI)%7);
  const html=order.map(i=>day(L[i],i)).join('');
  const out=Object.entries(S.members).filter(([id,m])=>!used.has(id)&&!m.away&&(ui.church==='ALL'||m.church===ui.church));
  return (out.length?'<div class="al"><span class="alb"><b>'+out.length+' membro(s) fora da lista</b><span>'+esc(out.map(([,m])=>m.name).join(', '))+'</span></span></div>':'')+
    '<p class="note">Toque num nome para abrir a ficha do membro. 🙏 indica pedido de oração anotado na ficha.</p>'+html;
}
function editPray(i){
  const L=prayList(),d=L[i];
  shell(PDAYS[i],'Lista de oração','<label class="f" for="pr-f">Famílias e pessoas (uma família por linha, nomes separados por vírgula)</label><textarea class="i" id="pr-f" style="min-height:40vh">'+esc(d.fam.join('\n'))+'</textarea>'+
    '<label class="f" for="pr-t">Motivos de oração (um por linha)</label><textarea class="i" id="pr-t" style="min-height:90px">'+esc(d.top.join('\n'))+'</textarea><div class="foot"><button class="btn pri" id="pr-ok">Salvar</button></div>');
  openSheet=null;
  $('pr-ok').onclick=()=>{const lines=id=>$(id).value.split('\n').map(x=>x.trim()).filter(Boolean);L[i]={fam:lines('pr-f'),top:lines('pr-t')};write('pray','list',{days:L});closeSheet();render();toast('Lista salva.')};
}
$('main').addEventListener('click',ev=>{if(ui.tab!=='igreja')return;const t=ev.target.closest('button');if(t?.dataset.pred)editPray(+t.dataset.pred);if(t?.id==='pr-imp')importSheet()});
// ---------- artes de divulgação (só admin) ----------
const AFMT={feed:{l:'Instagram',s:'Feed do Instagram e do Facebook',w:1080,h:1350,t:64,b:64},quad:{l:'WhatsApp',s:'Grupos e conversas do WhatsApp',w:1080,h:1080,t:52,b:52},story:{l:'Stories e Status',s:'Stories do Instagram e do Facebook, Status do WhatsApp',w:1080,h:1920,t:250,b:330}};
const ACOR={azul:['Azul','#2a3aa0','#10142a','#ffd24a'],roxo:['Roxo','#5b3bb8','#1b1236','#ffd24a'],preto:['Preto','#2a1f4d','#08070d','#a98bff'],rosa:['Rosa','#b8437f','#3a1238','#ffe1ef'],cafe:['Café','#7d4f3c','#2b1a1c','#f3b98a'],verde:['Verde','#1f7a55','#0c2a20','#ffd24a'],mar:['Turquesa','#0f8f8a','#0b2540','#d8f7c8'],terra:['Laranja','#c9602b','#35161a','#ffe2b0']};
// endereço que já sai preenchido quando o evento é na igreja
const ALOC={DR:'Jardim Del Rey',GP:'Guilherme Pires'};
const AEND={DR:'Rua Manoel Pereira, 60',GP:'Rua Messias de Oliveira, 108'};
const AIC={date:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',time:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.5 2',place:'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 7a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5',price:'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5M6 9v.1M18 15v.1',pix:'M12 3l9 9-9 9-9-9zM8.500 12L12 8.500 15.500 12 12 15.500z'};
const ACT={mulheres:'rosa',jovens:'mar',ext:'terra',oracao:'roxo'};
const wkOf=n=>{const s=new Date(today.getFullYear(),today.getMonth(),today.getDate()-today.getDay()+7*n);return [0,1,2,3,4,5,6].map(i=>fd(new Date(s.getFullYear(),s.getMonth(),s.getDate()+i)))};
// eventos do mês aberto na Escala; no mês atual, só os que ainda não passaram
function artEvents(){
  const t0=fd(today),ym=ui.ym,from=ym===t0.slice(0,7)?t0:ym+'-01';
  const own=monthEvents(ym,ui.church).filter(e=>e.date>=from&&e.type!=='ensaio'&&!e.hide).map(e=>({id:e.id,k:'events',date:e.date,time:e.time,title:agTitle(e),church:e.church}));
  const ext=Object.entries(S.ext).filter(([,x])=>x.date&&(x.end||x.date)>=from&&x.date.slice(0,7)<=ym).map(([id,x])=>({id,k:'ext',date:x.date,time:x.time,title:x.title,church:'EXT',host:x.host}));
  return [...own,...ext].sort(agSort);
}
function artSheet(){
  const evs=artEvents(),mn=MO[+ui.ym.slice(5)-1];
  shell('Arte','Para Instagram, WhatsApp e Facebook',
   '<div class="actions" style="margin-bottom:0"><button class="btn pri" data-artn="blank">Arte em branco</button><button class="btn" data-artn="wk0">Programação desta semana</button><button class="btn" data-artn="wk1">Programação da próxima semana</button>'+(ui.church==='ALL'?'':'<button class="btn" data-artn="mes">Programação de '+mn+'</button>')+'</div>'+
   // o mês das duas igrejas juntas tem linhas demais e ficaria ilegível
   (ui.church==='ALL'?'<p class="note">Para a programação do mês inteiro, feche e escolha Del Rey ou Guilherme Pires no topo.</p>':'')+
   '<h3 class="sec">Ou escolha um evento de '+mn+'</h3>'+
   (evs.length?evs.map(e=>'<button class="prow" style="background:var(--row)" data-arte="'+esc(e.id)+'" data-artk="'+e.k+'"><span class="pn">'+esc(e.title)+'<small>'+esc([WD[pd(e.date).getDay()]+', '+dd(e.date)+'/'+mm(e.date),e.time,e.church==='EXT'?e.host:CH[e.church]].filter(Boolean).join(' · '))+'</small></span></button>').join('')
    :'<p class="note">Nenhum evento para divulgar neste mês. Comece por uma arte em branco.</p>'));
  openSheet=null;
  $('sheet').querySelector('.sheet').addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t)return;
    if(t.dataset.arte)return editArt(artFromEvent(t.dataset.artk,t.dataset.arte));
    const n=t.dataset.artn;if(!n)return;
    const a=n==='blank'?{m:'ev',cor:'azul',top:'',title:'Título da arte',date:'',time:'',who:'',role:'',place:'',addr:'',extra:''}:n==='mes'?artMonth():artWeek(+n[2]);
    if(a.m==='wk'&&!a.list)return toast('Não há eventos cadastrados nesse período.');editArt(a);
  });
}
const artDate=(d,end)=>end&&end!==d?dd(d)+'/'+mm(d)+' a '+dd(end)+'/'+mm(end):WD[pd(d).getDay()]+', '+(+dd(d))+' de '+MO[+mm(d)-1].toLowerCase();
function artFromEvent(k,id){
  const e=S[k]?.[id];if(!e)return null;
  if(k==='ext')return {m:'ev',cor:'terra',top:e.host?'Convite · '+e.host:'Convite',title:e.title,date:artDate(e.date,e.end),time:e.time||'',who:'',role:'',place:e.place||'',addr:'',extra:e.info||''};
  const rk=['pregador','professor','direcao'].find(r=>e.a?.[r]?.length);
  return {m:'ev',cor:ACT[e.type]||'azul',top:e.tag||'',title:agTitle(e),date:artDate(e.date),time:e.time||'',who:rk?e.a[rk].map(p=>pname(p,rk)).join(' e '):'',role:rk?roleLabel(e,rk):'',place:ALOC[e.church]||'',addr:AEND[e.church]||'',extra:e.pubInfo||''};
}
function artList(ds,title,date){
  const ch=ui.church,L=agendaItems().filter(x=>x.date<=ds[ds.length-1]&&(x.end||x.date)>=ds[0]&&(ch==='ALL'||x.church===ch));
  return {m:'wk',cor:'azul',top:ch==='ALL'?'':CH[ch],title,date,
    list:L.map(x=>{const d=x.date<ds[0]?ds[0]:x.date;return WD[pd(d).getDay()].slice(0,3)+' '+dd(d)+'/'+mm(d)+' | '+x.title+' | '+[x.time,x.church==='EXT'?x.host:ch==='ALL'?CH[x.church]:''].filter(Boolean).join(' · ')}).join('\n'),extra:''};
}
function artWeek(n){const ds=wkOf(n);return artList(ds,'Programação da semana',dd(ds[0])+'/'+mm(ds[0])+' a '+dd(ds[6])+'/'+mm(ds[6]))}
function artMonth(){const [y,m]=ui.ym.split('-').map(Number);return artList([ui.ym+'-01',fd(new Date(y,m,0))],'Programação de '+MO[m-1],String(y))}
// quebra o texto na largura; palavra maior que a linha é cortada em pedaços
function artWrap(c,txt,w){
  const out=[];
  for(const par of String(txt||'').split('\n')){let ln='';
    for(let wd of par.split(/\s+/).filter(Boolean)){
      while(c.measureText(wd).width>w){let n=wd.length-1;while(n>1&&c.measureText(wd.slice(0,n)).width>w)n--;if(ln){out.push(ln);ln=''}out.push(wd.slice(0,n));wd=wd.slice(n)}
      const t=ln?ln+' '+wd:wd;if(c.measureText(t).width>w){out.push(ln);ln=wd}else ln=t}
    if(ln)out.push(ln)}
  return out;
}
function artCover(c,im,x,y,w,h,z,px,py){const s=Math.max(w/im.width,h/im.height)*(z||1);c.drawImage(im,x+(w-im.width*s)*(px??.5),y+(h-im.height*s)*(py??.5),im.width*s,im.height*s)}
function drawArt(cv,a,fk){
  const F=AFMT[fk],W=F.w,H=F.h,M=76,IW=W-2*M,c=cv.getContext('2d'),[,c1,c2,ac]=ACOR[a.cor]||ACOR.azul,lg=$('logo'),wk=a.m==='wk';
  cv.width=W;cv.height=H;c.textBaseline='alphabetic';
  const g=c.createLinearGradient(0,0,W*.6,H);g.addColorStop(0,c1);g.addColorStop(1,c2);c.fillStyle=g;c.fillRect(0,0,W,H);
  if(a.img){
    artCover(c,a.img,0,0,W,H,a.zoom,a.px,a.py);
    c.fillStyle=c2+(wk||a.pic?'b8':'50');c.fillRect(0,0,W,H);
    const o=c.createLinearGradient(0,0,0,H);o.addColorStop(0,c2+'c8');o.addColorStop(.28,c2+'30');o.addColorStop(.5,c2+'99');o.addColorStop(.75,c2+'e6');o.addColorStop(1,c2);c.fillStyle=o;c.fillRect(0,0,W,H);
  }else if(lg?.naturalWidth){c.globalAlpha=.07;const h=H*.62;c.drawImage(lg,W-h*.8,F.t*.4,h*.92,h);c.globalAlpha=1}
  // hs é a escala do cabeçalho; em 1.65 o nome da igreja ocupa a largura toda
  const bot=H-F.b,topOf=hs=>F.t+89*hs+36;
  // k encolhe tudo junto até caber na área livre; a foto do convidado usa o espaço que sobrar
  const layout=(k,D)=>{
    const ops=[];let y=0,vh=0;
    const lines=(t,font,px,lh,w)=>{c.font=font.replace('#',Math.round(px*k)+'px');return {f:c.font,h:px*lh*k,px:px*k,l:artWrap(c,t,w)}};
    const text=(t,font,px,lh,col,before,ls)=>{if(!t)return;c.letterSpacing=(ls||0)+'px';const L=lines(t,font,px,lh,IW);c.letterSpacing='0px';y+=before*k;L.l.forEach((l,i)=>{y+=i?L.h:L.px;ops.push({t:l,f:L.f,ls:(ls||0)+'px',col,y})})};
    if(a.verse){const L=lines(a.verse,'italic 600 # Montserrat',D?31:28,1.35,D?IW-D-44:IW);const r=a.ref?lines(a.ref,'800 # Montserrat',24,1.6,D?IW-D-44:IW):{l:[]};
      const h=L.h*L.l.length+(r.h||0)*r.l.length;let v=D?Math.max(0,(D-h)/2):0;
      for(const [B,col] of [[L,'#ffffff'],[r,ac]])for(const l of B.l){v+=B.h;ops.push({t:l,f:B.f,col,y:v-B.h*.25,top:!D})}
      if(!D)vh=v+24*k;else y=Math.max(y,v)}
    if(D){ops.push({pic:D,x:a.verse?IW-D:(IW-D)/2});y=Math.max(y,D);
      if(a.who){const n=lines(a.who,'800 # Montserrat',38,1.2,Math.max(D*1.05,400*k)),r=a.role?lines(a.role.toUpperCase(),'700 # Montserrat',20,1.4,D):{l:[],h:0};
        c.font=n.f;const w=Math.max(...n.l.map(l=>c.measureText(l).width),D*.5)+56*k,h=n.h*n.l.length+r.h*r.l.length+30*k,cx=Math.min(IW-w/2,(a.verse?IW-D:(IW-D)/2)+D/2);let v=D-h*.55;
        ops.push({box:[cx-w/2,v,w,h],r:22*k,col:'#fff'});y=v+h;v+=12*k;for(const [B,col] of [[r,'#69708a'],[n,'#151a2e']])for(const l of B.l){v+=B.h;ops.push({t:l,f:B.f,col,y:v-B.h*.2,cx})}}
      y+=22*k}
    text((a.top||'').toUpperCase(),'800 # Montserrat',32,1.3,ac,0,4);
    const long=(a.title||'').length;
    let tp=wk?92:long>40?88:long>22?108:128;c.font="700 100px 'Playfair Display'";
    // palavra comprida (ex.: Confraternização) diminui a letra em vez de quebrar no meio
    const ww=Math.max(0,...(a.title||'').split(/\s+/).map(z=>c.measureText(z).width))/100;if(ww*tp*k>IW)tp=Math.max(56,(IW-4)/ww/k);
    text(a.title,"700 # 'Playfair Display'",tp,1.08,'#fff',18);
    text(a.sub,'600 # Montserrat',42,1.25,'#fff',24);
    if(!D&&a.who)text((a.role?a.role+': ':'')+a.who,'600 # Montserrat',38,1.25,ac,22);
    // cartões com ícone, como os do app
    const cards=row=>{const gap=16*k,sum=row.reduce((s,x)=>s+x[3],0);let x=0,mh=0;const made=row.map(([ic,lb,v,wt,s2])=>{
        const w=(IW-gap*(row.length-1))*wt/sum,tx=x+104*k,tw=w-128*k,ts=[];let h=20*k,px=36;
        c.font='800 36px Montserrat';const big=Math.max(...v.split(/\s+/).map(z=>c.measureText(z).width))*k;if(big>tw)px=Math.max(18,35*tw/big);
        for(const [t,f,p,lh,col] of [[lb.toUpperCase(),'700 # Montserrat',19,1.35,ac],[v,'800 # Montserrat',px,1.18,'#fff'],[s2||'','600 # Montserrat',27,1.3,'#e4e7f7']]){if(!t)continue;const L=lines(t,f,p,lh,tw);for(const l of L.l){h+=L.h;ts.push({t:l,f:L.f,col,y:h-L.h*.24,x:tx})}}
        h+=20*k;const o={x,w,h,ts,ic};x+=w+gap;mh=Math.max(mh,h);return o});
      for(const m of made){ops.push({box:[m.x,y,m.w,mh],r:24*k,col:'#ffffff24'},{ic:m.ic,x:m.x+22*k,y:y+mh/2-31*k,s:62*k});for(const t of m.ts)ops.push({...t,y:t.y+y+(mh-m.h)/2})}
      y+=mh+gap};
    if(wk){
      text(a.date,'700 # Montserrat',38,1.3,ac,24);y+=34*k;
      const rows=(a.list||'').split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r[0]);
      for(const [d,t,s] of rows){
        const y0=y,dw=170*k,pad=22*k,tx=dw+34*k;let yy=y0+pad;const ts=[];
        const put=(x,f,px,col)=>{if(!x)return;const L=lines(x,f,px,1.22,IW-tx-24*k);for(const l of L.l){yy+=L.h;ts.push({t:l,f:L.f,col,y:yy-px*.2*k,x:tx})}};
        put(t||'','800 # Montserrat',36,'#fff');put(s||'','600 # Montserrat',27,'#dfe3ff');
        const h=Math.max(yy-y0+pad,96*k),off=(h-(yy-y0+pad))/2,[wd,dt]=d.split(/\s+(?=\d)/);
        ops.push({box:[0,y0,IW,h],r:20*k,col:'#ffffff24'},{box:[0,y0,dw,h],r:20*k,col:ac});
        ops.push({t:(wd||'').toUpperCase(),f:'800 '+Math.round(24*k)+'px Montserrat',col:c2,y:y0+h/2-(dt?8*k:-8*k),cx:dw/2,mw:dw-12});
        if(dt)ops.push({t:dt,f:'800 '+Math.round(40*k)+'px Montserrat',col:c2,y:y0+h/2+32*k,cx:dw/2,mw:dw-12});
        for(const o of ts)ops.push({...o,y:o.y+off});
        y+=h+16*k;
      }
    }else{
      y+=32*k;const m=/^([^,]+(?:-feira)?),\s*(.+)$/.exec(a.date||'');
      const r1=[];if(a.date)r1.push(['date',m?m[1]:'Data',m?m[2]:a.date,1.6]);if(a.time)r1.push(['time','Horário',a.time,1]);if(r1.length)cards(r1);
      if(a.place||a.addr)cards([['place','Local',a.place||a.addr,1,a.place?a.addr:'']]);
      const r3=[];if(a.price)r3.push(['price','Investimento',a.price,1]);if(a.pix)r3.push(['pix','Chave Pix',a.pix,1.5]);if(r3.length)cards(r3);
    }
    text(a.extra,'500 # Montserrat',30,1.35,'#e4e7f7',8);
    return {ops,y,vh};
  };
  const big=!a.img&&!a.pic,fits=(L,hs)=>L.y+L.vh<=bot-topOf(hs),Ds=a.pic&&!wk?[560,500,440,380,320,260]:[0];
  let L=null,hs=1;
  // primeiro o maior cabeçalho em que o texto cabe sem encolher
  for(const h of [1.65,1.5,1.35,1.2,1]){for(const D of Ds){if(h>1&&D&&D<380)continue;const t=layout(1,D);if(fits(t,h)){L=t;hs=h;break}}if(L)break}
  // sem foto, o texto também cresce para ocupar o vão
  if(L&&big)for(let k=1.05;k<=1.36;k+=.05){const t=layout(k,0);if(!fits(t,hs))break;L=t}
  if(!L)out:for(let k=.95;;k-=.05)for(const D of Ds){L=layout(k,D*Math.max(k,.7));if(fits(L,1)||k<=.35)break out}
  if(lg?.naturalWidth)c.drawImage(lg,M,F.t,82*hs,89*hs);
  c.fillStyle='#fff';c.font='800 '+24*hs+'px Montserrat';c.letterSpacing=2*hs+'px';c.fillText('SEXTA IGREJA PRESBITERIANA',M+104*hs,F.t+28*hs);c.fillText('RENOVADA',M+104*hs,F.t+56*hs);
  c.font='600 '+19*hs+'px Montserrat';c.letterSpacing=5*hs+'px';c.fillStyle=ac;c.fillText('DE LONDRINA',M+104*hs,F.t+84*hs);c.letterSpacing='0px';
  const top=topOf(hs),{ops,y,vh}=L,free=Math.max(0,bot-top-vh-y),y0=top+vh+free*(wk?.3:big?.55:1);
  for(const o of ops){const by=o.top?top:y0;c.fillStyle=o.col;
    if(o.pic){const r=o.pic/2,cx=M+o.x+r,cy=by+r;c.save();c.beginPath();c.arc(cx,cy,r,0,7);c.fillStyle=ac;c.fill();c.beginPath();c.arc(cx,cy,r-9,0,7);c.fillStyle=c1;c.fill();c.clip();artCover(c,a.pic,cx-r+9,cy-r+9,2*r-18,2*r-18,a.wzoom,a.wx,a.wy);c.restore();continue}
    if(o.box){c.beginPath();c.roundRect(M+o.box[0],by+o.box[1],o.box[2],o.box[3],o.r);c.fill();continue}
    if(o.ic){c.fillStyle=ac;c.beginPath();c.roundRect(M+o.x,by+o.y,o.s,o.s,o.s*.28);c.fill();c.save();c.translate(M+o.x+o.s*.18,by+o.y+o.s*.18);c.scale(o.s*.64/24,o.s*.64/24);c.strokeStyle=c2;c.lineWidth=2.2;c.lineCap=c.lineJoin='round';c.stroke(new Path2D(AIC[o.ic]));c.restore();continue}
    c.font=o.f;c.letterSpacing=o.ls||'0px';if(o.cx!=null){c.textAlign='center';c.fillText(o.t,M+o.cx,by+o.y,o.mw);c.textAlign='left'}else c.fillText(o.t,M+(o.x||0),by+o.y)}
  c.letterSpacing='0px';
}
const artCaption=a=>a.m==='wk'?['*'+a.title+'*',a.date,'',...(a.list||'').split('\n').filter(Boolean).map(l=>'• '+l.split('|').map(x=>x.trim()).filter(Boolean).join(' · ')),a.extra&&'\n'+a.extra].filter(x=>x!==undefined&&x!==false).join('\n').trim()
  :[a.top,'*'+a.title+'*',a.sub,a.who&&(a.role?a.role+': ':'')+a.who,'',[a.date,a.time].filter(Boolean).join(' · ')&&'📅 '+[a.date,a.time].filter(Boolean).join(' · '),(a.place||a.addr)&&'📍 '+[a.place,a.addr].filter(Boolean).join(', '),a.price&&'💰 Investimento: '+a.price,a.pix&&'Chave Pix: '+a.pix,a.extra&&'\n'+a.extra,a.verse&&'\n_'+a.verse+'_'+(a.ref?' '+a.ref:'')].filter((x,i)=>x||i===4).join('\n').trim();
function editArt(a){
  if(!a)return toast('Não encontrei esse evento.');
  let fk=ui.afk in AFMT?ui.afk:'feed';
  const F=[['top','Texto acima do título','Ex.: Jantar para'],['title','Título'],...(a.m==='wk'?[['date','Período']]:[['sub','Subtítulo ou tema','Ex.: Juntos em comunhão'],['date','Data','Ex.: Sábado, 3 de outubro'],['time','Horário','19h30'],['place','Local','Ex.: Chácara'],['addr','Endereço','Rua, número, bairro'],['price','Investimento','Ex.: R$ 40,00 por pessoa'],['pix','Chave Pix'],['who','Pregador(a) ou convidado(a)'],['role','Função','Ex.: Preletora']]),['verse','Versículo'],['ref','Referência','Ex.: Colossenses 3:23']];
  const photo=(id,l,h,ks)=>'<label class="f" for="'+id+'">'+l+'</label><input class="i" type="file" id="'+id+'" accept="image/*"><div id="'+id+'-c" hidden>'+ks.map((k,i)=>{const t=['Aproximar','Mover na horizontal','Mover na vertical'][i];return '<label class="f" for="a-'+k+'">'+t+'</label><input type="range" id="a-'+k+'" data-ar="'+k+'" min="'+(i?0:1)+'" max="'+(i?1:3)+'" step="0.01" value="'+(i?.5:1)+'" style="width:100%;min-height:36px">'}).join('')+'<div class="foot"><button class="btn" data-anf="'+h+'">Tirar foto</button></div></div>';
  shell('Criar arte','Para baixar ou compartilhar',
    '<div class="chips" id="a-fm">'+Object.entries(AFMT).map(([k,f])=>'<button class="chip" data-af="'+k+'">'+f.l+'</button>').join('')+'</div><p class="note" id="a-fs"></p>'+
    '<canvas id="a-cv" role="img" aria-label="Prévia da arte" style="display:block;margin:0 auto;max-width:100%;max-height:52vh;border-radius:12px"></canvas>'+
    '<div class="foot"><button class="btn pri" id="a-sh" hidden>Compartilhar</button><button class="btn" id="a-dl">Baixar</button><button class="btn" id="a-cp">Copiar legenda</button></div>'+
    '<label class="f">Cor</label><div class="chips" id="a-co">'+Object.entries(ACOR).map(([k,v])=>'<button class="chip" data-ac="'+k+'"><i style="display:inline-block;width:14px;height:14px;border-radius:9px;margin-right:6px;vertical-align:-2px;background:'+v[1]+'"></i>'+v[0]+'</button>').join('')+'</div>'+
    photo('a-ph','Foto de fundo (opcional)','img',['zoom','px','py'])+(a.m==='wk'?'':photo('a-pw','Foto do convidado(a) (opcional)','pic',['wzoom','wx','wy']))+
    F.map(([k,l,h])=>fld('a-f-'+k,l,a[k],' data-at="'+k+'"'+(h?' placeholder="'+h+'"':''))).join('')+
    (a.m==='wk'?'<label class="f" for="a-f-list">Eventos (um por linha: dia | nome | detalhes)</label><textarea class="i" id="a-f-list" data-at="list" style="min-height:150px">'+esc(a.list)+'</textarea>':'')+
    '<label class="f" for="a-f-extra">Texto extra (opcional)</label><textarea class="i" id="a-f-extra" data-at="extra" style="min-height:70px">'+esc(a.extra)+'</textarea>');
  openSheet=null;
  const cv=$('a-cv'),root=$('sheet').querySelector('.sheet');
  const paint=()=>{if(!cv.isConnected)return;drawArt(cv,a,fk);
    root.querySelectorAll('[data-af]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.af===fk));root.querySelectorAll('[data-ac]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ac===a.cor));
    $('a-fs').textContent=AFMT[fk].s+' · '+AFMT[fk].w+' × '+AFMT[fk].h;$('a-ph-c').hidden=!a.img;if($('a-pw'))$('a-pw-c').hidden=!a.pic};
  let raf=0;const soon=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)};
  // as fontes precisam estar carregadas antes de desenhar no canvas
  paint();Promise.all(["700 90px 'Playfair Display'",'500 30px Montserrat','italic 600 30px Montserrat','600 30px Montserrat','700 30px Montserrat','800 30px Montserrat'].map(f=>document.fonts.load(f,'Aã'))).then(paint,()=>{});
  const name=()=>'arte-'+(norm(a.title).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'igreja')+'-'+fk+'.jpg';
  const file=()=>{drawArt(cv,a,fk);return new File([dataBlob(cv.toDataURL('image/jpeg',.93))],name(),{type:'image/jpeg'})};
  try{$('a-sh').hidden=!navigator.canShare?.({files:[new File(['x'],'x.jpg',{type:'image/jpeg'})]})}catch(e){}
  $('a-sh').onclick=()=>navigator.share({files:[file()]}).catch(e=>{if(e?.name!=='AbortError')toast('Não consegui compartilhar. Use Baixar.')});
  $('a-dl').onclick=()=>{const u=URL.createObjectURL(file()),l=document.createElement('a');l.href=u;l.download=name();document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
  $('a-cp').onclick=()=>navigator.clipboard.writeText(artCaption(a)).then(()=>toast('Legenda copiada.'),()=>toast('Não consegui copiar a legenda.'));
  root.addEventListener('input',e=>{const t=e.target;if(t.dataset.at)a[t.dataset.at]=t.value;else if(t.dataset.ar)a[t.dataset.ar]=+t.value;else return;soon()});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.af){fk=ui.afk=b.dataset.af;keepUI();paint()}else if(b.dataset.ac){a.cor=b.dataset.ac;paint()}else if(b.dataset.anf){a[b.dataset.anf]=null;$(b.dataset.anf==='img'?'a-ph':'a-pw').value='';paint()}});
  const load=(id,key)=>async()=>{const f=$(id).files[0];if(!f)return;const u=URL.createObjectURL(f);
    try{const im=new Image();im.src=u;await im.decode();
      // reduz fotos grandes para a prévia não travar no celular
      const s=Math.min(1,2600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      a[key]=c;paint()}catch(e){toast('Não consegui abrir essa foto. Tente uma foto JPG ou PNG.')}finally{URL.revokeObjectURL(u)}};
  $('a-ph').onchange=load('a-ph','img');if($('a-pw'))$('a-pw').onchange=load('a-pw','pic');
}
$('main').addEventListener('click',ev=>{if(ev.target.closest('#a-art'))artSheet()});
// ---------- cadastro pelo próprio membro (link público #cadastro) ----------
// O formulário só cria um pedido em signup/{id}; ninguém de fora lê nada. O admin revisa em Membros → Cadastros.
S.signup={};
const SIG_URL=()=>APP_URL()+'#cadastro';
function bootSignup(){
  document.body.classList.add('vol');document.querySelector('.brand b').textContent='Cadastro de membros';document.title='Cadastro · VI IPR Londrina';
  const fs=fbInit();if(!fs)return;
  const pre=(location.hash.match(/^#cadastro=(DR|GP)$/)||[])[1]||'';
  const f={kind:'novo',church:pre,bap:null};
  const opt=(id,arr,v)=>arr.map(([k,l])=>'<button type="button" class="chip" data-'+id+'="'+k+'" aria-pressed="'+(v===k)+'">'+l+'</button>').join('');
  const draw=()=>{
    $('main').innerHTML='<div class="vh"><h1>Cadastro de membros</h1><p>Preencha seus dados para a secretaria da VI IPR Londrina. Se você já é membro, use este formulário para atualizar seus dados.</p></div>'+
     '<div class="card" style="padding:16px">'+
     '<label class="f">Você é</label><div class="chips">'+opt('sk',[['novo','Novo membro'],['atualizar','Já sou membro e quero atualizar']],f.kind)+'</div>'+
     fld('s-n','Nome completo',f.name,' autocomplete="name" maxlength="100"')+
     '<label class="f">Igreja</label><div class="chips">'+opt('sc',[['DR','Del Rey'],['GP','Guilherme Pires']],f.church)+'</div>'+
     fld('s-p','WhatsApp (com DDD)',f.phone,' inputmode="tel" autocomplete="tel" placeholder="(43) 90000-0000" maxlength="20"')+
     fld('s-b','Data de nascimento',f.birth,' type="date"')+
     '<label class="f" for="s-ms">Estado civil</label><select class="i" id="s-ms"><option value="">Escolha</option>'+MARITAL.map(x=>'<option'+(f.marital===x?' selected':'')+'>'+x+'</option>').join('')+'</select>'+
     fld('s-jb','Profissão',f.job,' maxlength="60" placeholder="Ex.: Professora, aposentado, estudante"')+
     '<label class="f">Você é batizado(a)?</label><div class="chips">'+opt('sb',[['1','Sim'],['0','Não']],f.bap===null?'':f.bap?'1':'0')+'</div>'+
     (f.bap?fld('s-bd','Data do batismo (se souber)',f.bapDate,' type="date"')+fld('s-bw','Onde e por quem foi batizado(a) (opcional)',f.bapWhere,' maxlength="200" placeholder="Ex.: Na 6ª Igreja, pelo Pr. Thiago"'):'')+
     '<label class="f" for="s-o">Quer contar mais alguma coisa? (opcional)</label><textarea class="i" id="s-o" maxlength="500" style="min-height:80px">'+esc(f.obs||'')+'</textarea>'+
     '<label class="ckl"><input type="checkbox" id="s-ok"'+(f.ok?' checked':'')+'> Autorizo a VI IPR Londrina a guardar estes dados para o cuidado pastoral e a organização da igreja.</label>'+
     '<div class="foot"><button class="btn pri" id="s-go">Enviar</button></div></div>'+
     '<div class="lgpd"><b>Privacidade</b><p>Seus dados ficam guardados com segurança e só a coordenação da igreja tem acesso. Não pedimos CPF nem endereço. Para corrigir ou apagar seus dados, fale com a secretaria.</p></div>';
  };
  const grab=()=>{f.name=val('s-n');f.phone=val('s-p');f.birth=val('s-b');f.marital=val('s-ms');f.job=val('s-jb');if($('s-bd')){f.bapDate=val('s-bd');f.bapWhere=val('s-bw')}f.obs=($('s-o')?.value||'').trim();f.ok=$('s-ok')?.checked};
  draw();
  $('main').addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.sk){grab();f.kind=b.dataset.sk;return draw()}
    if(b.dataset.sc){grab();f.church=b.dataset.sc;return draw()}
    if(b.dataset.sb){grab();f.bap=b.dataset.sb==='1';return draw()}
    if(b.id==='s-go'){grab();
      if(f.name.length<3||!/\s/.test(f.name))return toast('Digite seu nome completo.');
      if(!f.church)return toast('Escolha a sua igreja.');
      if(f.phone&&!waNum(f.phone))return toast('Confira o WhatsApp com DDD.');
      if(f.bap===null)return toast('Responda se você é batizado(a).');
      if(!f.ok)return toast('Marque a autorização para enviar.');
      const bm=/^\d{4}-\d\d-\d\d$/.test(f.birth||'')?f.birth:'';
      const doc={name:f.name.slice(0,100),church:f.church,phone:(f.phone||'').replace(/[^\d+]/g,'').slice(0,20),bday:bm?bm.slice(5):'',byear:bm?+bm.slice(0,4):0,bap:!!f.bap,bapDate:f.bap&&/^\d{4}-\d\d-\d\d$/.test(f.bapDate||'')?f.bapDate:'',bapWhere:f.bap?(f.bapWhere||'').slice(0,200):'',kind:f.kind,obs:(f.obs||'').slice(0,500),at:Date.now()};
      b.disabled=true;b.textContent='Enviando…';
      const extra={marital:MARITAL.includes(f.marital)?f.marital:'',job:(f.job||'').slice(0,60)};
      try{
        // regras novas aceitam estado civil e profissão; com as antigas, vão junto da observação
        try{await fs.collection('signup').add(Object.assign({},doc,extra))}
        catch(e){if(e?.code!=='permission-denied')throw e;const o=[extra.marital&&'Estado civil: '+extra.marital,extra.job&&'Profissão: '+extra.job,doc.obs].filter(Boolean).join('\n').slice(0,500);await fs.collection('signup').add(Object.assign({},doc,{obs:o}))}
        $('main').innerHTML='<div class="empty"><b>Obrigado, '+esc(f.name.split(' ')[0])+'!</b>Seus dados foram enviados para a secretaria da igreja.</div>';
      }catch(e){b.disabled=false;b.textContent='Enviar';toast('Não consegui enviar. Verifique a internet e tente de novo.')}
    }
  });
}
// ---------- admin: cadastros recebidos ----------
function sigMatch(s){const ix=memByName(),id=findMem(s.name,ix);if(id)return id;const n=waNum(s.phone);if(!n)return '';for(const[mid,m]of Object.entries(S.members))if(waNum(m.phone)===n)return mid;return ''}
function vSignups(){
  subColl('signup');
  const list=Object.entries(S.signup).map(([id,s])=>({id,...s})).sort((a,b)=>(b.at||0)-(a.at||0));
  return '<div class="linkbox">'+esc(SIG_URL())+'</div><div class="foot" style="margin-top:8px"><button class="btn" id="sig-copy">Copiar link</button><a class="btn wa" style="flex:1" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('Olá! Para fazer ou atualizar seu cadastro de membro da VI IPR Londrina, preencha por aqui: '+SIG_URL())+'">Enviar no WhatsApp</a></div>'+
   '<p class="note">Qualquer pessoa com o link pode enviar o formulário. Nada entra na lista de membros sem você aprovar aqui.</p>'+
   (list.length?list.map(s=>{const mid=sigMatch(s),m=mid&&S.members[mid];
     return '<div class="pday"><div class="pdh"><b>'+esc(s.name)+'</b><span class="fl '+(s.kind==='novo'?'o':'y')+'">'+(s.kind==='novo'?'Novo':'Atualizar')+'</span></div>'+
      '<div class="pfam">'+esc([CH[s.church],s.phone&&('WhatsApp '+s.phone),s.bday&&('Nasc. '+bdayTxt(s.bday)+(s.byear?'/'+s.byear:'')),s.bap?'Batizado(a)'+(s.bapDate?' em '+brDate(s.bapDate):''):'Não batizado(a)',s.marital,s.job].filter(Boolean).join(' · '))+
      (s.bapWhere?'<small>'+esc(s.bapWhere)+'</small>':'')+(s.obs?'<small>'+esc(s.obs)+'</small>':'')+'<small>Enviado em '+brDate(fd(new Date(s.at||0)))+'</small></div>'+
      '<div class="foot" style="margin-top:8px">'+(m?'<button class="btn pri" data-sigup="'+s.id+'" data-mid="'+mid+'">Atualizar a ficha de '+esc(m.name.split(' ')[0])+'</button><button class="btn" data-signew="'+s.id+'">Criar como novo</button>':'<button class="btn pri" data-signew="'+s.id+'">Adicionar como membro</button>')+'<button class="btn dan" data-sigdel="'+s.id+'">Descartar</button></div></div>'}).join('')
   :'<div class="empty"><b>Nenhum cadastro recebido</b>Envie o link acima para os membros.</div>');
}
function sigApply(sid,mid){
  const s=S.signup[sid];if(!s)return;
  const m=mid?JSON.parse(JSON.stringify(S.members[mid])):{care:[],away:false,prayer:'',obs:''};
  m.name=s.name;m.church=s.church;if(s.phone)m.phone=s.phone;if(s.bday){m.bday=s.bday;if(s.byear)m.byear=s.byear}
  if(s.marital)m.marital=s.marital;if(s.job)m.job=s.job;m.bap=!!s.bap;if(s.bap){if(s.bapDate)m.bapDate=s.bapDate;if(s.bapWhere)m.bapNote=s.bapWhere}
  if(s.obs)m.obs=(m.obs?m.obs+'\n':'')+'Cadastro ('+brDate(fd(new Date(s.at||Date.now())))+'): '+s.obs;
  write('members',mid||uid('m'),m);write('signup',sid,null);render();toast(mid?'Ficha atualizada.':'Membro adicionado.');
}
$('main').addEventListener('click',ev=>{if(ui.tab!=='igreja')return;const t=ev.target.closest('button');if(!t)return;
  if(t.id==='sig-copy')return navigator.clipboard.writeText(SIG_URL()).then(()=>toast('Link copiado.'),()=>toast('Selecione e copie o link.'));
  if(t.dataset.sigup)return sigApply(t.dataset.sigup,t.dataset.mid);
  if(t.dataset.signew)return sigApply(t.dataset.signew,'');
  if(t.dataset.sigdel){if(t.dataset.c!=='1'){t.dataset.c='1';t.textContent='Toque de novo';return}write('signup',t.dataset.sigdel,null);render();toast('Cadastro descartado.')}
});

function importSheet(){
  shell('Importar backup','Escolha o arquivo de backup (.json) ou cole o texto. Itens com o mesmo código serão substituídos.','<input class="i" type="file" id="bkf" accept=".json,application/json,text/plain"><label class="f" for="bkt">Ou cole o texto</label><textarea class="i" id="bkt" style="min-height:30vh"></textarea><div class="foot"><button class="btn pri" id="bkgo">Importar</button></div>');openSheet=null;
  $('bkf').onchange=async()=>{const f=$('bkf').files[0];if(f)$('bkt').value=await f.text()};
  $('bkgo').onclick=async()=>{let d;try{d=JSON.parse($('bkt').value)}catch(e){return toast('Backup inválido.')}
    $('bkgo').disabled=true;$('bkgo').textContent='Importando…';
    try{let b=db.batch(),n=0,tot=0;const cnt={};const NM={people:'pessoas',events:'eventos',teams:'equipes',songs:'músicas',contacts:'telefones',members:'membros',pray:'lista de oração',visitors:'visitantes',kids:'crianças',docs:'estudos e docs',fin:'lançamentos',ext:'eventos externos'};for(const k of['people','events','teams','songs','contacts','members','pray','visitors','kids','docs','fin','ext'])for(const[id,o]of Object.entries(d[k]||{})){if(!o||id.includes('/'))continue;if(d._merge)b.set(db.doc(k+'/'+id),o,{merge:true});else b.set(db.doc(k+'/'+id),o);n++;tot++;cnt[k]=(cnt[k]||0)+1;if(n>=400){await b.commit();b=db.batch();n=0}}
      for(const[k,ids]of Object.entries(d._delete||{}))if(['members','kids','visitors','docs','signup'].includes(k)&&Array.isArray(ids))for(const id of ids){if(typeof id!=='string'||id.includes('/'))continue;b.delete(db.doc(k+'/'+id));n++;cnt['del_'+k]=(cnt['del_'+k]||0)+1;if(n>=400){await b.commit();b=db.batch();n=0}}
      if(d.cfg){b.set(db.doc('config/main'),d.cfg);n++}if(n)await b.commit();closeSheet();toast('Importado: '+(Object.entries(cnt).map(([k,v])=>k==='pray'?NM[k]:k.startsWith('del_')?v+' '+(NM[k.slice(4)]||k)+' removidos':v+' '+(NM[k]||k)).join(', ')||'nada')+'.');render()}catch(e){toast('Não consegui importar: '+(e?.code||'erro'));$('bkgo').disabled=false;$('bkgo').textContent='Importar'}};
}
const vm=location.hash.match(/^#v=([A-Za-z0-9_-]{20,})(?:&m=(\d{4}-\d\d))?$/)||[],vt=vm[1];
if(vt)bootVol(vt,vm[2]);else if(location.hash==='#agenda')bootAgenda();else if(/^#cadastro(=(DR|GP))?$/.test(location.hash))bootSignup();else{render();bootAdmin()}
}
