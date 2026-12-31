/* Data dan gambar grafik */
/* ---------- data grafik ---------- */
let gp=0,gq=0;
const PW={hari:'Hari',minggu:'Minggu',bulan:'Bulan',tahun:'Tahun'},AVG={hari:'Rata-rata per Waktu',minggu:'Rata-rata Harian',bulan:'Rata-rata Mingguan',tahun:'Rata-rata Bulanan'};
function buckets(){const[a,b]=range(),r=(l,x,y,h0=0,h1=24,full)=>({l,full:full||l,a:x,b:y,h0,h1});
 if(S.per==='hari')return[['Pagi',0,11],['Siang',11,15],['Sore',15,18],['Malam',18,24]].map(([l,x,y])=>r(l,a,a,x,y));
 if(S.per==='minggu')return[1,2,3,4,5,6,0].map((d,i)=>r(HR[d].slice(0,3),addD(a,i),addD(a,i),0,24,HR[d]));
 if(S.per==='tahun')return BL.map((m,i)=>r(m.slice(0,3),iso(new Date(D(a).getFullYear(),i,1)),iso(new Date(D(a).getFullYear(),i+1,0)),0,24,m));
 return Array.from({length:Math.ceil(D(b).getDate()/7)},(_,i)=>r('W'+(i+1),addD(a,i*7),[addD(a,i*7+6),b].sort()[0],0,24,'Minggu ke-'+(i+1)))}
const inB=(k,date,time)=>date>=k.a&&date<=k.b&&+time.slice(0,2)>=k.h0&&+time.slice(0,2)<k.h1;
const started=k=>k.a<today()||(k.a===today()&&k.h0<=new Date().getHours());
const stamp=(d,h)=>d+' '+pad(h)+':00';
/* saldo tertinggi, pemasukan, pengeluaran per titik untuk sekumpulan akun */
function series(ids){const K=buckets(),set=new Set(ids),all=ids.length===S.acc.length,tx=S.tx.slice().sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time));
 const eff=t=>{if(t.mode==='historis')return 0;if(t.type==='trf')return(set.has(t.acc)?-t.amt-(t.fee||0):0)+(set.has(t.to)?t.amt:0);return set.has(t.acc)?(t.type==='in'?t.amt:-t.amt):0};
 const saldo=[],inn=[],out=[];
 K.forEach(k=>{let cur=0,mx=null,i=0,o=0;const from=stamp(k.a,k.h0),to=stamp(k.b,k.h1);
  tx.forEach(t=>{const at=t.date+' '+t.time;if(at<from)cur+=eff(t);else if(at<to){if(mx===null)mx=cur;cur+=eff(t);mx=Math.max(mx,cur)}
   if(inB(k,t.date,t.time)&&t.mode!=='saldo'){if(t.type==='trf'){if(set.has(t.acc)){o+=t.fee||0;if(S.trf&&!(all&&false))o+=t.amt}if(set.has(t.to)&&S.trf)i+=t.amt}else if(set.has(t.acc)){t.type==='in'?i+=t.amt:o+=t.amt}}});
  saldo.push(started(k)?Math.max(0,mx===null?cur:mx):0);inn.push(i);out.push(o)});
 return{K,saldo,inn,out}}
function saveSeries(){const K=buckets(),L=S.save.flatMap(s=>s.log);const saldo=[],inn=[],out=[];
 K.forEach(k=>{let cur=0,mx=0,i=0,o=0;L.slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach(l=>{if(l.date<k.a)cur+=l.amt;else if(l.date<=k.b){mx=Math.max(mx,cur);cur+=l.amt;if(l.amt>0)i+=l.amt;else o-=l.amt}});saldo.push(started(k)?Math.max(mx,cur,0):0);inn.push(i);out.push(o)});
 return{K,saldo,inn,out}}
const viewIds=()=>A==='all'?S.acc.map(a=>a.id):[A];
function stats(s){const n=Math.max(1,s.K.filter(started).length),sum=a=>a.reduce((x,y)=>x+y,0),top=a=>{const m=Math.max(0,...a);return{v:m,k:m?s.K[a.indexOf(m)].full:'-'}};
 return{saldo:sum(s.saldo)/n,inn:sum(s.inn)/n,out:sum(s.out)/n,ti:top(s.inn),to:top(s.out)}}
