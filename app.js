const LS={patients:'vlcc.patients.v1',appts:'vlcc.appts.v1',meds:'vlcc.meds.v1',sales:'vlcc.sales.v1'};
function load(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}} function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
let patients=load(LS.patients,[{id:makeId('P'),name:'Aarav Sharma',phone:'9876543210',email:'',dob:'',address:'Prayagraj',notes:'Allergic to penicillin'}]);
let appts=load(LS.appts,[]);
let meds=load(LS.meds,[{id:makeId('M'),name:'Paracetamol 500mg',composition:'Paracetamol',batch:'PC23A',expiry:'2026-02-01',stock:120,mrp:25,price:20}]);
let sales=load(LS.sales,[]);

document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active')); t.classList.add('active');
  document.querySelectorAll('[id^="tab-"]').forEach(s=>s.classList.add('hidden'));
  document.getElementById('tab-'+t.dataset.tab).classList.remove('hidden'); renderAll();
}));

document.getElementById('patient-form').addEventListener('submit',e=>{e.preventDefault(); const f=new FormData(e.target); const p=Object.fromEntries(f.entries());
  p.id=makeId('P'); patients.unshift(p); save(LS.patients,patients); e.target.reset(); renderPatients(); hydratePatientSelects();});

document.getElementById('appt-form').addEventListener('submit',e=>{e.preventDefault(); const f=new FormData(e.target); const a=Object.fromEntries(f.entries());
  a.id=makeId('A'); appts.unshift(a); save(LS.appts,appts); e.target.reset(); e.target.date.value=today(); e.target.time.value='10:00'; renderAppointments(); renderToday();});

document.getElementById('med-form').addEventListener('submit',e=>{e.preventDefault(); const f=new FormData(e.target); const m=Object.fromEntries(f.entries());
  m.id=makeId('M'); m.stock=parseInt(m.stock||'0',10); m.mrp=parseFloat(m.mrp||'0'); m.price=parseFloat(m.price||'0'); meds.unshift(m); save(LS.meds,meds); e.target.reset(); renderMeds();});

let cart=[]; function addToCart(id){const m=meds.find(x=>x.id===id); const ex=cart.find(x=>x.id===id); if(ex){ex.qty+=1}else{cart.push({id:m.id,name:m.name,price:m.price,qty:1})} renderCart();}
function renderCart(){const wrap=document.getElementById('cart-list'); if(cart.length===0){wrap.innerHTML='<div class="muted">No items. Add from inventory →</div>'; document.getElementById('cart-total').innerText='₹0.00'; return;}
  let html=''; let total=0; cart.forEach(it=>{const amount=it.price*it.qty; total+=amount; html+=`<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding:6px 0">
    <div style="max-width:50%">${it.name}</div>
    <div class="row"><input type="number" min="1" class="input small" style="width:70px" value="${it.qty}" onchange="chgQty('${it.id}', this.value)"/>
    <div>₹${amount.toFixed(2)}</div><button class="btn icon" onclick="delCart('${it.id}')">✕</button></div></div>`;});
  wrap.innerHTML=html; document.getElementById('cart-total').innerText='₹'+total.toFixed(2);}
function chgQty(id,v){const q=Math.max(1,parseInt(v||'1',10)); cart=cart.map(x=>x.id===id?{...x,qty:q}:x); renderCart();}
function delCart(id){cart=cart.filter(x=>x.id!==id); renderCart();}

document.getElementById('print-invoice').addEventListener('click',()=>{
  const patientId=document.getElementById('sale-patient').value; printInvoice({items:cart,date:new Date().toISOString()}, patients.find(p=>p.id===patientId));});
document.getElementById('checkout').addEventListener('click',()=>{
  if(cart.length===0)return; const patientId=document.getElementById('sale-patient').value;
  sales.unshift({id:makeId('S'),date:new Date().toISOString(),items:cart,patientId:patientId||null});
  cart.forEach(c=>{meds=meds.map(m=> m.id===c.id?{...m,stock:Math.max(0,(m.stock||0)-c.qty)}:m)});
  save(LS.sales,sales); save(LS.meds,meds); printInvoice({items:cart,date:new Date().toISOString()}, patients.find(p=>p.id===patientId));
  cart=[]; renderCart(); renderMeds(); renderReports();
});

