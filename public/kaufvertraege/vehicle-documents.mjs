// Documents are rendered only from issued, server-returned records. No synthetic credentials.
export function vehicleDocumentType(d){
 const x=d?.details||{};
 if(d?.source_kind==='rental'&&x.status==='signed'&&x.lessor_signed_at&&x.renter_signed_at)return 'rental';
 if(d?.source_kind==='policy'&&x.starts_at&&x.ends_at)return 'insurance';
 if(d?.source_kind==='registration'&&x.kind==='vehicle')return 'registration';
 if(d?.title==='Eigentumsnachweis'&&((d.source_kind==='case'&&x.kind==='vehicle'&&x.identifier)||(d.source_kind==='sale'&&x.asset?.kind==='vehicle'&&x.asset.identifier)))return 'title';
 return null;
}
const date=v=>v?new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'}).format(new Date(v)):'';
const cash=v=>v==null?'':Number(v).toLocaleString('de-DE')+' RP-$';
export function vehicleDocument(d){
 const type=vehicleDocumentType(d),raw=d?.details||{},x=type==='title'&&d.source_kind==='sale'?{...raw.asset,contract:raw.contract}:raw;
 if(!type)return null;
 const common=[['Dokumentnummer',d.reference],['Ausgestellt',date(d.issued_at)]];
 const vehicle=[['Fahrzeug / Modell',x.vehicle||x.asset_title||x.title],['Kennzeichen',x.mark],['Ingame-Fahrzeug-ID',x.identifier]];
 let header,eyebrow,issuer,color,accent,groups;
 if(type==='insurance'){
  header='Proof of Motor Insurance';eyebrow='VERSICHERUNGSNACHWEIS';issuer='San Andreas Car Insurance';color='#163b51';accent='#58bda8';
  groups=[['POLICE', [['Policenummer',x.reference],['Versicherungsnehmer',x.holder],['Tarif',x.title],['Beitrag',cash(x.premium)],['Gültigkeit von',date(x.starts_at)],['Gültigkeit bis',date(x.ends_at)],['Zahlungsreferenz',x.payment_ref]]],['FAHRZEUG',vehicle],['AUSSTELLUNG',common]];
 }else if(type==='registration'){
  header='Vehicle Registration Certificate';eyebrow='FAHRZEUGZULASSUNG';issuer='San Andreas Department of Motor Vehicles';color='#173f58';accent='#e9b45c';
  groups=[['REGISTER', [['Zulassungsnummer',x.reference],['Halter',x.holder],['Zulassungsdatum',date(x.issued_at)]]],['FAHRZEUG',vehicle],['AUSSTELLUNG',common]];
 }else if(type==='title'){
  header='Certificate of Vehicle Ownership';eyebrow='EIGENTUMSNACHWEIS';issuer='San Andreas Department of Motor Vehicles';color='#173f58';accent='#e9b45c';
  groups=[['REGISTER', [['Register-Referenz',x.reference],['Dokumentinhaber',x.holder],['Charakter-ID des Dokumentinhabers',d.character_id],['Nachweis',x.proof],['Vorgang',x.reference_case],['Kaufvertrag',x.contract]]],['FAHRZEUG',vehicle],['AUSSTELLUNG',common]];
 }else{
  header='Motor Vehicle Rental Agreement';eyebrow='FAHRZEUGMIETVERTRAG';issuer='Los Santos Auto Center';color='#272f3a';accent='#f26f71';
  groups=[['VERTRAGSPARTEIEN',[['Mietvertragsnummer',x.reference],['Vermieter',x.lessor_name],['Mieter',x.renter_name]]],['MIETFAHRZEUG',vehicle],
   ['MIETZEITRAUM UND KOSTEN',[['Mietbeginn',date(x.starts_at)],['Mietende',date(x.ends_at)],['Gesamtmietpreis',cash(x.price)],['Kaution',cash(x.deposit)]]],
   ['VEREINBARUNGEN',[['Vertragsbedingungen',x.terms],['Zahlung und Übergabe','Erfolgen ausschließlich im RP. Dieses Dokument bestätigt keine Zahlung oder Fahrzeugübergabe.']]],
   ['DIGITALE RP-UNTERSCHRIFTEN',[['Vermieter · '+x.lessor_name,date(x.lessor_signed_at)],['Mieter · '+x.renter_name,date(x.renter_signed_at)]]],['AUSSTELLUNG',common]];
 }
 return {type,header,eyebrow,issuer,color,accent,groups:groups.map(([label,fields])=>[label,fields.filter(([,v])=>v!==null&&v!==undefined&&v!=='')])};
}
function wrap(ctx,value,width){
 const lines=[];let current='';
 for(const word of String(value).split(/\s+/)){
  if(ctx.measureText((current?current+' ':'')+word).width<=width){current+=(current?' ':'')+word;continue}
  if(current){lines.push(current);current=''}
  for(const char of word){if(current&&ctx.measureText(current+char).width>width){lines.push(current);current=''}current+=char}
 }
 if(current)lines.push(current);return lines;
}
export async function vehicleDocumentCanvas(d){
 const doc=vehicleDocument(d);if(!doc)return null;
 const cv=document.createElement('canvas'),probe=cv.getContext('2d');const width=1240;cv.width=width;
 probe.font='27px Arial';const groups=doc.groups.map(([label,pairs])=>[label,pairs.map(([k,v])=>[k,wrap(probe,v,1100)])]);
 const height=295+groups.reduce((n,[,fields])=>n+76+fields.reduce((m,[,l])=>m+46+l.length*35,0),0)+125;
 cv.height=Math.max(900,height);const c=cv.getContext('2d');
 c.fillStyle='#f9fbfc';c.fillRect(0,0,width,cv.height);c.fillStyle=doc.color;c.fillRect(0,0,width,222);c.fillStyle=doc.accent;c.fillRect(0,222,width,8);
 c.fillStyle='#fff';c.font='bold 30px Arial';c.fillText(doc.issuer,64,62,1100);c.font='19px Arial';c.fillText('STATE OF SAN ANDREAS  /  PACIFIC SIGHTS ROLEPLAY',64,101);
 c.font='bold 46px Arial';c.fillText(doc.header,64,165,1110);c.font='bold 21px Arial';c.fillText(doc.eyebrow,64,200);
 let y=280;
 for(const [label,pairs] of groups){
  c.fillStyle=doc.color;c.fillRect(56,y-28,1128,42);c.fillStyle='#fff';c.font='bold 20px Arial';c.fillText(label,72,y);y+=49;
  for(const [k,l] of pairs){c.fillStyle='#4a6070';c.font='bold 20px Arial';c.fillText(k,72,y);y+=32;c.fillStyle='#132838';c.font='27px Arial';for(const line of l){c.fillText(line,72,y,1100);y+=35}y+=14}
  y+=27;
 }
 c.strokeStyle=doc.accent;c.lineWidth=3;c.strokeRect(56,cv.height-120,1128,66);
 c.fillStyle=doc.color;c.font='bold 21px Arial';c.fillText('FIKTIVES RP-DOKUMENT  ·  Keine amtliche Urkunde außerhalb von PSRP',72,cv.height-91,1090);
 c.font='19px Arial';c.fillText('Ausstellungsstand. Aktuellen Status und Widerrufe immer im Portal prüfen.',72,cv.height-65,1090);
 return cv;
}