/* ---------- gambar grafik ---------- */
const short=v=>{const id=S.set.lang==='id',f=(x,s)=>(+x.toFixed(1)).toLocaleString(loc())+s;return v>=1e9?f(v/1e9,id?' M':'B'):v>=1e6?f(v/1e6,id?'jt':'M'):v>=1e3?f(v/1e3,id?'rb':'k'):''+Math.round(v)};
const nice=m=>{if(m<=0)return 1;const p=10**Math.floor(Math.log10(m));return[1,2,2.5,4,5,10].map(x=>x*p).find(x=>x>=m)};
function curve(p){const n=p.length;if(n<2)return'';const dx=[],m=[],t=[];for(let i=0;i<n-1;i++){dx[i]=p[i+1][0]-p[i][0];m[i]=(p[i+1][1]-p[i][1])/dx[i]}
 for(let i=0;i<n;i++)t[i]=i===0?m[0]:i===n-1?m[n-2]:m[i-1]*m[i]<=0?0:2/(1/m[i-1]+1/m[i]);
 return'M'+p[0]+p.slice(1).map((q,i)=>`C${p[i][0]+dx[i]/3} ${p[i][1]+t[i]*dx[i]/3} ${q[0]-dx[i]/3} ${q[1]-t[i+1]*dx[i]/3} ${q}`).join('')}
function frame(K,max,H){const W=320,L=34,T=10,B=20,x=i=>L+14+i*(W-L-28)/Math.max(1,K.length-1),y=v=>T+(H-T-B)*(1-v/max);
 let g='';for(let i=0;i<=4;i++){const v=max*i/4;g+=`<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end">${short(v)}</text>`}
 g+=K.map((k,i)=>`<text x="${x(i)}" y="${H-5}" text-anchor="middle">${K.length>8?k.l.slice(0,1):k.l}</text>`).join('');return{W,x,y,g}}
