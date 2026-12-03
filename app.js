"use strict";
/* SIJAGA BMN v2 – aplikasi web (PWA) pemeliharaan BMN */
const $=id=>document.getElementById(id), S=window.SIJAGAData;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const BIDANG=["TATA USAHA","TIKKIM","INTELDAKIM","YANVERDOKJAL","INTALTUSKIM"];
const KONDISI=["Baik","Perlu Pemeliharaan","Dalam Perbaikan","Rusak"];
const ACCOUNTS={admin:{hash:"7013f43e8cfbd52362047de4dfc773e21fc820f0befd2c8f619a63cc460be564",name:"Admin",role:"Pengelola BMN",del:true},petugas:{hash:"2917373bf2a51fbe8cf50b60235f6060c73e4c031e654fe4c60ee8671bd121c5",name:"Petugas BMN",role:"Petugas Lapangan",del:false}};
async function sha256(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const DEFAULT_A=[{k:"AST-001",n:"AC Panasonic TU",b:"TATA USAHA",l:"Tata Usaha",c:"Baik",t:"2024",e:"AC ruang TU"},{k:"AST-002",n:"Printer Epson",b:"YANVERDOKJAL",l:"Dokjal",c:"Perlu Pemeliharaan",t:"2023",e:"Printer operasional"}];

let A=S.read("sijaga_assets",null)||DEFAULT_A, R=S.read("sijaga_maintenance",[]), D=S.read("sijaga_damage",[]), H=S.read("sijaga_history",[]);
let P="mingguan", editIdx=null, pendingPhoto="", user=null;
const save=()=>{S.write("sijaga_assets",A);S.write("sijaga_maintenance",R);S.write("sijaga_damage",D);S.write("sijaga_history",H)};
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const badge=s=>`<span class="badge ${["Baik","Barang Selesai","Sudah Diperbaiki"].includes(s)?"good":["Rusak","Dalam Perbaikan"].includes(s)?"bad":"warn"}">${esc(s)}</span>`;
const findA=k=>A.find(a=>String(a?.k??"").toLowerCase()===String(k).trim().toLowerCase());
const canDel=()=>!!user?.del;
function msg(x){const t=$("toast");t.textContent=x;t.style.display="block";clearTimeout(msg.t);msg.t=setTimeout(()=>t.style.display="none",2500)}
function hist(k,b,a,s,e){H.push({w:new Date().toLocaleString("id-ID"),k,b,a,s,e,p:user?.name||"Admin"})}

/* ---------- Login ---------- */
function enter(acc){user=acc;$("who").textContent=acc.name;$("userRole").textContent=acc.role;$("login").style.display="none";$("app").style.display="block";render()}
$("loginForm").onsubmit=async e=>{e.preventDefault();const id=$("uid").value.trim().toLowerCase(),acc=ACCOUNTS[id];
 if(acc&&await sha256($("pwd").value)===acc.hash){sessionStorage.sijagaUser=id;enter(acc)}else alert("ID atau password salah")};
function logout(){sessionStorage.removeItem("sijagaUser");location.reload()}
$("logoutBtn").onclick=logout;
$("userRole").parentElement.onclick=()=>{if(innerWidth<=760&&confirm("Keluar dari aplikasi?"))logout()};
if(ACCOUNTS[sessionStorage.sijagaUser])enter(ACCOUNTS[sessionStorage.sijagaUser]);

/* ---------- Navigasi & modal ---------- */
$("nav").onclick=e=>{const b=e.target.closest("button[data-page]");if(!b)return;
 document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$(b.dataset.page).classList.add("active");
 document.querySelectorAll(".nav button").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("title").textContent=b.innerText.trim();scrollTo(0,0)};
function openM(id){
 if(id==="rawatM"){if(!$("rt").value)$("rt").value=today();if($("frbid").value)$("rb").value=$("frbid").value}
 if(id==="rusakM"){if(!$("lt").value)$("lt").value=today();if($("flbid").value)$("lb").value=$("flbid").value}
 if(id==="asetM"&&editIdx===null){$("asetMT").textContent="Tambah Aset";if($("fbid").value)$("ab").value=$("fbid").value}
 $(id).classList.add("show")}
function closeM(id){$(id).classList.remove("show");if(id==="asetM"){editIdx=null;$("ak").readOnly=false;clearPhoto();$("asetForm").reset()}}
document.addEventListener("click",e=>{const o=e.target.closest("[data-open]");if(o)openM(o.dataset.open);const c=e.target.closest("[data-close]");if(c)closeM(c.dataset.close);if(e.target.classList.contains("modal"))closeM(e.target.id)});
function codeToBidang(inp,sel){const a=findA(inp.value);if(a)sel.value=a.b}
$("rk").oninput=()=>codeToBidang($("rk"),$("rb"));$("lk").oninput=()=>codeToBidang($("lk"),$("lb"));

/* ---------- Filter ---------- */
["search","fbid","fkond","frbid","flbid","fh"].forEach(i=>$(i).addEventListener("input",render));
$("period").onclick=e=>{const b=e.target.closest("button");if(!b)return;P=b.dataset.p;document.querySelectorAll("#period button").forEach(y=>y.classList.toggle("on",y===b));render()};
function inPeriod(s){if(P==="semua")return true;const d=new Date(s+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);const diff=Math.round((n-d)/864e5);
 if(P==="mingguan")return diff>=-1&&diff<=6;if(P==="bulanan")return d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear();return d.getFullYear()===n.getFullYear()}

/* ---------- Render ---------- */
const delBtn=(a,v)=>`<button class="delete" data-act="${a}" data-i="${esc(v)}">Hapus</button>`;
function render(){
 if(!user)return;
 $("s1").textContent=A.length;$("s2").textContent=A.filter(x=>x.c==="Baik").length;$("s3").textContent=A.filter(x=>x.c==="Perlu Pemeliharaan").length;$("s4").textContent=A.filter(x=>["Rusak","Dalam Perbaikan"].includes(x.c)).length;
 $("dash").innerHTML=A.map(x=>`<tr><td>${esc(x.k)}</td><td>${esc(x.n)}</td><td>${esc(x.b)}</td><td>${badge(x.c)}</td></tr>`).join("")||`<tr><td colspan=4>Belum ada aset.</td></tr>`;
 $("bidangBars").innerHTML=BIDANG.map(b=>{const n=A.filter(a=>a.b===b).length;return`<div class="bar"><b>${b}</b> · ${n}<div><i style="width:${A.length?n/A.length*100:0}%"></i></div></div>`}).join("");
 $("kodeList").innerHTML=A.map(a=>`<option value="${esc(a.k)}">${esc(a.n)}</option>`).join("");
 const q=$("search").value.toLowerCase(),b=$("fbid").value,kd=$("fkond").value;
 const fa=A.map((x,i)=>({x,i})).filter(({x})=>((x.k??"")+" "+(x.n??"")+" "+(x.l??"")).toLowerCase().includes(q)&&(!b||x.b===b)&&(!kd||x.c===kd));
 $("asetCount").textContent=`${fa.length} dari ${A.length} aset`;
 $("asetT").innerHTML=fa.map(({x,i})=>`<tr><td>${x.photo?`<img class="photo-cell" src="${esc(x.photo)}" alt="Foto">`:`<div class="photo-empty">Tidak ada</div>`}</td><td>${esc(x.k)}</td><td>${esc(x.n)}</td><td>${esc(x.b)}</td><td>${esc(x.l)}</td><td>${esc(x.t||"-")}</td><td>${badge(x.c)}</td><td class="act"><button data-act="edit" data-i="${i}">Ubah</button>${delBtn("del-aset",i)}</td></tr>`).join("")||`<tr><td colspan=8>Data aset tidak ditemukan.</td></tr>`;
 const rb=$("frbid").value;
 $("rawatT").innerHTML=R.map((x,i)=>({x,i})).filter(({x})=>inPeriod(x.t)&&(!rb||x.b===rb)).sort((a,b)=>b.x.t.localeCompare(a.x.t)).map(({x,i})=>`<tr><td>${esc(x.t)}</td><td>${esc(x.k)}</td><td>${esc(x.b)}</td><td>${esc(x.g)}</td><td>${esc(x.p)}</td><td>${badge(x.s)}</td><td>${esc(x.e)}</td><td>${delBtn("del-rawat",i)}</td></tr>`).join("")||`<tr><td colspan=8>Belum ada data pada periode ini. Pilih "Semua" untuk melihat seluruh data.</td></tr>`;
 const lb=$("flbid").value;
 $("rusakT").innerHTML=D.map((x,i)=>({x,i})).filter(({x})=>!lb||x.b===lb).reverse().map(({x,i})=>`<tr><td>${esc(x.t)}</td><td>${esc(x.k)}</td><td>${esc(x.b)}</td><td>${esc(x.e)}</td><td>${badge(x.s)}</td><td>${esc(x.i||"-")}</td><td>${delBtn("del-rusak",i)}</td></tr>`).join("")||`<tr><td colspan=7>Belum ada laporan kerusakan.</td></tr>`;
 const hf=$("fh").value;
 $("histT").innerHTML=H.map((x,i)=>({x,i})).filter(({x})=>!hf||x.s===hf).reverse().map(({x,i})=>`<tr><td>${esc(x.w)}</td><td>${esc(x.k)}</td><td>${esc(x.b)}</td><td>${esc(x.a)}</td><td>${badge(x.s)}</td><td>${esc(x.e)}</td><td>${esc(x.p)}</td><td>${delBtn("del-hist",i)}</td></tr>`).join("")||`<tr><td colspan=8>Belum ada riwayat.</td></tr>`;
 $("storeInfo").textContent=`Tersimpan: ${A.length} aset · ${R.length} pemeliharaan · ${D.length} laporan kerusakan · ${H.length} riwayat · ${A.filter(a=>a.photo).length} foto.`;
 renderCalendar();
}

/* ---------- Aksi tabel (edit/hapus) ---------- */
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act,v=b.dataset.i;
 if(a==="edit")return editAsset(+v);
 if(!canDel())return alert("Akun Petugas tidak dapat menghapus data. Silakan hubungi Admin.");
 if(a==="del-aset"){const x=A[+v];if(!x||!confirm(`Hapus aset ${x.k||"(tanpa kode)"} - ${x.n||"(tanpa nama)"}?${x.k?"\nData pemeliharaan, kerusakan, dan riwayat terkait juga dihapus.":""}`))return;
  A=A.filter(z=>z!==x);if(x.k){R=R.filter(r=>r.k!==x.k);D=D.filter(d=>d.k!==x.k);H=H.filter(h=>h.k!==x.k)}msg("Aset dihapus")}
 else{const arr={"del-rawat":R,"del-rusak":D,"del-hist":H}[a],i=+v;if(!arr[i]||!confirm(`Hapus data ${arr[i].k}?`))return;arr.splice(i,1);msg("Data dihapus")}
 save();render()});