document.getElementById('range').addEventListener('change',renderReports);
document.getElementById('print-report').addEventListener('click',()=>{
  const r=document.getElementById('range').value; const {from,to}=rangeDates(r); const data=filterSales(r); printReport(data,from,to,`Sales (${r})`);
});

function renderPatients(){const tb=document.querySelector('#patients-table tbody');
  tb.innerHTML=patients.map(p=>`<tr><td><b>${p.name}</b><div class="muted">${p.email||''}</div></td><td>${p.phone}</td><td class="small muted">${p.notes||''}</td>
  <td><button class="btn" onclick="delPatient('${p.id}')">Delete</button></td></tr>`).join('');}
function delPatient(id){patients=patients.filter(p=>p.id!==id); appts=appts.filter(a=>a.patientId!==id); save(LS.patients,patients); save(LS.appts,appts); renderPatients(); renderAppointments(); hydratePatientSelects(); renderToday();}

function renderAppointments(){const tb=document.querySelector('#appt-table tbody');
  tb.innerHTML=appts.sort((a,b)=> (a.date===b.date? a.time.localeCompare(b.time): a.date.localeCompare(b.date))).map(a=>{
    const p=patients.find(x=>x.id===a.patientId);
    return `<tr><td>${p? p.name : a.patientId}</td><td>${a.date} ${a.time}</td><td>${a.doctor}</td><td><span class="badge">${a.status}</span></td>
    <td class="row"><button class="btn" onclick="printRx('${a.id}')">Rx</button><button class="btn" onclick="delAppt('${a.id}')">Delete</button></td></tr>`;
  }).join('');}
function delAppt(id){appts=appts.filter(a=>a.id!==id); save(LS.appts,appts); renderAppointments(); renderToday();}

function printRx(id){const a=appts.find(x=>x.id===id); const p=patients.find(x=>x.id===a.patientId);
  const meds=prompt('Enter prescription lines (one per line):','Paracetamol 500mg – 1 tab after food, BD\\nORS – 1 sachet in 1L water'); const list=meds? meds.split('\\n'):[];
  printPrescription({appt:a,patient:p,doctor:{name:a.doctor,speciality:'General Medicine',reg:''},meds:list});}

function renderMeds(){const tb=document.querySelector('#med-table tbody');
  tb.innerHTML=meds.map(m=>`<tr><td><b>${m.name}</b><div class="muted small">${m.composition||''}</div></td><td>${m.batch||''}</td><td>${m.expiry||''}</td><td>${m.stock||0}</td><td>₹${(m.price||0).toFixed(2)}</td><td><button class="btn" onclick="addToCart('${m.id}')">Add</button></td></tr>`).join('');}