function lineChart(K,lines,H=170){const max=nice(Math.max(0,...lines.flatMap(l=>l.d))),f=frame(K,max,H);
 return`<svg class="plot" viewBox="0 0 ${f.W} ${H}" role="img">${f.g}${lines.map(l=>{const p=l.d.map((v,i)=>[+f.x(i).toFixed(1),+f.y(v).toFixed(1)]);return`<path d="${curve(p)}" pathLength="1" fill="none" stroke="${l.c}" stroke-width="2" class="ln"/>`+p.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="${l.c}" style="--d:${(i/p.length*1.2).toFixed(2)}s"><title>${l.n} ${K[i].full}: ${rp(l.d[i])}</title></circle>`).join('')}).join('')}</svg>`}
function barChart(K,lines,H=150){const max=nice(Math.max(0,...lines.flatMap(l=>l.d))),f=frame(K,max,H),step=(f.W-62)/Math.max(1,K.length-1),w=Math.max(3,Math.min(13,step/3));
 return`<svg class="plot" viewBox="0 0 ${f.W} ${H}" role="img">${f.g}${lines.map((l,j)=>l.d.map((v,i)=>`<rect x="${f.x(i)+(j-1)*w}" y="${f.y(v)}" width="${w-1}" height="${f.y(0)-f.y(v)}" rx="2" fill="${l.c}" class="br" style="--d:${(i/K.length).toFixed(2)}s"><title>${l.n} ${K[i].full}: ${rp(v)}</title></rect>`).join('')).join('')}</svg>`}
const CL={s:'#5b63ff',i:'#3ddc6e',o:'#ff5a5a',t:'#b45cff'};
const legend=l=>`<div class="legend">${l.map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const chartCard=(t,l,body,extra='')=>`<div class="card"><div class="row" style="align-items:flex-start;flex-wrap:wrap;gap:6px"><div class="sp"><b style="font-size:14px">${t}</b>${extra}</div>${legend(l)}</div>${body}</div>`;
const hbar=(t,v,mx,c,sub='')=>`<div class="row mut" style="margin-top:6px;gap:8px"><span style="width:76px">${t}</span><div class="sp">${bar(pct(v,mx),c)}</div><span style="text-align:right"><b style="color:var(--tx)">${rp(v)}</b>${sub?`<div>${sub}</div>`:''}</span></div>`;
const ringkas=()=>`Ringkasan ${PW[S.per]} ini`;
const topBox=(t,x,c)=>`<div class="sp stat"><b>${t}</b><div class="mut" style="margin-top:6px">${x.k}</div><b style="color:${c}">${rp(x.v)}</b></div>`;
/* ---------- kartu laporan: grafik arus kas ---------- */
function cashflow(){const s=series(viewIds()),st=stats(s),mx=Math.max(st.inn,st.out);
 return`<div class="row" style="margin:6px 4px 10px"><b class="sp" style="font-size:14px">Grafik Arus Kas</b><button class="row b" style="gap:0" data-a="go" data-v="chart">Detail${ico('chevron_right')}</button></div>`
 +chartCard(ringkas(),[[CL.s,'Saldo']],lineChart(s.K,[{n:'Saldo',c:CL.s,d:s.saldo}]),`<div class="mut">Rata-rata ${rp(st.saldo)}</div>`)
 +chartCard(ringkas(),[[CL.i,'Pemasukan'],[CL.o,'Pengeluaran']],barChart(s.K,[{n:'Pemasukan',c:CL.i,d:s.inn},{n:'Pengeluaran',c:CL.o,d:s.out}]))
 +`<div class="card"><div class="c b">${AVG[S.per]}</div>${hbar('Pemasukan',st.inn,mx,CL.i)}${hbar('Pengeluaran',st.out,mx,CL.o)}</div>`
 +`<div class="card"><div class="c b" style="margin-bottom:8px">Data Terbanyak</div><div class="row" style="gap:8px;align-items:stretch">${topBox('Pemasukan',st.ti,CL.i)}${topBox('Pengeluaran',st.to,CL.o)}</div></div>`}
/* ---------- halaman grafik keuangan ---------- */
function chartPage(){const s=series(viewIds()),st=stats(s),mx=Math.max(st.inn,st.out),sets=[['Cash',series(grp('cash').map(a=>a.id))],['E-wallet',series(grp('ewallet').map(a=>a.id))],['Tabungan',saveSeries()]];
 const acc3=[['Saldo','saldo'],['Pemasukan','inn'],['Pengeluaran','out']],cols=[CL.s,CL.i,CL.t];
 return head('Grafik Keuangan')+perNav()+`<div class="hero"><b>${AVG[S.per]}</b><div class="big">${rp(st.saldo)}</div><div class="mut">Saldo</div><hr>${hbar('Pemasukan',st.inn,mx,CL.i)}${hbar('Pengeluaran',st.out,mx,CL.o)}</div><h3>Data Terbanyak</h3><div class="row" style="gap:8px;align-items:stretch;margin-bottom:12px">${topBox('Pemasukan',st.ti,CL.i)}${topBox('Pengeluaran',st.to,CL.o)}</div>`
 +chartCard(ringkas(),[[CL.s,'Saldo']],lineChart(s.K,[{n:'Saldo',c:CL.s,d:s.saldo}]))
 +chartCard(ringkas(),[[CL.i,'Pemasukan'],[CL.o,'Pengeluaran']],lineChart(s.K,[{n:'Pemasukan',c:CL.i,d:s.inn},{n:'Pengeluaran',c:CL.o,d:s.out}]))
 +`<div class="car full">${sets.map(([n,x])=>{const t=stats(x),m=Math.max(t.ti.v,t.to.v);return chartCard('Ringkasan '+n,[[CL.s,'Saldo'],[CL.i,'Pemasukan'],[CL.o,'Pengeluaran']],lineChart(x.K,[{n:'Saldo',c:CL.s,d:x.saldo},{n:'Pemasukan',c:CL.i,d:x.inn},{n:'Pengeluaran',c:CL.o,d:x.out}])+`<b>Tertinggi</b>${hbar('Pemasukan',t.ti.v,m,CL.i,t.ti.k)}${hbar('Pengeluaran',t.to.v,m,CL.o,t.to.k)}`)}).join('')}</div>${dots(3)}`
 +`<div class="car full">${acc3.map(([n,key])=>{const rank=sets.map(([g,x])=>[g,Math.max(0,...x[key])]).sort((a,b)=>b[1]-a[1]);return chartCard(`Ringkasan ${n} Akun`,sets.map(([g],i)=>[cols[i],g]),lineChart(sets[0][1].K,sets.map(([g,x],i)=>({n:g,c:cols[i],d:x[key]})))+`<div class="row rank">${[['Tertinggi',CL.i],['Menengah',CL.s],['Terendah',CL.o]].map(([t,c],i)=>`<div class="sp c"><b style="color:${c}">${t}</b><div><b>${rp(rank[i][1])}</b></div><div class="mut">${rank[i][0]}</div></div>`).join('')}</div>`)}).join('')}</div>${dots(3)}`}

/* Kalender aktivitas */
/* ---------- kalender aktivitas ---------- */
const CALM=[['all','Semua'],['cash','Cash'],['ewallet','E-wallet'],['save','Tabungan'],['debt','Hutang & Cicilan'],['bill','Tagihan']];
let calMode=0;
/* kejadian: [tanggal, jenis, judul, keterangan, jumlah, idTransaksi] */
function events(){const m=CALM[calMode][0],r=[],tx=t=>r.push([t.date,t.type,t.type==='trf'?'Transfer':u(cat(t.cat).n),u(acc(t.acc).n)+' · '+t.time,t.amt,t.id]);
 if(m==='all'){S.tx.filter(inA).forEach(tx)}
 else if(m==='cash'||m==='ewallet'){const ids=new Set(grp(m).map(a=>a.id));S.tx.filter(t=>ids.has(t.acc)||ids.has(t.to)).forEach(tx)}
 const linked=new Set(S.tx.map(t=>t.id)),free=id=>m!=='all'||!linked.has(id);
 if(m==='all'||m==='save')S.save.forEach(s=>s.log.forEach(l=>{if(free(l.tx))r.push([l.date,l.amt>0?'in':'out',u(s.n),l.amt>0?'Setoran':'Tarik Dana',Math.abs(l.amt)])}));
 if(m==='all'||m==='debt')S.debt.forEach(d=>{if(d.kind!=='cicilan'&&free(d.tx))r.push([d.date,d.kind==='hutang'?'in':'out',u(d.name),d.kind==='hutang'?'Hutang':'Piutang',d.amt]);d.pays.forEach(p=>{if(free(p.tx))r.push([p.date,d.kind==='piutang'?'in':'out',u(d.name),d.kind==='piutang'?'Terima':'Bayar',p.amt])})});
 if(m==='all'||m==='bill')S.bill.forEach(b=>b.items.forEach(i=>{if(m==='bill'||!i.paid)r.push([i.date,'out',u(b.n),i.paid?'Lunas':'Belum Dibayar',i.amt])}));
 return r}
function calendar(){const[y,m]=calM.split('-').map(Number),first=(new Date(y,m-1,1).getDay()+6)%7,n=new Date(y,m,0).getDate(),ev=events();let h=['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<div class="b">${x}</div>`).join('')+'<div></div>'.repeat(first);
 for(let d=1;d<=n;d++){const s=calM+'-'+pad(d),l=ev.filter(e=>e[0]===s);h+=`<button data-a="day" data-v="${s}" aria-label="${fd(s)}"><span class="${s===today()?'now':l.length?'has':''}">${d}</span><br>${[['in','#4caf50'],['out','#ef4444'],['trf','#2196f3']].map(([k,c])=>l.some(e=>e[1]===k)?`<i class="dot" style="background:${c}"></i>`:'').join('')}</button>`}
 return`<hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div class="row" style="margin-bottom:8px;gap:6px"><button data-a="cal" data-v="-1" aria-label="Bulan sebelumnya">${ico('chevron_left')}</button><b class="sp c">${BL[m-1]} ${y}</b><button class="mode" data-a="calMode">${CALM[calMode][1]}</button><button data-a="cal" data-v="1" aria-label="Bulan berikutnya">${ico('chevron_right')}</button></div><div class="cal">${h}</div><div class="c mut"><i class="dot" style="background:#4caf50"></i> Pemasukan &nbsp;<i class="dot" style="background:#ef4444"></i> Pengeluaran &nbsp;<i class="dot" style="background:#2196f3"></i> Transfer</div>`}
function daySheet(date){sheet(()=>{const l=events().filter(e=>e[0]===date),sum=k=>l.filter(e=>e[1]===k).reduce((s,e)=>s+e[4],0);return title(fdl(date,1))+`<div class="row" style="gap:8px;margin-bottom:8px"><div class="stat in"><div class="row" style="gap:5px;color:var(--g)">${ico('arrow_downward')}Pemasukan</div><b>${rp(sum('in'))}</b></div><div class="stat out"><div class="row" style="gap:5px;color:var(--r)">${ico('arrow_upward')}Pengeluaran</div><b>${rp(sum('out'))}</b></div></div>`+(l.map(e=>`<button class="item" data-a="${e[5]?'txPage':'noop'}" data-v="${e[5]||''}">${box(e[1]==='in'?'arrow_downward':e[1]==='trf'?'swap_horiz':'arrow_upward',e[1]==='in'?'#4caf50':e[1]==='trf'?'#2196f3':'#ef4444')}<span class="sp"><b class="el">${e[2]}</b><div class="mut el">${e[3]}</div></span><b class="nw ${e[1]==='in'?'g':e[1]==='out'?'r':''}">${e[1]==='in'?'+':e[1]==='out'?'-':''}${rp(e[4])}</b></button>`).join('')||empty('Tidak ada aktivitas'))})}

/* Halaman Laporan */
/* ---------- donat & bagian akun ---------- */
const PAL=['#10b981','#f97316','#64748b','#f59e0b','#ec4899','#0ea5e9','#6366f1','#0d9488','#ef4444','#a855f7','#84cc16','#eab308'];
function donut(l,type,t){const c=byCat(l,type),tot=c.reduce((s,x)=>s+x[1],0);let off=0;
 const arcs=c.map(([id,v],i)=>{const p=v/tot*100,s=`<circle r="15.915" cx="21" cy="21" fill="none" stroke="${PAL[i%PAL.length]}" stroke-width="7" stroke-dasharray="${Math.max(0,p-(c.length>1?.6:0))} ${100-p+(c.length>1?.6:0)}" stroke-dashoffset="${25-off}"/>`;off+=p;return s}).join('');
 return`<div class="card"><div class="row" style="align-items:flex-start"><div class="sp"><b style="font-size:14px">${t}</b><div class="mut">${A==='all'?'Semua Akun':u(acc(A).n)} • ${PER[S.per]}</div></div><div style="text-align:right"><div class="mut">TOTAL FILTER</div><b style="font-size:15px;color:#34d399">${rp(tot)}</b></div></div>`+(tot?`<div class="row" style="margin-top:10px"><svg class="donut" viewBox="0 0 42 42">${arcs}</svg><div class="sp">${c.map(([id],i)=>`<div class="row mut" style="gap:7px"><i style="width:9px;height:9px;border-radius:2px;background:${PAL[i%PAL.length]}"></i><span class="el">${u(cat(id).n)}</span></div>`).join('')}</div></div>`:empty('Belum ada data'))+'</div>'}
const section=(t,sub,go_,body)=>`<div class="card"><div class="row"><div class="sp"><b style="font-size:14px">${t}</b><div class="mut">${sub}</div></div><button class="row b" style="gap:2px" ${go_}>Lihat semua${ico('chevron_right')}</button></div>${body}</div>`;
const line2=(a,v,ic,n,s,val,p,foot='')=>`<button class="item" data-a="${a}" data-v="${v}" style="align-items:flex-start">${ic}<span class="sp"><span class="row" style="gap:8px"><b class="sp el">${n}</b><b class="nw">${rp(val)}</b></span><div class="mut">${s}</div>${p==null?'':bar(p)}${foot?`<div class="mut">${foot}</div>`:''}</span></button>`;
let hp='hutang';
function sections(){const all=bal(),gs=(g,t)=>{const tot=gsum(g),l=grp(g);return section(t,'dari '+rp(tot),`data-a="group" data-v="${g}"`,l.map(a=>line2('accPage',a.id,accBox(a),u(a.n),TYPES.find(x=>x[0]===a.type)[1],bal(a.id),Math.max(0,pct(bal(a.id),tot)))).join('')||empty('Belum ada akun'))};
 const sv=S.save.reduce((s,x)=>s+x.bal,0),h=debtSum('hutang'),pi=debtSum('piutang'),dl=S.debt.filter(d=>d.kind===hp),ci=S.debt.filter(d=>d.kind==='cicilan'),bl=bills().filter(x=>!x.paid&&!x.debt);
 const dline=d=>line2('debtPage',d.id,box(d.kind==='cicilan'?'credit_card':d.kind==='piutang'?'north_east':'south_west',d.kind==='cicilan'?'#f48fb1':d.kind==='piutang'?'#7fca86':'#e8726f'),u(d.name),insStat0(d),left(d),pct(paid(d),d.amt),`${rp(paid(d))} dari ${rp(d.amt)}`);
 return gs('cash','Cash')+gs('ewallet','E-wallet')
 +section('Tabungan','dari '+rp(sv),'data-a="go" data-v="save"',S.save.map(x=>line2('savePage',x.id,svIcon(x),u(x.n),x.target?'Target '+rp(x.target):'Tanpa target',x.bal,x.target?pct(x.bal,x.target):null)).join('')||empty('Belum ada tabungan'))
 +`<div class="card"><div class="row"><b class="sp" style="font-size:14px">Ringkasan Hutang Piutang</b><button class="row b" style="gap:2px" data-a="go" data-v="debts">Lihat semua${ico('chevron_right')}</button></div><div class="row card" style="margin:12px 0 10px">${box(h>pi?'north':'south',h>pi?'#ef5350':'#7fca86')}<div><div class="lab">${h>=pi?'Neto hutang':'Neto piutang'}</div><b class="${h>pi?'r':'g'}" style="font-size:15px">${rp(Math.abs(h-pi))}</b></div></div><div class="row" style="align-items:stretch">${[['#e8726f','Hutang Saya',h,'r','hutang'],['#7fca86','Piutang Saya',pi,'g','piutang']].map(([c,t,v,k,f])=>`<div class="sp card" style="margin:0">${box('paid',c)}<div class="mut" style="margin-top:8px">${t}</div><b>${rp(v)}</b><div class="mut ${k}">${S.debt.filter(d=>d.kind===f&&left(d)).length} belum lunas</div></div>`).join('')}</div><div style="margin-top:12px">${tabs('hp',[['hutang','Hutang'],['piutang','Piutang']],hp)}</div>${dl.map(dline).join('')||empty('Belum ada data')}</div>`
 +section('Cicilan','dari '+rp(ci.reduce((s,d)=>s+left(d),0)),'data-a="go" data-v="debts"',ci.map(dline).join('')||empty('Belum ada cicilan'))
 +section('Tagihan','dari '+rp(bl.reduce((s,x)=>s+x.amt,0)),'data-a="go" data-v="bills"',bl.map(x=>line2('billPage',x.bill,billBox(x.icon),u(x.name),(x.date<today()?'Terlambat · ':'')+fd(x.date),x.amt,null)).join('')||empty('Tidak ada tagihan'))}
/* ---------- laporan ---------- */
function report(){const l=inP(),[i,o]=flow(l),net=i-o,ratio=Math.max(0,pct(net,i)),co=byCat(l,'out'),ci=byCat(l,'in'),st=stats(series(viewIds()));
 const h=`<div class="top">${accBtn()}</div>${perNav()}${tabs('tab',[['ikh','Ikhtisar'],['out','Pengeluaran'],['in','Pemasukan']],tab)}`;
 if(tab!=='ikh'){const c=byCat(l,tab),tot=c.reduce((s,x)=>s+x[1],0);return h+`<div class="card">Total ${tab==='in'?'Pemasukan':'Pengeluaran'}<div class="big">${rp(tot)}</div><div class="bar" style="height:11px;gap:2px">${c.map(([id,v])=>`<i style="width:${pct(v,tot)}%;background:${cat(id).c}"></i>`).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 18px">${c.map(([id,v])=>`<div class="row mut" style="gap:6px"><i class="dot" style="background:${cat(id).c}"></i><span class="sp">${u(cat(id).n)}</span><b style="color:var(--tx)">${p1(pct(v,tot))}</b></div>`).join('')}</div></div>`+topCat(l,tab,'Rincian per Kategori')}
 const health=!i&&!o?'Belum ada data':ratio>=30?'Sangat Baik':ratio>=10?'Baik':net>=0?'Cukup':'Perlu Perhatian';
 const hc=(ic,t,v,p,c,foot)=>`<div class="hero dark"><div class="row">${box(ic)}<b>${t}</b></div><div class="big">${v}</div>${bar(p,c)}<div class="mut">${foot}</div></div>`;
 const line=(t,v,c)=>`<div class="row mut" style="margin-top:4px"><span style="width:74px">${t}</span><div class="sp">${bar(pct(v,Math.max(i,o)),c)}</div><b style="color:var(--tx)">${rp(v)}</b></div>`,mx=Math.max(st.inn,st.out);
 return h+`<div class="car"><div class="hero"><div class="row"><b class="sp">Arus Kas Bersih</b><span class="badge">${net>=0?'Surplus':'Defisit'}</span></div><div class="big">${net>=0?'+ ':''}${rp(net)}</div><div class="mut">${p1(pct(net,i))} dari pendapatan</div><hr>${line('Pemasukan',i,'#86efac')}${line('Pengeluaran',o,'var(--r)')}</div>
 ${hc('monitor_heart','Kesehatan Finansial',health,ratio,'var(--g)',`Rasio Tabungan <b style="color:var(--tx)">${p1(ratio)}</b>`)}
 <div class="hero dark"><div class="row">${box('calendar_month')}<b>${AVG[S.per]}</b></div><div class="big">${rp(st.saldo)}</div><div class="mut">Saldo</div>${hbar('Pemasukan',st.inn,mx,CL.i)}${hbar('Pengeluaran',st.out,mx,CL.o)}</div>
 ${hc('military_tech','Kategori Teratas',co[0]?u(cat(co[0][0]).n):'-',co[0]?pct(co[0][1],o):0,'var(--soft)',`Pengeluaran Teratas <b style="color:var(--tx)">${rp(co[0]?.[1]||0)}</b> &nbsp; Pemasukan Teratas <b style="color:var(--tx)">${ci[0]?u(cat(ci[0][0]).n):'-'}</b>`)}</div>${dots(4)}`
 +cashflow()
 +`<div class="card"><button class="row" data-a="calToggle" style="width:100%">${box('calendar_today','#5d7fd0')}<span class="sp"><b>Kalender Aktivitas</b><div class="mut">Lihat hari-hari dengan catatan transaksi</div></span>${ico(calOpen?'expand_less':'expand_more')}</button>${calOpen?calendar():''}</div>
 <div class="card"><b style="font-size:14px">Ringkasan</b><div class="quad">${[['#7fca86','Pemasukan',rp(i)],['#e8726f','Pengeluaran',rp(o)],['','Transaksi',l.length],['','Rasio Tabungan',p1(ratio)]].map(([c,k,v])=>`<div><div class="mut">${c?`<i class="dot" style="background:${c};width:8px;height:8px"></i> `:''}${k}</div><b>${v}</b></div>`).join('')}</div></div>`
 +donut(l,'in','Arus Kategori Pemasukan')+donut(l,'out','Arus Kategori Pengeluaran')
 +topCat(l,'in','Pemasukan Teratas',1)+topCat(l,'out','Pengeluaran Teratas',1)+sections()}
