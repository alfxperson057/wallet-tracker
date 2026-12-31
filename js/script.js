/* Periode, arus kas, hitungan hutang dan tagihan */
/* periode */
let ref=today(),view='home',stack=[],F={},filt='semua',fc=null,A='all',tab='ikh',trend='out',calOpen=false,calM=today().slice(0,7),sheetF=null;
function range(p=S.per,r=ref){const d=D(r);if(p==='hari')return[r,r,fd(r)];if(p==='minggu'){const a=addD(r,-((d.getDay()+6)%7)),b=addD(a,6);return[a,b,fd(a,0)+' – '+fd(b)]}if(p==='tahun')return[d.getFullYear()+'-01-01',d.getFullYear()+'-12-31',''+d.getFullYear()];return[iso(new Date(d.getFullYear(),d.getMonth(),1)),iso(new Date(d.getFullYear(),d.getMonth()+1,0)),BL[d.getMonth()]+' '+d.getFullYear()]}
const shift=n=>{ref=S.per==='hari'?addD(ref,n):S.per==='minggu'?addD(ref,7*n):addM(ref,S.per==='tahun'?12*n:n)};
const inA=t=>A==='all'||t.acc===A||t.to===A;
const inP=()=>{const[a,b]=range();return S.tx.filter(t=>t.date>=a&&t.date<=b&&inA(t))};
/* arus kas; transfer hanya ikut bila diaktifkan */
function flow(l){let i=0,o=0;l.forEach(t=>{if(t.mode==='saldo')return;if(t.type==='in')i+=t.amt;else if(t.type==='out')o+=t.amt;else{o+=t.fee||0;if(S.trf){if(t.acc===A||A==='all')o+=t.amt;if(t.to===A||A==='all')i+=t.amt}}});return[i,o]}
function byCat(l,type){const m={};l.forEach(t=>{if(t.mode==='saldo')return;if(t.type===type)m[t.cat]=(m[t.cat]||0)+t.amt;if(type==='out'&&t.type==='trf'&&t.fee)m.Lainnya=(m.Lainnya||0)+t.fee});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
/* hutang, cicilan, tagihan */
const paid=d=>d.pays.reduce((s,p)=>s+p.amt,0)+(d.dp||0),left=d=>Math.max(0,d.amt-paid(d));
function insStat(d){let p=d.pays.reduce((s,x)=>s+x.amt,0);return d.sch.map(s=>{const u=Math.min(p,s.amt);p-=u;return{...s,rem:s.amt-u}})}
function payDebt(d,amt,acc_,date,time){const p={amt,date};d.pays.push(p);if(acc_)p.tx=addTx({type:d.kind==='piutang'?'in':'out',amt,acc:acc_,cat:'Hutang Piutang',date,time:time||nowT(),desc:(d.kind==='piutang'?'Terima piutang dari: ':d.kind==='cicilan'?'Bayar cicilan: ':'Pembayaran hutang ke: ')+d.name,dk:d.kind==='piutang'?'piutang':'hutang'}).id}
function tick(){const t=today(),lim=t;let ch=0;
 S.debt.forEach(d=>{if(d.kind==='cicilan'&&d.auto)insStat(d).forEach(s=>{if(s.rem>0&&s.date<=lim){payDebt(d,s.rem,d.autoAcc,s.date);ch=1}})});
 S.bill.forEach(b=>{if(b.auto)while(b.next<=lim){b.items.push({id:uid(),date:b.next,amt:b.amt,paid:false});b.next=addM(b.next,1,b.day);ch=1}});
 S.tx.filter(x=>x.rep&&x.next<=lim).forEach(x=>{while(x.next<=lim){const{id,rep,next,...c}=x;addTx({...c,date:x.next});x.next=x.rep==='hari'?addD(x.next,1):x.rep==='minggu'?addD(x.next,7):addM(x.next,1,D(x.date).getDate());ch=1}});
 if(rollBud())ch=1;
 if(ch)persist()}
const bills=()=>{const r=[];S.bill.forEach(b=>b.items.forEach(i=>r.push({...i,name:b.n,bill:b.id,icon:b.i})));S.debt.filter(d=>d.kind==='cicilan').forEach(d=>insStat(d).forEach((s,k)=>{if(s.rem<=0||s.date<=addD(today(),31))r.push({id:d.id+':'+k,date:s.date,amt:s.rem||s.amt,paid:s.rem<=0,name:d.name+' · angsuran '+(k+1),debt:d.id,icon:'💳',remind:d.remind})}));return r.sort((a,b)=>a.date.localeCompare(b.date))};

/* Potongan tampilan yang dipakai banyak halaman, dan sheet */
/* ---------- komponen ---------- */
const ico=(n,c)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${c?` style="color:${c}"`:''}>${I[n]}</svg>`;
const box=(n,c,bg)=>`<span class="ic" style="${c?`color:${c};`:''}${bg?`background:${bg}`:c?`background:${c}22`:''}">${I[n]?ico(n):n}</span>`;
const CI={Belanja:['shopping_cart','🛒','#7fd0c8'],Makanan:['restaurant','🍲','#f19a9a'],Transportasi:['two_wheeler','🛵','#7fca86'],Tagihan:['receipt','🧾','#b39ddb'],'Hutang Piutang':['receipt_long','📄','#7fd0c8'],Tabungan:['savings','🐷','#80cbc4'],Gaji:['paid','💰','#a5d6a7'],Bonus:['redeem','🎁','#a5d6a7'],'Penyesuaian Saldo':['settings','⚙️','#a5d6a7'],Lainnya:['category','📦','#b0bec5'],Jajan:['shopping_bag','🍡','#f48fb1'],Bensin:['bolt','⛽','#ffb74d'],Internet:['wifi','🌐','#4dd0e1'],'Beli Barang':['inventory_2','📦','#b39ddb']};
const catBox=c=>{const m=CI[c.id];return m&&c.i===m[1]?box(m[0],m[2]):box(esc(c.i),null,c.c+'2b')};
const AI={'👛':['wallet','#ffe082'],'🏦':['account_balance','#90caf9'],'💼':['work','#b39ddb'],'💳':['credit_card','#f48fb1'],'📱':['smartphone','#80cbc4']};
const bar=(p,c='var(--soft)')=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%;background:${c}"></i></div>`;
const pct=(a,b)=>b?a/b*100:0,p1=v=>v.toFixed(1).replace('.',',').replace(',0','')+'%';
const tabs=(a,list,cur)=>`<div class="tabs">${list.map(([v,l])=>`<button class="${cur===v?'on':''}" data-a="${a}" data-v="${v}">${l}</button>`).join('')}</div>`;
const dots=n=>`<div class="dots">${Array.from({length:n},(_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div>`;
const group=(...r)=>`<div class="group">${r.join('')}</div>`;
const sw=(a,v,on,ic,t,s)=>`<button class="f" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${box(ic)}<span class="sp"><b>${t}</b>${s?`<div class="mut">${s}</div>`:''}</span><span class="sw ${on?'on':''}"></span></button>`;
const inp=(k,l,ic,type='text',ph='')=>`<div class="f">${box(ic)}<div class="sp"><label for="f_${k}">${l}</label><input id="f_${k}" data-f="${k}" type="${type}" value="${esc(F[k]??'')}" placeholder="${ph}"></div></div>`;
const moneyIn=(k,l)=>`<div class="row amt"><div><label class="lab" for="f_${k}">${l}</label><span class="rp">${sym()}</span></div><div class="sp"><input id="f_${k}" data-f="${k}" data-money inputmode="numeric" placeholder="0" value="${F[k]?num(F[k]).toLocaleString(loc()):''}"></div></div>`;
const money=(k,l)=>group(moneyIn(k,l));
/* pilihan dibuka sebagai sheet */
let OPT={};
const sel=(k,l,ic,opts,icon)=>{OPT[k]={l,opts};const cur=opts.find(o=>o[0]===F[k])||opts[0]||['','-'];return`<button class="f" data-a="pick" data-v="${k}">${icon?icon(cur[0]):box(ic)}<span class="sp"><span class="lab">${l}</span><b>${esc(cur[1])}</b></span>${ico('expand_more')}</button>`};
const accSel=(k,l)=>sel(k,l,'wallet',S.acc.map(a=>[a.id,a.n,rp(bal(a.id))]),id=>accBox(acc(id)));
const fdl=(s,y)=>s?HR[D(s).getDay()]+', '+D(s).getDate()+' '+(y?BL[D(s).getMonth()]+' '+D(s).getFullYear():BL[D(s).getMonth()].slice(0,3)):'Tanggal belum diatur';
const dtIn=(k,type,label,ic)=>`<label class="dt">${ico(ic)}<span>${label}</span><input type="${type}" data-f="${k}" data-r="1" value="${F[k]||''}" aria-label="${type==='date'?'Tanggal':'Waktu'}"></label>`;
const when=()=>`<div class="f">${box('calendar_today')}<div class="sp"><span class="lab" style="margin-bottom:5px">Tanggal & Waktu</span><div class="row" style="gap:8px"><div class="sp">${dtIn('date','date',fdl(F.date),'event')}</div>${dtIn('time','time',F.time,'schedule')}</div></div></div>`;
const dateRow=(k,l,ic,opt)=>`<label class="f">${box(ic)}<span class="sp"><span class="lab">${l}</span><b class="${F[k]?'':'mut'}">${fdl(F[k],1)}</b></span>${opt?'<span class="badge2">Opsional</span>':ico('chevron_right')}<input type="date" data-f="${k}" data-r="1" value="${F[k]||''}" aria-label="${l}" style="position:absolute;inset:0;opacity:0" class="full"></label>`;
const head=(t,extra='')=>`<div class="row" style="margin-bottom:18px;min-height:32px"><button data-a="back" aria-label="Kembali" style="padding:4px 6px 4px 0">${ico('arrow_back')}</button><h1 class="sp" style="padding-left:12px">${t}</h1>${extra}</div>`;
const plusBtn=(a,l)=>`<button data-a="${a}" aria-label="${l}" style="padding:4px">${ico('add')}</button>`;
const empty=t=>`<div class="c mut" style="padding:34px 10px">${t}</div>`;
const saveBar=(a,l,ic='check')=>`<div style="height:66px"></div><div class="savebar"><button class="main" data-a="${a}">${ico(ic)}${l}</button></div>`;
const accBtn=()=>`<button class="pill" data-a="accSheet">${accBox(A==='all'?{type:'cash'}:acc(A))}${A==='all'?'Semua Akun':u(acc(A).n)}${ico('expand_more')}</button>`;
const perNav=sub=>`<div class="row c" style="margin-bottom:12px"><button data-a="shift" data-v="-1" aria-label="Sebelumnya">${ico('chevron_left')}</button><button class="sp c" data-a="perSheet" style="text-align:center"><div class="row" style="justify-content:center;gap:4px;font-size:15px;font-weight:700">${range()[2]}${ico('expand_more')}</div>${sub||''}</button><button data-a="shift" data-v="1" aria-label="Berikutnya">${ico('chevron_right')}</button></div>`;
/* ---------- beranda ---------- */
/* ---------- laporan ---------- */
function topCat(l,type,title,all){const c=byCat(l,type),tot=c.reduce((s,x)=>s+x[1],0),prev=new Set(S.tx.filter(t=>t.date<range()[0]).map(t=>t.cat));
 const rows=(all?c.slice(0,3):c).map(([id,v])=>{const k=cat(id);return`<button class="item" data-a="catPage" data-v="${esc(id)}">${catBox(k)}<span class="sp"><b>${esc(k.n)}</b> ${!all&&!prev.has(id)?'<span class="badge2" style="color:#64b5f6">Baru</span>':''}${bar(pct(v,tot),k.c)}</span><span style="text-align:right"><b>${rp(v)}</b><div class="mut">${p1(pct(v,tot))}</div></span></button>`}).join('')||empty('Belum ada data');
 return all?`<div class="card"><div class="row"><div class="sp"><b style="font-size:14px">${title}</b><div class="mut">dari ${rp(tot)}</div></div><button class="row b" style="gap:2px" data-a="tab" data-v="${type}">Lihat semua${ico('chevron_right')}</button></div>${rows}</div>`:`<h3>${title}</h3><div class="list">${rows}</div>`}/* ---------- tambah transaksi ---------- */
const catOpts=t=>S.cat.filter(c=>c.t===t||c.t==='both').map(c=>[c.id,c.n]);
const catSel=(k,l,type)=>sel(k,l,'category',catOpts(type),id=>catBox(cat(id)));
/* ---------- sheet ---------- */
function sheet(fn,cls='sheet'){sheetF=fn;const o=$('#ov');o.innerHTML=`<div class="${cls}" role="dialog" aria-modal="true">${cls==='sheet'?'<div class="grab"></div>':''}<div class="sb">${fn()}</div></div>`;o.className='show';translate(o)}
const close=()=>{sheetF=null;$('#ov').className='';$('#ov').innerHTML='';const n=$('nav .add');if(n)n.innerHTML=ico('add')};
const title=(t,r)=>`<div class="row" style="margin:0 4px 14px"><h1 class="sp" style="font-size:16px">${t}</h1>${r||`<button data-a="close" aria-label="Tutup">${ico('close')}</button>`}</div>`;

/* Form tambah/edit, baris dan detail transaksi, peringatan anggaran */
function addPage(){const out=F.type==='out';let h=head(F.editId?'Edit Transaksi':'Tambah Transaksi')+tabs('type',[['out','Pengeluaran'],['in','Pemasukan']],F.type)+`<div class="two"><button class="${F.sub==='add'?'on':''}" data-a="set" data-v="sub:add">${ico('add')}Tambah</button><button class="${F.sub==='trf'?'on':''}" data-a="set" data-v="sub:trf">${ico('swap_horiz')}Transfer</button></div>`;
 if(F.sub==='trf')return h+money('amt','Jumlah Transfer')+`<div class="group" style="position:relative;overflow:visible">${accSel('acc','Dari Akun')}${accSel('to','Ke Akun')}<button data-a="swap" aria-label="Tukar akun" class="ic" style="position:absolute;right:46px;top:41px;border-radius:50%;border:1px solid var(--line);z-index:1">${ico('swap_vert')}</button></div>`+group(`<div class="f">${box('percent')}<label class="sp mut" for="f_fee">Biaya Admin (opsional)</label><input id="f_fee" data-f="fee" data-money inputmode="numeric" placeholder="0" style="width:120px;text-align:right" value="${F.fee?num(F.fee).toLocaleString(loc()):''}"></div>`)+group(when())+(S.acc.length<2?`<button class="link" data-a="go" data-v="accounts">Butuh akun kedua? Tambah di sini</button>`:'')+saveBar('saveTrf','Simpan Transfer');
 const b=out&&active().find(x=>x.cat===F.cat&&(!x.acc||x.acc===F.acc));
 h+=`<div class="group amtg">${moneyIn('amt','Jumlah')}<div class="quick">${[25,50,100,150].map(n=>`<button data-a="quick" data-v="${n*1000}">${n} rb</button>`).join('')}</div></div><div id="budwarn"></div><h3>Detail Transaksi</h3>`+group(inp('desc','Deskripsi','notes','text','Contoh: Makan siang'))+group(`<div>${catSel('cat','Kategori',F.type)}<button class="link" data-a="go" data-v="cats">Kategori belum ada? Tambah baru</button></div>`,`<div>${accSel('acc',out?'Dari akun':'Ke akun')}<button class="link" data-a="go" data-v="accounts">Butuh akun baru? Tambah di sini</button></div>`,when());
 if(b)h+=`<button class="pill g" style="padding:8px 14px" data-a="budPage" data-v="${b.id}">Cek anggaran <span class="badge">${Math.round(pct(budUse(b).used,b.amt))}%</span></button>`;
 const rows=[`<button class="f" data-a="flip" data-v="more">${box('tune')}<b class="sp">Cara pencatatan & lainnya</b>${ico(F.more?'expand_less':'expand_more')}</button>`];
 if(F.more){rows.push(`<div style="padding:12px"><b>Cara pencatatan</b><div class="mut" style="margin-bottom:8px">Pilih pengaruh transaksi terhadap saldo dan laporan</div>${[['biasa','receipt_long','Transaksi biasa','Mengubah saldo akun dan masuk ke laporan'],['historis','history_edu','Catatan historis','Masuk ke laporan tanpa mengubah saldo akun saat ini'],['saldo','wallet','Hanya untuk saldo','Mengubah saldo akun tanpa masuk ke laporan']].map(([v,ic,t,s])=>`<button class="f card" data-a="set" data-v="mode:${v}" style="margin-bottom:8px;${F.mode===v?'border-color:#4f6fb4':''}">${box(ic)}<span class="sp"><b style="${F.mode===v?'color:#6f8fd8':''}">${t}</b><div class="mut">${s}</div></span>${ico(F.mode===v?'check_circle':'radio_button_unchecked',F.mode===v?'#4f6fb4':'#555b6b')}</button>`).join('')}</div>`);
  rows.push(`<div>${sw('flip','rep',F.rep,'repeat','Jadikan berulang','Buat transaksi ini otomatis setiap periode')}${F.rep?`<div style="padding:0 14px 4px 64px"><div class="lab" style="margin-bottom:6px">Frekuensi</div><div class="chips">${[['hari','Harian'],['minggu','Mingguan'],['bulan','Bulanan']].map(([v,t])=>`<button class="${F.freq===v?'on':''}" data-a="set" data-v="freq:${v}">${t}</button>`).join('')}</div></div>`:''}</div>`)}
 return h+`<h3>Pengaturan</h3>`+group(...rows)+saveBar('saveTx','Simpan Transaksi')}
function plusSheet(){if(sheetF&&$('.pop'))return close();sheet(()=>[['in','add','Pemasukan','#4caf50'],['out','remove','Pengeluaran','#ef4444'],['bills','receipt','Tagihan','#2196f3'],['debt','receipt_long','Hutang & Cicilan','#ff9800'],['save','savings','Tabungan','#8b5cf6']].map(([v,i,t,c])=>`<button data-a="plus" data-v="${v}">${box(i,c)}${t}</button>`).join(''),'pop');$('nav .add').innerHTML=ico('close')}
function depSheet(){const x=S.save.find(s=>s.id===F.id),plus=F.dir>0,c=plus?'#7fca86':'#e8913a';sheet(()=>title(`<span class="row">${box(plus?'add':'remove',c)}<span>${plus?'Tambah Setoran':'Tarik Dana'}<div class="mut" style="font-weight:400">${esc(x.n)}</div></span></span>`)+`<div class="row" style="gap:8px;margin-bottom:10px">${[['Saldo Saat Ini',x.bal,c],['Sisa',Math.max(0,x.target-x.bal),''],['Target',x.target,'']].map(([t,v,k])=>`<div class="stat"><div class="lab">${t}</div><b style="color:${k}">${rp(v)}</b></div>`).join('')}</div>`+money('amt','Jumlah')+group(inp('note','Catatan','notes','text','Opsional'),when(),sw('flip','link',F.link,'wallet',plus?'Ambil dari Dompet?':'Masukkan ke Dompet?',plus?'Otomatis catat pengeluaran':'Otomatis catat pemasukan'),...(F.link?[`<div class="chips" style="padding:10px 14px;margin:0">${S.acc.map(a=>`<button data-a="set" data-v="acc:${a.id}" style="border-radius:30px;${F.acc===a.id?'background:var(--blue)':'background:none'}">${esc(a.n)}</button>`).join('')}</div>`]:[]))+`<div class="row"><button class="main" data-a="close" style="width:90px;background:var(--card2)">Batal</button><button class="main sp" data-a="saveDep" style="background:linear-gradient(100deg,${plus?'#45bd7a,#167a45':'#f0a355,#b9590f'})">${ico('check')}${plus?'Tambah Setoran':'Tarik Dana'}</button></div>`)}
/* ---------- titik tiga, edit & hapus ---------- */
const dotsBtn=(k,id)=>`<button class="dots3" data-a="menu" data-v="${k}|${id}" aria-label="Menu">${ico('more_vert')}</button>`;
const tools=(k,id)=>`<button data-a="edit" data-v="${k}|${id}" aria-label="Edit" style="padding:4px">${ico('edit')}</button><button data-a="del" data-v="${k}|${id}" aria-label="Hapus" style="padding:4px">${ico('delete','#ef5350')}</button>`;
/* transaksi yang terhubung ke tabungan / hutang / tagihan ikut disesuaikan */
function syncTx(id,amt){S.save.forEach(s=>{const i=s.log.findIndex(l=>l.tx===id);if(i<0)return;const l=s.log[i],v=amt==null?0:Math.sign(l.amt)*amt;s.bal+=v-l.amt;if(amt==null)s.log.splice(i,1);else l.amt=v});
 S.debt.forEach(d=>{const i=d.pays.findIndex(p=>p.tx===id);if(i<0)return;if(amt==null)d.pays.splice(i,1);else d.pays[i].amt=amt});
 S.bill.forEach(b=>b.items.forEach(i=>{if(i.tx===id){if(amt==null){i.paid=false;delete i.tx}else i.amt=amt}}))}
/* ---------- baris transaksi & detail ---------- */
function txRow(t){const c=cat(t.cat),trf=t.type==='trf',sub=(trf?u(acc(t.acc).n)+' → '+u(acc(t.to).n):u(acc(t.acc).n))+' • '+t.time+(t.desc?' • <bdi translate="no">'+esc(t.desc)+'</bdi>':'');return`<button class="item tx" data-a="txPage" data-v="${t.id}">${trf?box('swap_horiz','#90caf9'):catBox(c)}<span class="sp"><b class="el">${trf?'Transfer':u(c.n)}</b><div class="mut el">${sub}</div></span><b class="nw ${t.type==='in'?'g':''}">${t.type==='in'?'+':trf?'':'-'}${rp(t.amt)}</b></button>`}
function txPage(){const t=S.tx.find(x=>x.id===F.id);if(!t)return head('Detail Transaksi')+empty('Transaksi sudah dihapus');const trf=t.type==='trf',c=cat(t.cat);
 const row=(ic,l,v)=>`<div class="f">${box(ic)}<div class="sp"><span class="lab">${l}</span><b style="overflow-wrap:anywhere">${v}</b></div></div>`;
 return head('Detail Transaksi',tools('tx',t.id))+`<div class="hero"><div class="row">${trf?box('swap_horiz','#fff','#ffffff1f'):catBox(c)}<b class="sp">${trf?'Transfer':u(c.n)}</b><span class="badge">${t.type==='in'?'Pemasukan':trf?'Transfer':'Pengeluaran'}</span></div><div class="big">${t.type==='in'?'+':trf?'':'-'}${rp(t.amt)}</div></div><h3>Rincian</h3>`+group(row('wallet','Akun',trf?u(acc(t.acc).n)+' → '+u(acc(t.to).n):u(acc(t.acc).n)),row('calendar_today','Tanggal',fdl(t.date,1)+' · '+t.time),row('notes','Deskripsi',t.desc?`<bdi translate="no">${esc(t.desc)}</bdi>`:'-'),...(t.fee?[row('percent','Biaya Admin',rp(t.fee))]:[]))}
/* ---------- peringatan anggaran saat mencatat ---------- */
function budWarn(){if(F.type!=='out'||F.sub==='trf'||F.mode==='saldo')return'';const amt=num(F.amt);let hit=null;
 S.bud.forEach(b=>{if(F.date<b.start||F.date>b.end||(b.acc&&b.acc!==F.acc))return;
  if(!(b.cat==='@hutang'?F.cat==='Hutang Piutang':b.cat===F.cat))return;
  let used=budUse(b).used;const old=F.editId&&budUse(b).l.find(t=>t.id===F.editId);if(old)used-=old.amt;
  const left_=Math.max(0,b.amt-used);if((left_<=0||(amt>0&&amt>=left_))&&(!hit||left_<hit.left))hit={b,left:left_}});
 if(!hit)return'';
 return`<button class="warn" data-a="budPage" data-v="${hit.b.id}">${ico('info','#ffb74d')}<span class="sp"><b>Anggaran habis</b><div>Sisa ${rp(hit.left)}</div></span>${ico('chevron_right')}</button>`}
function drawWarn(){const el=$('#budwarn');if(!el)return;el.innerHTML=budWarn();translate(el)}
document.addEventListener('input',e=>{if(view==='add'&&e.target.dataset.f==='amt')drawWarn()});

/* Halaman Cash, E-wallet, dan Kelola Akun */
/* ---------- halaman cash / e-wallet & detail akun ---------- */
const accItem=a=>`<div class="item"><button class="row sp" data-a="accPage" data-v="${a.id}">${accBox(a)}<span class="sp"><b class="el">${u(a.n)}</b><div class="mut">${TYPES.find(t=>t[0]===a.type)[1]}</div></span><b class="nw">${rp(bal(a.id))}</b></button>${dotsBtn('acc',a.id)}</div>`;
function accPage(){const a=S.acc.find(x=>x.id===F.id);if(!a)return head('Akun')+empty('Akun sudah dihapus');const l=S.tx.filter(t=>t.acc===a.id||t.to===a.id).sort((x,y)=>(y.date+y.time).localeCompare(x.date+x.time));
 return head(u(a.n),tools('acc',a.id))+`<div class="hero"><div class="row">${accBox(a)}<b class="sp">Saldo Saat Ini</b><span class="badge">${TYPES.find(t=>t[0]===a.type)[1]}</span></div><div class="big">${rp(bal(a.id))}</div></div><h3>Transaksi</h3><div class="list">${l.map(txRow).join('')||empty('Belum ada transaksi')}</div>`}
function accounts(){return head('Kelola Akun',`<button data-a="accForm" data-v="" aria-label="Tambah akun">${ico('add')}</button>`)+`<div class="list">${S.acc.map(accItem).join('')}</div>`}
function accForm(v){const a=S.acc.find(x=>x.id===v),pre=v&&v[0]==='+'?v.slice(1):'';
 F.aid=a?a.id:'';F.at=a?a.type:pre==='ewallet'?'ewallet':'cash';const br=BRAND[F.at]||[];F.ajen=a?(br.includes(a.n)?a.n:'__'):br[0]||'__';F.an=a&&F.ajen==='__'?a.n:'';F.ab=a?String(Math.max(0,bal(a.id))):'';
 sheet(()=>{const br=BRAND[F.at]||[];return title(F.aid?'Ubah Akun':'Tambah Akun')+money('ab','Saldo saat ini')+`<div class="lab" style="margin:0 4px 6px">Nama akun</div><div class="chips">${TYPES.map(([k,t])=>`<button class="${F.at===k?'on':''}" data-a="atype" data-v="${k}">${ico(TI[k][0])}${t}</button>`).join('')}</div>`+(br.length?`<div class="lab" style="margin:0 4px 6px">Jenis</div><div class="brand">${br.map(n=>`<button class="${F.ajen===n?'on':''}" data-a="brand" data-v="${n}">${box(...TI[F.at])}<bdi translate="no">${n}</bdi></button>`).join('')}<button class="${F.ajen==='__'?'on':''}" data-a="brand" data-v="__">${box('add')}Tambah sendiri</button></div>`:'')+(F.ajen==='__'||!br.length?group(inp('an','Tulis nama','edit','text',F.at==='cash'?'mis. Cash adik':'')):'')+`<button class="main" data-a="addAcc">✓ Simpan</button>`})}
/* ---------- halaman gabungan Cash & E-wallet ---------- */
function groupPage(){const g=F.g,l=g==='all'?S.acc:grp(g),total=l.reduce((s,a)=>s+bal(a.id),0);
 return head('Cash & E-wallet',`<button data-a="accForm" data-v="${g==='all'?'':'+'+g}" aria-label="Tambah akun">${ico('add')}</button>`)+tabs('gtab',[['all','Semua'],['cash','Cash'],['ewallet','E-wallet']],g)+`<div class="hero"><b>${g==='cash'?'Total Cash':g==='ewallet'?'Total E-wallet, Kartu & Bank':'Total Cash & E-wallet'}</b><div class="big">${rp(total)}</div><div class="mut">${l.length} akun</div></div><div class="list">${l.map(accItem).join('')||empty('Belum ada akun. Tekan +')}</div>`}

/* Halaman Tabungan */
/* ---------- tabungan ---------- */
const SI=[['shopping_bag','#b6bdf0'],['wallet','#f19a9a'],['savings','#80cbc4'],['redeem','#ffd54f']];
const svIcon=x=>box(...SI[[...x.id].reduce((s,c)=>s+c.charCodeAt(0),0)%SI.length]);
const saveItem=(x,drag)=>`<div class="item" data-id="${x.id}"><button class="row sp" data-a="savePage" data-v="${x.id}" style="align-items:flex-start">${svIcon(x)}<span class="sp"><span class="row"><b class="sp el">${u(x.n)}</b><span style="text-align:right"><b>${rp(x.bal)}</b>${x.target?`<div class="mut">${Math.floor(pct(x.bal,x.target))}%</div>`:''}</span></span>${x.target?bar(pct(x.bal,x.target))+`<span class="row mut" style="gap:24px"><span>dari ${rp(x.target)}</span><span>Sisa ${rp(Math.max(0,x.target-x.bal))}</span></span>`:'<div class="mut">Tanpa target</div>'}</span></button>${dotsBtn('save',x.id)}${drag?grip(x.id):''}</div>`;
function saves(){const t=S.save.reduce((s,x)=>s+x.bal,0),g=S.save.reduce((s,x)=>s+x.target,0),tt=S.save.filter(x=>x.target).reduce((s,x)=>s+x.bal,0),many=S.save.length>1;return head('Target Tabungan',plusBtn('newSave','Tambah tabungan'))+`<div class="hero"><div class="row"><b class="sp">Total Tabungan</b><span class="badge">${Math.floor(pct(tt,g))}%</span></div><div class="big">${rp(t)}</div><div class="mut">dari ${rp(g)}</div>${bar(pct(tt,g))}<hr><div class="split"><div><div class="mut">Tabungan Tercapai</div><b>${S.save.filter(x=>x.target&&x.bal>=x.target).length} / ${S.save.length}</b></div><div><div class="mut">Sisa</div><b>${rp(Math.max(0,g-tt))}</b></div></div></div><div class="row" style="margin:18px 4px 10px"><b class="sp" style="font-size:14px">Tabungan Aktif</b>${many?dragHint:''}</div><div class="list" data-list="save">${S.save.map(x=>saveItem(x,many)).join('')||empty('Belum ada tabungan. Tekan +')}</div>`}
function savePage(){const x=S.save.find(s=>s.id===F.id);if(!x)return saves();return head(u(x.n),tools('save',x.id))+`<div class="hero"><div class="row"><b class="sp">Saldo Saat Ini</b>${x.target?`<span class="badge">${p1(pct(x.bal,x.target))}</span>`:''}</div><div class="big">${rp(x.bal)}</div>${x.target?`<div class="mut">dari ${rp(x.target)}</div>`+bar(pct(x.bal,x.target)):'<div class="mut">Tanpa target</div>'}</div><div class="two"><button class="on" data-a="dep" data-v="1">${ico('add_box')}Setoran</button><button data-a="dep" data-v="-1">${ico('indeterminate_check_box')}Tarik Dana</button></div>${x.target?`<div class="card" style="padding:14px 22px"><div class="mut">Sisa</div><b>${rp(Math.max(0,x.target-x.bal))}</b></div>`:''}<h3>Riwayat Setoran</h3><div class="list">${[...x.log].reverse().map(l=>`<div class="item">${box(l.amt>0?'add':'remove',l.amt>0?'#7fca86':'#e8913a')}<span class="sp"><b>${l.amt>0?'Setoran':'Tarik Dana'}</b><div class="mut">${fd(l.date)}${l.note?' · <bdi translate="no">'+esc(l.note)+'</bdi>':''}</div></span><b class="${l.amt>0?'g':'r'}">${rp(l.amt)}</b></div>`).join('')||empty('Belum ada setoran')}</div>`}
function saveForm(id){const x=S.save.find(s=>s.id===id);F.sid=id||'';F.sn=x?x.n:'';F.st=x&&x.target?String(x.target):'';F.sT=x?!!x.target:false;
 sheet(()=>title(F.sid?'Ubah Tabungan':'Tambah Tabungan')+group(inp('sn','Nama tabungan','savings','text','mis. Liburan'),sw('flip','sT',F.sT,'flag','Pakai target','Boleh diisi boleh tidak'))+(F.sT?money('st','Target'):'')+`<button class="main" data-a="addSave">✓ Simpan</button>`)}

/* Hutang, piutang, dan cicilan */
/* ---------- hutang & cicilan ---------- */
const JENIS=[['🚗','Kendaraan'],['📱','Gadget & Elektronik'],['🏠','Properti / KPR'],['🛋️','Perabot Rumah'],['💳','Paylater / Kartu Kredit'],['🎓','Pendidikan'],['🏥','Kesehatan'],['✈️','Liburan / Travel'],['🏪','Usaha / Modal'],['👗','Fashion / Pakaian'],['💰','Pinjaman / KTA'],['📦','Lainnya']];
function genSch(){if(F.jadwal==='manual')return F.rows.map(r=>({amt:num(r.amt),date:r.date}));const n=F.tenor,tot=F.hit==='total'?num(F.total):num(F.per_)*n,each=Math.floor(tot/n),day=D(F.first).getDate();
 return Array.from({length:n},(_,i)=>({amt:i===n-1?tot-each*(n-1):each,date:F.freq==='bulan'?addM(F.first,i,day):addD(F.first,i*(F.freq==='minggu'?7:Math.max(1,num(F.every))))}))}
const whenRows=()=>`<div class="f">${box('calendar_today')}<div class="sp"><span class="lab" style="margin-bottom:5px">Tanggal & Waktu</span><div class="row" style="gap:8px"><div class="sp">${dtIn('date','date',fdl(F.date,1),'event')}</div>${dtIn('time','time',F.time,'schedule')}</div></div></div>`;
function debtPage(){const k=F.kind;let h=head(F.act==='pay'?(k==='piutang'?'Terima Piutang':'Bayar '+(k==='hutang'?'Hutang':'Cicilan')):'Tambah Hutang')+tabs('kind',[['hutang','Hutang'],['piutang','Piutang'],['cicilan','Cicilan']],k)+`<div class="two"><button class="${F.act==='add'?'on':''}" data-a="set" data-v="act:add">${ico('add')}Tambah</button><button class="${F.act==='pay'?'on':''}" data-a="set" data-v="act:pay">${ico('check')}${k==='piutang'?'Terima':'Bayar'}</button></div>`;
 if(F.act==='pay'){const l=S.debt.filter(d=>d.kind===k&&left(d)>0);if(!l.length)return h+empty('Belum ada '+k+' yang belum lunas');if(!l.some(d=>d.id===F.did)){F.did=l[0].id;F.pay=''}
  const d=l.find(x=>x.id===F.did),nx=d.kind==='cicilan'&&insStat(d).find(s=>s.rem>0);
  return h+money('pay','Jumlah')+group(sel('did','Pilih '+k,'receipt_long',l.map(x=>[x.id,x.name,'sisa '+rp(left(x))])))+(nx?`<div class="mut" style="margin:0 6px 8px">Angsuran berikutnya ${fd(nx.date)}: ${rp(nx.rem)}</div>`:'')+`<button class="pill" data-a="payFill" style="margin-bottom:10px;padding:9px 14px">Isi ${nx?rp(nx.rem):'lunas '+rp(left(d))}</button>`+group(accSel('acc',k==='piutang'?'Masuk ke akun':'Dari akun'),when())+saveBar('savePay',k==='piutang'?'Terima':'Bayar')}
 if(k!=='cicilan')return h+`<div class="mut" style="margin:0 4px 10px">${k==='hutang'?'Uang yang Anda pinjam':'Uang yang Anda pinjamkan'}</div>`+money('amt','Jumlah')+`<h3>Detail</h3>`+group(inp('name','Nama Orang','person','text','cth. Budi Santoso'),inp('desc','Deskripsi','notes','text','Opsional'))+`<h3>Waktu</h3>`+group(whenRows(),dateRow('due','Jatuh Tempo','flag',true))+`<h3>Pengaturan</h3>`+group(sw('flip','link',F.link,'wallet','Hubungkan ke Dompet',k==='hutang'?'Membuat transaksi pemasukan (uang diterima)':'Membuat transaksi pengeluaran (uang diberikan)'),...(F.link?[accSel('acc','Akun')]:[]))+saveBar('saveDebt','Buat');
 h+=`<div class="mut" style="margin:0 4px">Bayar bertahap dengan jadwal</div><div class="row" style="margin:8px 0 14px;gap:8px;align-items:flex-start">${['1. Detail Cicilan','2. Jadwal Cicilan','3. Otomasi & Pengingat'].map((t,i)=>`<div class="sp mut" style="${F.step===i+1?'color:var(--soft);font-weight:600':''}">${bar(F.step>i?100:0)}${t}</div>`).join('')}</div>`;
 if(F.step===1)return h+`<h3>Detail Cicilan</h3>`+group(inp('name','Nama cicilan','inventory_2','text','mis. iPhone 15, Motor Beat, KPR Rumah'),inp('lender','Pihak pemberi cicilan','storefront','text','mis. Adira, BAF, Tokopedia'),`<button class="f" data-a="jenisSheet">${box('grid_view')}<span class="sp"><span class="lab">Jenis cicilan</span><b class="${F.jenis?'':'mut'}">${esc(F.jenis||'Pilih jenis cicilan dulu')}</b></span>${ico('chevron_right')}</button>`,whenRows())+saveBar('step2','Lanjut ke jadwal','chevron_right');
 if(F.step===2){h+=`<h3>Jadwal angsuran</h3>`+tabs('setR',[['auto','Otomatis'],['manual','Manual']],F.jadwal);
  if(F.jadwal==='auto'){h+=`<div class="mut" style="margin:0 4px 10px">Jadwal dibuat otomatis dari total & tenor</div>`+tabs('hit',[['total','Total angsuran'],['per','Per angsuran']],F.hit)+(F.hit==='total'?money('total','Total angsuran'):money('per_','Per angsuran'))+group(`<div class="f">${box('repeat')}<div class="sp"><label for="f_tenor">Tenor</label><input id="f_tenor" data-f="tenor" inputmode="numeric" value="${F.tenor}"></div><button class="ic" data-a="tenor" data-v="-1" aria-label="Kurangi">${ico('remove')}</button><button class="ic" data-a="tenor" data-v="1" aria-label="Tambah">${ico('add')}</button></div>`,`<div class="f">${box('calendar_month')}<div class="sp"><span class="lab">Periode</span><div style="margin-bottom:-12px">${tabs('setF',[['bulan','Bulanan'],['minggu','Mingguan'],['custom','Custom']],F.freq)}</div></div></div>`,...(F.freq==='custom'?[inp('every','Setiap berapa hari','repeat','number')]:[]),dateRow('first','Jatuh tempo pertama','flag'))}
  else h+=`<div class="mut" style="margin:0 4px 10px">Atur nominal & tanggal tiap angsuran</div><div class="card">${F.rows.map((r,i)=>`<div class="row" style="gap:8px;margin-bottom:8px"><input class="dt sp" data-row="${i}" data-k="amt" data-money inputmode="numeric" placeholder="Angsuran ke-${i+1}" aria-label="Nominal angsuran ${i+1}" value="${r.amt?num(r.amt).toLocaleString(loc()):''}" style="width:100%"><input class="dt" data-row="${i}" data-k="date" type="date" aria-label="Tanggal angsuran ${i+1}" value="${r.date}" style="width:136px;color-scheme:dark"><button data-a="delRow" data-v="${i}" aria-label="Hapus">${ico('delete','#ef5350')}</button></div>`).join('')}<button class="pill" data-a="addRow" style="border-color:#4f6fb4;border-radius:14px;padding:10px 16px;color:#8fa6dd">${ico('add_circle')}Tambah angsuran</button></div>`;
  return h+money('dp','Uang Muka (DP) (Opsional)')+saveBar('step3','Lanjut ke otomasi','chevron_right')}
 return h+`<h3>Otomasi & Pengingat</h3>`+group(sw('flip','auto',F.auto,'bolt','Auto-bayar saat jatuh tempo','Saat jatuh tempo, angsuran otomatis dicatat dari akun terpilih ketika kamu membuka aplikasi.'),...(F.auto?[accSel('acc','Akun pemotong')]:[]),sw('flip','remind',F.remind,'notifications','Ingatkan saya'))+saveBar('saveCicil','Buat')}
let dq='',dt='all';
const dragHint=`<span class="row mut" style="gap:3px;font-weight:600">${ico('drag_indicator')}Seret untuk mengatur prioritas</span>`;
const grip=id=>`<span class="drag" data-drag="${id}" aria-label="Seret">${ico('drag_indicator')}</span>`;
function insStat0(d){if(d.kind!=='cicilan')return(d.kind==='hutang'?'Hutang':'Piutang')+(d.due?' · Jatuh tempo '+fd(d.due):'');const s=insStat(d),n=s.find(x=>x.rem>0);return`Cicilan ${s.filter(x=>!x.rem).length}/${s.length}${n?' · Angsuran berikutnya '+fd(n.date,0):''}`}
/* ---------- hutang, piutang, cicilan ---------- */
const debtItem=(d,drag)=>`<div class="item" data-id="${d.id}"><button class="row sp" data-a="debtPage" data-v="${d.id}" style="align-items:flex-start">${d.kind==='cicilan'?box('credit_card','#f48fb1'):box(d.kind==='piutang'?'north_east':'south_west',d.kind==='piutang'?'#7fca86':'#e8726f')}<span class="sp"><span class="row"><span class="sp"><b class="el">${u(d.name)}</b><div class="mut">${insStat0(d)}</div></span><span style="text-align:right"><b>${rp(left(d))}</b><div class="mut">${left(d)?'Sisa':'Lunas'}</div></span></span>${bar(pct(paid(d),d.amt))}<div class="row mut" style="gap:24px"><span><b style="color:var(--tx)">${rp(paid(d))}</b> dari ${rp(d.amt)}</span><span>${Math.floor(pct(paid(d),d.amt))}%</span></div></span></button>${dotsBtn('debt',d.id)}${drag?grip(d.id):''}</div>`;
function debtView(){const d=S.debt.find(x=>x.id===F.id);if(!d)return debts();const hist=d.pays.slice().reverse();
 return head(u(d.name),tools('debt',d.id))+`<div class="hero"><div class="row"><b class="sp">Sisa</b><span class="badge">${d.kind==='cicilan'?'Cicilan':d.kind==='hutang'?'Hutang':'Piutang'}</span></div><div class="big">${rp(left(d))}</div><div class="mut">dari ${rp(d.amt)}</div>${bar(pct(paid(d),d.amt))}<div class="mut">${insStat0(d)}</div></div>`+(left(d)?`<button class="main" data-a="payGo" data-v="${d.id}" style="margin:0 0 12px">${d.kind==='piutang'?'Terima':'Bayar'}</button>`:'')+(d.kind==='cicilan'?`<h3>Jadwal angsuran</h3><div class="list">${insStat(d).map((s,k)=>`<div class="item">${box(s.rem?'schedule':'check_circle',s.rem?'':'#7fca86')}<span class="sp"><b>Angsuran ${k+1}</b><div class="mut">${fd(s.date)}</div></span><b class="nw">${rp(s.amt)}</b></div>`).join('')}</div>`:'')+`<h3>Riwayat Pembayaran</h3><div class="list">${hist.map(p=>`<div class="item">${box('paid')}<span class="sp">${fd(p.date)}</span><b class="nw">${rp(p.amt)}</b></div>`).join('')||empty('Belum ada pembayaran')}</div>`}
/* ---------- hutang: Semua, Hutang, Piutang, Cicilan ---------- */
const DTAB={all:'Selisih hutang & piutang',hutang:'Total Hutang',piutang:'Total Piutang',cicilan:'Total Cicilan'};
function debts(){const l=S.debt.filter(d=>(dt==='all'||d.kind===dt)&&d.name.toLowerCase().includes(dq.toLowerCase())),h=debtSum('hutang'),pi=debtSum('piutang'),own=S.debt.filter(d=>d.kind===dt).reduce((s,d)=>s+left(d),0);
 return head('Hutang Piutang & Cicilan',plusBtn('newDebt','Tambah'))+`<div class="group"><div class="f">${ico('search')}<input id="dq" aria-label="Cari nama" placeholder="Cari berdasarkan nama..." value="${esc(dq)}"></div></div><div class="hero"><b>${DTAB[dt]}</b><div class="big">${rp(dt==='all'?pi-h:own)}</div><div class="mut">${l.filter(d=>left(d)).length} aktif · ${l.filter(d=>!left(d)).length} lunas</div>${dt==='all'?`<div class="bar" style="height:8px;background:${h+pi?'#86efac':'#ffffff1c'}"><i style="width:${pct(h,h+pi)}%;background:#fca5a5"></i></div><hr><div class="split"><div><div class="mut">Total Hutang</div><b>${rp(h)}</b></div><div><div class="mut">Total Piutang</div><b>${rp(pi)}</b></div></div>`:''}</div>${tabs('dt',[['all','Semua'],['hutang','Hutang'],['piutang','Piutang'],['cicilan','Cicilan']],dt)}<div class="row" style="margin:16px 4px 10px"><b class="sp" style="font-size:14px">Aktif</b>${l.length>1?dragHint:''}</div><div class="list" data-list="debt">${l.map(d=>debtItem(d,l.length>1)).join('')||empty('Belum ada data')}</div>`}

/* Halaman Tagihan */
/* ---------- tagihan ---------- */
let bt='due';
const BJ=[['⚡','Listrik'],['💧','Air'],['🌐','Internet'],['📱','Pulsa'],['🧾','Lainnya']];
const BI={'⚡':['bolt','#ffd54f'],'💧':['water_drop','#64b5f6'],'🌐':['wifi','#80cbc4'],'📱':['smartphone','#b39ddb'],'🧾':['receipt','#b0bec5'],'💳':['credit_card','#f48fb1']};
const billBox=i=>box(...(BI[i]||BI['🧾']));
function newBill(){return head('Tambah Tagihan')+tabs('setA',[[1,'Otomatis'],[0,'Manual']],F.auto)+`<div class="mut" style="margin:0 4px 10px">${F.auto?'Tagihan masuk sendiri ke riwayat tagihan setiap bulan pada tanggal jatuh tempo.':'Setiap ada tagihan, Anda catat sendiri.'}</div>`+money('amt','Jumlah')+group(inp('name','Nama tagihan','edit','text','mis. Listrik rumah'),sel('jenis','Jenis','grid_view',BJ.map(x=>[x[1],x[1]]),v=>billBox(BJ.find(x=>x[1]===v)[0])),dateRow('due',F.auto?'Jatuh tempo pertama':'Jatuh tempo','flag'))+saveBar('saveBill','Simpan')}
/* ---------- tagihan ---------- */
function billsPage(){const all=bills(),l=all.filter(x=>bt==='due'?!x.paid:x.paid);if(bt!=='due')l.reverse();
 return head('Tagihan',plusBtn('newBill','Tambah tagihan'))+`<div class="hero"><b>Belum dibayar</b><div class="big">${rp(all.filter(x=>!x.paid).reduce((s,x)=>s+x.amt,0))}</div><div class="mut">${all.filter(x=>!x.paid).length} tagihan</div></div>${tabs('bt',[['due','Belum Dibayar'],['done','Riwayat'],['set','Daftar']],bt)}`+(bt==='set'?`<div class="list">${S.bill.map(b=>`<div class="item"><button class="row sp" data-a="billPage" data-v="${b.id}">${billBox(b.i)}<span class="sp"><b class="el">${u(b.n)}</b><div class="mut">${b.auto?'Otomatis · berikutnya '+fd(b.next):'Manual'}</div></span><b class="nw">${rp(b.amt)}</b></button>${dotsBtn('bill',b.id)}</div>`).join('')||empty('Belum ada tagihan. Tekan +')}</div>`:`<div class="list">${l.map(billItem).join('')||empty('Tidak ada tagihan')}</div>`)}
const billItem=x=>`<div class="item"><button class="row sp" data-a="${x.paid?(x.debt?'noop':'billDone'):'billPay'}" data-v="${x.id}">${billBox(x.icon)}<span class="sp"><b class="el">${u(x.name)}</b><div class="mut ${!x.paid&&x.date<today()?'r':''}">${!x.paid&&x.date<today()?'Terlambat · ':''}${fd(x.date)}</div></span><span style="text-align:right"><b class="nw">${rp(x.amt)}</b><div class="mut">${x.paid?'Lunas':'Bayar'}</div></span></button>${dotsBtn(x.debt?'debt':'bill',x.debt||x.bill)}</div>`;
function billView(){const b=S.bill.find(x=>x.id===F.id);if(!b)return billsPage();const l=bills().filter(x=>x.bill===b.id).reverse();
 return head(u(b.n),tools('bill',b.id))+`<div class="hero"><div class="row">${billBox(b.i)}<b class="sp">Nominal tagihan</b><span class="badge">${b.auto?'Otomatis':'Manual'}</span></div><div class="big">${rp(b.amt)}</div>${b.auto?`<div class="mut">Berikutnya ${fd(b.next)}</div>`:''}</div>${b.auto?'':`<button class="main" data-a="billSheet" data-v="${b.id}" style="margin:0 0 12px">＋ Catat tagihan</button>`}<h3>Riwayat tagihan</h3><div class="list">${l.map(billItem).join('')||empty('Tidak ada tagihan')}</div>`}

/* Halaman kategori */
/* ---------- tabungan ---------- *//* ---------- anggaran, lainnya, kelola ---------- */
function catPage(){const c=cat(F.id),b=S.bud.find(x=>x.cat===F.id),[a,z]=b?range(b.per,today()):range(),l=S.tx.filter(t=>t.cat===F.id&&t.date>=a&&t.date<=z&&inA(t));return head(`${esc(c.n)}<div class="mut" style="font-weight:400">${fd(a)} – ${fd(z)}</div>`)+(l.length?`<div class="hero"><div class="row"><span class="sp">${l.every(t=>t.type==='in')?'Pemasukan':'Pengeluaran'}</span><span class="badge">${l.length} transaksi</span></div><div class="big">${rp(l.reduce((s,t)=>s+t.amt,0))}</div></div><h3>Transaksi</h3><div class="list">${l.map(txRow).join('')}</div>`:`<div class="c" style="padding-top:28vh">${box('description')}</div>`.replace('class="c" style="','class="c" style="display:flex;justify-content:center;')+empty('<b style="font-size:15px;color:var(--tx)">Tidak Ada Transaksi Kategori</b><br>Tidak ada transaksi untuk kategori ini pada periode yang dipilih.'))}
const link=(a,v,ic,t,s,cls='')=>`<button class="item" data-a="${a}" data-v="${v}">${ic.startsWith('<')?ic:box(ic,cls?'#e8726f':'')}<span class="sp"><b class="${cls}">${t}</b><div class="mut">${s}</div></span>${ico('chevron_right')}</button>`;
function cats(){return head('Kelola Kategori',`<button data-a="catForm" data-v="" aria-label="Tambah kategori">${ico('add')}</button>`)+`<div class="list">${S.cat.map(c=>link('catForm',c.id,catBox(c),esc(c.n),c.t==='in'?'Pemasukan':c.t==='out'?'Pengeluaran':'Keduanya')).join('')}</div>`}

/* Notifikasi */
/* ---------- notifikasi ---------- */
function notes(){const t=today(),soon=addD(t,3),r=[];
 active().forEach(b=>{const x=budUse(b);if(x.used>b.amt)r.push({id:'bud:'+b.id,ic:'percent',c:'#e8726f',t:'Anggaran terlampaui',s:u(bcat(b.cat).n)+' · '+rp(x.used)+' / '+rp(b.amt),a:'budPage',v:b.id})});
 bills().filter(x=>!x.paid&&x.date<=soon&&x.remind!==false).forEach(x=>r.push({id:'bill:'+x.id,ic:x.debt?'credit_card':'receipt',c:'#e8913a',t:x.debt?'Waktunya bayar cicilan':x.date<t?'Tagihan terlambat':'Tagihan masuk',s:u(x.name)+' · '+rp(x.amt)+' · '+fd(x.date),a:x.debt?'debtPage':'billPage',v:x.debt||x.bill}));
 S.debt.filter(d=>d.kind!=='cicilan'&&d.due&&d.due<=soon&&left(d)).forEach(d=>r.push({id:'debt:'+d.id,ic:'flag',c:'#ffc107',t:d.kind==='hutang'?'Hutang jatuh tempo':'Piutang jatuh tempo',s:u(d.name)+' · '+rp(left(d))+' · '+fd(d.due),a:'debtPage',v:d.id}));
 S.save.filter(x=>x.target&&x.bal>=x.target).forEach(x=>r.push({id:'save:'+x.id,ic:'savings',c:'#7fca86',t:'Target tabungan tercapai',s:u(x.n)+' · '+rp(x.bal),a:'savePage',v:x.id}));
 return r}
function notifPage(){const l=notes();S.seen=l.map(x=>x.id);persist();return head('Notifikasi')+(l.length?`<div class="list">${l.map(x=>`<button class="item" data-a="${x.a}" data-v="${x.v}">${box(x.ic,x.c)}<span class="sp"><b>${x.t}</b><div class="mut">${x.s}</div></span>${ico('chevron_right')}</button>`).join('')}</div>`:empty('Tidak ada notifikasi'))}
const bell=()=>{const n=notes().filter(x=>!S.seen.includes(x.id)).length;return`<button class="bell" data-a="go" data-v="notif" aria-label="Notifikasi">${ico('notifications')}${n?`<i>${n}</i>`:''}</button>`};

/* Form edit dan hapus data */
/* ---------- form edit ---------- */
function debtForm(id){const d=S.debt.find(x=>x.id===id),ci=d.kind==='cicilan';Object.assign(F,{eid:id,en:d.name,ed:d.desc||'',edue:d.due||'',ea:String(d.amt),el:d.lender||'',eauto:!!d.auto,erem:!!d.remind});
 sheet(()=>title(ci?'Edit Cicilan':d.kind==='hutang'?'Edit Hutang':'Edit Piutang')+(ci?group(inp('en','Nama cicilan','inventory_2'),inp('el','Pihak pemberi cicilan','storefront'),sw('flip','eauto',F.eauto,'bolt','Auto-bayar saat jatuh tempo'),sw('flip','erem',F.erem,'notifications','Ingatkan saya')):money('ea','Jumlah')+group(inp('en','Nama Orang','person'),inp('ed','Deskripsi','notes'),dateRow('edue','Jatuh Tempo','flag',true)))+`<button class="main" data-a="saveEditDebt">✓ Simpan</button>`)}
function billForm(id){const b=S.bill.find(x=>x.id===id);Object.assign(F,{eid:id,en:b.n,ea:String(b.amt),eauto:!!b.auto,ejen:(BJ.find(x=>x[0]===b.i)||BJ[4])[1],enext:b.next});
 sheet(()=>title('Edit Tagihan')+money('ea','Jumlah')+group(inp('en','Nama tagihan','edit'),sel('ejen','Jenis','grid_view',BJ.map(x=>[x[1],x[1]]),v=>billBox(BJ.find(x=>x[1]===v)[0])),sw('flip','eauto',F.eauto,'repeat','Otomatis','Masuk sendiri ke riwayat tagihan setiap bulan'),...(F.eauto?[dateRow('enext','Jatuh tempo berikutnya','flag')]:[]))+`<button class="main" data-a="saveEditBill">✓ Simpan</button>`)}
function removeAcc(id){const other=(t,me)=>t.acc===me?t.to:t.acc;
 S.tx=S.tx.flatMap(t=>{if(t.type==='trf'&&(t.acc===id||t.to===id)){const o=other(t,id);if(o===id)return[];const out=t.acc===o;return[{id:t.id,date:t.date,time:t.time,mode:'saldo',type:out?'out':'in',amt:t.amt+(out?t.fee||0:0),acc:o,cat:'Penyesuaian Saldo',desc:'Transfer'}]}if(t.acc===id){syncTx(t.id,null);return[]}return[t]});
 S.acc=S.acc.filter(a=>a.id!==id);if(A===id)A='all';S.bud=S.bud.filter(b=>b.acc!==id);S.debt.forEach(d=>{if(d.autoAcc===id)d.autoAcc=S.acc[0].id})}
function delItem(k,id){const after=()=>{if(F.id===id&&['txPage','accPage','savePage','debtView','billView','budPage'].includes(view))[view,F]=stack.pop()||['home',{}]};
 const go_=(t,m,fn)=>confirmSheet(t,m,()=>{fn();after()});
 if(k==='tx')return go_('Hapus transaksi?',S.tx.find(x=>x.id===id).rep?'Pengulangannya juga berhenti.':'Saldo akan dihitung ulang.',()=>{syncTx(id,null);S.tx=S.tx.filter(x=>x.id!==id)});
 if(k==='acc'){if(!need(S.acc.length>1,'Harus ada minimal satu akun'))return;const n=S.tx.filter(t=>t.acc===id||t.to===id).length;return go_('Hapus akun?',`${u(acc(id).n)}: ${n} transaksi di akun ini ikut terhapus.`,()=>removeAcc(id))}
 if(k==='save')return go_('Hapus tabungan?','Catatan setorannya ikut terhapus. Transaksi dompet tetap ada.',()=>{S.save=S.save.filter(x=>x.id!==id)});
 if(k==='debt')return go_('Hapus catatan?','Transaksi yang sudah tercatat tidak ikut terhapus.',()=>{S.debt=S.debt.filter(x=>x.id!==id)});
 if(k==='bill')return go_('Hapus tagihan?','Riwayat tagihan ini ikut terhapus. Transaksinya tetap ada.',()=>{S.bill=S.bill.filter(x=>x.id!==id)});
 if(k==='bud')return go_('Hapus anggaran?','Transaksinya tetap ada.',()=>{S.bud.forEach(b=>{if(b.next===id){delete b.next;b.rep=false}});S.bud=S.bud.filter(x=>x.id!==id)})}
function editItem(k,id){close();
 if(k==='tx'){const t=S.tx.find(x=>x.id===id),trf=t.type==='trf';return go('add',{editId:id,type:trf?'out':t.type,sub:trf?'trf':'add',amt:String(t.amt),fee:t.fee?String(t.fee):'',acc:t.acc,to:t.to||(S.acc[1]||S.acc[0]).id,cat:t.cat||'Belanja',desc:t.desc,date:t.date,time:t.time,mode:t.mode,freq:t.rep||'bulan',rep:!!t.rep,more:!!t.rep||t.mode!=='biasa'})}
 if(k==='acc')return accForm(id);if(k==='save')return saveForm(id);if(k==='debt')return debtForm(id);if(k==='bill')return billForm(id);if(k==='bud')return openBud(id)}
function saveEdit(o){const t=S.tx.find(x=>x.id===F.editId);syncTx(t.id,o.amt);const keep={id:t.id};if(t.dk&&o.cat===t.cat)keep.dk=t.dk;Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,{mode:'biasa',desc:''},o,keep);ref=o.date;done('Transaksi tersimpan')}
const nextRep=(f,d)=>f==='hari'?addD(d,1):f==='minggu'?addD(d,7):addM(d,1);