function hydratePatientSelects(){const s1=document.getElementById('appt-patient'); const s2=document.getElementById('sale-patient');
  s1.innerHTML=patients.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  s2.innerHTML=`<option value="">Walk-in</option>` + patients.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');}

function renderToday(){const t=today(); const list=appts.filter(a=>a.date===t).sort((a,b)=>a.time.localeCompare(b.time));
  document.getElementById('today-count').innerText=`${list.length} appointments`;
  document.getElementById('today-list').innerHTML= list.length? list.map(a=>{const p=patients.find(x=>x.id===a.patientId);
    return `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding:8px 0;">
      <div><b>${p? p.name : a.patientId}</b> <span class="muted">• ${a.time} • ${a.reason||''}</span></div><span class="badge">${a.status}</span></div>`;}).join('')
    : '<div class="muted">No appointments today</div>';}

function filterSales(range){const now=new Date(); let s=new Date(now), e=new Date(now);
  if(range==='today'){s.setHours(0,0,0,0)} if(range==='yesterday'){s.setDate(s.getDate()-1); s.setHours(0,0,0,0); e.setDate(e.getDate()-1); e.setHours(23,59,59,999)}
  if(range==='last7'){s.setDate(s.getDate()-6); s.setHours(0,0,0,0)} if(range==='month'){s.setDate(1); s.setHours(0,0,0,0)}
  return sales.filter(x=>{const d=new Date(x.date); return d>=s && d<=e});}
function rangeDates(r){const d=new Date();const pad=n=>String(n).padStart(2,'0'); const fmt=x=>`${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())}`;
  const f=new Date(d), t=new Date(d); if(r==='today'){f.setHours(0,0,0,0)} if(r==='yesterday'){f.setDate(f.getDate()-1); t.setDate(t.getDate()-1)}
  if(r==='last7'){f.setDate(f.getDate()-6)} if(r==='month'){f.setDate(1)} return {from:fmt(f),to:fmt(t)}}
function renderReports(){const r=document.getElementById('range').value; const list=filterSales(r); const wrap=document.getElementById('report-list'); let total=0;
  wrap.innerHTML=list.map(s=>{const sum=s.items.reduce((a,it)=>a+it.price*it.qty,0); total+=sum; const when=new Date(s.date).toLocaleString();
    return `<div class="row" style="justify-content:space-between;border:1px solid var(--border);padding:8px;border-radius:12px;margin-bottom:8px;">
      <div><div><b>${when}</b></div><div class="muted small">${s.items.map(it=>`${it.name} x${it.qty}`).join(', ')}</div></div><div><b>₹${sum.toFixed(2)}</b></div></div>`;}).join('');
  document.getElementById('report-total').innerText='₹'+total.toFixed(2);}

function printInvoice(sale,patient){const rows=sale.items.map((it,i)=>`<tr><td>${i+1}</td><td>${it.name}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">₹${it.price.toFixed(2)}</td><td style="text-align:right">₹${(it.price*it.qty).toFixed(2)}</td></tr>`).join('');
  const total=sale.items.reduce((s,it)=>s+it.price*it.qty,0);
  const html=`<html><head><title>Invoice - VLCC</title><style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px;color:#111}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:12px}
  .title{font-size:20px;font-weight:700}.muted{color:#555;font-size:12px} table{width:100%;border-collapse:collapse;margin-top:12px}
  th,td{border:1px solid #e5e5e5;padding:8px;font-size:13px} th{background:#f7f7f7;text-align:left}.tot{font-weight:700}
  </style></head><body>
  <div class="head"><div><div class="title">Vindhya Life Care Clinic</div><div class="muted">Your Health, Our Commitment</div>
  <div class="muted">Vaishno Nagar Chauraha, Bandhwa Tahirpur, Jhusi, Prayagraj – 211019</div>
  <div class="muted">Ph: 8932981314 · 6392929459 · vindhyalifehealthcare@gmail.com</div></div>
  <div class="muted" style="text-align:right"><div><b>Invoice</b></div><div>${new Date().toLocaleDateString()}</div></div></div>
  <div class="muted"><b>Patient:</b> ${(patient&&patient.name)||'Walk-in'} · ${(patient&&patient.phone)||''}</div>
  <table><thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Rate (₹)</th><th>Amount (₹)</th></tr></thead>
  <tbody>${rows||'<tr><td colspan="5">No items</td></tr>'}</tbody>
  <tfoot><tr><td colspan="4" class="tot" style="text-align:right;">Total</td><td class="tot" style="text-align:right;">₹${total.toFixed(2)}</td></tr></tfoot>
  </table><div class="muted" style="margin-top:12px">No GST applicable.</div></body></html>`;
  const w=window.open('','_blank','width=900,height=700'); w.document.write(html); w.document.close(); w.focus(); w.print();}

function printPrescription({appt,patient,doctor,meds}){const medsList=meds&&meds.length? meds.map(m=>`<li>${m}</li>`).join(''):'<li>—</li>';
  const html=`<html><head><title>Prescription - VLCC</title><style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px;color:#111}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:12px}
  .title{font-size:22px;font-weight:800}.muted{color:#555;font-size:12px}.sec{margin-top:10px}.rx{font-size:28px;font-weight:900} ul{margin:6px 0 0 18px}
  </style></head><body>
  <div class="head"><div><div class="title">Vindhya Life Care Clinic</div><div class="muted">Your Health, Our Commitment</div>
  <div class="muted">Vaishno Nagar Chauraha, Bandhwa Tahirpur, Jhusi, Prayagraj – 211019</div>
  <div class="muted">Ph: 8932981314 · 6392929459 · vindhyalifehealthcare@gmail.com</div></div>
  <div style="text-align:right"><div class="muted"><b>${(doctor&&doctor.name)||''}</b></div><div class="muted">${(doctor&&doctor.speciality)||''}</div></div></div>
  <div class="muted"><b>Patient:</b> ${(patient&&patient.name)||''} · ${(patient&&patient.phone)||''} &nbsp;&nbsp; <b>Date:</b> ${new Date().toLocaleDateString()} · ${(appt&&appt.time)||''}</div>
  <div class="sec rx">℞</div><ul>${medsList}</ul><div class="sec muted">Advice: ${(appt&&appt.reason)||'—'}</div><div class="sec muted">Signature: ____________________________</div>
  </body></html>`; const w=window.open('','_blank','width=900,height=700'); w.document.write(html); w.document.close(); w.focus(); w.print();}

function printReport(sales,from,to,title){const rows=sales.map((s,i)=>{const sum=s.items.reduce((a,it)=>a+it.price*it.qty,0);
  const items=s.items.map(it=>`${it.name} x${it.qty}`).join(', '); return `<tr><td>${i+1}</td><td>${new Date(s.date).toLocaleDateString()}</td><td>${items}</td><td style="text-align:right">₹${sum.toFixed(2)}</td></tr>`;}).join('');
  const grand=sales.reduce((acc,s)=> acc + s.items.reduce((a,it)=>a+it.price*it.qty,0),0);
  const html=`<html><head><title>${title}</title><style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px;color:#111}
  .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:12px}
  .title{font-size:20px;font-weight:700}.muted{color:#555;font-size:12px} table{width:100%;border-collapse:collapse;margin-top:12px}
  th,td{border:1px solid #e5e5e5;padding:8px;font-size:13px} th{background:#f7f7f7;text-align:left}.tot{font-weight:700}
  </style></head><body>
  <div class="head"><div><div class="title">Vindhya Life Care Clinic</div><div class="muted">Your Health, Our Commitment</div>
  <div class="muted">Vaishno Nagar Chauraha, Bandhwa Tahirpur, Jhusi, Prayagraj – 211019</div>
  <div class="muted">Ph: 8932981314 · 6392929459 · vindhyalifehealthcare@gmail.com</div></div>
  <div class="muted" style="text-align:right"><div><b>${title}</b></div><div>${from} – ${to}</div></div></div>
  <table><thead><tr><th>#</th><th>Date</th><th>Items</th><th>Total (₹)</th></tr></thead>
  <tbody>${rows||'<tr><td colspan="4">No sales</td></tr>'}</tbody>
  <tfoot><tr><td colspan="3" class="tot" style="text-align:right;">Grand Total</td><td class="tot" style="text-align:right;">₹${grand.toFixed(2)}</td></tr></tfoot>
  </table></body></html>`; const w=window.open('','_blank','width=900,height=700'); w.document.write(html); w.document.close(); w.focus(); w.print();}

function today(){const d=new Date(); const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
function makeId(p){return `${p}-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;}
document.querySelector('#appt-form input[name="date"]').value=today(); document.querySelector('#appt-form input[name="time"]').value="10:00";
function renderAll(){renderPatients(); renderAppointments(); renderMeds(); renderToday(); hydratePatientSelects(); renderCart(); renderReports();} renderAll();