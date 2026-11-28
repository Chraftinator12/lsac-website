export const offices={
 government:{name:'Government of San Andreas',short:'GOV',domain:'government',kind:'government',description:'Deine Dokumente, Eigentümerregister, Verträge und Vorgänge an einem Ort.',color:'#142d43',accent:'#d3b46d',symbol:'government'},
 insurance:{name:'San Andreas Car Insurance',short:'SACI',domain:'insurance',kind:'selfservice',description:'Fahrzeugversicherung selbst abschließen, Versicherungsschutz prüfen und Policen verwalten.',color:'#163b51',accent:'#64cfbd',symbol:'shield'},
 sadmv:{name:'San Andreas Department of Motor Vehicles',short:'SADMV',domain:'sadmv',kind:'authority',description:'Fahrzeuge nachweisen, Versicherung prüfen und Zulassungen beantragen.',color:'#173f58',accent:'#e9b45c',symbol:'road'},
 saaa:{name:'San Andreas Aviation Administration',short:'SAAA',domain:'saaa',kind:'authority',description:'Pilotenlizenzen, Luftfahrzeugregistrierung und Luftfahrtaufsicht.',color:'#152f55',accent:'#8cd7f1',symbol:'plane'},
 sadt:{name:'San Andreas Department of Treasury',short:'SADT',domain:'sadt',kind:'authority',description:'Steuererklärungen, Bescheide, Überprüfungen und staatliche Finanzverwaltung.',color:'#214239',accent:'#d9bb76',symbol:'treasury'},
 sadc:{name:'San Andreas Department of Commerce',short:'SADC',domain:'sadc',kind:'authority',description:'Unternehmensaufsicht, Gewerbeanfragen und wirtschaftliche Bescheinigungen.',color:'#3c4165',accent:'#c3cbfc',symbol:'building'},
 sadol:{name:'San Andreas Department of Labor',short:'SADOL',domain:'sadol',kind:'authority',description:'Arbeitsrecht, Arbeitsstreitigkeiten, Arbeitsschutz und Arbeitsverträge.',color:'#473a56',accent:'#e0b4d9',symbol:'briefcase'},
 sams:{name:'San Andreas Medical Service',short:'SAMS',domain:'sams',kind:'authority',description:'Medizinische Termine und geschützte RP-Behandlungsakten.',color:'#24565b',accent:'#a8e5dc',symbol:'medical'},
 safd:{name:'San Andreas Fire Department',short:'SAFD',domain:'safd',kind:'authority',description:'Brandschutzprüfungen, Einsätze und Berichte.',color:'#642c36',accent:'#f6b55e',symbol:'fire'},
 salr:{name:'San Andreas Land Registry',short:'SALR',domain:'salr',kind:'authority',description:'Eigentumsnachweise, Grundbuchauszüge und registrierte Immobilien.',color:'#254a3b',accent:'#b9d69a',symbol:'house'},
 sadot:{name:'San Andreas Department of Transportation',short:'SADOT',domain:'sadot',kind:'authority',description:'Straßeninfrastruktur, Verkehrsmeldungen und Sondergenehmigungen.',color:'#2b4052',accent:'#f4c65d',symbol:'road'},
 lsac:{name:'Los Santos Auto Center',short:'LSAC',domain:'lsac',kind:'company',description:'Kaufverträge, Fahrzeugübergaben, Werkstatt, Reparatur, Tuning und Wartung.',color:'#272f3a',accent:'#f26f71',symbol:'car'},
 dynasty8:{name:'Dynasty 8 Real Estate Agency',short:'D8',domain:'dynasty8',kind:'company',description:'Immobilienkaufverträge, Eigentumsnachweise und Mietanfragen.',color:'#224e36',accent:'#e1c179',symbol:'house'},
 downtowncab:{name:'Downtown Cab Co.',short:'DCC',domain:'downtowncab',kind:'company',description:'Beförderungsanfragen, Disposition und Teamverwaltung.',color:'#302c24',accent:'#ffd14d',symbol:'cab'},
 gruppesechs:{name:'Gruppe Sechs',short:'G6',domain:'gruppesechs',kind:'company',description:'Werttransporte, Auftragsakten und Personalverwaltung.',color:'#213a38',accent:'#a7cdb8',symbol:'lock'},
 weazelnews:{name:'Weazel News',short:'WN',domain:'weazelnews',kind:'company',description:'Presseanfragen, Redaktionsakten und Journalistenteam.',color:'#3d2b3a',accent:'#ff897b',symbol:'news'},
 sasp:{name:'San Andreas State Police',short:'SASP',domain:'sasp',kind:'police',description:'Berechtigte Registerprüfung und dokumentierte Stilllegung.',color:'#173653',accent:'#e0be78',symbol:'shield'},
 lspd:{name:'Los Santos Police Department',short:'LSPD',domain:'lspd',kind:'police',description:'Berechtigte Registerprüfung.',color:'#173653',accent:'#e0be78',symbol:'shield'},
 bcso:{name:"Blaine County Sheriff's Office",short:'BCSO',domain:'bcso',kind:'police',description:'Berechtigte Registerprüfung.',color:'#3d4932',accent:'#d7bf83',symbol:'shield'},
 usms:{name:'United States Marshals Service',short:'USMS',domain:'usms',kind:'police',description:'Berechtigte Registerprüfung.',color:'#253851',accent:'#c6a367',symbol:'shield'}
};
export const newOffices=['insurance','saaa','sadt','sadc','sadol','sams','safd','salr','sadot','downtowncab','gruppesechs','weazelnews'];
export const pilotClasses=['PPL-A','PPL-H','CPL-A','CPL-H','IR','ATPL'];
export const statusLabels={submitted:'Eingereicht',in_review:'In Prüfung',approved:'Genehmigt',rejected:'Abgelehnt',completed:'Abgeschlossen',offered:'Unterschrift ausstehend',signed:'Beidseitig unterschrieben, Ingame-Zahlung offen',declined:'Abgelehnt',pending_payment:'Ingame-Zahlung ausstehend',active:'Aktiv',expired:'Abgelaufen',cancelled:'Gekündigt',suspended:'Vorübergehend stillgelegt',revoked:'Widerrufen',not_registered:'Nicht zugelassen',pending:'Ausstehend',linked:'Ingame bestätigt'};
export const kindLabels={vehicle:'Fahrzeug',property:'Immobilie',aircraft:'Luftfahrzeug'};
export function officeFrom(){return "lsac"}
export const centralLink=(id='government')=>id==='government'?'https://government.pacificsights.net/':'https://'+(offices[id]?.domain||'government')+'.pacificsights.net/';

export const brandAsset=(_,kind)=>kind==='banner'?'/assets/banner.webp':'/assets/logo.webp';