/* Navigasi dan aksi tombol */
/* ---------- render & navigasi ---------- */
const V={home,report,budget,more,add:addPage,debt:debtPage,debts,bills:billsPage,newBill,save:saves,savePage,cat:catPage,accounts,cats};
const ROOT=['home','report','budget','more'];
function go(v,f){close();stack.push([view,F]);view=v;F=f||{};render();scrollTo(0,0)}
function back(){close();[view,F]=stack.pop()||['home',{}];render()}
const base=o=>Object.assign({date:today(),time:nowT(),acc:A==='all'?S.acc[0].id:A},o);
const newAdd=type=>go('add',base({type,sub:'add',cat:type==='in'?'Gaji':'Belanja',mode:'biasa',freq:'bulan',to:(S.acc[1]||S.acc[0]).id}));
const newDebt=()=>go('debt',base({kind:'hutang',act:'add',link:false,step:1,jadwal:'auto',hit:'total',tenor:12,freq:'bulan',every:30,first:addM(today(),1),rows:[{amt:'',date:addM(today(),1)}]}));
const need=(c,m)=>{if(!c)toast(m);return c};
const done=m=>{persist();toast(m);back()};
const H={
 root:v=>{close();view=v;stack=[];render();scrollTo(0,0)},
 pick:k=>{const{l,opts}=OPT[k],back_=sheetF;let q='';sheet(()=>title(l)+opts.map(([v,t,s])=>`<button class="opt ${F[k]===v?'on':''}" data-a="choose" data-v="${esc(k+'|'+v)}">${k==='acc'||k==='to'||k==='pacc'?accBox(acc(v)):k==='cat'||k==='bc'?catBox(cat(v)):''}<b class="sp">${esc(t)}</b><span class="mut">${s||''}</span>${F[k]===v?`<span class="tick">${ico('check')}</span>`:''}</button>`).join(''));H.pick.back=back_},
 choose:v=>{const i=v.indexOf('|'),k=v.slice(0,i);F[k]=v.slice(i+1);if(k==='did')F.pay='';const b=H.pick.back;close();if(b)sheet(b);render()},
 step2:()=>H.step('2'),step3:()=>H.step('3'),go:v=>go(v),back,close,noop:()=>{},
 shift:v=>{shift(+v);render()},per:v=>{S.per=v;persist();render()},
 filt:v=>{if(v==='cat')return sheet(()=>title('Pilih Kategori')+`<div class="grid">${S.cat.map(c=>`<button data-a="fcat" data-v="${esc(c.id)}">${catBox(c)}${esc(c.n)}</button>`).join('')}</div>`);filt=v;render()},fcat:v=>{filt='cat';fc=v;close();render()},
 accSheet:()=>sheet(()=>title('Tampilkan akun','<b class="mut" style="color:var(--tx)">Saldo hari ini</b>')+[{id:'all',n:'Semua Akun'},...S.acc].map(a=>`<button class="opt ${A===a.id?'on':''}" data-a="pickA" data-v="${a.id}">${accBox(a)}<span class="sp"><b>${esc(a.n)}</b>${a.id==='all'?`<div class="mut">${S.acc.length} akun</div>`:''}</span><b>${rp(bal(a.id==='all'?null:a.id))}</b>${A===a.id?`<span class="tick">${ico('check')}</span>`:''}</button>`).join('')+`<button class="main" data-a="go" data-v="accounts" style="background:var(--card2)">${ico('settings')}Kelola Akun</button>`),pickA:v=>{A=v;close();render()},
 tab:v=>{tab=v;render()},trend:v=>{trend=v;render()},calToggle:()=>{calOpen=!calOpen;calM=range()[0].slice(0,7);render()},cal:v=>{calM=addM(calM+'-01',+v).slice(0,7);render()},catPage:v=>go('cat',{id:v}),
 txSheet:v=>{const t=S.tx.find(x=>x.id===v);confirmSheet('Hapus transaksi?',esc((t.desc||cat(t.cat).n||'Transfer')+' · '+rp(t.amt)+' · '+fd(t.date))+(t.rep?'<br>Pengulangannya juga berhenti.':''),()=>{S.tx=S.tx.filter(x=>x.id!==v)})},
 yes:()=>{confirmSheet.fn();persist();close();render()},
 plusSheet,plus:v=>{close();if(v==='in'||v==='out')newAdd(v);else if(v==='debt')newDebt();else{if(v==='bills')bt='due';go(v)}},
 type:v=>{F.type=v;F.cat=v==='in'?'Gaji':'Belanja';render()},set:v=>{const[k,x]=v.split(':');F[k]=x;render()},flip:k=>{F[k]=!F[k];render()},
 quick:v=>{F.amt=v;render()},swap:()=>{[F.acc,F.to]=[F.to,F.acc];render()},
 saveTx:()=>{const amt=num(F.amt);if(!need(amt,'Isi jumlahnya dulu'))return;const t=addTx({type:F.type,amt,acc:F.acc,cat:F.cat,desc:(F.desc||'').trim(),date:F.date,time:F.time,mode:F.mode});if(F.rep){t.rep=F.freq;t.next=F.freq==='hari'?addD(F.date,1):F.freq==='minggu'?addD(F.date,7):addM(F.date,1)}ref=F.date;done('Transaksi tersimpan')},
 saveTrf:()=>{const amt=num(F.amt);if(!need(amt,'Isi jumlahnya dulu')||!need(F.acc!==F.to,'Pilih dua akun yang berbeda'))return;addTx({type:'trf',amt,fee:num(F.fee),acc:F.acc,to:F.to,date:F.date,time:F.time});ref=F.date;done('Transfer tersimpan')},
 kind:v=>{F.kind=v;F.pay='';render()},newDebt,
 payFill:()=>{const d=S.debt.find(x=>x.id===F.did),n=d.kind==='cicilan'&&insStat(d).find(s=>s.rem>0);F.pay=String(n?n.rem:left(d));render()},
 savePay:()=>{const d=S.debt.find(x=>x.id===F.did),a=num(F.pay);if(!need(a,'Isi jumlahnya dulu')||!need(a<=left(d),'Melebihi sisa '+rp(left(d))))return;payDebt(d,a,F.acc,F.date,F.time);done('Pembayaran tercatat')},
 saveDebt:()=>{const amt=num(F.amt),name=(F.name||'').trim();if(!need(amt,'Isi jumlahnya dulu')||!need(name,'Isi nama orangnya'))return;S.debt.push({id:uid(),kind:F.kind,name,amt,desc:F.desc,date:F.date,due:F.due,pays:[]});if(F.link)addTx({type:F.kind==='hutang'?'in':'out',amt,acc:F.acc,cat:'Hutang Piutang',date:F.date,time:F.time,desc:(F.kind==='hutang'?'Pinjaman dari: ':'Pinjaman ke: ')+name});done('Tersimpan')},
 jenisSheet:()=>sheet(()=>title('Jenis cicilan')+`<div class="grid">${JENIS.map(([i,t])=>`<button class="${F.jenis===t?'on':''}" data-a="jenis" data-v="${t}"><span>${i}</span>${t}</button>`).join('')}</div>`),jenis:v=>{F.jenis=v;close();render()},
 step:v=>{if(v==='2'&&(!need((F.name||'').trim(),'Isi nama cicilan')||!need(F.jenis,'Pilih jenis cicilan')))return;if(v==='3'&&!need((F.jadwal==='manual'?F.rows.length:F.first)&&genSch().every(s=>s.amt>0&&s.date),'Lengkapi nominal dan tanggal angsuran'))return;F.step=+v;render();scrollTo(0,0)},
 setR:v=>{F.jadwal=v;render()},hit:v=>{F.hit=v;render()},setF:v=>{F.freq=v;render()},tenor:v=>{F.tenor=Math.max(1,Math.min(360,F.tenor+ +v));render()},
 addRow:()=>{F.rows.push({amt:'',date:addM(F.rows.at(-1)?.date||today(),1)});render()},delRow:v=>{F.rows.splice(+v,1);render()},
 saveCicil:()=>{const sch=genSch().sort((a,b)=>a.date.localeCompare(b.date)),dp=num(F.dp),sum=sch.reduce((s,x)=>s+x.amt,0);S.debt.push({id:uid(),kind:'cicilan',name:F.name.trim(),lender:F.lender,jenis:F.jenis,date:F.date,sch,dp,amt:sum+dp,pays:[],auto:!!F.auto,autoAcc:F.acc,remind:!!F.remind});if(dp)addTx({type:'out',amt:dp,acc:F.acc,cat:'Hutang Piutang',date:F.date,time:F.time,desc:'DP cicilan: '+F.name});done('Cicilan dibuat')},
 dt:v=>{dt=v;render()},debtSheet:v=>{const d=S.debt.find(x=>x.id===v);sheet(()=>title(esc(d.name))+`<p class="mut">${insStat0(d)}<br>Sisa ${rp(left(d))} dari ${rp(d.amt)}</p>`+(left(d)?`<button class="main" data-a="payGo" data-v="${v}">${d.kind==='piutang'?'Terima':'Bayar'}</button>`:'')+`<button class="main" data-a="delDebt" data-v="${v}" style="background:var(--card2)">🗑 Hapus</button>`)},
 payGo:v=>{const d=S.debt.find(x=>x.id===v);newDebt();F.kind=d.kind;F.act='pay';F.did=v;render()},delDebt:v=>confirmSheet('Hapus catatan?','Transaksi yang sudah tercatat tidak ikut terhapus.',()=>{S.debt=S.debt.filter(x=>x.id!==v)}),
 bt:v=>{bt=v;render()},newBill:()=>go('newBill',{auto:1,jenis:'Listrik',due:today()}),setA:v=>{F.auto=+v;render()},
 saveBill:()=>{const amt=num(F.amt),n=(F.name||'').trim()||F.jenis;if(!need(amt,'Isi jumlahnya dulu')||!need(F.due,'Isi jatuh tempo'))return;const b={id:uid(),n,i:BJ.find(x=>x[1]===F.jenis)[0],amt,auto:!!F.auto,day:D(F.due).getDate(),next:F.due,items:[]};if(!F.auto)b.items.push({id:uid(),date:F.due,amt,paid:false});S.bill.push(b);bt=F.auto&&F.due>today()?'set':'due';done('Tagihan tersimpan')},
 billSheet:v=>{const b=S.bill.find(x=>x.id===v);F.bamt=String(b.amt);F.bdue=today();sheet(()=>title(esc(b.n))+(b.auto?`<p class="mut">Masuk otomatis tiap tanggal ${b.day}.</p>`:money('bamt','Jumlah')+group(dateRow('bdue','Jatuh tempo','flag'))+`<button class="main" data-a="addItem" data-v="${v}">＋ Catat tagihan</button>`)+`<button class="main" data-a="delBill" data-v="${v}" style="background:var(--card2)">🗑 Hapus tagihan ini</button>`)},
 addItem:v=>{const a=num(F.bamt);if(!need(a&&F.bdue,'Lengkapi jumlah dan tanggal'))return;S.bill.find(x=>x.id===v).items.push({id:uid(),date:F.bdue,amt:a,paid:false});bt='due';persist();close();render()},
 delBill:v=>confirmSheet('Hapus tagihan?','Riwayat tagihan ini ikut terhapus. Transaksinya tetap ada.',()=>{S.bill=S.bill.filter(x=>x.id!==v)}),
 billPay:v=>{const x=bills().find(i=>i.id===v);F.pamt=String(x.amt);F.pacc=S.acc[0].id;sheet(()=>title('Bayar '+esc(x.name))+money('pamt','Jumlah')+group(accSel('pacc','Dari akun'))+`<button class="main" data-a="doBill" data-v="${v}">✓ Bayar</button>`)},
 doBill:v=>{const x=bills().find(i=>i.id===v),a=num(F.pamt);if(!need(a,'Isi jumlahnya dulu'))return;if(x.debt){const d=S.debt.find(q=>q.id===x.debt);if(!need(a<=left(d),'Melebihi sisa '+rp(left(d))))return;payDebt(d,a,F.pacc,today())}else{const b=S.bill.find(q=>q.id===x.bill),it=b.items.find(q=>q.id===v);it.paid=true;it.amt=a;it.tx=addTx({type:'out',amt:a,acc:F.pacc,cat:'Tagihan',desc:'Bayar tagihan: '+b.n}).id}persist();close();render();toast('Tagihan dibayar')},
 billDone:v=>confirmSheet('Batalkan pembayaran?','Transaksinya dihapus dan tagihan kembali belum dibayar.',()=>S.bill.forEach(b=>b.items.forEach(i=>{if(i.id===v){S.tx=S.tx.filter(t=>t.id!==i.tx);i.paid=false}}))),
 newSave:()=>{F.sn='';F.st='';sheet(()=>title('Tambah Tabungan')+group(inp('sn','Nama tabungan','savings','text','mis. Liburan'))+money('st','Target')+`<button class="main" data-a="addSave">✓ Buat</button>`)},
 addSave:()=>{const n=(F.sn||'').trim(),t=num(F.st);if(!need(n,'Isi nama tabungan')||!need(t,'Isi targetnya'))return;S.save.push({id:uid(),n,target:t,bal:0,log:[]});persist();close();render()},
 savePage:v=>go('savePage',{id:v}),saveMenu:()=>confirmSheet('Hapus tabungan?','Catatan setorannya ikut terhapus. Transaksi dompet tetap ada.',()=>{S.save=S.save.filter(x=>x.id!==F.id);[view,F]=stack.pop()}),
 dep:v=>{Object.assign(F,base({dir:+v,amt:'',note:'',link:true}));depSheet()},
 saveDep:()=>{const x=S.save.find(s=>s.id===F.id),a=num(F.amt);if(!need(a,'Isi jumlahnya dulu')||!need(F.dir>0||a<=x.bal,'Saldo tabungan hanya '+rp(x.bal)))return;x.bal+=a*F.dir;x.log.push({amt:a*F.dir,date:F.date,note:F.note});if(F.link)addTx({type:F.dir>0?'out':'in',amt:a,acc:F.acc,cat:'Tabungan',date:F.date,time:F.time,desc:(F.dir>0?'Setoran: ':'Tarik dana: ')+x.n});persist();close();render()},
 newBud:()=>{F.bc='Belanja';F.ba='';F.bp='bulan';F.bk='';sheet(()=>title('Tambah Anggaran')+money('ba','Batas')+group(catSel('bc','Kategori','out'),sel('bp','Periode','repeat',[['hari','Harian'],['minggu','Mingguan'],['bulan','Bulanan'],['tahun','Tahunan']]),sel('bk','Akun','wallet',[['','Semua Akun'],...S.acc.map(a=>[a.id,a.n])]))+`<button class="main" data-a="addBud">✓ Buat</button>`)},
 addBud:()=>{const a=num(F.ba);if(!need(a,'Isi batas anggaran'))return;S.bud.push({id:uid(),cat:F.bc,amt:a,per:F.bp,acc:F.bk});persist();close();render()},
 delBud:v=>confirmSheet('Hapus anggaran?','Transaksinya tetap ada.',()=>{S.bud=S.bud.filter(x=>x.id!==v)}),
 accForm:v=>{const a=S.acc.find(x=>x.id===v);F.an=a?a.n:'';F.ai=a?a.i:'👛';F.ab=a?String(Math.max(0,bal(v))):'';sheet(()=>title(a?'Ubah Akun':'Tambah Akun')+money('ab','Saldo saat ini')+group(inp('an','Nama akun','edit','text','mis. Bank, E-wallet'),sel('ai','Ikon','category',[['👛','Dompet'],['🏦','Bank'],['💼','Tas'],['💳','Kartu'],['📱','E-wallet']],v=>accBox({i:v})))+`<button class="main" data-a="addAcc" data-v="${v}">✓ Simpan</button>`+(a&&S.acc.length>1?`<button class="main" data-a="delAcc" data-v="${v}" style="background:var(--card2)">🗑 Hapus akun</button>`:''))},
 addAcc:v=>{const n=(F.an||'').trim();if(!need(n,'Isi nama akun'))return;let a=S.acc.find(x=>x.id===v);const cur=a?bal(v):0,want=a&&num(F.ab)===Math.max(0,cur)?cur:num(F.ab);if(!a){a={id:uid()};S.acc.push(a)}a.n=n;a.i=F.ai;const d=want-cur;if(d)addTx({type:d>0?'in':'out',amt:Math.abs(d),acc:a.id,cat:'Penyesuaian Saldo',desc:d>0?'Dana Masuk':'Dana Keluar'});persist();close();render()},
 delAcc:v=>{if(!need(!S.tx.some(t=>t.acc===v||t.to===v),'Akun masih punya transaksi, hapus transaksinya dulu'))return;S.acc=S.acc.filter(a=>a.id!==v);if(A===v)A='all';S.bud=S.bud.filter(b=>b.acc!==v);S.debt.forEach(d=>{if(d.autoAcc===v)d.autoAcc=S.acc[0].id});persist();close();render()},
 catForm:v=>{const c=S.cat.find(x=>x.id===v);F.cn=c?c.n:'';F.ci=c?c.i:'📦';F.ct=c?c.t:'out';sheet(()=>title(c?'Ubah Kategori':'Tambah Kategori')+group(inp('cn','Nama','edit'),inp('ci','Ikon (emoji)','sentiment_satisfied'),sel('ct','Jenis','swap_vert',[['out','Pengeluaran'],['in','Pemasukan'],['both','Keduanya']]))+`<button class="main" data-a="addCat" data-v="${esc(v)}">✓ Simpan</button>`+(c?`<button class="main" data-a="delCat" data-v="${esc(v)}" style="background:var(--card2)">🗑 Hapus kategori</button>`:''))},
 addCat:v=>{const n=(F.cn||'').trim();if(!need(n,'Isi nama kategori'))return;let c=S.cat.find(x=>x.id===v);if(!c){c={id:uid(),c:'#8b9cf6'};S.cat.push(c)}c.n=n;c.i=esc(F.ci||'📦');c.t=F.ct;persist();close();render()},
 delCat:v=>{if(!need(!['Belanja','Gaji','Tagihan','Hutang Piutang','Tabungan','Penyesuaian Saldo','Lainnya'].includes(v),'Kategori bawaan ini tidak bisa dihapus')||!need(!S.tx.some(t=>t.cat===v)&&!S.bud.some(b=>b.cat===v),'Kategori masih dipakai'))return;S.cat=S.cat.filter(c=>c.id!==v);persist();close();render()},
 reset:()=>confirmSheet('Atur ulang data?','Semua data dihapus dan tidak bisa dikembalikan.',()=>{S=fresh();A='all'})
};
document.addEventListener('click',e=>{if(e.target.id==='ov')return close();const b=e.target.closest('[data-a]');if(b)H[b.dataset.a](b.dataset.v)});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.money!==undefined){const n=num(t.value);t.value=n?n.toLocaleString(loc()):''}
 if(t.dataset.f)F[t.dataset.f]=t.dataset.f==='tenor'?Math.max(1,Math.min(360,num(t.value))):t.value;
 if(t.dataset.row!==undefined)F.rows[+t.dataset.row][t.dataset.k]=t.value;
 if(t.id==='dq'){dq=t.value;render();const i=$('#dq');i.focus();i.setSelectionRange(dq.length,dq.length)}});