/* ---------- Foto (dikompres agar hemat penyimpanan) ---------- */
$("ap").onchange=e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{const img=new Image();img.onload=()=>{const s=Math.min(1,640/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*s;c.height=img.height*s;c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  pendingPhoto=c.toDataURL("image/jpeg",.72);$("photoPreview").src=pendingPhoto;$("photoPreview").classList.add("show")};img.src=r.result};r.readAsDataURL(f)};
function clearPhoto(){pendingPhoto="";$("photoPreview").removeAttribute("src");$("photoPreview").classList.remove("show");$("ap").value=""}

/* ---------- Form aset ---------- */
function editAsset(i){const x=A[i];if(!x)return;editIdx=i;$("asetMT").textContent="Ubah Aset";
 $("ak").value=x.k||"";$("ak").readOnly=!!x.k;$("an").value=x.n||"";$("ab").value=BIDANG.includes(x.b)?x.b:BIDANG[0];$("al").value=x.l||"";$("ac").value=KONDISI.includes(x.c)?x.c:"Baik";$("at").value=x.t||"";$("ae").value=x.e||"";
 pendingPhoto=x.photo||"";if(pendingPhoto){$("photoPreview").src=pendingPhoto;$("photoPreview").classList.add("show")}openM("asetM")}
$("asetForm").onsubmit=e=>{e.preventDefault();const k=$("ak").value.trim();
 const v={k,n:$("an").value.trim(),b:$("ab").value,l:$("al").value.trim(),c:$("ac").value,t:$("at").value,e:$("ae").value.trim()};if(pendingPhoto)v.photo=pendingPhoto;
 if(editIdx!==null){const x=A[editIdx];if(!x.k&&findA(k))return alert("Kode aset sudah digunakan.");const old=x.c;Object.assign(x,v);if(!pendingPhoto)delete x.photo;hist(x.k,x.b,"Perubahan data aset",x.c,old!==x.c?`Kondisi ${old} → ${x.c}`:"Data aset diperbarui.");msg("Aset diperbarui")}
 else{if(findA(k))return alert("Kode aset sudah digunakan.");A.push(v);hist(v.k,v.b,"Penambahan aset",v.c,"Data aset baru berhasil dicatat.");msg("Aset berhasil ditambahkan")}
 save();closeM("asetM");render()};

