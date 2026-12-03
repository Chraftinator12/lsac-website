import {brand} from './brand.js';
import {departmentWorkspace} from './departments.js?v=1';
const base='https://hdjektqzwptbgktncygs.supabase.co', key='sb_publishable_R3d4bz4FQTMun8xmNaskZw_foKC2STJ';
const storage='ps-company-session-'+brand.company;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const states={submitted:'Eingereicht',in_review:'In Prüfung',approved:'Genehmigt',rejected:'Abgelehnt',completed:'Abgeschlossen'};
const departmentUI=departmentWorkspace({db,esc,message});
let departmentData={manager:false,departments:[]}, departmentView=0;
let activeWorkspace='overview',characters=[], session=null,staff=false,properties=[],refreshing=null,companyRole={admin:false,staff:false,director:false};
let activeRP='';try{activeRP=sessionStorage.getItem('psrp-active-'+brand.company)||''}catch{}
function saveRP(v){activeRP=v;try{sessionStorage.setItem('psrp-active-'+brand.company,v)}catch{}}
try{session=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
function save(v){session=v;try{if(v)localStorage.setItem(storage,JSON.stringify(v));else localStorage.removeItem(storage)}catch{}}
function message(id,txt,error=false){const el=$(id);if(el){el.textContent=txt;el.className=error?'error':'success'}}
function busy(button,on){if(button)button.disabled=on}
async function auth(path,body,token){
 const res=await fetch(base+'/auth/v1/'+path,{method:body?'POST':'GET',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.msg||data.message||data.error_description||'Anmeldung fehlgeschlagen.');return data;
}
async function token(){
 const run=async()=>{
  try{session=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
  if(!session?.refresh_token||!session?.access_token)return null;
  if((session.expires_at||0)>Date.now()/1000+70)return session.access_token;
  try{save(await auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token}));return session.access_token}
  catch(e){save(null);throw Error('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.')}
 };
 if(!refreshing)refreshing=Promise.resolve(navigator.locks?.request?navigator.locks.request(storage+'-refresh',run):run()).finally(()=>refreshing=null);
 return refreshing;
}
async function db(path,{method='GET',body,authenticated=true}={}){
 const jwt=authenticated?await token():null;
 if(authenticated&&!jwt)throw Error('Bitte melde dich mit deinem Pacific Sights Konto an.');
 const res=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(jwt?{Authorization:'Bearer '+jwt,'X-Client-Info':'psrp-character/'+(activeRP||'none')}:{}),...(method!=='GET'?{Prefer:'return=representation'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await res.json().catch(()=>null);if(!res.ok)throw Error(data?.message||'Verbindung zum Portal fehlgeschlagen.');return data;
}
function startRequest(kind,subject=''){
 const f=$('request-form');f.elements.kind.value=kind;if(subject)f.elements.subject.value=subject;location.hash='kontakt';f.elements.rp_character_id.focus({preventScroll:true});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-kind]');if(b)startRequest(b.dataset.kind,b.dataset.subject||'')});
$('menu').addEventListener('click',()=>{const open=$('navlinks').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open))});
$('navlinks').addEventListener('click',e=>{if(e.target.tagName==='A'){$('navlinks').classList.remove('open');$('menu').setAttribute('aria-expanded','false')}});
function renderProperties(list){
 const target=$('listings');if(!target)return;
 const mode=$('filter-transaction').value,type=$('filter-type').value,search=$('filter-search').value.toLowerCase().trim();
 const visible=list.filter(x=>x.published&&(!mode||x.transaction_type===mode)&&(!type||x.property_type===type)&&(!search||(x.title+' '+x.district+' '+x.description).toLowerCase().includes(search)));
 target.innerHTML=visible.length?visible.map(x=>'<article class="service-card property-card"><img class="listing-img" src="/assets/hero.svg" alt="Stilisierte Immobilienillustration"><span class="number">'+esc(x.property_type)+' · '+esc(x.transaction_type)+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.district)+'</p><div class="price">$ '+Number(x.price).toLocaleString('de-DE')+(x.transaction_type==='Miete'?' / Monat':'')+'</div><p>'+esc(x.description)+'</p><button class="text-action" data-kind="Besichtigung" data-subject="'+esc(x.title)+'">Besichtigung anfragen ↗</button></article>').join(''):'<div class="empty"><h3>Keine passenden Angebote</h3><p>Aktuell sind für deine Auswahl keine veröffentlichten Immobilien verfügbar. Sende uns eine individuelle Suchanfrage.</p><button class="text-action" data-kind="Immobiliensuche">Immobiliensuche beauftragen ↗</button></div>';
}
async function loadProperties(){
 if(brand.company!=='dynasty8')return;
 try{properties=await db('rp_property_listings?select=*&order=created_at.desc&limit=200',{authenticated:false});renderProperties(properties)}catch(e){$('listings').innerHTML='<div class="empty"><h3>Immobilienbestand vorübergehend nicht erreichbar.</h3><button class="text-action" data-kind="Immobiliensuche">Suchanfrage stellen ↗</button></div>'}
}
for(const id of ['filter-transaction','filter-type','filter-search'])$(id)?.addEventListener('input',()=>renderProperties(properties));
function renderLogin(){
 departmentView++;departmentData={manager:false,departments:[]};$('department-outlet').replaceChildren();
 $('account').innerHTML='<div class="panel"><h3>Mit deinem Pacific Sights Konto anmelden</h3><p>Verwende dieselben Zugangsdaten wie im Government-Portal.</p><form id="login-form"><div class="form-grid"><label>E-Mail<input type="email" name="email" autocomplete="email" required></label><label>Passwort<input type="password" name="password" autocomplete="current-password" required></label></div><button class="button" type="submit">Anmelden</button> <a href="https://government.pacificsights.net/" class="text-action">Konto erstellen / Passwort verwalten ↗</a></form></div>';
 $('workspace').hidden=true;characters=[];fillCharacterOptions();$('requests').innerHTML='';$('staff').innerHTML='';$('company-admin').innerHTML='';companyRole={admin:false,staff:false,director:false};$('account-link').textContent='Kundenbereich';
 $('login-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;busy(b,true);try{const f=new FormData(e.target);const v=await auth('token?grant_type=password',{email:f.get('email'),password:f.get('password')});save(v);await account();message('account-msg','Erfolgreich angemeldet.')}catch(err){message('account-msg',err.message,true)}finally{busy(b,false)}});
}
function requestCard(x,admin=false){
 const options=Object.entries(states).map(([k,label])=>'<option value="'+k+'"'+(x.status===k?' selected':'')+'>'+label+'</option>').join('');
 return '<article class="request-card"><div class="account-top"><h3>'+esc(x.subject)+'</h3><span class="state">'+esc(states[x.status]||x.status)+'</span></div><p>'+esc(x.kind)+' · '+esc(new Date(x.created_at).toLocaleDateString('de-DE'))+' · '+esc(x.rp_name)+'</p><p>Kontakt: '+esc(x.contact)+(x.preferred_date?' · Wunschtermin: '+esc(x.preferred_date):'')+'</p><p class="details">'+esc(x.details)+'</p>'+(x.response?'<p class="details"><b>Rückmeldung:</b> '+esc(x.response)+'</p>':'')+(admin?'<form class="staff-form" data-request-id="'+esc(x.id)+'"><div class="form-grid"><label>Status<select name="status">'+options+'</select></label><label>Rückmeldung<textarea name="response" maxlength="2000" rows="2">'+esc(x.response)+'</textarea></label></div><button class="button secondary" type="submit">Bearbeitung speichern</button></form>':'')+'</article>';
}
async function loadRequests(){
 if(!session)return;
 const list=await db('rp_company_requests?company=eq.'+brand.company+'&select=*&order=created_at.desc&limit=200');
 const own=list.filter(x=>x.user_id===session.user.id);
 $('requests').innerHTML='<div class="panel"><h3>Meine Anfragen ('+own.length+')</h3>'+(own.length?own.map(x=>requestCard(x)).join(''):'<p>Du hast noch keine Anfragen eingereicht.</p>')+'</div>';
 if(staff){const customers=list.filter(x=>x.kind!=='Karriere'),applications=list.filter(x=>x.kind==='Karriere'),manager=companyRole.admin||companyRole.director;
 $('staff').innerHTML='<div class="panel" data-workspace="requests"><h3>Kundenanfragen ('+customers.length+')</h3>'+(customers.length?customers.map(x=>requestCard(x,true)).join(''):'<p>Keine Kundenanfragen vorhanden.</p>')+'</div>'+(manager?'<div class="panel" data-workspace="applications"><h3>Bewerbungen ('+applications.length+')</h3><p>Bei Genehmigung werden eine Personalakte und ein Arbeitsvertrag automatisch erstellt.</p>'+(applications.length?applications.map(x=>requestCard(x,true)).join(''):'<p>Keine Bewerbungen vorhanden.</p>')+'</div>':'')+(brand.company==='dynasty8'?'<div class="panel" data-workspace="properties" id="property-admin"></div>':'');
 $('staff').querySelectorAll('[data-request-id]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();busy(e.submitter,true);try{const fd=new FormData(f);const rows=await db('rp_company_requests?id=eq.'+encodeURIComponent(f.dataset.requestId)+'&company=eq.'+brand.company,{method:'PATCH',body:{status:fd.get('status'),response:fd.get('response')}});if(!rows?.length)throw Error('Keine Änderung gespeichert.');await loadRequests();message('account-msg','Bearbeitung gespeichert.')}catch(err){message('account-msg',err.message,true)}finally{busy(e.submitter,false)}}));
 if(brand.company==='dynasty8')await loadPropertyAdmin();
 }else $('staff').innerHTML='';
 $('overview').innerHTML='<div class="panel"><div class="eyebrow">ÜBERSICHT</div><h3>'+esc(brand.name)+' · Dashboard</h3><p>Willkommen im Unternehmensportal. Wähle für neue Anträge deinen genehmigten Charakter aus.</p><div class="workspace-summary"><article><strong>'+characters.length+'</strong><span>Eigene RP-Charaktere</span></article><article><strong>'+own.length+'</strong><span>Eigene Vorgänge</span></article><article><strong>'+own.filter(x=>['submitted','in_review'].includes(x.status)).length+'</strong><span>In Bearbeitung</span></article></div><a class="button" href="#kontakt">Neue Anfrage oder Bewerbung</a></div>';
 await showWorkspace(activeWorkspace); 
}
async function account(){
 if(!session){staff=false;renderLogin();return}
 try{const jwt=await token();const u=await auth('user',null,jwt);session.user=u;save(session);
 characters=await db('rpc/psrp_my_characters',{method:'POST',body:{}});if(!characters.some(c=>c.id===activeRP))saveRP(characters.length===1?characters[0].id:'');fillCharacterOptions();companyRole=await companyManagement('status');staff=companyRole.staff;
 $('account').innerHTML='<div class="panel account-top"><div><div class="eyebrow">ANGEMELDET'+(companyRole.admin?' · ADMINISTRATOR':companyRole.director?' · GESCHÄFTSFÜHRER':staff?' · MITARBEITER':'')+'</div><h3>Dein Kundenkonto</h3><p>'+esc(u.email||'Pacific Sights Konto')+'</p>'+ (companyRole.director?'<a class="text-action" href="https://government.pacificsights.net/#credentials/'+brand.company+'">Meinen Dienstausweis öffnen ↗</a>':'')+'</div><button class="button secondary" id="logout">Abmelden</button></div><div class="panel"><label>Aktiver RP-Charakter<select id="active-rp"><option value="">Kein Charakter ausgewählt</option>'+characters.map(c=>'<option value="'+esc(c.id)+'" '+(activeRP===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label><p class="muted">Mitarbeiter- und Geschäftsführungsrechte gelten für den ausgewählten Charakter. Administratorrechte bleiben kontogebunden.</p></div>';
 $('active-rp').addEventListener('change',async e=>{saveRP(e.target.value);activeWorkspace='overview';departmentView++;$('department-outlet').replaceChildren();$('department-outlet').hidden=true;await account()});
 $('account-link').textContent=companyRole.admin?'Administration':staff?'Mitarbeiterbereich':'Mein Konto';
 $('logout').addEventListener('click',async()=>{try{const jwt=await token();if(jwt)await fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+jwt}})}catch{}save(null);staff=false;renderLogin();message('account-msg','Abgemeldet.');});
 const requestedCharacter=activeRP;
 departmentData={manager:false,departments:[]};
 if(staff&&requestedCharacter){
   try {
     const next=await departmentUI.list(requestedCharacter);
     if(!session||requestedCharacter!==activeRP)return;
     departmentData=next;
   }catch(error){if(session&&requestedCharacter===activeRP)message('account-msg',error.message,true);}
 }
 if(!session||requestedCharacter!==activeRP)return;
 $('workspace').hidden=false;setupWorkspace();await loadCompanyAdmin();await loadRequests();
 }catch(e){$('company-admin').innerHTML='';$('requests').innerHTML='';$('staff').innerHTML='';message('account-msg',e.message,true);if(!session||/Sitzung|Token|JWT|expired/i.test(e.message)){save(null);staff=false;renderLogin()}else{ $('account').innerHTML='<div class="panel"><p>Dein Konto konnte gerade nicht geladen werden.</p><button id="retry" class="button secondary">Erneut versuchen</button> <button id="reset-session" class="button secondary">Abmelden</button></div>';$('retry').onclick=account;$('reset-session').onclick=()=>{save(null);renderLogin()};}}
}
$('request-form').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.target;busy(e.submitter,true);
 try{if(!session){location.hash='konto';message('account-msg','Bitte melde dich zuerst an. Deine Anfrage bleibt im Formular erhalten.',true);return}
 const data=Object.fromEntries(new FormData(form));const selected=characters.find(c=>c.id===data.rp_character_id);if(!selected)throw Error('Bitte einen genehmigten RP-Charakter auswählen.');data.rp_name=selected.name;data.company=brand.company;data.preferred_date=data.preferred_date||null;
 const result=await db('rp_company_requests',{method:'POST',body:data});if(!result?.length)throw Error('Die Anfrage konnte nicht gespeichert werden.');
 form.reset();message('request-msg','Anfrage erfolgreich eingereicht. Du findest sie unter „Meine Anfragen“.');await loadRequests();
 }catch(err){message('request-msg',err.message,true)}finally{busy(e.submitter,false)}
});
function propertyForm(x={}){
 const option=(items,v)=>items.map(y=>'<option'+(y===v?' selected':'')+'>'+y+'</option>').join('');
 return '<form class="property-form staff-form" data-property-id="'+esc(x.id||'')+'"><div class="form-grid"><label>Titel<input name="title" required minlength="2" maxlength="120" value="'+esc(x.title||'')+'"></label><label>Stadt / Bezirk<input name="district" required minlength="2" maxlength="100" value="'+esc(x.district||'')+'"></label><label>Objekttyp<select name="property_type">'+option(['Wohnung','Haus','Gewerbe','Grundstück'],x.property_type)+'</select></label><label>Vorgang<select name="transaction_type">'+option(['Kauf','Miete'],x.transaction_type)+'</select></label><label>RP-Preis ($)<input type="number" min="0" max="2147483647" required name="price" value="'+esc(x.price??'')+'"></label><label>Veröffentlichung<select name="published"><option value="false"'+(!x.published?' selected':'')+'>Entwurf</option><option value="true"'+(x.published?' selected':'')+'>Öffentlich</option></select></label></div><label>Beschreibung<textarea name="description" required minlength="10" maxlength="1500" rows="3">'+esc(x.description||'')+'</textarea></label><button class="button secondary" type="submit">'+(x.id?'Objekt speichern':'Objekt anlegen')+'</button></form>';
}
async function loadPropertyAdmin(){
 const rows=await db('rp_property_listings?select=*&order=created_at.desc&limit=200');
 const el=$('property-admin');if(!el)return;el.innerHTML='<h3>Immobilien verwalten</h3><p>Lege neue Objekte als Entwurf an oder veröffentliche sie im öffentlichen Portfolio. Zum Ausblenden wähle Entwurf.</p>'+propertyForm()+rows.map(x=>'<article class="request-card"><h3>'+esc(x.title)+'</h3><span class="state">'+(x.published?'Online':'Entwurf')+'</span>'+propertyForm(x)+'</article>').join('');
 el.querySelectorAll('.property-form').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();busy(e.submitter,true);try{let data=Object.fromEntries(new FormData(f));data.price=Number(data.price);data.published=data.published==='true';const id=f.dataset.propertyId;const changed=await db('rp_property_listings'+(id?'?id=eq.'+encodeURIComponent(id):''),{method:id?'PATCH':'POST',body:data});if(!changed?.length)throw Error('Keine Änderung gespeichert.');await Promise.all([loadPropertyAdmin(),loadProperties()]);message('account-msg','Immobilie gespeichert.')}catch(err){message('account-msg',err.message,true)}finally{busy(e.submitter,false)}}));
}
async function companyManagement(action,character=null){
 return db('rpc/psrp_company_management',{method:'POST',body:{p_company:brand.company,p_action:action,p_character:character}});
}
async function loadCompanyAdmin(){
  const el=$('company-admin');if(!el)return;
  el.innerHTML=companyRole.admin?'<div class="panel"><h3>Geschäftsführung</h3><p>Die Ernennung und Abberufung erfolgt zentral im Government Portal.</p><a class="button" href="https://government.pacificsights.net/#manage/companies">Unternehmensverwaltung öffnen</a></div>':'';
}
$('refresh-characters').addEventListener('click',async()=>{if(!session){location.hash='konto';message('account-msg','Bitte zuerst anmelden.');return}try{characters=await db('rpc/psrp_my_characters',{method:'POST',body:{}});fillCharacterOptions();message('request-msg',characters.length?'Charaktere aktualisiert.':'Kein genehmigter RP-Charakter. Bitte zuerst die Immigration abschließen.',!characters.length)}catch(err){message('request-msg',err.message,true)}});
loadPublicTeam();account();

