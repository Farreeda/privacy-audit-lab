const $ = id => document.getElementById(id);
let catalog = { users:[],classes:[] }, data = {}, current = 'request_logs';
const tables = {
  request_logs: ['Request logs','Persisted telemetry for successful and duplicate booking attempts.'],
  analytics_events: ['Analytics events','Source records used to generate the CSV export.'],
  fraud_records: ['Fraud records','Identity keys and classes consumed by the duplicate check.'],
  users: ['Users','Customer account records retained by the application.'],
  bookings: ['Bookings','Confirmed booking records.'],
};
async function api(path, options) {
  const res = await fetch(path, options);
  return {status:res.status,body:await res.json()};
}
function fillSelect(id,entries,format) {
  $(id).replaceChildren(...entries.map(e => new Option(format(e),e.id)));
}
function updateCustomer() {
  const u = catalog.users.find(x=>x.id===$('user').value);
  $('customerDetails').textContent = u ? [u.email,u.phone,u.sourceIp].join(' · ') : '';
}
function render() {
  const items = data[current] || [];
  $('tableTitle').textContent = tables[current][0];
  $('tableDescription').textContent = tables[current][1];
  $('rowCount').textContent = items.length + ' rows';
  for (const tab of $('tabs').children) tab.setAttribute('aria-selected',String(tab.dataset.table === current));
  const root = $('tableContent');
  root.replaceChildren();
  if (!items.length) { const el = document.createElement('div'); el.className='empty'; el.textContent='No records in this table.'; root.append(el); return; }
  const keys = Object.keys(items[0]);
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for(const key of keys){const th=document.createElement('th');th.textContent=key;head.append(th);}
  const body = table.createTBody();
  for (const item of items) {
    const row=body.insertRow();
    for(const key of keys){const cell=row.insertCell();const val=item[key];if(val && typeof val==='object'){const pre=document.createElement('pre');pre.textContent=JSON.stringify(val,null,2);cell.append(pre);}else cell.textContent=val??'—';}
  }
  root.append(table);
}
async function refresh() {
  const result = await api('/api/inspection');
  if(result.status!==200)throw Error('Could not load database');
  data=result.body;
  $('usersCount').textContent=data.users.length;
  $('bookingsCount').textContent=data.bookings.length;
  $('logsCount').textContent=data.request_logs.length;
  $('fraudCount').textContent=data.fraud_records.length;
  render();
}
for(const [key,value] of Object.entries(tables)){
  const button=document.createElement('button');button.textContent=value[0];button.dataset.table=key;button.addEventListener('click',()=>{current=key;render();});$('tabs').append(button);
}
$('user').addEventListener('change',updateCustomer);
$('refresh').addEventListener('click',()=>refresh().catch(e=>$('maintenance').textContent=e.message));
$('bookingForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;
  try{
    const result=await api('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ ...($('channel').value==='guest'?{email:catalog.users.find(u=>u.id===$('user').value).email}:{userId:$('user').value}),classId:$('class').value,channel:$('channel').value})});
    $('feedback').className='feedback '+(result.status===201?'ok':'bad');
    $('feedback').textContent='HTTP '+result.status+' · '+result.body.message+(result.body.bookingId?' · '+result.body.bookingId:'');
    await refresh();
  }catch(err){$('feedback').textContent=err.message;}finally{btn.disabled=false;}
});
$('purge').addEventListener('click',async()=>{
  $('purge').disabled=true;
  try {
    const result=await api('/api/maintenance/purge',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    $('maintenance').textContent='Maintenance result: '+JSON.stringify(result.body);await refresh();
  }catch(e){$('maintenance').textContent=e.message;}finally{$('purge').disabled=false;}
});
(async()=>{try{catalog=(await api('/api/catalog')).body;fillSelect('user',catalog.users,u=>u.name+' · '+u.id);fillSelect('class',catalog.classes,c=>c.name+' · EGP '+c.amount);$('class').value='DANCE-01';updateCustomer();await refresh();}catch(err){$('feedback').textContent='Could not load lab: '+err.message;}})();