/* ---------- Pemeliharaan & kerusakan (kondisi aset ikut diperbarui) ---------- */
$("rawatForm").onsubmit=e=>{e.preventDefault();const a=findA($("rk").value);if(!a)return alert("Kode aset tidak ditemukan. Pilih kode aset yang sudah terdaftar.");
 const x={k:a.k,t:$("rt").value,b:a.b,g:$("rg").value.trim(),p:$("rp").value.trim(),s:$("rs").value,e:$("re").value.trim()};
 R.push(x);a.c=x.s==="Barang Selesai"?"Baik":"Dalam Perbaikan";hist(x.k,x.b,x.g,x.s,x.e);save();closeM("rawatM");$("rawatForm").reset();render();msg("Pemeliharaan disimpan, kondisi aset diperbarui")};
$("rusakForm").onsubmit=e=>{e.preventDefault();const a=findA($("lk").value);if(!a)return alert("Kode aset tidak ditemukan. Pilih kode aset yang sudah terdaftar.");
 const x={k:a.k,t:$("lt").value,b:a.b,s:$("ls").value,e:$("le").value.trim(),i:$("li").value.trim()};
 D.push(x);a.c={"Rusak":"Rusak","Menunggu Perbaikan":"Rusak","Dalam Pemeliharaan":"Dalam Perbaikan","Sudah Diperbaiki":"Baik"}[x.s];
 hist(x.k,x.b,"Laporan kerusakan",x.s,`Kerusakan: ${x.e}. Tindak lanjut: ${x.i||"belum ada"}`);save();closeM("rusakM");$("rusakForm").reset();render();msg("Laporan kerusakan disimpan, kondisi aset diperbarui")};

