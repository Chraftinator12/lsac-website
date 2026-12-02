import {vehicleDocumentType,vehicleDocument,vehicleDocumentCanvas} from './vehicle-documents.mjs?v=20261202a';
import {offices,newOffices,pilotClasses,statusLabels,kindLabels,officeFrom,centralLink,brandAsset} from './config.mjs';
import {isSalesCompany,canCreateSale,saleAccess} from './sale-access.mjs';
const office=officeFrom(location.hostname,location.search),brand=offices[office],gov='https://government.pacificsights.net/';
const company=false; // The existing website owns company management; this page is sales only.let orgData=null,publicTeam=null,publicVacancy=null;
const root=document.getElementById('app'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url='https://hdjektqzwptbgktncygs.supabase.co',key='sb_publishable_R3d4bz4FQTMun8xmNaskZw_foKC2STJ',sessionKey='ps-company-session-'+office,characterKey='psrp-active-'+office;
let session=null,chars=[],character='',ctx=null,mine=null,tab=new URLSearchParams(location.search).get('tab')||'sales',internalSubjects=[],lookup=null,staffCases=[],requests=[],staffChars=[],messages={},error='',loading=false,epoch=0;
try{session=JSON.parse(localStorage.getItem(sessionKey)||'null');character=sessionStorage.getItem(characterKey)||''}catch{}
document.documentElement.dataset.office=office;document.title=brand.name+' | Pacific Sights';document.querySelector('#favicon').href=brandAsset(office,'favicon');document.querySelector('#favicon').type='image/webp';
try{document.documentElement.dataset.theme=localStorage.getItem('psrp-eco-theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}
const date=x=>x?new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'}).format(new Date(x)):'Nicht festgelegt';
const cash=x=>Number(x).toLocaleString('de-DE')+' RP-$';
const badge=(s,valid)=>'<span class="badge '+(valid===true?'valid':valid===false?'invalid':'')+'">'+esc(statusLabels[s]||s)+'</span>';
const btn=(txt,attrs='',cls='')=>'<button type="button" class="'+esc(cls)+'" '+attrs+'>'+esc(txt)+'</button>';
const link=(txt,href,cls='ghost')=>'<a class="btn '+esc(cls)+'" href="'+esc(href)+'">'+esc(txt)+'</a>';
const field=(n,l,type='text',v='',extra='required')=>'<label>'+esc(l)+(type==='textarea'?'<textarea name="'+esc(n)+'" '+extra+'>'+esc(v)+'</textarea>':'<input name="'+esc(n)+'" type="'+esc(type)+'" value="'+esc(v)+'" '+extra+'>')+'</label>';
const select=(n,l,opts)=>'<label>'+esc(l)+'<select name="'+esc(n)+'" required><option value="">Bitte auswählen</option>'+opts.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></label>';
const chk=(name,label)=>'<label><input type="checkbox" name="'+esc(name)+'" required>'+esc(label)+'</label>';
const form=(action,fields,label='Absenden',hidden={})=>'<form class="stack" data-action="'+esc(action)+'">'+Object.entries(hidden).map(([k,v])=>'<input type="hidden" name="'+esc(k)+'" value="'+esc(v)+'">').join('')+fields+'<button class="primary" type="submit">'+esc(label)+'</button></form>';
const section=(h,p='')=>'<div class="section"><h2>'+esc(h)+'</h2>'+(p?'<p>'+esc(p)+'</p>':'')+'</div>';
const card=(h,body)=>'<article class="card"><h3>'+esc(h)+'</h3>'+body+'</article>';
const details=pairs=>'<dl class="details">'+pairs.filter(([,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
const empty=t=>'<p class="empty">'+esc(t)+'</p>';
const assets=(kind)=> (mine?.assets||[]).filter(x=>x.kind===kind);
const assetOptions=k=>assets(k).map(x=>[x.id,x.title+(x.mark?' · '+x.mark:'')+' · '+x.identifier]);
const assetBy=id=>mine?.assets?.find(x=>x.id===id);
const signedName=()=>ctx?.character||'';
const signature=()=>field('signature','Unterschrift (exakter RP-Name)','text','','required autocomplete="off" maxlength="160"')+chk('consent','Ich akzeptiere die RP-Vertragsbedingungen und unterzeichne persönlich.');
function saveSession(v){session=v;try{if(v)localStorage.setItem(sessionKey,JSON.stringify(v));else localStorage.removeItem(sessionKey)}catch{}}
async function auth(path,body){
 const r=await fetch(url+'/auth/v1/'+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.msg||j.error_description||'Anmeldung fehlgeschlagen');return {...j,expires_at:j.expires_at||Date.now()/1000+(j.expires_in||3600)};
}
async function token(){
 const run=async()=>{
  try{session=JSON.parse(localStorage.getItem(sessionKey)||'null')}catch{}
  if(!session?.access_token||!session?.refresh_token)throw Error('Bitte anmelden.');
  if((session.expires_at||0)>Date.now()/1000+70)return session.access_token;
  try{saveSession(await auth('token?grant_type=refresh_token',{refresh_token:session.refresh_token}));return session.access_token}
  catch(e){saveSession(null);throw Error('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.')}
 };
 return navigator.locks?.request?navigator.locks.request(sessionKey+'-refresh',run):run();
}
async function api(action,p={}){
 const access=await token();
 const r=await fetch(url+'/rest/v1/rpc/psrp_ecosystem',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p:{office,character_id:character,...p}})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||'Vorgang nicht möglich');return j;
}
async function organization(action,data={}){
 const access=await token();return orgRPC('psrp_company_team',{p_company:office,p_action:action,p_data:data,p_character:character},access);
}
async function orgRPC(name,body,access){
 const r=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},body:JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||'Unternehmensverwaltung nicht verfügbar');return j;
}
async function loadPublicCompany(){
 if(!company)return;
 try{const [team,dir]=await Promise.all([orgRPC('psrp_company_public_team',{p_company:office}),orgRPC('psrp_company_directory',{})]);publicTeam=team;publicVacancy=dir.find(x=>x.company===office);render()}catch{}
}
function publicCompany(){
 if(!company||publicTeam===null)return '';
 return section('Unternehmensleitung & Team','Die Geschäftsführung entscheidet, welche Teammitglieder und weiteren Führungspositionen sichtbar sind.')+card('Geschäftsführer',publicVacancy?.director_occupied?'<p>Besetzt</p>':'<p>Noch nicht besetzt. Ernennung erfolgt durch das Government.</p>')+(publicVacancy?.vacancies||[]).map(v=>card(v.name,'<p>'+esc(v.open)+' offene Stellen</p>')).join('')+'<div class="grid">'+publicTeam.map(t=>card(t.name,details([['Rang',t.rank],['Aufgaben',t.description],['RP-Kontakt',t.contact]]))).join('')+'</div>';
}
function toast(t,isError=false){const e=document.createElement('div');e.className='toast';e.setAttribute('role',isError?'alert':'status');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),5000)}
function navItems(){return [['sales','Kaufverträge'],['rentals','Fahrzeugvermietung']]}
function publicDirectory(){
 return section('Verbundene Portale','Alle Dienste arbeiten mit demselben Pacific-Sights-Konto und deinen genehmigten RP-Charakteren.')+'<div class="grid">'+newOffices.map(id=>{const b=offices[id];return '<article class="card office-card"><img src="'+brandAsset(id,'logo')+'" alt=""><h3>'+esc(b.name)+'</h3><p>'+esc(b.description)+'</p>'+link('Zum Portal',centralLink(id))+'</article>'}).join('')+'</div>';
}
function overview(){return card('Kaufverträge', '<p>Verkäufer erstellen und unterschreiben Angebote auf dieser Website. Käufer erhalten das Angebot und unterschreiben es im Government Portal.</p>'+link('Zur Unternehmenswebsite','/')+' '+link('Kaufanfrage stellen','/#kontakt')+' '+link('Meine Angebote im Government Portal',gov+'ecosystem/?office=government&tab=sales'))}
function caseFields(s){
 let f=field('title','Betreff','text','','required maxlength="180"')+field('details','RP-Sachverhalt / Nachweise','textarea','','required maxlength="5000"');
 if(['vehicle_proof','property_proof','aircraft_proof'].includes(s.service)){f+=field('identifier',s.service==='property_proof'?'Eindeutige Grundstücks-/Ingame-ID':'Eindeutige Ingame-Fahrzeug-ID (VIN / Seriennummer)','text','','required maxlength="80"');if(s.service!=='property_proof')f+=field('mark','Kennzeichen','text','','required maxlength="16"')}
 if(s.service==='aircraft_registration'||s.service==='extract')f+=select('asset_id',s.service==='extract'?'Immobilie':'Luftfahrzeug',assetOptions(s.service==='extract'?'property':'aircraft'));
 if(s.service==='pilot_license')f+='<label>Beantragte Lizenzklassen</label>'+classChecks(pilotClasses)+'<label>RP-Passbild (JPEG/PNG)<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label>';
 if(s.staff_only)f+=select('subject_character','RP-Person der internen Akte',internalSubjects.map(c=>[c.id,c.name]));
 if(s.service==='tax_return')f+=select('tax_kind','Steuerart',[['income','Einkommen'],['business','Unternehmen'],['sales','Umsatz']])+field('basis','Bemessungsgrundlage (RP-Dollar)','number','','required min="0" max="1000000000" step="1"')+field('period','Steuerzeitraum','text','','required maxlength="120"')+'<p class="muted">'+(ctx.tax_ready?'IC-Steuersätze freigegeben.':'Entwurf, noch keine Steuerforderung.')+'</p>';
 if(s.service==='career')f+=field('position','Gewünschte Position','text','','required maxlength="120"');
 return f;
}
const classChecks=classes=>'<div class="checks">'+classes.map(v=>'<label><input type="checkbox" name="classes" value="'+esc(v)+'">'+esc(v)+'</label>').join('')+'</div>';
function services(){return section('Dienste und Anträge','Wähle einen Dienst aus. Nach dem Einreichen wird dein Vorgang in der zuständigen Akte gespeichert.')+'<div class="grid">'+ctx.services.map(s=>card(s.title,'<p class="muted">'+(s.staff_only?'Interne Akte, nur berechtigte Mitarbeiter':'Charakterbezogener RP-Antrag')+'</p>'+form('case_submit',caseFields(s),'Vorgang einreichen',{service:s.service}))).join('')+'</div>'}
function sales(){
 let h=section('Kaufverträge',office==='government'?'Deine Kaufangebote aus den Unternehmensportalen. Prüfe den Vertrag und unterschreibe persönlich mit deinem ausgewählten RP-Charakter.':'Erstelle und unterschreibe das Kaufangebot als Verkäufer. Es wird automatisch an den Käufer im Government Portal zugestellt. Erst nach bestätigter Ingame-Zahlung wechselt der registergeführte Besitz.');
 if(isSalesCompany(office))h+=card('Kunden & Vertragspartner',link('Kaufanfrage stellen',centralLink(office)+'#kontakt')+' '+link('Meine Angebote im Government Portal',gov+'ecosystem/?office=government&tab=sales'));
 if(office==='government')h+=card('Vertragsabschluss','<p>Der Käufer unterschreibt hier. Der Verkäufer bestätigt die Ingame-Zahlung und Übergabe beim zuständigen Unternehmen.</p>');
 if(canCreateSale(office,ctx.staff)){h+=card('Kaufvertrag erstellen & an Government senden',requests.length?form('sale_offer',select('request_id','Kundenanfrage',requests.map(x=>[x.id,x.name+' · '+x.subject]))+field('title',office==='lsac'?'Fahrzeug / Modell':'Immobilie / Anschrift','text','','required maxlength="180"')+field('identifier','Eindeutige Ingame-Objekt-ID','text','','required maxlength="80"')+(office==='lsac'?field('mark','Ingame-Kennzeichen','text','','required maxlength="16"'):'')+field('price','Kaufpreis (RP-Dollar)','number','','required min="0" max="1000000000" step="1"')+field('terms','Vertragsbedingungen / Übergabe','textarea','','required maxlength="4000"')+signature(),'Als Verkäufer unterschreiben & zustellen'):empty('Keine passende Kundenanfrage. Die Kunden stellen zuerst eine Anfrage auf der Unternehmenswebsite.'))}
 const list=(mine.sales||[]).filter(x=>saleAccess(office,character,x).visible);
 return h+(list.length?list.map(s=>{
 const access=saleAccess(office,character,s);
 let controls='';
 if(access.sign)controls+=form('sale_sign',signature(),'Vertrag unterschreiben',{id:s.id})+form('sale_decline','<p>Das Angebot wird abgelehnt.</p>','Ablehnen',{id:s.id});
 if(access.withdraw)controls+=form('sale_decline','<p>Offenes Angebot zurückziehen.</p>','Zurückziehen',{id:s.id});
 if(access.complete)controls+=form('sale_complete',field('payment_reference','Tatsächliche FiveM-Zahlungsreferenz / Zahlungsbeleg','text','','required maxlength="200"')+chk('confirmed','Ich bestätige die tatsächlich im Spiel erfolgte Zahlung und Übergabe. Das Portal führt keine Bankbuchung aus.'),'Zahlung & Übergabe bestätigen',{id:s.id});
 return card(s.title,badge(s.status)+details([['Vertrag',s.reference],['Verkäufer',s.seller_name],['Käufer',s.buyer_name],['Objekt-ID',s.identifier],['Kennzeichen',s.mark],['Kaufpreis',cash(s.price)],['Bedingungen',s.terms],['Verkäufer unterschrieben',date(s.seller_signed_at)],['Käufer unterschrieben',s.buyer_signed_at?date(s.buyer_signed_at):'Ausstehend'],['Ingame-Nachweis',s.paid_ref]])+'<div class="stack">'+controls+btn('Vertrag ansehen / drucken','data-sale-doc="'+s.id+'"','ghost')+'</div>');
 }).join(''):card('Keine Verträge',empty('Neue Angebote erscheinen nach Erstellung hier.')))
}
function insurance(){
 let h=section('San Andreas Car Insurance','Du wählst den Tarif und bestätigst den Abschluss selbst. Bei kostenpflichtigen Tarifen wird die Police erst nach verifizierter FiveM-Zahlung aktiv.');
 if(office==='insurance'){
 const av=assets('vehicle').filter(a=>!(mine.policies||[]).some(p=>p.asset_id===a.id&&(p.valid||p.status==='pending_payment')));
 h+=card('Versicherung abschließen',av.length&&ctx.tariffs.some(t=>t.enabled)?form('policy_create',select('asset_id','Eigenes verifiziertes Fahrzeug',av.map(a=>[a.id,a.title+' · '+a.mark]))+select('tariff','Tarif',ctx.tariffs.filter(t=>t.enabled).map(t=>[t.code,t.title+' · '+cash(t.premium)+' / '+t.duration_days+' Tage']))+signature(),'Versicherung verbindlich beantragen'):empty('Kein versicherbares Fahrzeug oder kein aktiver Tarif. Nachweise kannst du beim SADMV einreichen.'));
 }else h+=card('Versicherung abschließen',link('Zu SACI',centralLink('insurance'),'primary'));
 return h+(mine.policies.length?mine.policies.map(p=>card(p.title,badge(p.valid?'active':p.status,p.valid)+details([['Policenummer',p.reference],['Fahrzeug',assetBy(p.asset_id)?.title||'Historischer Besitz'],['Beitrag',cash(p.premium)],['Gültig ab',date(p.starts_at)],['Gültig bis',date(p.ends_at)],['Ingame-Zahlung',p.payment_ref||(p.premium===0?'Kein Beitrag erforderlich':'Ausstehend')]])+(['active','pending_payment'].includes(p.status)&&office==='insurance'?form('policy_cancel',chk('consent','Versicherung beenden. Ohne gültige Deckung ist die Zulassung nicht gültig.'),'Versicherung beenden',{id:p.id}):''))).join(''):empty('Noch keine Versicherungen.'))+vehicleDocumentsFor('insurance');
}
function registration(){
 let h=section('Fahrzeugzulassung','Du stellst den Antrag selbst. Das System prüft nachgewiesenes Eigentum, Kennzeichen und aktive Versicherung.');
 if(office==='sadmv'){
 const eligible=assets('vehicle').filter(a=>!mine.registrations.some(r=>r.asset_id===a.id&&['active','suspended'].includes(r.status)));
 h+=card('Zulassung beantragen',eligible.length?form('vehicle_register',select('asset_id','Fahrzeug',eligible.map(a=>[a.id,a.title+' · '+a.mark]))+chk('consent','Ich beantrage die Zulassung dieses Fahrzeugs.'),'Zulassung beantragen'):empty('Kein zulassungsfähiger Besitz oder Fahrzeug bereits zugelassen.'))+card('Bestehendes Ingame-Fahrzeug',form('case_submit',caseFields({service:'vehicle_proof'}),'Nachweis zur Prüfung einreichen',{service:'vehicle_proof'}));
 }else h+=card('SADMV',link('Fahrzeug anmelden',centralLink('sadmv'),'primary'));
 return h+(mine.registrations.length?mine.registrations.map(r=>card(kindLabels[r.kind]+' · '+r.mark,badge(r.status,r.valid)+details([['Zulassungsnummer',r.reference],['Aktueller Status',r.valid?'Gültig':'Nicht gültig; Versicherung oder Status prüfen'],['Ausgestellt',date(r.issued_at)],['Begründung',r.reason]]))).join(''):empty('Keine Zulassungen.'))+vehicleDocumentsFor('registration');
}
function aviation(){return section('Luftfahrtverwaltung','Flugprüfungen finden im RP statt. Die Behörde entscheidet über bestandene Klassen und den Nachweis von Luftfahrzeugen.')+'<div class="grid">'+['aircraft_proof','aircraft_registration','pilot_license'].map(k=>{const s=ctx.services.find(x=>x.service===k);return s?card(s.title,form('case_submit',caseFields(s),'Antrag einreichen',{service:k})):''}).join('')+'</div>'}
function assetsPage(){return section('Mein registrierter Besitz','Besitz entsteht erst nach Kaufabschluss oder behördlich bestätigtem Ingame-Nachweis.')+ (mine.assets.length?mine.assets.map(a=>card(a.title,details([['Art',kindLabels[a.kind]],['Register-ID',a.reference],['Ingame-ID',a.identifier],['Kennzeichen',a.mark],['Nachweis',a.proof],['Erstellt',date(a.created_at)]])+(a.kind==='vehicle'?link('Versicherung',centralLink('insurance'))+' '+link('Zulassung',centralLink('sadmv')):a.kind==='property'?link('Grundbuch',centralLink('salr')):link('Luftfahrt',centralLink('saaa'))))).join(''):empty('Noch kein verifizierter Besitz.'))}
function lookupPage(){
 const can=ctx.staff||ctx.admin;
 if(!can)return section('Registerprüfung','Nur berechtigte Mitarbeiter der Zulassungsstelle oder Polizei.');
 let h=section('Registerprüfung','Nur bei einem dienstlichen RP-Anlass abrufen. Jede Abfrage wird protokolliert.')+card('Kennzeichen prüfen',form('plate_lookup',field('mark','Kennzeichen','text','','required maxlength="16"'),'Register abfragen'));
 if(lookup)h+=lookup.found?card(lookup.title,badge(lookup.registration_status,lookup.valid)+details([['Kennzeichen',lookup.mark],['Halter',lookup.holder],['Ingame-ID',lookup.identifier],['Versicherung',lookup.insured?'Gültig':'Nicht gültig / nicht erforderlich'],['Zulassung',lookup.valid?'Gültig':'Nicht gültig']])+(lookup.registration_id?form('registration_status',select('status','Maßnahme',brand.kind==='police'?[['suspended','Vorübergehende Stilllegung']]:[['suspended','Vorübergehende Stilllegung'],['active','Freigabe'],['revoked','Widerruf']])+field('reason','Begründung','textarea','','required maxlength="1000"'),'Maßnahme protokollieren',{id:lookup.registration_id}):'')):card('Kein Registertreffer','<p>Kein Eintrag für das ausgewählte Kennzeichen. Ein fehlender Registertreffer allein ist kein abschließender Nachweis einer Straftat.</p>');
 return h;
}
function caseCard(q,staff=false){
 const services=ctx.services.find(x=>x.service===q.service),classes=q.data?.classes;
 const content=details([['Referenz',q.reference],['Dienst',services?.title||q.service],['Behörde',offices[q.office]?.name||q.office],['Antragsteller',q.applicant_name],['Datum',date(q.created_at)],['Sachverhalt',q.details],['Kennzeichen',q.data?.mark],['Ingame-ID',q.data?.identifier],['Beantragte Klassen',classes?.join(', ')],['Position',q.data?.position],['Steuerart',q.data?.tax_kind],['Steuerzeitraum',q.data?.period],['Berechnung',q.data?.estimate!==undefined?cash(q.data.estimate):undefined],['Steuerstatus',q.data?.rates_effective===false?'Entwurf':undefined],['Entscheidung',q.response]]);
 const thread=messages[q.id]?'<div class="notice">'+(messages[q.id].map(m=>'<p><strong>'+esc(m.sender)+'</strong> · '+esc(date(m.created_at))+'<br>'+esc(m.body)+'</p>').join('')||'<p>Keine Nachrichten vorhanden.</p>')+'</div>':'';
 let review=staff&&['submitted','in_review'].includes(q.status)?form('case_review',select('status','Entscheidung',[['in_review','In Prüfung'],['approved','Genehmigen'],['rejected','Ablehnen'],['completed','Abschließen']])+field('response','Begründung / geprüfter Nachweis','textarea','','required maxlength="5000"')+(q.service==='pilot_license'?'<label>Bestandene Klassen (bei Genehmigung auswählen)</label>'+classChecks(classes||[]):''),'Entscheidung speichern',{id:q.id}):'';
 return '<details class="card record" '+(messages[q.id]?'open':'')+'><summary>'+esc(q.title)+' '+badge(q.status)+'</summary>'+content+(q.data?.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.data.photo)?'<img class="doc-photo" src="'+esc(q.data.photo)+'" alt="RP-Passbild">':'')+review+'<hr>'+btn('Nachrichten laden','data-message="'+q.id+'"','ghost')+thread+form('case_message',field('body','Nachricht','textarea','','required maxlength="3000"'),'Nachricht senden',{id:q.id})+'</details>';
}
function post(){return section('Meine Vorgänge und digitales Postfach','Aktualisierungen und Bescheide erscheinen hier. Bestehende Immigration- und Employment-Vorgänge bleiben im Government Portal.')+(mine.cases.length?mine.cases.map(q=>caseCard(q)).join(''):empty('Keine Vorgänge.'))}
function staff(){return section('Aktenverwaltung','Berechtigung gilt nur für den ausgewählten RP-Charakter. Der Zugriff auf die Akte wird serverseitig geprüft.')+'<label>Akten durchsuchen<input id="case-search" placeholder="Betreff, Referenz oder Status"></label><div id="case-list">'+(staffCases.length?staffCases.map(q=>caseCard(q,true)).join(''):empty('Keine Akten vorhanden.'))+'</div>'}
function team(){return section('Team und Rollen','Leitung und Administration weisen Rollen gezielt einem genehmigten RP-Charakter zu. Dienstausweise und Arbeitsverträge werden im Government Portal erstellt.')+card('Rolle zuweisen',form('staff_assign',select('target_character','RP-Charakter',staffChars.map(c=>[c.id,c.name]))+select('role','Rolle',[['member','Mitarbeiter'],['supervisor','Supervisor'],...(ctx.admin&&!company?[['command','Leitung']]:[]),['revoke','Entziehen']])+field('position','Dienstgrad / Funktion','text','','maxlength="120"'),'Rolle speichern'))+card('Aktives Team',staffChars.filter(x=>x.roles.length).map(x=>'<p><strong>'+esc(x.name)+'</strong> · '+esc(x.roles.map(r=>r.position+' ('+r.role+')').join(', '))+'</p>').join('')||empty('Keine aktiven Rollen.'))}
const optionalCheck=(n,l,checked=false)=>'<label><input type="checkbox" name="'+esc(n)+'" '+(checked?'checked':'')+'>'+esc(l)+'</label>';
function orgRankForm(r={}){
 return form('org_save_rank',field('name','Rangbezeichnung','text',r.name||'','required maxlength="80"')+field('sort_order','Reihenfolge','number',r.sort_order??100,'required min="0" max="10000"')+field('slots','Planstellen','number',r.slots??1,'required min="1" max="100"')+optionalCheck('leadership','Führungsposition',r.leadership)+optionalCheck('published','Offene Führungsstelle im Government Portal veröffentlichen',r.published),'Rang speichern',{id:r.id||''})+(r.id?form('org_delete_rank','<p>Nur unbesetzte Ränge können gelöscht werden.</p>','Rang löschen',{id:r.id}):'');
}
function orgTeamForm(t={}){
 const opts=(n,l,rows,current)=>'<label>'+esc(l)+'<select name="'+n+'" required><option value="">Bitte auswählen</option>'+rows.map(([v,label])=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
 return form('org_save_team',(t.character_id?'':opts('character_id','RP-Charakter',orgData.candidates.map(c=>[c.id,c.name]),t.character_id))+opts('rank_id','Rang',orgData.ranks.map(r=>[r.id,r.name]),t.rank_id)+field('contact','RP-Kontakt','text',t.contact||'','maxlength="180"')+field('description','Aufgabenbereich','textarea',t.description||'','maxlength="500"')+optionalCheck('published','Name, Rang und RP-Kontakt öffentlich anzeigen',t.published),'Team-Eintrag speichern',t.character_id?{character_id:t.character_id}:{})+(t.character_id?form('org_delete_team','<p>Entfernt nur den Team-Eintrag, keine Portalrechte.</p>','Team-Eintrag entfernen',{character_id:t.character_id}):'');
}
function organizationRanks(){
 return section('Rangverwaltung','Die Geschäftsführung erstellt die Rangstruktur selbst. Ränge erteilen keine Portalrechte.')+card('Neuer Rang',orgRankForm())+(orgData?.ranks||[]).map(r=>card(r.name+' · '+(r.published?'Öffentlich':'Intern'),orgRankForm(r))).join('');
}
function organizationTeam(){
 return section('Teamverwaltung','Team-Einträge und RP-Kontakte sind standardmäßig intern. Planstellen werden anhand der aktiven Teamzuweisungen berechnet.')+card('Mitarbeiter hinzufügen',orgData?.ranks.length?orgTeamForm():empty('Erstelle zuerst einen Rang.'))+(orgData?.team||[]).map(t=>card(t.name,orgTeamForm(t))).join('');
}
function tariffs(){return section('Tarifverwaltung','Kostenpflichtige Tarife benötigen die FiveM-Integrationsbestätigung. Keine Abbuchung durch das Webportal.')+ctx.tariffs.map(t=>card(t.title,form('tariff_update',field('premium','Beitrag in RP-Dollar','number',t.premium,'required min="0" max="1000000000"')+field('duration_days','Gültigkeit in Tagen','number',t.duration_days,'required min="1" max="365"')+select('enabled','Tarif',[['true','Aktiv'],['false','Deaktivieren']]),'Tarif speichern',{code:t.code}))).join('')}
function taxSettings(){return section('IC-Steuerfreigabe',ctx.tax_ready?'Steuersätze sind freigegeben.':'Steuersätze sind derzeit Entwurf.')+card('Rechtsgrundlage dokumentieren',form('tax_settings',select('effective','Status',[['true','IC freigeben'],['false','Deaktivieren']])+field('approval_reference','Gesetz / IC-Beschluss / Referenz','text','','required maxlength="200"')+chk('consent','Ich bestätige die dokumentierte Entscheidung.'),'Status speichern'))}
function bank(){return section('Maze Bank','Kontostände, Überweisungen und Bargeld bleiben vollständig im Spiel. Die optionale Kontoanfrage erzeugt noch kein Bankkonto.')+card('Ingame-Kontoanfrage',mine.bank?details([['Antragsstatus',statusLabels[mine.bank.status]],['Game-Referenz',mine.bank.game_reference],['Anfrage',date(mine.bank.created_at)]]) : form('bank_request',chk('consent','Ich möchte die Eröffnung eines Kontos im FiveM-Server beantragen. Es wird kein echtes oder fiktives Guthaben gutgeschrieben.'),'Kontoanfrage vormerken'))}
function documentPairs(d){
 const typed=vehicleDocument(d);if(typed)return typed.groups.flatMap(([,pairs])=>pairs);
 if(d.source_kind==='sale'&&d.details.seller_name){const s=d.details;return [['Vertragsnummer',s.reference],['Verkäufer',s.seller_name],['Käufer',s.buyer_name],['Objekt',s.title],['Ingame-ID',s.identifier],['Kennzeichen',s.mark],['Kaufpreis',cash(s.price)],['Absprachen',s.terms],['Verkäufer unterschrieben',date(s.seller_signed_at)],['Käufer unterschrieben',s.buyer_signed_at?date(s.buyer_signed_at):'Ausstehend'],['Zahlungsnachweis',s.paid_ref],['Status',statusLabels[s.status]]]}
 const x=d.details,a=x.asset||x;
 return [['Dokumentnummer',d.reference],['Vorgangsnummer',x.reference||x.reference_case],['Inhaber',x.holder||ctx.character],['Objekt',a.vehicle||a.asset_title||a.title],['Ingame-ID',a.identifier],['Kennzeichen',a.mark],['Klassen',x.classes?.join(', ')],['Entscheidung',x.decision],['Ausstellender Mitarbeiter',x.officer],['Kaufvertrag',typeof x.contract==='string'?x.contract:undefined],['Tarif',x.title&&x.tariff?x.title:undefined],['Beitrag',x.premium!==undefined?cash(x.premium):undefined],['Gültig von',x.starts_at?date(x.starts_at):undefined],['Gültig bis',x.ends_at?date(x.ends_at):undefined],['Ingame-Zahlungsreferenz',x.payment_ref],['Steuerart',x.tax_kind],['Zeitraum',x.period],['Bemessung',x.basis!==undefined?cash(x.basis):undefined],['Steuerbetrag',x.amount!==undefined?cash(x.amount):undefined],['Zahlungsstatus',x.payment_state],['Erstellt',date(d.issued_at)],['Hinweis','RP-Dokument · Status immer live im Portal prüfen']];
}
function docHTML(d){if(vehicleDocumentType(d))return vehiclePreview(d,false);const b=offices[d.office]||brand;const photo=d.details.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.details.photo)?'<img class="doc-photo" src="'+esc(d.details.photo)+'" alt="RP-Passbild">':'';return '<div class="doc-preview"><div class="doc-head"><img class="logo" src="'+brandAsset(d.office in offices?d.office:office,'logo')+'" alt=""><div><small>STATE OF SAN ANDREAS · PACIFIC SIGHTS ROLEPLAY</small><h3>'+esc(b.name)+'</h3><h2>'+esc(d.title)+'</h2></div></div>'+photo+details(documentPairs(d))+(d.details.classes?'<div class="notice"><strong>Rückseite · Lizenzeinträge</strong>'+details([['Berechtigte Klassen',d.details.classes.join(', ')],['Geltung','Nur im FiveM Roleplay; Status im Portal prüfen']])+'</div>':'')+'<p><small>Fiktives Ingame-Dokument. © Pacific Sights Roleplay</small></p></div>'}
function vehiclePreview(d,withActions=true){
 const spec=vehicleDocument(d);
 if(!spec)return '';
 return '<div class="vehicle-paper"><p class="muted">Ausstellungsstand · Gültigkeit im Portal prüfen</p><img data-vehicle-document="'+esc(d.id)+'" alt="'+esc(spec.header)+'" hidden><p data-vehicle-fallback="'+esc(d.id)+'" role="status">Dokumentbild wird erstellt …</p><details class="vehicle-text"><summary>Dokumentdaten als Text</summary>'+details(spec.groups.flatMap(([,pairs])=>pairs))+'</details>'+(withActions?'<div class="actions">'+btn('Als Bild speichern','data-export="'+esc(d.id)+'"','ghost')+btn('Drucken / PDF','data-print="'+esc(d.id)+'"','ghost')+'</div>':'')+'</div>';
}
async function showVehicleImages(){
 for(const img of root.querySelectorAll('[data-vehicle-document]')){
  const d=(mine?.documents||[]).find(x=>x.id===img.dataset.vehicleDocument),fallback=img.nextElementSibling;
  if(!d)continue;
  try{const cv=await vehicleDocumentCanvas(d);if(img.isConnected&&cv){img.src=cv.toDataURL('image/png');img.hidden=false;fallback.hidden=true}}
  catch{if(img.isConnected)fallback.textContent='Dokumentbild konnte nicht erstellt werden. Erneut aktualisieren.'}
 }
}
function vehicleDocumentsFor(type){return (mine?.documents||[]).filter(d=>vehicleDocumentType(d)===type).map(d=>card(d.title+' · '+d.reference,vehiclePreview(d))).join('')}
async function downloadVehicle(d){
 const cv=await vehicleDocumentCanvas(d);if(!cv)throw Error('Dokument nicht verfügbar.');
 const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download=d.reference.replace(/[^a-zA-Z0-9_-]/g,'_')+'.png';a.click();
}

