/* Halaman Lainnya (pengaturan) */
/* ---------- pengaturan ---------- */
const CURN={IDR:'Rupiah Indonesia',USD:'Dolar AS',EUR:'Euro',GBP:'Pound Inggris',JPY:'Yen Jepang',CNY:'Yuan Tiongkok',SGD:'Dolar Singapura',MYR:'Ringgit Malaysia',THB:'Baht Thailand',VND:'Dong Vietnam',PHP:'Peso Filipina',KRW:'Won Korea',INR:'Rupee India',SAR:'Riyal Saudi',AED:'Dirham UEA',AUD:'Dolar Australia',CAD:'Dolar Kanada',CHF:'Franc Swiss',HKD:'Dolar Hong Kong',TRY:'Lira Turki'};
const LANGS={id:'Indonesia',en:'English',ar:'العربية',ja:'日本語'};
const dark=matchMedia('(prefers-color-scheme: dark)');
function prefs(){const r=document.documentElement,s=S.set;r.dataset.theme=s.theme==='sistem'?(dark.matches?'gelap':'cerah'):s.theme;r.style.setProperty('--z',{kecil:.78,sedang:.86,besar:.98}[s.size]);r.lang=s.lang;r.dir=s.lang==='ar'?'rtl':'ltr'}
dark.addEventListener?.('change',()=>render());
const seg=(k,list)=>`<div class="tabs" style="margin:6px 0 0">${list.map(([v,t])=>`<button class="${S.set[k]===v?'on':''}" data-a="pref" data-v="${k}:${v}">${t}</button>`).join('')}</div>`;
function more(){return`<h2 style="margin:6px 8px 26px">Lainnya</h2><h3>Pintasan</h3><div class="short">${[['group','all','wallet','Cash & E-wallet'],['go','save','savings','Tabungan'],['go','debts','receipt_long','Hutang Piutang & Cicilan'],['go','bills','receipt','Tagihan']].map(([a,v,i,t])=>`<button data-a="${a}" data-v="${v}">${box(i)}${t}</button>`).join('')}</div>
 <h3 style="margin-top:22px">Pengaturan</h3><div class="card"><b>Tema</b>${seg('theme',[['sistem','Sistem'],['cerah','Cerah'],['gelap','Gelap']])}<b style="display:block;margin-top:14px">Ukuran Teks</b>${seg('size',[['kecil','Kecil'],['sedang','Sedang'],['besar','Besar']])}</div>
 <div class="list">${link('langSheet','','notes','Bahasa',LANGS[S.set.lang])}${link('curSheet','','paid','Mata Uang',sym().trim()+' · '+CURN[S.set.cur])}</div>
 <h3>Manajemen data</h3><div class="list">${link('go','cats','grid_view','Kelola Kategori','Tambah, ubah, atau hapus kategori Anda')}${link('go','accounts','wallet','Kelola Akun','Atur cash, e-wallet, kartu, atau bank Anda')}${link('csv','','upload','Ekspor CSV','Unduh semua transaksi sebagai tabel')}${link('print','','description','Cetak / Simpan PDF','Cetak daftar transaksi atau simpan sebagai PDF')}${link('backup','','savings','Cadangkan Data (.json)','Simpan salinan seluruh data')}${link('restore','','history_edu','Pulihkan / Impor (.json, .csv)','Muat cadangan atau impor transaksi')}${link('reset','','delete','Reset Aplikasi','Hapus semua data dan mulai dari awal','r')}</div><input type="file" id="imp" accept=".json,.csv,application/json,text/csv" hidden>`}

/* Ekspor, impor, cetak */
/* ---------- ekspor, impor, cetak ---------- */
async function download(name,text,type,ok){
 try{const d=window.claude?.use&&await window.claude.use('downloads');
  if(d){await d.save({filename:name,data:text});return toast(ok)}}catch(e){return toast('File tidak jadi diunduh')}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(ok)}