function fillCharacterOptions(){
 const sel=$('request-character');if(!sel)return;const old=sel.value;
 sel.innerHTML='<option value="">'+(characters.length?'Bitte auswählen':session?'Keine genehmigten Charaktere':'Bitte zuerst anmelden')+'</option>'+characters.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');
 if(characters.some(c=>c.id===old))sel.value=old;else if(characters.length===1)sel.value=characters[0].id;
}
function setupWorkspace(){
 const manager=companyRole.admin||companyRole.director;
 const groups=[['MEIN KONTO',[['overview','Übersicht'],['my-requests','Meine Anträge'],['contracts','Arbeitsverträge']]],...(staff?[['AKTENVERWALTUNG',[['requests','Kundenanfragen'],['customer','Kundenakten'],['operations',brand.company==='dynasty8'?'Immobilienakten':'Fahrzeug- & Auftragsakten'],...(brand.company==='dynasty8'?[['properties','Immobilienangebote']]:[])]],...(manager?[['PERSONAL & LEITUNG',[['applications','Bewerbungen'],['personnel','Personalakten'],['team','Team verwalten'],['ranks','Ränge verwalten'],...(companyRole.admin?[['administration','Geschäftsführung verwalten']]:[])]]]:[])]:[])];
 if(departmentData.manager||departmentData.departments.length)groups.push(['ABTEILUNGEN',[
   ...(departmentData.manager?[['departments','Abteilungen verwalten']]:[]),
   ...departmentData.departments.map(d=>['department-'+d.id,d.name])
 ]]);
 $('workspace-nav').innerHTML=groups.map(([label,items])=>'<strong>'+label+'</strong>'+items.map(([id,title])=>'<button type="button" data-workspace-tab="'+id+'">'+esc(title)+'</button>').join('')).join('');
 $('workspace-nav').onclick=async e=>{const b=e.target.closest('[data-workspace-tab]');if(!b)return;try{await showWorkspace(b.dataset.workspaceTab,true)}catch(err){message('account-msg',err.message,true)}};
 if(!$('workspace-nav').querySelector('[data-workspace-tab="'+activeWorkspace+'"]'))activeWorkspace='overview';
}
async function showWorkspace(id,load=false){
 if(!$('workspace-nav')?.querySelector('[data-workspace-tab="'+id+'"]'))id='overview';activeWorkspace=id;
 const outlet=$('department-outlet'), character=activeRP, view=++departmentView;
 const department=departmentData.departments.find(d=>'department-'+d.id===id);
 const isDepartment=id==='departments'||Boolean(department);
 outlet.dataset.workspace=isDepartment?id:'';
 outlet.replaceChildren();
 const current=()=>Boolean(session)&&character===activeRP&&view===departmentView;
 $('workspace').querySelectorAll('[data-workspace]').forEach(el=>{el.hidden=el.dataset.workspace!==id});
 $('workspace-nav').querySelectorAll('[data-workspace-tab]').forEach(el=>{if(el.dataset.workspaceTab===id)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
 if(id==='departments'){
   departmentUI.management(outlet,character,async newId=>{
     const next=await departmentUI.list(character);
     if(!current())return;
     departmentData=next;
     setupWorkspace();
     await showWorkspace('department-'+newId,true);
     message('account-msg','Abteilung erstellt.');
   },current);
 }else if(department){await departmentUI.records(outlet,department,character,current);}
 if(load||['customer','operations','personnel','contracts','team','ranks'].includes(id)){
   if(id==='contracts')await loadCompanyContracts();
   if(id==='team'||id==='ranks')await loadTeamAdmin(id);
   if(id==='customer')await loadFiles('customer','customer-files','Kundenakten');
   if(id==='operations')await loadFiles(brand.company==='dynasty8'?'property':'operation','operations-files',brand.company==='dynasty8'?'Immobilienakten':'Fahrzeug- und Auftragsakten');
   if(id==='personnel')await loadFiles('personnel','personnel-files','Personalakten');
 }
}
const fileStates={open:'Offen',in_progress:'In Bearbeitung',closed:'Abgeschlossen',archived:'Archiviert'};
function fileForm(category,x={}){
 return '<form class="file-form" data-id="'+esc(x.id||'')+'"><div class="form-grid"><label>Aktentitel<input name="title" minlength="3" maxlength="180" value="'+esc(x.title||'')+'" required></label><label>Status<select name="status">'+Object.entries(fileStates).map(([k,v])=>'<option value="'+k+'"'+((x.status||'open')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label></div><label>Aktenvermerk / Verlauf<textarea name="description" maxlength="15000" rows="5">'+esc(x.description||'')+'</textarea></label><button class="button secondary" type="submit">'+(x.id?'Änderungen speichern':'Akte erstellen')+'</button></form>';
}
async function loadFiles(category,target,title){
 const el=$(target);el.innerHTML='<div class="panel">Akten werden geladen …</div>';
 const rows=await db('rp_company_files?company=eq.'+brand.company+'&category=eq.'+category+'&select=*&order=updated_at.desc&limit=300');
 const access=category==='personnel'?await db('rpc/psrp_company_employee_access',{method:'POST',body:{p_company:brand.company,p_action:'list'}}):[];
 const accessControl=x=>{const a=access.find(v=>v.application_id===x.application_id);return a?'<div class="notice"><p>Charakterzugriff auf den Mitarbeiterbereich: '+(a.staff_access?'Aktiv':'Nicht aktiv')+'</p><button type="button" class="button secondary" data-employee-application="'+esc(x.application_id)+'" data-enable="'+(!a.staff_access)+'" '+(!a.staff_access&&!a.can_enable?'disabled':'')+'>'+(a.staff_access?'Mitarbeiterzugriff entziehen':'Mitarbeiterzugriff freischalten')+'</button></div>':''};
 el.innerHTML='<div class="panel"><div class="eyebrow">AKTENFÜHRUNG</div><h3>'+title+' ('+rows.length+')</h3><details><summary>Neue Akte anlegen</summary>'+fileForm(category)+'</details></div><div class="panel"><label>Akten suchen<input id="file-search" type="search" placeholder="Aktenzeichen, Titel oder Status"></label><div class="workspace-records">'+(rows.length?rows.map(x=>'<details data-file-row data-search="'+esc((x.reference+' '+x.title+' '+fileStates[x.status]).toLowerCase())+'"><summary>'+esc(x.reference)+' · '+esc(x.title)+' <span class="state">'+esc(fileStates[x.status])+'</span></summary><p class="muted">Aktualisiert: '+esc(new Date(x.updated_at).toLocaleString('de-DE'))+'</p>'+accessControl(x)+fileForm(category,x)+'</details>').join(''):'<p>Noch keine Akten vorhanden.</p>')+'</div></div>';
 el.querySelector('#file-search').oninput=e=>el.querySelectorAll('[data-file-row]').forEach(r=>{r.hidden=!r.dataset.search.includes(e.target.value.toLowerCase().trim())});
 el.querySelectorAll('[data-employee-application]').forEach(btn=>btn.onclick=async()=>{const enabled=btn.dataset.enable==='true';if(!confirm(enabled?'Mitarbeiterzugriff für dieses Konto freischalten?':'Mitarbeiterzugriff für dieses Konto entziehen?'))return;busy(btn,true);try{await db('rpc/psrp_company_employee_access',{method:'POST',body:{p_company:brand.company,p_action:'set',p_application:btn.dataset.employeeApplication,p_enabled:enabled}});await loadFiles(category,target,title);message('account-msg','Mitarbeiterzugriff gespeichert.')}catch(err){message('account-msg',err.message,true)}finally{busy(btn,false)}});
 el.querySelectorAll('.file-form').forEach(form=>form.onsubmit=async e=>{e.preventDefault();busy(e.submitter,true);try{const data=Object.fromEntries(new FormData(form));const id=form.dataset.id;const result=await db('rp_company_files'+(id?'?id=eq.'+encodeURIComponent(id)+'&company=eq.'+brand.company:''),{method:id?'PATCH':'POST',body:id?data:{...data,company:brand.company,category}});if(!result?.length)throw Error('Akte konnte nicht gespeichert werden.');await loadFiles(category,target,title);message('account-msg','Akte gespeichert.')}catch(err){message('account-msg',err.message,true)}finally{busy(e.submitter,false)}});
}
async function loadCompanyContracts(){
 const rows=await db('rpc/psrp_employment_contracts',{method:'POST',body:{p_company:brand.company}});
 $('company-contracts').innerHTML='<div class="panel"><div class="eyebrow">VERTRAGSREGISTER</div><h3>Arbeitsverträge ('+rows.length+')</h3><p><a class="text-action" href="https://government.pacificsights.net/#employment-contracts">Meine Verträge im Government-Portal öffnen</a></p>'+(rows.length?rows.map(c=>'<article class="request-card"><h3>'+esc(c.employee_name)+' · '+esc(c.position)+'</h3><p class="muted">'+esc(c.reference)+'</p><p>'+esc(c.employer_name)+' · '+esc(new Date(c.approved_at).toLocaleDateString('de-DE'))+'</p><p>'+esc(c.terms)+'</p></article>').join(''):'<p>Noch keine Arbeitsverträge.</p>')+'</div>';
}

async function loadPublicTeam(){
 const el=$('public-team');if(!el)return;
 try{const list=await db('rpc/psrp_company_public_team',{method:'POST',body:{p_company:brand.company},authenticated:false});el.innerHTML=list.length?list.map(t=>'<article class="service-card"><div class="eyebrow">'+esc(t.rank)+'</div><h3>'+esc(t.name)+'</h3><p>'+esc(t.description)+'</p>'+(t.contact?'<p class="team-contact"><b>RP-Kontakt:</b> '+esc(t.contact)+'</p>':'')+'</article>').join(''):'<p>Noch keine öffentlichen Teammitglieder eingetragen.</p>'}
 catch(e){el.innerHTML='<p>Das Teamverzeichnis ist gerade nicht verfügbar.</p>'}
}
async function teamRPC(action,data={}){return db('rpc/psrp_company_team',{method:'POST',body:{p_company:brand.company,p_action:action,p_data:data,p_character:activeRP||null}})}
function rankForm(r={}){
 return '<form class="rank-form" data-id="'+esc(r.id||'')+'"><div class="form-grid"><label>Rangbezeichnung<input name="name" maxlength="80" required value="'+esc(r.name||'')+'"></label><label>Reihenfolge (kleinere Zahl zuerst)<input name="sort_order" type="number" min="0" max="10000" required value="'+esc(r.sort_order??100)+'"></label></div><div class="form-grid"><label>Planstellen<input name="slots" type="number" min="1" max="100" required value="'+esc(r.slots??1)+'"></label><label><input type="checkbox" name="leadership" '+(r.leadership?'checked':'')+'> Führungsposition</label><label><input type="checkbox" name="published" '+(r.published?'checked':'')+'> Offene Führungsstelle im Government Portal veröffentlichen</label></div><button class="button secondary" type="submit">'+(r.id?'Rang speichern':'Rang erstellen')+'</button>'+(r.id?' <button type="button" class="button secondary" data-delete-rank="'+esc(r.id)+'">Rang entfernen</button>':'')+'</form>';
}
function teamForm(d,t={}){
 const opts=d.candidates.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===t.character_id?' selected':'')+'>'+esc(c.name)+'</option>').join('');
 const ranks=d.ranks.map(r=>'<option value="'+esc(r.id)+'"'+(r.id===t.rank_id?' selected':'')+'>'+esc(r.name)+'</option>').join('');
 return '<form class="team-form" data-character="'+esc(t.character_id||'')+'"><div class="form-grid"><label>RP-Charakter<select required name="character_id" '+(t.character_id?'disabled':'')+'><option value="">Bitte auswählen</option>'+opts+'</select></label><label>Rang<select name="rank_id" required><option value="">Bitte auswählen</option>'+ranks+'</select></label><label>RP-Kontakt<input name="contact" maxlength="180" value="'+esc(t.contact||'')+'" placeholder="RP-Telefon / geschäftlicher Kontakt"></label></div><label>Aufgabenbereich<textarea name="description" maxlength="500" rows="2">'+esc(t.description||'')+'</textarea></label><label><input type="checkbox" name="published" '+(t.published?'checked':'')+'> Name, Rang und RP-Kontakt öffentlich anzeigen</label><div class="actions"><button class="button secondary" type="submit">'+(t.character_id?'Mitarbeiter speichern':'Mitarbeiter hinzufügen')+'</button>'+(t.character_id?'<button type="button" class="button secondary" data-delete-team="'+esc(t.character_id)+'">Aus Team entfernen</button>':'')+'</div></form>';
}
async function loadTeamAdmin(tab){
 if(!(companyRole.admin||companyRole.director))return;
 const el=$(tab==='ranks'?'rank-admin':'team-admin');el.innerHTML='<div class="panel">Wird geladen …</div>';
 try{
 const d=await teamRPC('list');
 if(tab==='ranks'){
 el.innerHTML='<div class="panel"><div class="eyebrow">PERSONAL & LEITUNG</div><h3>Ränge verwalten ('+d.ranks.length+')</h3><p>Definiere eigene Ränge, Reihenfolge und Planstellen. Offene Führungsstellen kannst du freiwillig veröffentlichen. Ränge sind organisatorisch und erteilen keine Portalrechte. Die Geschäftsführung wird ausschließlich im Government Portal ernannt.</p>'+rankForm()+'</div><div class="panel">'+(d.ranks.length?d.ranks.map(r=>'<details><summary>'+esc(r.name)+' · Position '+esc(r.sort_order)+' · '+(r.leadership?'Führung':'Rang')+' · '+(r.published?'Öffentlich':'Intern')+'</summary>'+rankForm(r)+'</details>').join(''):'<p>Noch keine Ränge angelegt.</p>')+'</div>';
 }else{
 el.innerHTML='<div class="panel"><div class="eyebrow">PERSONAL & LEITUNG</div><h3>Team verwalten ('+d.team.length+')</h3><p>Hinterlege genehmigte Charaktere, ihren Rang, ihre Aufgaben und RP-Kontakt. Veröffentlichungen sind freiwillig. Mitarbeitern werden durch einen Team-Eintrag keine Portalrechte erteilt.</p>'+(d.ranks.length?teamForm(d):'<p>Lege zuerst im Tab „Ränge verwalten“ mindestens einen Rang an.</p>')+'</div><div class="panel">'+(d.team.length?d.team.map(t=>'<details><summary>'+esc(t.name)+' · '+esc(d.ranks.find(r=>r.id===t.rank_id)?.name)+' · '+(t.published?'Öffentlich':'Intern')+'</summary>'+teamForm(d,t)+'</details>').join(''):'<p>Noch keine Mitarbeiter eingetragen.</p>')+'</div>';
 }
 const save=async(action,data,b)=>{busy(b,true);try{await teamRPC(action,data);await loadTeamAdmin(tab);await loadPublicTeam();message('account-msg','Änderung gespeichert.')}catch(e){message('account-msg',e.message,true)}finally{busy(b,false)}};
 el.querySelectorAll('.rank-form').forEach(f=>f.onsubmit=e=>{e.preventDefault();save('save_rank',{...Object.fromEntries(new FormData(f)),id:f.dataset.id,leadership:f.elements.leadership.checked,published:f.elements.published.checked},e.submitter)});
 el.querySelectorAll('.team-form').forEach(f=>f.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(f));data.character_id=f.dataset.character||data.character_id;data.published=f.elements.published.checked;save('save_team',data,e.submitter)});
 el.querySelectorAll('[data-delete-rank]').forEach(b=>b.onclick=()=>{if(confirm('Diesen Rang entfernen?'))save('delete_rank',{id:b.dataset.deleteRank},b)});
 el.querySelectorAll('[data-delete-team]').forEach(b=>b.onclick=()=>{if(confirm('Team-Eintrag entfernen? Der Arbeitsvertrag und Portalzugriff bleiben unverändert.'))save('delete_team',{character_id:b.dataset.deleteTeam},b)});
 }catch(e){el.innerHTML='<div class="panel"><p class="error">'+esc(e.message)+'</p></div>'}
}