function documents(){return section('Meine Dokumente','Kaufverträge, Versicherungspolicen, Zulassungen, Pilotenlizenzen und Bescheide. Ausweise und Arbeitsverträge bleiben ebenfalls im Government Portal.')+card('Weitere Dokumente',link('Personalausweise & Dienstausweise',gov+'#my-documents')+' '+link('Arbeitsverträge',gov+'#employment-contracts'))+(mine.documents.length?mine.documents.map(d=>'<details class="card record"><summary>'+esc(d.title)+' · '+esc(date(d.issued_at))+'</summary>'+docHTML(d)+'<div class="actions">'+btn('Drucken / PDF','data-print="'+d.id+'"','ghost')+btn('Als Bild speichern','data-export="'+d.id+'"','ghost')+'</div></details>').join(''):empty('Keine zusätzlichen Dokumente.'))}
let rentalData=null,rentalRequest=0;
async function rentalApi(action,p={}){
 const chosen=character,access=await token();
 if(chosen!==character)throw Error('Charakter wurde gewechselt.');
 return orgRPC('psrp_vehicle_rental',{p_action:action,p:{...p,office,character_id:chosen}},access);
}
function rentals(){
 const data=rentalData;
 let out=section('Fahrzeugvermietung','Mietanfrage stellen, Vertrag prüfen und persönlich unterzeichnen. Besitz bleibt beim Vermieter. Zahlung und Übergabe erfolgen im RP.');
 if(!data)return out+empty('Mietregister wird geladen oder ist nicht erreichbar.');
 const labels={requested:'Anfrage offen',offered:'Unterschrift ausstehend',signed:'Beidseitig unterzeichnet',declined:'Zurückgezogen'};
 out+=card('Mietfahrzeug anfragen',form('rental_request',field('starts_at','Mietbeginn','datetime-local')+field('ends_at','Mietende','datetime-local')+field('request_note','Fahrzeugwunsch und Abholort','textarea','','required maxlength="1000"'),'Mietanfrage an LSAC übermitteln'));
 if(office==='lsac'&&data.staff){
  const av=assets('vehicle').filter(a=>mine.registrations.some(r=>r.asset_id===a.id&&r.valid)&&mine.policies.some(p=>p.asset_id===a.id&&p.valid));
  out+=section('Offene Kundenanfragen','Nur eigene, zugelassene und bis zum Mietende versicherte Fahrzeuge kannst du anbieten.')+(data.requests.length?data.requests.map(r=>card(r.reference+' · '+r.renter_name,details([['Beginn',date(r.starts_at)],['Ende',date(r.ends_at)],['Wunsch',r.request_note]])+(av.length?form('rental_offer',select('asset_id','Eigenes Mietfahrzeug',av.map(a=>[a.id,a.title+' · '+a.mark]))+field('price','Gesamtmietpreis in RP-Dollar','number','','required min="0" max="1000000000" step="1"')+field('deposit','Kaution in RP-Dollar','number','','required min="0" max="1000000000" step="1"')+field('terms','Mietbedingungen, Abholung, Rückgabe und Schäden','textarea','','required minlength="3" maxlength="3000"')+signature(),'Mietangebot unterzeichnen',{id:r.id}):empty('Kein eigenes zugelassenes und versichertes Mietfahrzeug vorhanden.')))).join(''):empty('Keine offenen Mietanfragen.'));
 }
 out+=section('Meine Mietvorgänge');
 return out+(data.rentals.length?data.rentals.map(r=>{
  let actions='';
  if(r.status==='offered'&&r.renter_character===character){actions+=office==='government'?form('rental_sign',signature(),'Mietvertrag verbindlich unterschreiben',{id:r.id}):link('Im Government Portal unterzeichnen',gov+'ecosystem/?office=government&tab=rentals','primary')}
  if(['offered','requested'].includes(r.status))actions+=form('rental_decline','<p>Die Anfrage bzw. das Angebot wird zurückgezogen.</p>','Ablehnen / Zurückziehen',{id:r.id});
  const doc=(mine.documents||[]).find(d=>d.source_kind==='rental'&&d.source_id===r.id&&vehicleDocumentType(d));
  if(doc)actions+=vehiclePreview(doc);
  return card(r.reference+' · '+(r.vehicle||'Mietanfrage'),badge(labels[r.status]||r.status)+details([['Mieter',r.renter_name],['Vermieter',r.lessor_name],['Kennzeichen',r.mark],['Ingame-ID',r.identifier],['Beginn',date(r.starts_at)],['Ende',date(r.ends_at)],['Fahrzeugwunsch',r.request_note],['Mietpreis',r.price==null?undefined:cash(r.price)],['Kaution',r.deposit==null?undefined:cash(r.deposit)],['Mietbedingungen',r.terms],['Vermieter unterschrieben',r.lessor_signed_at?date(r.lessor_signed_at):undefined],['Mieter unterschrieben',r.renter_signed_at?date(r.renter_signed_at):undefined]])+actions);
 }).join(''):empty('Noch keine Mietvorgänge.'));
}