const CSVH=['tanggal','waktu','jenis','akun','jenis_akun','akun_tujuan','kategori','jumlah','biaya','deskripsi'];
const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return/[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const sorted=()=>S.tx.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const csvText=()=>[CSVH.join(','),...sorted().map(t=>[t.date,t.time,t.type==='in'?'pemasukan':t.type==='out'?'pengeluaran':'transfer',acc(t.acc).n,acc(t.acc).type,t.to?acc(t.to).n:'',t.type==='trf'?'':cat(t.cat).n,t.amt,t.fee||'',t.desc].map(q).join(','))].join('\n');
function parseCsv(s){const r=[];let row=[],c='',inq=false;s=s.replace(/^\ufeff/,'').replace(/\r/g,'');const d=(s.split('\n')[0].match(/;/g)||[]).length>(s.split('\n')[0].match(/,/g)||[]).length?';':',';
 for(let i=0;i<s.length;i++){const ch=s[i];if(inq){if(ch==='"'){if(s[i+1]==='"'){c+='"';i++}else inq=false}else c+=ch}else if(ch==='"')inq=true;else if(ch===d){row.push(c);c=''}else if(ch==='\n'){row.push(c);r.push(row);row=[];c=''}else c+=ch}
 if(c||row.length){row.push(c);r.push(row)}return r}
function importCsv(text){const r=parseCsv(text),h=(r.shift()||[]).map(x=>x.trim().toLowerCase()),g=(row,k)=>{const v=(row[h.indexOf(k)]||'').trim();return v.replace(/^'(?=[=+\-@])/,'')};
 if(!['tanggal','jenis','jumlah'].every(k=>h.includes(k)))return null;
 const accId=(n,t)=>{n=n||'Cash';let a=S.acc.find(x=>x.n.toLowerCase()===n.toLowerCase());if(!a){a={id:uid(),n,type:TI[t]?t:'cash'};S.acc.push(a)}return a.id};
 const catId=(n,t)=>{n=n||'Lainnya';let c=S.cat.find(x=>x.n.toLowerCase()===n.toLowerCase());if(!c){c={id:uid(),n,i:'📦',c:'#8b9cf6',t};S.cat.push(c)}return c.id};
 let ok=0;const have=new Set(S.tx.map(t=>[t.date,t.time,t.type,t.amt,t.desc].join('|')));
 r.forEach(row=>{const date=g(row,'tanggal'),amt=num(g(row,'jumlah')),j=g(row,'jenis').toLowerCase(),type=j.startsWith('pemasukan')?'in':j.startsWith('transfer')?'trf':j.startsWith('pengeluaran')?'out':'';if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!amt||!type)return;
  const time=/^\d{2}:\d{2}$/.test(g(row,'waktu'))?g(row,'waktu'):'00:00',desc=g(row,'deskripsi'),k=[date,time,type,amt,desc].join('|');if(have.has(k))return;
  const o={type,amt,date,time,desc,acc:accId(g(row,'akun'),g(row,'jenis_akun'))};if(type==='trf'){o.to=accId(g(row,'akun_tujuan'));o.fee=num(g(row,'biaya'))}else o.cat=catId(g(row,'kategori'),type);addTx(o);ok++});
 return ok}
function loadJson(text){let d;try{d=JSON.parse(text)}catch(e){return toast('File tidak bisa dibaca')}
 const arr=['acc','cat','tx','debt','save','bill','bud'];if(!d||!arr.every(k=>Array.isArray(d[k]))||!d.acc.length)return toast('File cadangan tidak sesuai');
 /* id dipakai di atribut HTML: hanya terima karakter aman */
 const bad=/[<>"'`]/,walk=(o,k)=>o&&typeof o==='object'?Object.entries(o).every(([kk,v])=>walk(v,kk)):typeof o!=='string'||!['id','tx','acc','to','cat','date','time','type','next','start','end','due','first','autoAcc','i','c','bill','debt','per','kind','dk','mode'].includes(k)||!bad.test(o);
 if(!walk(d))return toast('File cadangan tidak sesuai');
 confirmSheet('Pulihkan data?','Data sekarang akan diganti dengan isi file cadangan.',()=>{const{gsUrl,gsKey}=S.set;S=Object.assign(fresh(),d);A='all';migrate();delete S.set.gsUrl;delete S.set.gsKey;if(gsUrl)Object.assign(S.set,{gsUrl,gsKey});S.trf=false},'Ya, pulihkan')}
document.addEventListener('change',e=>{if(e.target.id!=='imp')return;const f=e.target.files[0];if(!f)return;f.text().then(t=>{if(/\.json$/i.test(f.name)||t.trim()[0]==='{')loadJson(t);else{const n=importCsv(t);if(n===null)return toast('Kolom CSV tidak dikenali');persist();render();toast(n+' transaksi diimpor')}});e.target.value=''});
function printTx(){$('#print').innerHTML=`<h1>Catat Keuangan</h1><p>${fdl(today(),1)} · Saldo ${rp(bal())}</p><table><tr><th>Tanggal</th><th>Jenis</th><th>Akun</th><th>Kategori</th><th>Deskripsi</th><th>Jumlah</th></tr>${sorted().map(t=>`<tr><td>${t.date} ${t.time}</td><td>${t.type==='in'?'Pemasukan':t.type==='out'?'Pengeluaran':'Transfer'}</td><td>${u(acc(t.acc).n)}${t.to?' → '+u(acc(t.to).n):''}</td><td>${t.type==='trf'?'':u(cat(t.cat).n)}</td><td><bdi translate="no">${esc(t.desc)}</bdi></td><td>${rp(t.amt)}</td></tr>`).join('')}</table>`;translate($('#print'));if(window.claude)toast('Jika jendela cetak tidak muncul, pakai versi file ZIP');window.print()}
