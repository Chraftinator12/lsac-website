const statuses = {open:'Offen', in_progress:'In Bearbeitung', closed:'Abgeschlossen'};
const results = {pending:'Ausstehend', passed:'Bestanden', defects:'Mängel festgestellt', failed:'Nicht bestanden'};

export function departmentWorkspace({db, esc, message}) {
  const rpc = (character, action, data={}) => db('rpc/psrp_lsac_departments',{
    method:'POST', body:{p_action:action,p_character:character,p_data:data}
  });
  const options = (values, selected) => Object.entries(values).map(([key,title]) =>
    '<option value="'+key+'"'+(key===selected?' selected':'')+'>'+title+'</option>').join('');
  const input = (name,label,value,attributes) => '<label>'+label+'<input name="'+name+'" value="'+esc(value??'')+'" '+attributes+' required></label>';
  const typeNames = {general:'Allgemeine Akten',inspection:'Inspektionsakten'};
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',dateStyle:'short'}).format(new Date());

  function recordForm(type,row={}) {
    const inspection = type==='inspection' ? '<div class="form-grid">'+
      input('vehicle','Fahrzeug',row.vehicle,'maxlength="120"')+
      input('plate','Kennzeichen',row.plate,'maxlength="20"')+
      input('mileage','Kilometerstand',row.mileage,'type="number" min="0" max="9999999" step="1"')+
      input('inspection_date','Inspektionsdatum',row.inspection_date||today(),'type="date"')+
      '<label>Prüfergebnis<select name="result">'+options(results,row.result||'pending')+'</select></label></div>' : '';
    return '<form class="file-form" data-record="'+esc(row.id||'')+'" data-version="'+esc(row.version||'')+'">'+
      '<div class="form-grid">'+input('title','Aktentitel',row.title,'minlength="3" maxlength="180"')+
      '<label>Status<select name="status">'+options(statuses,row.status||'open')+'</select></label></div>'+inspection+
      '<label>'+(type==='inspection'?'Befund und festgestellte Mängel':'Aktenvermerk')+
      '<textarea name="findings" rows="5" maxlength="15000" required>'+esc(row.findings||'')+'</textarea></label>'+
      '<button class="button secondary">'+(row.id?'Änderungen speichern':type==='inspection'?'Inspektionsakte erstellen':'Akte erstellen')+'</button></form>';
  }

  function management(el, character, onCreate, current) {
    el.innerHTML='<div class="panel"><h3>Abteilungen verwalten</h3><form id="department-create">'+
      '<div class="form-grid">'+input('name','Name der Abteilung','', 'minlength="2" maxlength="80" placeholder="Werkstatt"')+
      '<label>Aktenart<select name="record_type">'+options(typeNames,'general')+'</select></label></div>'+
      '<button class="button">Abteilung erstellen</button></form></div>';
    el.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      const button = event.submitter;
      button.disabled = true;
      try {
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const result = await rpc(character,'create_department',data);
        if (current()) await onCreate(result.id);
      } catch (error) {
        if (current()) message('account-msg',error.message,true);
      } finally { button.disabled = false; }
    };
  }

  async function records(el, department, character, current) {
    el.innerHTML='<div class="panel">Akten werden geladen …</div>';
    const rows = await rpc(character,'records',{department_id:department.id});
    if (!current()) return;
    el.innerHTML='<div class="panel"><h3>'+esc(department.name)+'</h3><details><summary>'+
      (department.record_type==='inspection'?'Neue Inspektionsakte':'Neue Akte')+'</summary>'+
      recordForm(department.record_type)+'</details></div><div class="panel"><h3>'+typeNames[department.record_type]+'</h3>'+
      '<div class="workspace-records">'+(rows.map(row =>
        '<details><summary>LSAC-'+esc(row.reference)+' · '+esc(row.title)+' · '+esc(statuses[row.status])+
        (row.plate?' · '+esc(row.plate):'')+'</summary><p class="muted">Erstellt von '+esc(row.created_by_name)+'</p>'+
        recordForm(department.record_type,row)+'</details>').join('') || '<p>Noch keine Akten vorhanden.</p>')+'</div></div>';

    el.querySelectorAll('form').forEach(form => form.onsubmit=async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const button = event.submitter;
      button.disabled = true;
      try {
        await rpc(character,form.dataset.record?'update_record':'create_record',{
          ...data, department_id:department.id, id:form.dataset.record, version:form.dataset.version
        });
        if (current()) {
          await records(el,department,character,current);
          if (current()) message('account-msg','Akte gespeichert.');
        }
      } catch (error) {
        if (current()) message('account-msg',error.message,true);
      } finally { button.disabled = false; }
    });
  }

  return {list:character=>rpc(character,'departments'),management,records};
}