/* ---------- Kalender ---------- */
let cur=new Date();cur.setDate(1);let selDate=today();
const dk=(y,m,d)=>`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
document.addEventListener("click",e=>{const c=e.target.closest("[data-cal]");if(c){cur.setMonth(cur.getMonth()+ +c.dataset.cal);renderCalendar()}
 const d=e.target.closest("[data-date]");if(d){selDate=d.dataset.date;renderCalendar()}});
function renderCalendar(){
 const y=cur.getFullYear(),m=cur.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),has=new Set(R.map(x=>x.t)),td=today();let c="";
 $("calendarMonth").textContent=new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric"}).format(cur);
 for(let i=0;i<first;i++)c+='<span class="calendar-empty"></span>';
 for(let d=1;d<=days;d++){const k=dk(y,m,d);c+=`<button type="button" class="calendar-day ${has.has(k)?"has-event":""} ${k===selDate?"is-selected":""} ${k===td?"is-today":""}" data-date="${k}">${d}${has.has(k)?"<i></i>":""}</button>`}
 $("calendarGrid").innerHTML=c;
 $("calendarDayTitle").textContent="Jadwal · "+new Date(selDate+"T00:00:00").toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const ev=R.filter(x=>x.t===selDate);
 $("calendarEvents").innerHTML=ev.length?ev.map(x=>`<div class="calendar-event"><span class="event-dot"></span><div><b>${esc(x.g)}</b><small>${esc(x.k)} · ${esc(x.b)} · ${esc(x.p)}</small></div><em>${esc(x.s)}</em></div>`).join(""):'<p class="muted">Belum ada jadwal pemeliharaan pada tanggal ini.</p>'}

/* ---------- Excel: ekspor, template, impor ---------- */
const HDR={aset:["Kode","Nama","Bidang","Lokasi","Kondisi","Tahun","Keterangan"],rawat:["Tanggal","Kode","Bidang","Kegiatan","Pelaksana","Status","Keterangan"],rusak:["Tanggal","Kode","Bidang","Kerusakan","Status","Tindak Lanjut"],hist:["Waktu","Kode","Bidang","Aktivitas","Status","Keterangan","Petugas"]};
function sheet(h,rows,w){const ws=XLSX.utils.aoa_to_sheet([h,...rows]);ws["!cols"]=w.map(n=>({wch:n}));ws["!autofilter"]={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(rows.length,1),c:h.length-1}})};return ws}
function buildWB(){
 const wb=XLSX.utils.book_new(),n=A.length+1;
 const sum=[["RINGKASAN DATA BMN – SIJAGA BMN KANIM JAKARTA BARAT"],["Diekspor",new Date().toLocaleString("id-ID")],[],["Bidang",...KONDISI,"Total"]];
 BIDANG.forEach((b,i)=>{const r=5+i;sum.push([b,...KONDISI.map((_,j)=>({t:"n",f:`COUNTIFS('Data Aset'!$C$2:$C$${n+500},$A${r},'Data Aset'!$E$2:$E$${n+500},${String.fromCharCode(66+j)}$4)`})),{t:"n",f:`SUM(B${r}:E${r})`}])});
 const tr=5+BIDANG.length;sum.push(["TOTAL",...["B","C","D","E","F"].map(c=>({t:"n",f:`SUM(${c}5:${c}${tr-1})`}))]);
 const ws0=XLSX.utils.aoa_to_sheet(sum);ws0["!cols"]=[{wch:20},{wch:10},{wch:20},{wch:18},{wch:10},{wch:10}];
 XLSX.utils.book_append_sheet(wb,ws0,"Ringkasan");
 XLSX.utils.book_append_sheet(wb,sheet(HDR.aset,A.map(a=>[a.k,a.n,a.b,a.l,a.c,a.t?+a.t:"",a.e||""]),[12,28,16,18,20,8,34]),"Data Aset");
 XLSX.utils.book_append_sheet(wb,sheet(HDR.rawat,R.map(x=>[x.t,x.k,x.b,x.g,x.p,x.s,x.e]),[12,12,16,26,18,20,40]),"Pemeliharaan");
 XLSX.utils.book_append_sheet(wb,sheet(HDR.rusak,D.map(x=>[x.t,x.k,x.b,x.e,x.s,x.i||""]),[12,12,16,36,20,36]),"Kerusakan");
 XLSX.utils.book_append_sheet(wb,sheet(HDR.hist,H.map(x=>[x.w,x.k,x.b,x.a,x.s,x.e,x.p]),[20,12,16,26,20,44,16]),"Riwayat");
 return wb}
const stamp=()=>today();
$("btnXlsx").onclick=$("quickExport").onclick=()=>{XLSX.writeFile(buildWB(),`SIJAGA-BMN-${stamp()}.xlsx`);msg("File Excel diunduh")};
$("btnTpl").onclick=()=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,sheet(HDR.aset,[["AST-003","Laptop Lenovo","INTELDAKIM","Ruang Inteldakim","Baik",2024,"CONTOH – hapus baris ini"]],[12,28,16,18,20,8,34]),"Data Aset");XLSX.writeFile(wb,"Template-Impor-Aset-SIJAGA.xlsx")};
$("btnImp").onclick=()=>$("fileXlsx").click();
$("fileXlsx").onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value="";
 try{const wb=XLSX.read(await f.arrayBuffer(),{type:"array"}),ws=wb.Sheets["Data Aset"]||wb.Sheets[wb.SheetNames[0]];
  const rows=XLSX.utils.sheet_to_json(ws,{defval:""});let add=0,dup=0,bad=0;
  const g=(r,...ks)=>{for(const k of ks){const f=Object.keys(r).find(x=>x.trim().toLowerCase()===k);if(f&&String(r[f]).trim()!=="")return String(r[f]).trim()}return""};
  rows.forEach(r=>{const k=g(r,"kode","kode aset"),n=g(r,"nama","nama barang");if(!k||!n){bad++;return}if(findA(k)){dup++;return}
   let b=g(r,"bidang").toUpperCase();if(!BIDANG.includes(b))b=BIDANG[0];let c=g(r,"kondisi");c=KONDISI.find(x=>x.toLowerCase()===c.toLowerCase())||"Baik";
   const v={k,n,b,l:g(r,"lokasi")||"-",c,t:g(r,"tahun","tahun perolehan"),e:g(r,"keterangan")};A.push(v);hist(k,b,"Penambahan aset (impor Excel)",c,"Diimpor dari "+f.name);add++});
  save();render();alert(`Impor selesai.\nDitambahkan: ${add}\nKode sudah ada (dilewati): ${dup}\nBaris tidak valid (kode/nama kosong): ${bad}`)}
 catch(err){console.error(err);alert("File tidak dapat dibaca. Gunakan .xlsx/.csv sesuai template.")}};

/* ---------- Cadangan JSON ---------- */
$("btnJson").onclick=()=>{const blob=new Blob([JSON.stringify({v:2,assets:A,maintenance:R,damage:D,history:H})],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`SIJAGA-cadangan-${stamp()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
$("btnRestore").onclick=()=>$("fileJson").click();
$("fileJson").onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value="";
 try{const d=JSON.parse(await f.text());if(!Array.isArray(d.assets))throw 0;if(!confirm("Pulihkan cadangan? Data saat ini akan DIGANTI."))return;
  A=d.assets;R=d.maintenance||[];D=d.damage||[];H=d.history||[];save();render();msg("Cadangan dipulihkan")}catch{alert("File cadangan tidak valid.")}};

/* ---------- PWA ---------- */
let deferred;addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true};
const net=()=>{$("netState").textContent=navigator.onLine?"":"· 📴 Mode offline";$("netState").className="net"+(navigator.onLine?"":" off")};
addEventListener("online",net);addEventListener("offline",net);net();
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js").catch(console.warn);
if(!S.read("sijaga_assets",null))save();