function content(){switch(tab){case 'rentals':return rentals();case 'services':return services();case 'sales':return sales();case 'insurance':return insurance();case 'registration':return registration();case 'aviation':return aviation();case 'assets':return assetsPage();case 'lookup':return lookupPage();case 'post':return post();case 'staff':return staff();case 'team':return team();case 'company-ranks':return organizationRanks();case 'company-team':return organizationTeam();case 'tariffs':return tariffs();case 'tax-settings':return taxSettings();case 'bank':return bank();case 'documents':return documents();default:return overview()}}
function render(){
 const signed=!!session;
 const nav=navItems();
 root.innerHTML='<div class="top"><div class="wrap"><span>PACIFIC SIGHTS ROLEPLAY · FIVEM</span><a href="'+gov+'">Government Portal</a></div></div><header class="head"><div class="wrap"><a class="brand" href="/"><img src="'+brandAsset(office,'logo')+'" alt=""><span><strong>'+esc(brand.name)+'</strong><small>OFFICIAL ROLEPLAY SERVICES</small></span></a><div class="actions">'+btn('Hell / Dunkel','data-theme="toggle"','ghost')+(signed?btn('Abmelden','data-logout="true"','ghost'):link('Government-Konto',gov+'#login','ghost'))+'</div></div></header><main id="main" class="wrap"><section class="hero"><div><p class="eyebrow">'+esc(brand.short)+' · Digital Services</p><h1>'+esc(brand.name)+'</h1><p>'+esc(brand.description)+'</p></div><img src="'+brandAsset(office,'banner')+'" alt=""></section>'+
 (error?'<div class="notice error" role="alert">'+esc(error)+'</div>':'')+
 (!signed?'<div class="card login"><h2>Mit Pacific Sights anmelden</h2><p>Nutze dein bestehendes Konto. Keine neue Registrierung erforderlich.</p>'+form('login',field('email','E-Mail','email','','required autocomplete="username"')+field('password','Passwort','password','','required autocomplete="current-password"'),'Anmelden')+'</div>'+overview():
 '<div class="bar"><label>Aktiver RP-Charakter <select id="character"><option value="">Bitte auswählen</option>'+chars.map(c=>'<option value="'+c.id+'" '+(c.id===character?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label><div class="actions">'+(ctx?badge(ctx.admin?'Administrator (Account)':ctx.staff?'Mitarbeiter (Charakter)':'Bürger'):'')+btn('Aktualisieren','data-refresh="yes"','ghost')+'</div></div>'+
 (!ctx?'<div class="card"><h2>'+esc(loading?'Daten werden geladen …':'RP-Charakter auswählen')+'</h2><p>Ein genehmigtes Immigration-Profil ist erforderlich.</p>'+link('Immigration',gov+'#immigration')+'</div>':'<div class="shell"><aside class="sidebar"><div class="eyebrow">Mein Portal</div>'+nav.map(([k,t])=>btn(t,'data-tab="'+k+'"',k===tab?'active':'')).join('')+'<a href="'+gov+'#portal">Government-Konto</a></aside><div id="workspace">'+content()+'</div></div>'))+
 (company?publicCompany():'')+'</main><footer class="footer"><div class="wrap"><strong>'+esc(brand.name)+'</strong><p>© 2026 Pacific Sights Roleplay · Ausschließlich fiktive FiveM-RP-Daten. Keine echte Behörde, Bank oder Versicherung.</p></div></footer><div class="print-target" id="print-target"></div>';
 if(ctx&&mine)void showVehicleImages();
}
async function loadTab(t){
 tab=t;error='';lookup=t==='lookup'?lookup:null;
 if(ctx&&t==='rentals'){const g=++rentalRequest,c=character,e=epoch;rentalData=null;render();try{const next=await rentalApi('list');if(g!==rentalRequest||e!==epoch||c!==character||tab!=='rentals')return;rentalData=next}catch(ex){if(g===rentalRequest&&e===epoch&&c===character&&tab==='rentals')error=ex.message;else return}render();return}
 if(ctx&&t==='services'&&ctx.services.some(s=>s.staff_only))internalSubjects=await api('internal_subjects');
 if(ctx&&t==='staff')staffCases=await api('staff_cases');
 if(ctx&&t==='team')staffChars=await api('staff_characters');
 if(ctx&&['company-ranks','company-team'].includes(t))orgData=await organization('list');
 if(ctx&&t==='sales'&&ctx.staff&&['lsac','dynasty8'].includes(office))requests=await api('sale_requests');
 render();
}
async function refreshState(reset=false){
 const e=++epoch;loading=true;error='';if(reset){rentalRequest++;rentalData=null;ctx=null;mine=null;render()}
 try{
  const next=await api('characters');if(e!==epoch)return;chars=next;
  if(!chars.some(c=>c.id===character)){character=chars.length===1?chars[0].id:''}
  if(!character){ctx=null;mine=null;return}
  const [c,m]=await Promise.all([api('context'),api('mine')]);if(e!==epoch)return;ctx=c;mine=m;
  if(!navItems().some(x=>x[0]===tab))tab='sales';await loadTab(tab);
 }catch(ex){error=ex.message;ctx=null;mine=null}finally{if(e===epoch){loading=false;render()}}
}
async function convertPhoto(file){if(!file?.size)return null;if(file.size>10*1024*1024)throw Error('RP-Passbild ist zu groß');const image=await createImageBitmap(file);const cv=document.createElement('canvas');cv.width=320;cv.height=400;const c=cv.getContext('2d');c.fillStyle='#e6e9ec';c.fillRect(0,0,320,400);const k=Math.min(320/image.width,400/image.height),w=image.width*k,h=image.height*k;c.drawImage(image,(320-w)/2,(400-h)/2,w,h);image.close();return cv.toDataURL('image/jpeg',.78)}
async function doSubmit(f){
 const action=f.dataset.action;const data={};const fd=new FormData(f);
 for(const [k,v] of fd){if(k==='classes')continue;if(v instanceof File){if(k==='photo')data.photo=await convertPhoto(v)}else data[k]=v}
 if(f.querySelector('[name=classes]'))data.classes=fd.getAll('classes');
 for(const n of ['consent','confirmed','leadership','published'])if(f.querySelector('[name='+n+']'))data[n]=fd.has(n);
 if(action==='login'){saveSession(await auth('token?grant_type=password',{email:data.email,password:data.password}));await refreshState(true);return}
 if(action.startsWith('rental_')){const c=character;if(action==='rental_request'){for(const k of ['starts_at','ends_at'])data[k]=new Date(data[k]).toISOString()}await rentalApi(action.slice(7),data);if(c!==character)return;toast(action==='rental_sign'?'Mietvertrag unterschrieben. Bilddokument erstellt.':'Mietvorgang gespeichert.');await refreshState();return}
 if(action.startsWith('org_')){await organization(action.slice(4),data);orgData=await organization('list');toast('Änderung gespeichert.');await loadPublicCompany();render();return}
 const v=await api(action,data);
 if(action==='plate_lookup'){lookup=v;render();return}
 if(action==='case_message'){messages[data.id]=await api('case_messages',{id:data.id})}
 if(action==='registration_status'){lookup=null}
 toast(action==='sale_offer'?'Kaufvertrag im Government Portal des Käufers zugestellt.':'Vorgang gespeichert.');await refreshState();
}
async function showPrint(d){const target=document.getElementById('print-target');if(vehicleDocumentType(d)){const c=character,cv=await vehicleDocumentCanvas(d);if(c!==character||!target.isConnected)return;target.replaceChildren();const img=document.createElement('img');img.className='vehicle-print';img.alt=d.title;img.src=cv.toDataURL('image/png');target.append(img);await img.decode();if(c!==character||!target.isConnected)return;window.print()}else{target.innerHTML=docHTML(d);window.print()}}
function saleDoc(id){const s=mine.sales.find(s=>s.id===id);return s?{title:'Kaufvertrag',office:s.office,source_kind:'sale',reference:s.reference,details:s,issued_at:s.created_at}:null}
async function downloadDoc(d){if(vehicleDocumentType(d))return downloadVehicle(d);
 const b=offices[d.office]||brand,pairs=documentPairs(d),canvas=document.createElement('canvas');canvas.width=1240;
 // Layout all wrapped fields before drawing to avoid clipping long contract clauses.
 const probe=canvas.getContext('2d');probe.font='25px Arial';const lines=[];
 for(const [k,v] of pairs){if(v===undefined||v===null||v==='')continue;let str='';const words=String(v).split(/\s+/);const wrapped=[];for(const w of words){if(probe.measureText(str+' '+w).width>1100&&str){wrapped.push(str);str=w}else str+= (str?' ':'')+w}if(str)wrapped.push(str);lines.push([k,wrapped])}
 canvas.height=Math.max(1000,(d.details.photo?430:260)+lines.reduce((n,[,w])=>n+45+32*w.length,0));const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle=b.color;c.fillRect(0,0,1240,174);c.fillStyle=b.accent;c.fillRect(0,168,1240,6);c.fillStyle='#fff';c.font='bold 29px Arial';c.fillText(b.name,154,62,1040);c.font='22px Arial';c.fillText('PACIFIC SIGHTS ROLEPLAY · FIVEM',154,100);c.font='bold 31px Arial';c.fillText(d.title,154,143);
 try{const img=new Image();img.src=brandAsset(d.office in offices?d.office:office,'logo');await img.decode();c.drawImage(img,25,24,112,112)}catch{}
 let y=d.details.photo?385:221;c.fillStyle='#152c44';for(const [k,w] of lines){c.font='bold 22px Arial';c.fillText(k,65,y);y+=31;c.font='25px Arial';for(const line of w){c.fillText(line,65,y,1110);y+=32}y+=14}
 if(d.details.photo){try{const im=new Image();im.src=d.details.photo;await im.decode();c.drawImage(im,1020,188,120,150)}catch{}}
 c.fillStyle=b.color;c.fillRect(0,canvas.height-48,1240,48);c.fillStyle='#fff';c.font='20px Arial';c.fillText('© 2026 Pacific Sights Roleplay · Fiktives RP-Dokument',40,canvas.height-18);
 canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download=(d.reference||d.title).replace(/[^a-zA-Z0-9_-]/g,'_')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)},'image/png');
}
root.addEventListener('submit',async e=>{const f=e.target.closest('form[data-action]');if(!f)return;e.preventDefault();const b=f.querySelector('button[type=submit]');b.disabled=true;try{await doSubmit(f)}catch(ex){toast(ex.message,true)}finally{b.disabled=false}});
root.addEventListener('change',e=>{if(e.target.id==='character'){character=e.target.value;try{sessionStorage.setItem(characterKey,character)}catch{};messages={};lookup=null;internalSubjects=[];refreshState(true)}});
root.addEventListener('input',e=>{if(e.target.id==='case-search'){const s=e.target.value.toLowerCase();root.querySelectorAll('#case-list .record').forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(s))}});
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.type==='submit')return;
 try{
  if(b.dataset.theme){const v=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=v;try{localStorage.setItem('psrp-eco-theme',v)}catch{}}
  else if(b.dataset.logout){saveSession(null);rentalRequest++;rentalData=null;ctx=null;mine=null;chars=[];character='';tab='sales';render()}
  else if(b.dataset.refresh)await refreshState();
  else if(b.dataset.tab)await loadTab(b.dataset.tab);
  else if(b.dataset.message){messages[b.dataset.message]=await api('case_messages',{id:b.dataset.message});render()}
  else if(b.dataset.print){const d=mine.documents.find(x=>x.id===b.dataset.print);if(d)await showPrint(d)}
  else if(b.dataset.saleDoc){const d=saleDoc(b.dataset.saleDoc);if(d)await showPrint(d)}
  else if(b.dataset.export){const d=mine.documents.find(x=>x.id===b.dataset.export);if(d)await downloadDoc(d)}
 }catch(ex){toast(ex.message,true)}
});
render();if(session)refreshState(true);loadPublicCompany();

