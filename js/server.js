/* ==========================================================
   Penyimpanan: semua data ada di Google Spreadsheet.
   Tidak ada data maupun PIN yang disimpan di browser.
   ========================================================== */
let loaded=false,ver=0,saved='',pin='',timer=null,saving=false,pending=null;
const urlOk=()=>/^https:\/\/script\.google\.com\/.+\/exec$/.test(SCRIPT_URL);
async function call(body){
 const c=new AbortController(),to=setTimeout(()=>c.abort(),45000);
 try{const r=await fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),signal:c.signal});return await r.json()}
 finally{clearTimeout(to)}}
const ERR={pin:'PIN salah',kunci:'Terlalu banyak percobaan. Coba lagi 15 menit lagi.',belum:'PIN belum diatur di Apps Script'};

/* ---------- layar PIN ---------- */
function gate(msg=''){
 loaded=false;pin='';close();
 const g=$('#gate');g.hidden=false;
 g.innerHTML=`<form class="gatebox" autocomplete="off"><img src="img/icon-192.png" alt="" width="96" height="96"><h1>Wallet Tracking</h1>
 <label for="pin">Masukkan PIN</label><div style="position:relative;width:100%"><input id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="padding:12px 48px"><button type="button" id="pineye" aria-label="Tampilkan PIN" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:8px;color:#959bab">${ico('visibility_off')}</button></div>
 <button class="main" type="submit">Buka</button><p id="gatemsg" role="status">${msg}</p></form>`;
 if(!urlOk()){$('#gatemsg').textContent='Alamat Apps Script belum diisi. Buka file js/config.js.';return}
 const i=$('#pin'),eye=$('#pineye');i.focus();
 /* ikon mata: tampilkan / sembunyikan PIN */
 eye.onclick=()=>{const lihat=i.type==='password';i.type=lihat?'text':'password';eye.innerHTML=ico(lihat?'visibility':'visibility_off');eye.setAttribute('aria-label',lihat?'Sembunyikan PIN':'Tampilkan PIN');i.focus()};
 i.oninput=()=>{i.value=i.value.replace(/\D/g,'');if(i.value.length===6)open_(i.value)};
 g.querySelector('form').onsubmit=e=>{e.preventDefault();open_(i.value)}}
let opening=false;
async function open_(p){
 if(opening)return;
 if(p.length!==6)return void($('#gatemsg').textContent='PIN harus 6 angka');
 opening=true;$('#gatemsg').textContent='Memuat data...';
 try{const j=await call({action:'load',pin:p});
  if(!j.ok){$('#gatemsg').textContent=ERR[j.error]||'Gagal memuat: '+j.error;$('#pin').value=''}
  else{pin=p;use(j);$('#gate').hidden=true;$('#gate').innerHTML=''}}
 catch(e){$('#gatemsg').textContent='Tidak bisa terhubung. Cek internet dan alamat skrip.'}
 opening=false}
/* pakai data dari server */
function use(j){
 S=j.state?Object.assign(fresh(),j.state):fresh();ver=j.version;pending=null;
 migrate();S.trf=false;if(!S.def)S.per='bulan';
 ref=today();PS.home={per:S.per,ref};PS.report={per:S.per,ref};lastCtx='home';
 view='home';stack=[];F={};A='all';filt='semua';tab='ikh';
 /* tahun berganti atau data baru: spreadsheet perlu ditulis ulang */
 saved=j.state&&j.viewYear===+today().slice(0,4)?JSON.stringify(S):'';
 loaded=true;rollBud();render();persist()}

/* ---------- menyimpan ---------- */
function status(m,bad){const e=$('#sync');e.textContent=m?tr(m):'';e.className=bad?'bad':'';e.hidden=!m;clearTimeout(status.t);if(m&&!bad&&m!=='Menyimpan...')status.t=setTimeout(()=>e.hidden=true,2000)}
const dirty=()=>loaded&&(!!pending||JSON.stringify(S)!==saved);
persist=()=>{if(!loaded)return;clearTimeout(timer);timer=setTimeout(flush,700)};
async function flush(){
 if(saving||!dirty())return;
 if(!navigator.onLine)return status('Belum tersimpan: tidak ada internet',true);
 saving=true;status('Menyimpan...');
 /* kiriman yang belum dikonfirmasi diulang persis sama, supaya tidak tercatat dua kali */
 if(!pending){const data=JSON.stringify(S);pending={data,body:{action:'save',base:ver,saveId:uid(),state:JSON.parse(data),year:+today().slice(0,4),sheets:buildViews()}}}
 let again=0;
 try{const j=await call({...pending.body,pin});
  if(j.ok){ver=j.version;saved=pending.data;pending=null;status('Tersimpan di spreadsheet');if(dirty())again=100}
  else if(j.error==='versi'){pending=null;const n=await call({action:'load',pin});if(n.ok){use(n);status('');toast('Data diperbarui dari perangkat lain. Ulangi perubahan terakhir.')}}
  else if(j.error==='pin'||j.error==='kunci'){status('');saving=false;return gate(ERR[j.error])}
  else{status('Gagal menyimpan, dicoba lagi',true);again=8000}}
 catch(e){status('Gagal menyimpan, dicoba lagi',true);again=5000}
 saving=false;if(again){clearTimeout(timer);timer=setTimeout(flush,again)}}

/* ---------- wajib online ---------- */
function net(){$('#offline').hidden=navigator.onLine;if(navigator.onLine&&loaded)persist()}
addEventListener('online',net);addEventListener('offline',net);
addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',async()=>{
 if(!loaded)return;
 if(document.hidden)return void flush();
 if(dirty()||saving)return;
 try{const j=await call({action:'load',pin,have:ver});if(j.ok&&!j.same&&!dirty())use(j)}catch(e){}});
net();gate();