document.addEventListener('change',e=>{if(e.target.dataset.r){F[e.target.dataset.f]=e.target.value;render()}});
/* seret untuk mengatur prioritas */
let dg=null;
document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-drag]');if(!h)return;e.preventDefault();dg=h.closest('[data-id]');dg.style.background='var(--card2)'});
document.addEventListener('pointermove',e=>{if(!dg)return;const o=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-id]');if(o&&o!==dg&&o.parentNode===dg.parentNode){const r=o.getBoundingClientRect();o.parentNode.insertBefore(dg,e.clientY>r.top+r.height/2?o.nextSibling:o)}});
const drop=()=>{if(!dg)return;const L=dg.parentNode,k=L.dataset.list,ids=[...L.children].map(x=>x.dataset.id),slot=S[k].map((x,i)=>ids.includes(x.id)?i:-1).filter(i=>i>=0),items=ids.map(id=>S[k].find(x=>x.id===id));slot.forEach((p,n)=>S[k][p]=items[n]);dg=null;persist();render()};
document.addEventListener('pointerup',drop);document.addEventListener('pointercancel',drop);
/* ---------- aksi ---------- */
Object.assign(H,{
 eye:()=>{S.eye=!S.eye;persist();render()},
 group:v=>go('group',{g:v}),accPage:v=>go('accPage',{id:v}),txPage:v=>go('txPage',{id:v}),debtPage:v=>go('debtView',{id:v}),billPage:v=>go('billView',{id:v}),budPage:v=>go('budPage',{id:v}),
 menu:v=>{const[k,id]=v.split('|');sheet(()=>`<button class="opt" data-a="edit" data-v="${k}|${id}">${box('edit')}<b class="sp">Edit</b></button><button class="opt" data-a="del" data-v="${k}|${id}">${box('delete','#ef5350')}<b class="sp r">Hapus</b></button>`)},
 edit:v=>editItem(...v.split('|')),del:v=>{close();delItem(...v.split('|'))},
 saveTx:()=>{const amt=num(F.amt);if(!need(amt,'Isi jumlahnya dulu'))return;const o={type:F.type,amt,acc:F.acc,cat:F.cat,desc:(F.desc||'').trim(),date:F.date,time:F.time,mode:F.mode};if(F.rep){o.rep=F.freq;const old=F.editId&&S.tx.find(x=>x.id===F.editId);o.next=old&&old.rep===F.freq&&old.date===F.date?old.next:nextRep(F.freq,F.date)}if(F.editId)return saveEdit(o);addTx(o);ref=F.date;done('Transaksi tersimpan')},
 saveTrf:()=>{const amt=num(F.amt);if(!need(amt,'Isi jumlahnya dulu')||!need(F.acc!==F.to,'Pilih dua akun yang berbeda'))return;const o={type:'trf',amt,fee:num(F.fee),acc:F.acc,to:F.to,date:F.date,time:F.time,desc:(F.desc||'').trim()};if(F.editId)return saveEdit(o);addTx(o);ref=F.date;done('Transfer tersimpan')},
 accForm:v=>accForm(v),atype:v=>{F.at=v;F.ajen=(BRAND[v]||[])[0]||'__';F.an='';render()},brand:v=>{F.ajen=v;render()},
 addAcc:()=>{const n=(F.ajen==='__'||!BRAND[F.at]?F.an||'':F.ajen).trim();if(!need(n,'Isi nama akun'))return;let a=S.acc.find(x=>x.id===F.aid);const cur=a?bal(a.id):0,want=a&&num(F.ab)===Math.max(0,cur)?cur:num(F.ab);if(!a){a={id:uid()};S.acc.push(a)}a.n=n;a.type=F.at;delete a.i;const d=want-cur;if(d)addTx({type:d>0?'in':'out',amt:Math.abs(d),acc:a.id,cat:'Penyesuaian Saldo',desc:d>0?'Dana Masuk':'Dana Keluar'});persist();close();render()},
 newSave:()=>saveForm(''),
 addSave:()=>{const n=(F.sn||'').trim(),t=F.sT?num(F.st):0;if(!need(n,'Isi nama tabungan')||!need(!F.sT||t,'Isi targetnya'))return;const x=S.save.find(s=>s.id===F.sid);if(x){x.n=n;x.target=t}else S.save.push({id:uid(),n,target:t,bal:0,log:[]});persist();close();render()},
 saveDep:()=>{const x=S.save.find(s=>s.id===F.id),a=num(F.amt);if(!need(a,'Isi jumlahnya dulu')||!need(F.dir>0||a<=x.bal,'Saldo tabungan hanya '+rp(x.bal)))return;x.bal+=a*F.dir;const l={amt:a*F.dir,date:F.date,note:F.note};x.log.push(l);if(F.link)l.tx=addTx({type:F.dir>0?'out':'in',amt:a,acc:F.acc,cat:'Tabungan',date:F.date,time:F.time,desc:(F.dir>0?'Setoran: ':'Tarik dana: ')+x.n}).id;persist();close();render()},
 saveDebt:()=>{const amt=num(F.amt),name=(F.name||'').trim();if(!need(amt,'Isi jumlahnya dulu')||!need(name,'Isi nama orangnya'))return;const d={id:uid(),kind:F.kind,name,amt,desc:F.desc,date:F.date,due:F.due,pays:[]};S.debt.push(d);if(F.link)d.tx=addTx({type:F.kind==='hutang'?'in':'out',amt,acc:F.acc,cat:'Hutang Piutang',dk:F.kind,date:F.date,time:F.time,desc:(F.kind==='hutang'?'Pinjaman dari: ':'Pinjaman ke: ')+name}).id;done('Tersimpan')},
 saveCicil:()=>{const sch=genSch().sort((a,b)=>a.date.localeCompare(b.date)),dp=num(F.dp),sum=sch.reduce((s,x)=>s+x.amt,0);S.debt.push({id:uid(),kind:'cicilan',name:F.name.trim(),lender:F.lender,jenis:F.jenis,date:F.date,sch,dp,amt:sum+dp,pays:[],auto:!!F.auto,autoAcc:F.acc,remind:!!F.remind});if(dp)addTx({type:'out',amt:dp,acc:F.acc,cat:'Hutang Piutang',dk:'hutang',date:F.date,time:F.time,desc:'DP cicilan: '+F.name});done('Cicilan dibuat')},
 saveEditDebt:()=>{const d=S.debt.find(x=>x.id===F.eid),n=(F.en||'').trim();if(!need(n,'Isi nama'))return;if(d.kind==='cicilan')Object.assign(d,{name:n,lender:F.el,auto:F.eauto,remind:F.erem,autoAcc:d.autoAcc||S.acc[0].id});else{const a=num(F.ea);if(!need(a&&a>=paid(d),'Jumlah tidak boleh kurang dari yang sudah dibayar'))return;Object.assign(d,{name:n,desc:F.ed,due:F.edue,amt:a});const t=S.tx.find(x=>x.id===d.tx);if(t)t.amt=a}persist();close();render()},
 saveEditBill:()=>{const b=S.bill.find(x=>x.id===F.eid),a=num(F.ea),n=(F.en||'').trim();if(!need(n&&a,'Lengkapi nama dan jumlah')||!need(!F.eauto||F.enext,'Isi jatuh tempo'))return;Object.assign(b,{n,amt:a,i:BJ.find(x=>x[1]===F.ejen)[0],auto:F.eauto});if(F.eauto){b.next=F.enext;b.day=D(F.enext).getDate()}b.items.forEach(i=>{if(!i.paid&&i.date>=today())i.amt=a});persist();close();render()},
 budTab:v=>{budTab=v;render()},newBud:()=>openBud(''),
 bper:v=>{F.bp=v;if(v==='custom')F.brep=false;F.bstart='';render();if(v==='gajian')H.paySheet()},
 bcSheet:()=>sheet(()=>title('Kategori')+catGrid(BUDCATS,`<button data-a="bcAll">${box('category')}Lainnya</button>`)),
 bcAll:()=>sheet(()=>title('Semua kategori pengeluaran')+catGrid(['@hutang','@piutang',...S.cat.filter(c=>c.t!=='in'&&c.id!=='Hutang Piutang').map(c=>c.id)])),
 bcPick:v=>{F.bc=v;close();render()},
 paySheet:()=>sheet(()=>title(`<span class="row">${box('paid','#5d7fd0')}Pilih Tanggal Gajian</span>`)+`<p class="mut" style="margin-bottom:10px">Periode dihitung mulai tanggal ini sampai sehari sebelum tanggal yang sama di bulan depan. Jika bulan berikutnya tidak memiliki tanggal tersebut, otomatis disesuaikan ke hari terakhir di bulan tersebut.</p><div class="days">${Array.from({length:31},(_,i)=>`<button class="${F.bpay===i+1?'on':''}" data-a="payPick" data-v="${i+1}">${i+1}</button>`).join('')}</div><button class="main" data-a="paySave">Simpan</button>`),
 payPick:v=>{F.bpay=+v;F.bstart='';render()},paySave:()=>{close();render()},
 addBud:()=>{const a=num(F.ba);if(!need(a,'Isi batas anggaran'))return;let s,e;
  if(F.bp==='custom'){s=F.bs;e=F.be;if(!need(s&&e&&e>=s,'Tanggal selesai harus setelah tanggal mulai')||!need((D(e)-D(s))/864e5<366,'Periode custom maksimal 1 tahun'))return}else[s,e]=periodFor(F.bp,F.bstart||today(),F.bpay);
  let b=S.bud.find(x=>x.id===F.bid);if(!b){b={id:uid()};S.bud.push(b)}Object.assign(b,{cat:F.bc,amt:a,per:F.bp,acc:F.bk,rep:F.bp!=='custom'&&!!F.brep,start:s,end:e,payday:F.bpay});
  if(b.next){const nx=S.bud.find(x=>x.id===b.next);if(nx&&b.end>=today()){S.bud=S.bud.filter(x=>x!==nx);delete b.next}}
  budTab=e<today()&&!b.rep?'done':'on';persist();back();toast('Anggaran tersimpan')},
 calMode:()=>{calMode=(calMode+1)%CALM.length;render()},day:v=>daySheet(v),hp:v=>{hp=v;render()},
 pref:v=>{const[k,x]=v.split(':');S.set[k]=x;persist();render()},
 langSheet:()=>sheet(()=>title('Bahasa')+Object.entries(LANGS).map(([k,t])=>`<button class="opt ${S.set.lang===k?'on':''}" data-a="setPref" data-v="lang:${k}"><b class="sp"><bdi translate="no">${t}</bdi></b>${S.set.lang===k?`<span class="tick">${ico('check')}</span>`:''}</button>`).join('')),
 curSheet:()=>sheet(()=>title('Mata Uang')+`<p class="mut" style="margin-bottom:8px">Hanya mengganti simbol, angka tidak dikonversi.</p>`+Object.entries(CURN).map(([k,t])=>`<button class="opt ${S.set.cur===k?'on':''}" data-a="setPref" data-v="cur:${k}"><b style="width:46px"><bdi translate="no">${CUR[k]}</bdi></b><span class="sp"><b>${t}</b></span><span class="mut">${k}</span></button>`).join('')),
 setPref:v=>{const[k,x]=v.split(':');S.set[k]=x;persist();close();render()},
 csv:()=>{download('catat-keuangan-'+today()+'.csv','\ufeff'+csvText(),'text/csv;charset=utf-8','File CSV dibuat')},
 backup:()=>{download('cadangan-catat-keuangan-'+today()+'.json',JSON.stringify(S,(k,v)=>k==='gsUrl'||k==='gsKey'?undefined:v),'application/json','File cadangan dibuat')},
 restore:()=>$('#imp').click(),print:printTx,
 reset:()=>confirmSheet('Reset aplikasi?','Semua data dihapus dan tidak bisa dikembalikan.',()=>{const set=S.set;S=fresh();S.set=set;A='all';migrate()}),
 yes:()=>{confirmSheet.fn();persist();close();render()},
 delCat:v=>{if(!need(!DEFN.includes(v),'Kategori bawaan ini tidak bisa dihapus')||!need(!S.tx.some(t=>t.cat===v)&&!S.bud.some(b=>b.cat===v),'Kategori masih dipakai'))return;S.cat=S.cat.filter(c=>c.id!==v);persist();close();render()}
});
function confirmSheet(t,msg,yes,label='Ya, hapus'){confirmSheet.fn=yes;sheet(()=>title(t)+`<p class="mut">${msg}</p><button class="main" data-a="yes" style="background:#8c3434;color:#fff">${label}</button>`)}

/* Menggambar halaman dan periode default */
/* ---------- render ---------- */
Object.assign(V,{home,report,budget,more,debts,bills:billsPage,save:saves,savePage,accounts,group:groupPage,accPage,txPage,debtView,billView,budPage,budForm,chart:chartPage,notif:notifPage});
let lastView='';
function render(){syncPer();tick();prefs();
 const same=lastView===view+tab,app=$('#app'),sc=same?[...app.querySelectorAll('.car')].map(c=>c.scrollLeft):[];
 app.className=same?'':'anim';lastView=view+tab;OPT={};
 app.innerHTML=V[view]()+(ROOT.includes(view)?`<nav>${[['home','home','Beranda'],['report',view==='report'?'bar_chart':'donut_large','Laporan'],['plus'],['budget','account_balance_wallet','Anggaran'],['more','settings','Lainnya']].map(([v,i,t])=>v==='plus'?`<button class="add" data-a="plusSheet" aria-label="Tambah">${ico('add')}</button>`:`<button class="${view===v?'on':''}" data-a="root" data-v="${v}"><span class="np">${ico(i)}</span>${t}</button>`).join('')}</nav>`:'');
 if(sheetF){const s=$('#ov>div'),y=s.scrollTop;s.querySelector('.sb').innerHTML=sheetF();s.scrollTop=y;translate($('#ov'))}
 translate(app);
 if(view==='add')drawWarn();
 app.querySelectorAll('.car').forEach((c,n)=>{const d=c.nextElementSibling.children,step=()=>c.firstElementChild.offsetWidth+10,mark=()=>{const k=Math.round(Math.abs(c.scrollLeft)/step());[...d].forEach((x,i)=>x.className=i===k?'on':'')};c.onscroll=mark;if(sc[n]){c.scrollLeft=sc[n];mark()}})}

/* ---------- periode default ---------- */
S.trf=false;
if(!S.def)S.per='bulan';
const PS={home:{per:S.per,ref},report:{per:S.per,ref}};
let lastCtx='home';
const ctx=()=>(stack.length?stack[0][0]:view)==='report'?'report':'home';
/* bila periode default mati, Beranda dan Laporan menyimpan periode masing-masing */
function syncPer(){const c=ctx();if(c===lastCtx)return;PS[lastCtx]={per:S.per,ref};if(!S.def){S.per=PS[c].per;ref=PS[c].ref}lastCtx=c}
function perSheet(){sheet(()=>title(`<span class="row">${box('calendar_month')}Ubah Periode Laporan</span>`)+`<div class="chips">${[['hari','Harian'],['minggu','Mingguan'],['bulan','Bulanan'],['tahun','Tahunan']].map(([v,t])=>`<button class="${S.per===v?'on':''}" data-a="per" data-v="${v}" style="${S.per===v?'background:var(--blue);color:#fff':'background:none;border:1px solid #c9cbd166'};padding:9px 14px">${t}</button>`).join('')}</div>`+group(sw('defPer','',S.def,'calendar_today','Jadikan periode default','Perubahan ini berlaku untuk riwayat dan laporan')))}
Object.assign(H,{perSheet,defPer:()=>{S.def=!S.def;PS.home=PS.report={per:S.per,ref};persist();render()}});
V.group=groupPage;
H.gtab=v=>{F.g=v;render()};
V.debts=debts;

/* Sambungan ke Google Sheets (pasangan Kode.gs) */
/* ---------- Google Sheets (lembar DATA BASE, mulai C3) ---------- */
/* ---------- Google Sheets ---------- */
const GS_URL = 'https://script.google.com/macros/s/AKfycbwwcl_4tsb7KEteK_zc5DltdgM-4uPWzlFezuREbJ2h8An0tvwyNcD41_QUwJBg07RE/exec';
const SENT = 'catatkeuangan.sheet';

let gsTimer, gsBusy = false, gsAgain = false, gsState = '';

const gsEmpty = () =>
  ![S.tx, S.debt, S.save, S.bill, S.bud].some(x => x.length);
const gsEmpty=()=>![S.tx,S.debt,S.save,S.bill,S.bud].some(x=>x.length);
function gsTables(){const kind={in:'pemasukan',out:'pengeluaran',trf:'transfer'},an=id=>id?acc(id).n:'';
 return[
  [['Tanggal','Waktu','Jenis','Akun','Akun Tujuan','Kategori','Jumlah','Biaya','Deskripsi'],sorted().map(t=>[t.date,t.time,kind[t.type],an(t.acc),an(t.to),t.type==='trf'?'':cat(t.cat).n,t.amt,t.fee||0,t.desc||''])],
  [['Nama Akun','Jenis Akun','Saldo Akun'],S.acc.map(a=>[a.n,TYPES.find(x=>x[0]===a.type)[1],bal(a.id)])],
  [['Anggaran','Periode','Mulai','Selesai','Batas','Terpakai','Sisa Anggaran'],S.bud.map(b=>{const used=budUse(b).used;return[bcat(b.cat).n,PER[b.per],b.start,b.end,b.amt,used,b.amt-used]})],
  [['Tabungan','Saldo Tabungan','Target'],S.save.map(x=>[x.n,x.bal,x.target||''])],
  [['Hutang/Cicilan','Tipe','Total','Dibayar','Sisa Hutang','Jatuh Tempo'],S.debt.map(d=>[d.name,d.kind,d.amt,paid(d),left(d),d.due||''])],
  [['Tagihan','Tanggal Tagihan','Nominal','Status'],S.bill.flatMap(b=>b.items.map(i=>[b.n,i.date,i.amt,i.paid?'Lunas':'Belum Dibayar']))]
 ].map(([headers,rows])=>({headers,rows}))}
function gsSay(m){gsState=m;const el=$('#gsstate');if(el){el.textContent=m;translate(el.parentNode)}}

async function gsSend(force) {
  if (!GS_URL || window.claude) return;

  if (gsBusy) {
    gsAgain = true;
    return;
  }

  /* Jangan menimpa spreadsheet jika aplikasi masih kosong */
  if (gsEmpty()) {
    let p = '';

    try {
      p = localStorage.getItem(SENT) || '';
    } catch (e) {}

    if (!p.startsWith(GS_URL + '|')) {
      if (force) gsSay('Belum ada data untuk dikirim');
      return;
    }
  }

  const data = JSON.stringify(gsTables());
  const mark = GS_URL + '|' + data;

  let last = '';

  try {
    last = localStorage.getItem(SENT) || '';
  } catch (e) {}

  if (!force && mark === last) return;

  gsBusy = true;
  gsSay('Mengirim...');

  try {
    const r = await fetch(GS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        tables: JSON.parse(data)
      })
    });

    const j = await r.json();

    if (!j.ok) {
      gsSay('Spreadsheet menolak data');
    } else {
      try {
        localStorage.setItem(SENT, mark);
      } catch (e) {}

      gsSay('Terkirim ke DATA BASE');

      if (force) toast('Terkirim ke DATA BASE');
    }

  } catch (e) {
    gsSay('Belum terkirim. Cek internet dan alamat skrip.');
  }

  gsBusy = false;

  if (gsAgain) {
    gsAgain = false;
    gsSend();
  }
}




 /* aplikasi yang masih kosong tidak boleh menimpa isi spreadsheet */
 
 if(gsEmpty()){let p='';try{p=localStorage.getItem(SENT)||''}catch(e){}
  if(!p.startsWith(url+'|')){if(force)gsSay('Belum ada data untuk dikirim');return}}
 const data=JSON.stringify(gsTables()),mark=url+'|'+data;
 let last='';try{last=localStorage.getItem(SENT)}catch(e){}
 if(!force&&mark===last)return;
 gsBusy=true;gsSay('Mengirim...');
 try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:'{"token":'+JSON.stringify(S.set.gsKey||'')+',"tables":'+data+'}'});
  const j=await r.json();
  if(!j.ok)gsSay(j.error==='token'?'Kode rahasia salah':'Spreadsheet menolak data');
  else{try{localStorage.setItem(SENT,mark)}catch(e){}gsSay('Terkirim ke DATA BASE');if(force)toast('Terkirim ke DATA BASE')}}
 catch(e){gsSay('Belum terkirim. Cek internet dan alamat skrip.')}
 gsBusy=false;if(gsAgain){gsAgain=false;gsSend()}}
const gsLater=()=>{clearTimeout(gsTimer);gsTimer=setTimeout(gsSend,1500)};
addEventListener('online',gsLater);

function gsSheet() {
  sheet(() =>
    title('Google Sheets') +
    `<p class="mut" style="margin-bottom:10px">
      Data dikirim otomatis ke lembar DATA BASE mulai sel C3.
    </p>
    <p class="mut" style="margin:6px 4px">
      <span id="gsstate">${esc(gsState)}</span>
    </p>
    <button class="main" data-a="gsSendNow">
      ✓ Kirim data sekarang
    </button>`
  );
}

Object.assign(H, {
  gsSheet,

  gsSendNow: () => {
    gsSend(true);
  }
});

const more0 = V.more;

V.more = () =>
  more0().replace(
    '<h3>Manajemen data</h3>',
    () => `
      <h3>Database</h3>
      <div class="list">
        ${link(
          'gsSheet',
          '',
          'upload',
          'Google Sheets',
          'Sinkronisasi data ke spreadsheet'
        )}
      </div>
      <h3>Manajemen data</h3>
    `
  );


/* setiap perubahan data dijadwalkan untuk dikirim */
const save0=persist;
persist=()=>{save0();gsLater()};
/* reset tidak boleh mengosongkan spreadsheet, jadi sambungan diputus */
H.reset=()=>confirmSheet('Reset aplikasi?','Semua data dihapus dan tidak bisa dikembalikan.',()=>{try{localStorage.removeItem(SENT)}catch(e){}const set=S.set;delete set.gsUrl;delete set.gsKey;S=fresh();S.set=set;A='all';migrate()});

/* Titik mulai aplikasi: dimuat paling akhir */
migrate();rollBud();persist();render();
