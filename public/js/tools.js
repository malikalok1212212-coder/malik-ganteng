/* Modul tool: pembangun tampilan tiap jenis tool + daftar tool lengkap. Dimuat saat tool dibuka (lihat loadMod di core.js).
   Tambah tool baru di array TOOLS_FULL, lalu jalankan `npm run sync` agar daftar ringkas di core.js ikut diperbarui. */
function emailTool(id,btn){return `<label for="e">Email akun</label><input id="e" type="email" inputmode="email" autocomplete="off" placeholder="nama@email.com">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">${btn}</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`}
function scCard(res,j){const s=j.sc;if(!s||!s.embed)return false;
 const emb='https://w.soundcloud.com/player/?url='+encodeURIComponent(s.embed)+'&color=%23ff7a1a&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&visual=false';
 res.innerHTML=`<div class="out scc">${s.thumb?`<img class="scth" src="${esc(s.thumb)}" alt="" loading="lazy">`:''}<div class="scb"><b>${esc(s.title||'Lagu SoundCloud')}</b>${s.desc?`<small>${esc(s.desc)}</small>`:''}</div><iframe class="scpl" title="Pemutar SoundCloud" src="${esc(emb)}" allow="autoplay" loading="lazy"></iframe>${s.audio?`<audio controls preload="none" src="${esc(s.audio)}"></audio>`:''}<div class="row"><a class="btn primary" href="${esc(s.embed)}" target="_blank" rel="noopener noreferrer">Buka di SoundCloud</a>${s.audio?`<a class="btn" href="${esc(s.audio)}" download target="_blank" rel="noopener noreferrer">Unduh MP3</a>`:''}</div>${s.audio?'':'<p class="hint">SoundCloud tidak memberi file MP3 untuk lagu ini, jadi lagu hanya bisa diputar lewat pemutar di atas.</p>'}</div>`;return true}
function emailInit(r,id,showLink,check){
 const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),e=$(r,'#e');
 const run=async()=>{const v=e.value.trim();const bad=check?check(v):(v?'':'Isi email terlebih dahulu.');if(bad){m.className='msg bad';m.textContent=bad;return}
  go.disabled=true;m.className='msg';m.textContent='Memproses...';res.innerHTML='';
  const j=await api(id,v,$(r,'#k').value);go.disabled=false;
  if(!j.ok){m.className='msg bad';m.textContent=j.error||'Gagal.';if(j.code===401)$(r,'#ac').style.display='block';return}
  m.className='msg good';
  if(id==='spotify-play'&&j.tracks&&spotCard(res,j)){m.textContent='Pilih lagu atau tekan tombol putar.';return}
  if(id==='soundcloud-dl'&&scCard(res,j)){m.textContent='Tekan tombol putar di pemutar.';return}
  if(showLink&&j.link){m.textContent='Link siap dipakai.';res.innerHTML=`<div class="out"><p class="okt"><span class="rck">✓</span>Hasil sudah siap. Ketuk tombol di bawah untuk membuka atau menyalinnya.</p><div class="row"><button class="primary" id="cp">Salin link</button><a class="btn" href="${esc(j.link)}" target="_blank" rel="noopener noreferrer">Buka link</a>${(()=>{const mk=(cleanFlat(j.data).find(x=>String(x[1])===String(j.link))||[])[2];return mediaBtn(mk,j.link,'',['aio-dl','tiktok-dl','youtube-dl','capcut-dl','fb-dl','ig-dl','dailymotion-dl'].includes(id)?'video':'',true)})()}${AUTH.user&&/^https:/.test(j.link)?'<button id="sh">Bagikan ke chat</button>':''}</div></div>`;{const cf=cleanFlat(j.data);if(cf.filter(x=>/^https?:\/\//.test(String(x[1]))).length>1)res.innerHTML+='<div class="out"><dl>'+cf.map(x=>/^https?:\/\//.test(String(x[1]))?`<dt>${esc(x[0])}</dt><dd><a href="${esc(x[1])}" target="_blank" rel="noopener noreferrer">Buka / unduh</a>${mediaBtn(x[2],x[1],'','',false,x[0])}</dd>`:`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')+'</dl></div>'}$(r,'#cp').onclick=x=>copy(j.link,x.target);const sh=$(r,'#sh');if(sh)sh.onclick=async x=>{x.target.disabled=true;const q=await chat({text:String(j.link).slice(0,500)});x.target.disabled=false;x.target.textContent=q.ok?'Terkirim ke chat':'Gagal, coba lagi'};}
  else{m.textContent=showLink?'Permintaan berhasil, tetapi provider tidak mengirim link. Lihat detail di bawah.':'Data ditemukan.';
   if((id==='tiktok-stalker'||id==='ig-stalker')&&stalkCard(res,j.data))return;
   if(id==='ff-stalker'&&ffCard(res,j.data))return;
   if(id==='cek-situs'&&siteCard(res,j.data))return;
   resCard(res,j.data||{},id)}};
 go.onclick=run;e.onkeydown=ev=>{if(ev.key==='Enter')run()}}


// Spotify Play: pemutar bergaya aplikasi Spotify (Now Playing) + Dynamic Island.
const SPN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
SPPV='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h2.5v14H6zM19 5v14L9.5 12z"/></svg>',
SPNX='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 5H18v14h-2.5zM5 5l9.5 7L5 19z"/></svg>',
SPSV=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>',
SPSH=SPSV('<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>'),
SPRP=SPSV('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/>'),
SPR1=SPSV('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/><path d="M11 10l1.4-1v6.5" stroke-width="1.8"/>'),
SPHT=SPSV('<path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.4 5 6.6 5c2 0 3.5 1 5.4 3 1.9-2 3.4-3 5.4-3 3.2 0 5.1 3 3.9 6.3-1.8 4.6-9.3 9.2-9.3 9.2z"/>'),
SPXI=SPSV('<path d="M6 6l12 12M18 6L6 18"/>'),
SPLK={get(){try{const a=JSON.parse(localStorage.getItem('mt_spk_like')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},set(a){try{localStorage.setItem('mt_spk_like',JSON.stringify(a.slice(-300)))}catch(e){}}},
SPG={stop:null},SPCC=new Map();
// Warna dominan cover (kanvas 24x24, piksel jenuh dibobot lebih besar). Bila server cover tidak mengizinkan CORS, kembali ke latar cover buram.
function spTint(u,cb){if(!u){cb(null);return}if(SPCC.has(u)){cb(SPCC.get(u));return}
 const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';
 im.onload=()=>{let r=null;try{const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,24,24);const d=x.getImageData(0,0,24,24).data;let R=0,G=0,B=0,W=0;
  for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),sat=mx?(mx-mn)/mx:0,w=Math.max(.02,.15+sat*sat*2-(mx>40?0:.1));R+=d[i]*w;G+=d[i+1]*w;B+=d[i+2]*w;W+=w}
  if(W){R/=W;G/=W;B/=W;const m=Math.max(R,G,B)||1,k=m<70?70/m:Math.min(1,150/m);r=[Math.min(255,Math.round(R*k)),Math.min(255,Math.round(G*k)),Math.min(255,Math.round(B*k))]}}catch(e){r=null}
  SPCC.set(u,r);cb(r)};
 im.onerror=()=>{SPCC.set(u,null);cb(null)};im.src=u}
// Dynamic Island: pil hitam di atas layar. Ringkas = cover + equalizer; ketuk (atau ganti lagu) = membesar dengan kontrol.
const SPI=(()=>{let el=null,ctl=null,tm=0,open=false;
 const q=s=>el.querySelector(s),fm=s=>{s=Math.floor(s);return isFinite(s)&&s>=0?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'0:00'};
 const img=(n,u)=>{n.innerHTML=u?`<img src="${esc(u)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:''};
 const collapse=()=>{clearTimeout(tm);open=false;if(el){el.classList.remove('open');el.setAttribute('aria-expanded','false')}};
 const expand=ms=>{if(!el)return;open=true;el.classList.add('open');el.setAttribute('aria-expanded','true');clearTimeout(tm);tm=setTimeout(collapse,ms||5000)};
 const mk=()=>{if(el)return;el=document.createElement('div');el.className='dyn';el.setAttribute('role','region');el.setAttribute('aria-label','Sedang diputar');el.setAttribute('aria-expanded','false');
  el.innerHTML=`<div class="dyc"><span class="dyi"><span class="dci"></span></span><span class="dyw" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div><div class="dye"><button type="button" class="dyx" aria-label="Tutup pemutar">${SPXI}</button><div class="dyh"><span class="dyi dyl"><span class="dci"></span></span><div><b class="dti"></b><span class="dta"></span></div></div><div class="dyb"><span class="dtc">0:00</span><div class="dpb"><i></i></div><span class="dtd">0:00</span></div><div class="dyk"><button type="button" class="dkp" aria-label="Sebelumnya">${SPPV}</button><button type="button" class="dkl" aria-label="Putar">${PLI}</button><button type="button" class="dkn" aria-label="Berikutnya">${SPNX}</button></div></div>`;
  let sy=null,mv=false;const rs=()=>{sy=null;el.classList.remove('drag');el.style.removeProperty('--dy')};
  el.onpointerdown=e=>{if(e.target.closest('button'))return;sy=e.clientY;mv=false;try{el.setPointerCapture(e.pointerId)}catch(x){}};
  el.onpointermove=e=>{if(sy===null)return;const dy=e.clientY-sy;if(Math.abs(dy)>6){mv=true;el.classList.add('drag');el.style.setProperty('--dy',Math.max(-30,Math.min(30,dy*.45))+'px')}};
  el.onpointerup=e=>{if(sy===null)return;const dy=e.clientY-sy,m=mv;rs();if(m){setTimeout(()=>{mv=false},60);
    if(Math.abs(dy)>34){if(open)collapse();else if(dy<0){collapse();if(ctl&&ctl.close)ctl.close();el.classList.remove('show')}else expand(7000)}}};
  el.onpointercancel=rs;
  el.onclick=e=>{if(e.target.closest('button'))return;if(mv){mv=false;return}open?collapse():expand(7000)};
  const b=(s,f)=>{q(s).onclick=e=>{e.stopPropagation();f();if(open)expand(5000)}};
  b('.dkp',()=>ctl&&ctl.prev());b('.dkl',()=>ctl&&ctl.toggle());b('.dkn',()=>ctl&&ctl.next());
  q('.dyx').onclick=e=>{e.stopPropagation();collapse();if(ctl&&ctl.close)ctl.close();el.classList.remove('show')};
  document.addEventListener('pointerdown',e=>{if(open&&el&&!el.contains(e.target))collapse()});
  document.body.appendChild(el)};
 return{
  bind(c){ctl=c},
  show(){mk();requestAnimationFrame(()=>el.classList.add('show'))},
  hide(){if(el){collapse();el.classList.remove('show','spon')}},
  set(t,c,pop){mk();img(q('.dyi .dci'),c);img(q('.dyl .dci'),c);q('.dti').textContent=t.title||'';q('.dta').textContent=t.artist||'-';q('.dtd').textContent=t.duration||'0:00';q('.dtc').textContent='0:00';q('.dpb i').style.width='0%';if(pop)expand(3800)},
  playing(on){if(!el)return;el.classList.toggle('spon',on);const k=q('.dkl');k.innerHTML=on?PSI:PLI;k.setAttribute('aria-label',on?'Jeda':'Putar')},
  prog(c,d){if(!el)return;q('.dtc').textContent=fm(c);if(d>0)q('.dtd').textContent=fm(d);q('.dpb i').style.width=(d>0?Math.min(100,c/d*100):0)+'%'}}})();
// Perpustakaan Spotify Play: lagu disukai, playlist, dan terakhir diputar. Disimpan di perangkat (localStorage), tidak dikirim ke server.
const SPMO='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
SPQU=SPSV('<path d="M3 6h13M3 12h13M3 18h8"/><path d="M17 15l5 3-5 3z" fill="currentColor"/>'),
SPNT=SPSV('<path d="M4 5l9 7-9 7z"/><path d="M18 5v14"/>'),
SPPA=SPSV('<path d="M3 6h12M3 12h12M3 18h7"/><path d="M18 12v8M14 16h8"/>'),
SPLN=SPSV('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
SPTR=SPSV('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
SPCK=SPSV('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'),
SPVL=SPSV('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7"/>'),
SPVM=SPSV('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>'),
SPOK=t=>!!t&&typeof t.url==='string'&&typeof t.title==='string'&&(t.url.indexOf(location.origin+'/api/audio?')===0||/^https:\/\//i.test(t.url)),
SPSL=t=>({title:String(t.title).slice(0,120),artist:String(t.artist||'').slice(0,100),album:String(t.album||'').slice(0,100),duration:String(t.duration||'').slice(0,12),cover:/^https:\/\//i.test(t.cover||'')?String(t.cover).slice(0,500):'',url:t.url}),
SPDB={d:null,get(){if(SPDB.d)return SPDB.d;let o=null;try{o=JSON.parse(localStorage.getItem('mt_spk_lib')||'null')}catch(e){}
 if(!o||typeof o!=='object')o={};const ar=x=>Array.isArray(x)?x:[];
 SPDB.d={lt:ar(o.lt).filter(SPOK).map(SPSL),rc:ar(o.rc).filter(SPOK).map(SPSL),pl:ar(o.pl).filter(p=>p&&typeof p.id==='string'&&Array.isArray(p.t)).map(p=>({id:p.id.slice(0,24),n:String(p.n||'Playlist').slice(0,40),t:p.t.filter(SPOK).map(SPSL)}))};return SPDB.d},
 save(){const d=SPDB.get();try{localStorage.setItem('mt_spk_lib',JSON.stringify({lt:d.lt.slice(0,300),rc:d.rc.slice(0,30),pl:d.pl.slice(0,30).map(p=>({id:p.id,n:p.n,t:p.t.slice(0,300)}))}))}catch(e){}}};
function spotCard(res,j){const R=(j.tracks||[]).filter(t=>t&&t.url);if(!R.length)return false;
 if(SPG.stop){try{SPG.stop()}catch(e){}}
 const cov=t=>t.cover&&/^https:\/\//i.test(t.cover)?t.cover:'',fm=s=>{s=Math.floor(s);return isFinite(s)&&s>=0?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'0:00'};
 const nm=t=>(t.title+'-'+t.artist).replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'lagu';
 const img=u=>u?`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:'';
 const qv=document.querySelector('#e'),qs=qv&&qv.value?qv.value.trim():'';
 res.innerHTML=`<div class="out spw"><div class="spn"><div class="spbg"></div><div class="spgr"></div><div class="sphd"><small>Memutar dari pencarian</small><b class="spq"></b></div><div class="spcv">${SPN}<span class="spci"></span></div>
<div class="spm"><div><b class="spti"></b><span class="spar"></span></div><button type="button" class="sphe" aria-label="Sukai lagu" aria-pressed="false">${SPHT}</button></div>
<input class="spr" type="range" min="0" max="1000" value="0" step="1" aria-label="Posisi lagu"><div class="spt"><span class="spcu">0:00</span><span class="spdu">0:00</span></div>
<div class="spc"><button type="button" class="sps" aria-label="Acak" aria-pressed="false">${SPSH}</button><button type="button" class="spv" aria-label="Sebelumnya">${SPPV}</button><button type="button" class="spp" aria-label="Putar">${PLI}</button><button type="button" class="spx" aria-label="Berikutnya">${SPNX}</button><button type="button" class="sprp" aria-label="Ulangi: mati" aria-pressed="false">${SPRP}</button></div>
<div class="spft"><button type="button" class="spdl" aria-label="Unduh audio" data-unduh="" data-n="lagu">${DLI}<span>Unduh MP3</span></button><button type="button" class="spsl" aria-label="Timer tidur">${SPCK}<span>Timer tidur</span></button><button type="button" class="spshr" aria-label="Salin link lagu">${SPLN}<span>Salin link</span></button></div>
<div class="spvr"><button type="button" class="spvm" aria-label="Bisukan">${SPVL}</button><input class="spvo" type="range" min="0" max="100" value="100" step="1" aria-label="Volume"></div>
<audio class="mtp" preload="none" playsinline></audio></div>
<div class="sptb" role="tablist" aria-label="Daftar lagu"><button type="button" role="tab" data-t="hasil" class="on" aria-selected="true">Hasil</button><button type="button" role="tab" data-t="antrean" aria-selected="false">Antrean<em class="spqn" hidden></em></button><button type="button" role="tab" data-t="lib" aria-selected="false">Perpustakaan</button></div>
<div class="spbody"></div></div>`;
 const q=s=>res.querySelector(s),a=q('audio'),rg=q('.spr'),pp=q('.spp'),hb=q('.sphe'),sb=q('.sps'),rb=q('.sprp'),W=q('.spw'),body=q('.spbody'),vo=q('.spvo'),vm=q('.spvm'),slB=q('.spsl'),slS=slB.querySelector('span');
 // T = daftar putar aktif (sumber: hasil, disukai, riwayat, atau playlist). Lagu antrean disisipkan tepat setelah lagu yang sedang diputar: ada qn lagu antrean di T[cur+1 .. cur+qn].
 let T=R.slice(),ctx='hasil',cur=0,qn=0,seek=false,shuf=false,rep=0,hist=[],likes=SPLK.get(),tint=0,playing=false,tab='hasil',lv=null,view={L:R,key:'hasil'},mt=null,slT=0,slI=0,slM=0,nT=0,lastRec='',vol=100,pre=60;
 q('.spq').textContent=qs||'Hasil pencarian';
 // Lembar menu dan notifikasi dipasang di body (bukan di dalam kartu) agar menempel di layar.
 const sh=document.createElement('div');sh.className='spsheet';sh.hidden=true;document.body.appendChild(sh);
 const tz=document.createElement('div');tz.className='sptoast';tz.setAttribute('role','status');document.body.appendChild(tz);
 const note=m=>{tz.textContent=m;tz.classList.add('show');clearTimeout(nT);nT=setTimeout(()=>tz.classList.remove('show'),1700)};
 const closeSh=()=>{sh.hidden=true;sh.innerHTML='';mt=null};
 const lnk=t=>{const m=/[?&]id=([A-Za-z0-9]{22})/.exec(t.url);return m?'https://open.spotify.com/track/'+m[1]:''};
 const cp=x=>{if(!x){note('Link tidak tersedia');return}try{navigator.clipboard.writeText(x).then(()=>note('Link disalin'),()=>note('Gagal menyalin'))}catch(e){note('Gagal menyalin')}};
 const rnd=()=>{if(T.length<2)return 0;let n;do{n=Math.floor(Math.random()*T.length)}while(n===cur);return n};
 const badge=()=>{const n=q('.spqn');n.textContent=qn||'';n.hidden=!qn};
 const ctxName=()=>ctx==='hasil'?'hasil pencarian':ctx==='liked'?'Lagu disukai':ctx==='recent'?'Terakhir diputar':((SPDB.get().pl.find(p=>'pl:'+p.id===ctx)||{}).n||'daftar putar');
 const setP=()=>{const d=a.duration,c=seek?rg.value/1000*(d||0):a.currentTime;const v=d>0?Math.min(1000,c/d*1000):0;if(!seek)rg.value=v;rg.style.setProperty('--p',(v/10)+'%');q('.spcu').textContent=fm(c);q('.spdu').textContent=d>0?fm(d):(T[cur].duration||'0:00');SPI.prog(c||0,d||0)};
 const syncHeart=anim=>{const lk=likes.includes(T[cur].url);if(anim){hb.classList.remove('on');void hb.offsetWidth}hb.classList.toggle('on',lk);hb.setAttribute('aria-pressed',lk?'true':'false');hb.setAttribute('aria-label',lk?'Hapus dari lagu disukai':'Sukai lagu')};
 const toggleLike=t=>{const u=t.url,d=SPDB.get(),i=likes.indexOf(u);if(i>=0){likes.splice(i,1);d.lt=d.lt.filter(x=>x.url!==u)}else{likes.push(u);d.lt.unshift(SPSL(t))}SPLK.set(likes);SPDB.save();syncHeart(T[cur]&&T[cur].url===u);if(tab==='lib')draw()};
 const rec=t=>{if(!t||t.url===lastRec)return;lastRec=t.url;const d=SPDB.get();d.rc=[SPSL(t)].concat(d.rc.filter(x=>x.url!==t.url)).slice(0,30);SPDB.save();if(tab==='lib'&&lv&&lv.k==='recent')draw()};
 // Daftar putar pribadi
 const plNew=name=>{name=String(name||'').trim().slice(0,40);if(!name){note('Isi nama playlist');return null}const d=SPDB.get();if(d.pl.length>=30){note('Maksimal 30 playlist');return null}const p={id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:name,t:[]};d.pl.push(p);SPDB.save();return p};
 const plAdd=(p,t)=>{if(p.t.some(x=>x.url===t.url)){note('Sudah ada di '+p.n);return}if(p.t.length>=300){note('Playlist penuh');return}p.t.push(SPSL(t));SPDB.save();note('Ditambahkan ke '+p.n)};
 // Antrean
 const qAdd=(t,front)=>{T.splice(cur+1+(front?0:qn),0,SPSL(t));qn++;badge();if(tab==='antrean')draw();note(front?'Diputar berikutnya':'Ditambahkan ke antrean')};
 // Tampilan daftar
 const rowH=(t,i)=>`<li data-i="${i}" tabindex="0" role="button" aria-label="Putar ${esc(t.title)}"><span class="tc">${SPN}${img(cov(t))}<span class="eq"><i></i><i></i><i></i></span></span><div class="ti"><b>${esc(t.title)}</b><span>${esc(t.artist||'-')}${t.album?' · '+esc(t.album):''}</span></div><span class="td">${esc(t.duration||'')}</span><button type="button" class="spmo" data-m="${i}" aria-label="Menu lagu ${esc(t.title)}">${SPMO}</button></li>`;
 const mark=()=>{const cu=T[cur];body.querySelectorAll('li[data-i]').forEach(l=>{const i=+l.getAttribute('data-i'),t=view.L[i];const on=view.key==='q'?i===cur:!!(t&&cu&&t.url===cu.url);l.classList.toggle('on',on);l.classList.toggle('spon',on&&playing)})};
 const qView=()=>{view={L:T,key:'q'};const nq=[],rest=[];for(let k=0;k<qn;k++)nq.push(rowH(T[cur+1+k],cur+1+k));for(let i=cur+1+qn;i<T.length&&rest.length<50;i++)rest.push(rowH(T[i],i));
  return `<div class="spcnt">Antrean</div><div class="spsub">Sedang diputar</div><ul class="spl">${rowH(T[cur],cur)}</ul>${qn?`<div class="spsub">Berikutnya dalam antrean<button type="button" class="spcl" data-clrq>Kosongkan</button></div><ul class="spl">${nq.join('')}</ul>`:''}${rest.length?`<div class="spsub">Berikutnya dari ${esc(ctxName())}</div><ul class="spl">${rest.join('')}</ul>`:''}${!qn&&!rest.length?'<p class="spem">Antrean kosong. Ketuk ⋯ pada lagu, lalu pilih Tambah ke antrean.</p>':''}`};
 const libTop=()=>{view={L:[],key:'lib'};const d=SPDB.get(),it=(k,id,ic,cl,t,s)=>`<li data-lv="${k}"${id?` data-id="${esc(id)}"`:''} tabindex="0" role="button"><span class="tc spic ${cl}">${ic}</span><div class="ti"><b>${esc(t)}</b><span>${s}</span></div></li>`;
  return `<div class="spcnt">Perpustakaan</div><ul class="spl">${it('liked','',SPHT,'spk',' Lagu disukai'.trim(),d.lt.length+' lagu')}${it('recent','',SPCK,'',' Terakhir diputar'.trim(),d.rc.length+' lagu')}${d.pl.map(p=>it('pl',p.id,SPN,'',p.n,'Playlist · '+p.t.length+' lagu')).join('')}</ul><div class="splf"><input type="text" maxlength="40" placeholder="Nama playlist baru" aria-label="Nama playlist baru"><button type="button" data-pc>Buat</button></div><p class="spem">Disimpan di perangkat ini saja.</p>`};
 const libSub=()=>{const d=SPDB.get();let L,name,key,p=null;
  if(lv.k==='liked'){L=d.lt;name='Lagu disukai';key='liked'}else if(lv.k==='recent'){L=d.rc;name='Terakhir diputar';key='recent'}
  else{p=d.pl.find(x=>x.id===lv.id);if(!p){lv=null;return libTop()}L=p.t;name=p.n;key='pl:'+p.id}
  view={L,key,p};
  return `<div class="sphd2"><button type="button" class="spbk" data-back aria-label="Kembali">‹</button><div><b>${esc(name)}</b><span>${L.length} lagu</span></div>${L.length?`<button type="button" class="sppa" data-playall>${PLI}<span>Putar</span></button>`:''}${p?`<button type="button" class="spdp" data-delpl aria-label="Hapus playlist">${SPTR}</button>`:''}</div>${L.length?`<ul class="spl">${L.map(rowH).join('')}</ul>`:'<p class="spem">Belum ada lagu.</p>'}`};
 const draw=()=>{let h;
  if(tab==='hasil'){view={L:R,key:'hasil'};h=`<div class="spcnt">Hasil pencarian</div><ul class="spl">${R.map(rowH).join('')}</ul>`}
  else if(tab==='antrean')h=qView();else h=lv?libSub():libTop();
  body.innerHTML=h;mark();
  res.querySelectorAll('.sptb button').forEach(b=>{const on=b.getAttribute('data-t')===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false')});badge()};
 const ui=on=>{playing=on;pp.innerHTML=on?PSI:PLI;pp.setAttribute('aria-label',on?'Jeda':'Putar');W.classList.toggle('plg',on);mark();SPI.playing(on)};
 const meta=(t,c)=>{const tk=++tint;spTint(c,rgb=>{if(tk!==tint)return;if(rgb){W.style.setProperty('--c','rgb('+rgb.join(',')+')');W.classList.add('hc')}else W.classList.remove('hc')});q('.spci').outerHTML=`<span class="spci">${img(c)}</span>`;q('.spbg').style.backgroundImage=c?`url("${c.replace(/["\\()\s]/g,encodeURIComponent)}")`:'none';
  q('.spti').textContent=t.title;q('.spar').textContent=t.artist||'-';syncHeart(false);
  const d=q('.spdl');d.setAttribute('data-unduh',t.url);d.setAttribute('data-n',nm(t));q('.spdu').textContent=t.duration||'0:00';
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist||'',album:t.album||'',artwork:c?[{src:c,sizes:'512x512'}]:[]})}catch(e){}}};
 const pick=(i,go,back)=>{const started=!!a.getAttribute('src'),old=cur;i=(i+T.length)%T.length;
  if(!back){if(i>old&&qn>0)qn=Math.max(0,qn-(i-old));else if(i<old)qn=0}
  cur=i;if(!back&&started&&old!==cur){hist.push(old);if(hist.length>50)hist.shift()}
  const t=T[cur],c=cov(t);meta(t,c);SPI.set(t,c,go);
  a.src=t.url;rg.value=0;setP();ui(false);if(tab==='antrean')draw();else badge();
  if(go){pp.disabled=true;a.play().catch(()=>{ui(false)}).finally(()=>{pp.disabled=false})}};
 // Putar dari daftar L (indeks i); antrean yang sudah ada tetap dibawa.
 const playFrom=(L,key,i)=>{const keep=T.slice(cur+1,cur+1+qn);T=L.slice();ctx=key;cur=i;hist=[];T.splice(cur+1,0,...keep);pick(cur,true,true)};
 meta(T[0],cov(T[0]));
 const toggle=()=>{if(!a.getAttribute('src')){pick(cur,true);return}a.paused?a.play().catch(()=>{}):a.pause()};
 const prev=()=>{if(a.currentTime>3){a.currentTime=0}else if(hist.length){qn=0;pick(hist.pop(),true,true)}else pick(cur-1,true)};
 const next=()=>pick(qn>0?cur+1:(shuf?rnd():cur+1),true);
 const rowGo=i=>{if(view.key==='q'){if(i===cur&&a.getAttribute('src'))toggle();else pick(i,true);return}
  const t=view.L[i];if(!t)return;const cu=T[cur];if(a.getAttribute('src')&&cu&&cu.url===t.url){toggle();return}playFrom(view.L,view.key,i)};
 // Menu lagu (⋯)
 const shHead=t=>`<div class="spsh"><span class="tc">${SPN}${img(cov(t))}</span><div><b>${esc(t.title)}</b><span>${esc(t.artist||'-')}</span></div></div>`;
 const openMenu=(t,i)=>{let rmL='';const lk=likes.includes(t.url);
  if(view.key==='q'&&i>cur&&i<=cur+qn)rmL='Hapus dari antrean';else if(view.key==='liked')rmL='Hapus dari lagu disukai';else if(view.key==='recent')rmL='Hapus dari riwayat';else if(view.p)rmL='Hapus dari playlist';
  mt={t,i,key:view.key,p:view.p};
  sh.innerHTML=`<div class="spsb" data-close></div><div class="spsp" role="dialog" aria-label="Menu lagu">${shHead(t)}<button type="button" data-a="next">${SPNT}Putar berikutnya</button><button type="button" data-a="queue">${SPQU}Tambah ke antrean</button><button type="button" data-a="like">${SPHT}${lk?'Hapus dari lagu disukai':'Sukai lagu'}</button><button type="button" data-a="pl">${SPPA}Tambah ke playlist</button>${lnk(t)?`<button type="button" data-a="link">${SPLN}Salin link Spotify</button>`:''}${rmL?`<button type="button" data-a="rm">${SPTR}${rmL}</button>`:''}<button type="button" data-unduh="${esc(t.url)}" data-n="${esc(nm(t))}">${DLI}Unduh MP3</button></div>`;
  sh.hidden=false};
 const plSheet=()=>{const d=SPDB.get(),t=mt.t;sh.querySelector('.spsp').innerHTML=`${shHead(t)}<div class="spsh2">Tambah ke playlist</div>${d.pl.map(p=>`<button type="button" data-pa="${esc(p.id)}">${SPN}<span>${esc(p.n)}</span><small>${p.t.some(x=>x.url===t.url)?'✓ ':''}${p.t.length} lagu</small></button>`).join('')}<div class="splf"><input type="text" maxlength="40" placeholder="Nama playlist baru" aria-label="Nama playlist baru"><button type="button" data-pn>Buat</button></div>`};
 const rmFrom=m=>{const t=m.t,i=m.i,d=SPDB.get();
  if(m.key==='q'){T.splice(i,1);qn=Math.max(0,qn-1)}
  else if(m.key==='liked')toggleLike(t);
  else if(m.key==='recent'){d.rc=d.rc.filter(x=>x.url!==t.url);SPDB.save()}
  else if(m.p){m.p.t.splice(i,1);SPDB.save()}
  draw()};
 sh.onclick=e=>{const b=e.target.closest('button,[data-close]');if(!b||!mt)return;
  if(b.hasAttribute('data-close')){closeSh();return}
  const t=mt.t,ac=b.getAttribute('data-a');
  if(ac==='next'){qAdd(t,true);closeSh()}
  else if(ac==='queue'){qAdd(t,false);closeSh()}
  else if(ac==='like'){toggleLike(t);closeSh()}
  else if(ac==='link'){const l=lnk(t);closeSh();cp(l)}
  else if(ac==='rm'){const m=mt;closeSh();rmFrom(m)}
  else if(ac==='pl')plSheet();
  else if(b.hasAttribute('data-pa')){const p=SPDB.get().pl.find(x=>x.id===b.getAttribute('data-pa'));closeSh();if(p){plAdd(p,t);if(tab==='lib')draw()}}
  else if(b.hasAttribute('data-pn')){const p=plNew(sh.querySelector('input').value);if(p){closeSh();plAdd(p,t);if(tab==='lib')draw()}}};
 sh.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const b=sh.querySelector('[data-pn]');if(b)b.click()}else if(e.key==='Escape')closeSh()};
 window.addEventListener('hashchange',closeSh);
 body.onclick=e=>{const t=e.target;
  const mo=t.closest('.spmo');if(mo){e.stopPropagation();const i=+mo.getAttribute('data-m'),tr=view.L[i];if(tr)openMenu(tr,i);return}
  if(t.closest('[data-back]')){lv=null;draw();return}
  if(t.closest('[data-playall]')){if(view.L.length)playFrom(view.L,view.key,0);return}
  if(t.closest('[data-delpl]')){const p=view.p;if(p&&confirm('Hapus playlist "'+p.n+'"?')){const d=SPDB.get();d.pl=d.pl.filter(x=>x!==p);SPDB.save();lv=null;draw()}return}
  if(t.closest('[data-clrq]')){T.splice(cur+1,qn);qn=0;draw();return}
  if(t.closest('[data-pc]')){const inp=body.querySelector('.splf input');if(plNew(inp.value))draw();return}
  const lb=t.closest('li[data-lv]');if(lb){lv={k:lb.getAttribute('data-lv'),id:lb.getAttribute('data-id')};draw();return}
  const li=t.closest('li[data-i]');if(li)rowGo(+li.getAttribute('data-i'))};
 body.onkeydown=e=>{if(e.target.tagName==='INPUT'){if(e.key==='Enter'){e.preventDefault();const b=body.querySelector('[data-pc]');if(b)b.click()}return}
  if(e.key!=='Enter'&&e.key!==' ')return;const li=e.target.closest&&e.target.closest('li');if(!li||e.target.closest('.spmo'))return;e.preventDefault();li.click()};
 q('.sptb').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=b.getAttribute('data-t');if(n==='lib'&&tab==='lib')lv=null;tab=n;draw()};
 // Kontrol utama
 pp.onclick=toggle;q('.spv').onclick=prev;q('.spx').onclick=next;
 hb.onclick=()=>{toggleLike(T[cur]);if(navigator.vibrate){try{navigator.vibrate(10)}catch(e){}}};
 sb.onclick=()=>{shuf=!shuf;sb.classList.toggle('on',shuf);sb.setAttribute('aria-pressed',shuf?'true':'false');sb.setAttribute('aria-label',shuf?'Acak: nyala':'Acak: mati')};
 rb.onclick=()=>{rep=(rep+1)%3;rb.classList.toggle('on',rep>0);rb.innerHTML=rep===2?SPR1:SPRP;rb.setAttribute('aria-pressed',rep>0?'true':'false');rb.setAttribute('aria-label',['Ulangi: mati','Ulangi: semua lagu','Ulangi: satu lagu'][rep])};
 q('.spshr').onclick=()=>cp(lnk(T[cur]));
 // Timer tidur: mati, 15, 30, 60 menit
 const slSet=m=>{clearTimeout(slT);clearInterval(slI);slM=m;
  if(!m){slS.textContent='Timer tidur';slB.classList.remove('on');return}
  const end=Date.now()+m*60000;slB.classList.add('on');
  slT=setTimeout(()=>{a.pause();slSet(0);note('Timer tidur: pemutar dijeda')},m*60000);
  const tk=()=>{slS.textContent='Tidur '+fm(Math.max(0,Math.round((end-Date.now())/1000)))};tk();slI=setInterval(tk,1000)};
 slB.onclick=()=>{const o=[0,15,30,60],n=o[(o.indexOf(slM)+1)%o.length];slSet(n);note(n?'Timer tidur '+n+' menit':'Timer tidur mati')};
 // Volume (di layar sentuh volume diatur lewat tombol perangkat, jadi barisnya disembunyikan lewat CSS)
 try{const sv=localStorage.getItem('mt_spk_vol');if(sv!==null&&isFinite(+sv)&&+sv>=0&&+sv<=100)vol=+sv}catch(e){}
 const setVol=v=>{vol=v;a.volume=v/100;vo.value=v;vo.style.setProperty('--p',v+'%');vm.innerHTML=v>0?SPVL:SPVM;vm.setAttribute('aria-label',v>0?'Bisukan':'Nyalakan suara');try{localStorage.setItem('mt_spk_vol',String(v))}catch(e){}};
 vo.oninput=()=>setVol(+vo.value);vm.onclick=()=>{if(vol>0){pre=vol;setVol(0)}else setVol(pre||60)};setVol(vol);
 a.onplay=()=>{ui(true);SPI.show();rec(T[cur])};a.onpause=()=>ui(false);
 a.onended=()=>{if(rep===2){a.currentTime=0;a.play().catch(()=>{});return}
  if(shuf&&T.length>1&&!qn){pick(rnd(),true);return}
  if(cur<T.length-1)pick(cur+1,true);else if(rep===1)pick(0,true);else{ui(false);a.currentTime=0;setP()}};
 a.ontimeupdate=()=>{setP();if('mediaSession' in navigator&&navigator.mediaSession.setPositionState&&a.duration>0){try{navigator.mediaSession.setPositionState({duration:a.duration,position:Math.min(a.currentTime,a.duration),playbackRate:1})}catch(e){}}};a.onloadedmetadata=setP;a.ondurationchange=setP;
 a.onerror=()=>{ui(false);const m=res.isConnected?document.querySelector('#m'):null;if(m){m.className='msg bad';m.textContent='Lagu ini tidak bisa diputar. Coba lagu lain atau unduh dulu.'}};
 rg.oninput=()=>{seek=true;setP()};rg.onchange=()=>{if(a.duration>0)a.currentTime=rg.value/1000*a.duration;seek=false;setP()};
 SPI.bind({toggle,prev,next,close:()=>a.pause()});
 SPG.stop=()=>{a.onerror=null;a.onpause=null;a.onplay=null;a.onended=null;a.ontimeupdate=null;a.pause();a.removeAttribute('src');try{a.load()}catch(e){}clearTimeout(slT);clearInterval(slI);clearTimeout(nT);window.removeEventListener('hashchange',closeSh);sh.remove();tz.remove();SPI.hide()};
 if('mediaSession' in navigator){try{const ms=navigator.mediaSession;ms.setActionHandler('play',()=>toggle());ms.setActionHandler('pause',()=>a.pause());ms.setActionHandler('previoustrack',prev);ms.setActionHandler('nexttrack',next);ms.setActionHandler('seekto',e=>{if(a.duration>0&&typeof e.seekTime==='number')a.currentTime=Math.min(a.duration,Math.max(0,e.seekTime))})}catch(e){}}
 draw();
 return true}
function stalkCard(res,raw){const d=raw&&typeof raw.data==='object'&&raw.data?raw.data:raw;if(!d||typeof d!=='object'||(!d.username&&!d.name))return false;
 const n=v=>(v===undefined||v===null||v==='')?'-':(/^\d+$/.test(String(v))?nf(+v):esc(v)),un=String(d.username||'').replace(/[^A-Za-z0-9._]/g,''),ph=typeof d.photo==='string'&&/^https:\/\//.test(d.photo)?d.photo:'';
 const st=[[d.pl||'Video',d.posts],['Pengikut',d.followers],['Mengikuti',d.following],['Suka',d.likes]];
 const pu=/^https:\/\/www\.(tiktok|instagram)\.com\//.test(d.profileUrl||'')?d.profileUrl:(un?'https://www.tiktok.com/@'+un:'');
 const inf=Array.isArray(d.info)?d.info.filter(x=>Array.isArray(x)&&x.length>1):[],lv=d.latest&&typeof d.latest==='object'?d.latest:null;
 const infv=x=>/^https:\/\//.test(String(x[1]))?`<a href="${esc(x[1])}" target="_blank" rel="noopener noreferrer">${esc(String(x[1]).replace(/^https:\/\/(www\.)?/,'').slice(0,40))}</a>`:esc(x[1]);
 const lvm=lv?[['Ditonton',lv.plays],['Suka',lv.likes],['Komentar',lv.comments],['Bagikan',lv.shares]].filter(x=>x[1]!==undefined&&x[1]!==null).map(x=>`<span>${x[0]} ${n(x[1])}</span>`).join('')+(lv.duration?`<span>${esc(lv.duration)} dtk</span>`:'')+(lv.date?`<span>${esc(lv.date)}</span>`:''):'';
 res.innerHTML=`<div class="out skc"><div class="skh">${ph?`<img src="${esc(ph)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:`<span class="ska">${esc((d.name||un||'?').charAt(0).toUpperCase())}</span>`}<div class="skn"><b>${esc(d.name||un)}</b><small>@${esc(un)}</small><div class="skt">${d.verified?'<span class="ok">Terverifikasi</span>':''}${d.private?'<span>Privat</span>':''}${d.live?'<span class="ok">Sedang live</span>':''}</div></div></div><div class="skg">${st.map(x=>`<div><b>${n(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>${d.bio?`<p class="skb">${esc(d.bio)}</p>`:''}${inf.length?`<div class="ski">${inf.map(x=>`<div><span>${esc(x[0])}</span><b>${infv(x)}</b></div>`).join('')}</div>`:''}${lv&&(lv.title||lvm)?`<div class="skv"><small>Video terbaru</small>${lv.title?`<p>${esc(lv.title)}</p>`:''}<em>${lvm}</em>${/^https:\/\/([a-z0-9-]+\.)?tiktok\.com\//i.test(lv.url||'')?`<div class="row"><a class="btn" href="${esc(lv.url)}" target="_blank" rel="noopener noreferrer">Buka video</a></div>`:''}</div>`:''}<div class="row">${pu?`<a class="btn primary" href="${esc(pu)}" target="_blank" rel="noopener noreferrer">Buka profil</a>`:''}<button type="button" id="skc">Salin username</button>${ph?unduhBtn(ph,'foto-profil-'+(un||'akun')+'.jpg','Unduh Foto'):''}</div></div>`;
 const b=res.querySelector('#skc');if(b)b.onclick=x=>copy('@'+un,x.target);return true}
function ffCard(res,d){if(!d||typeof d!=='object'||!d.uid)return false;
 const n=v=>(v===undefined||v===null||v==='')?'-':nf(+v),ph=typeof d.photo==='string'&&/^https:\/\//.test(d.photo)?d.photo:'',inf=Array.isArray(d.info)?d.info.filter(x=>Array.isArray(x)&&x.length>1):[];
 const st=[['Level',d.level],['Rank',d.rank],['Poin rank',d.rankingPoints],['Disukai',d.liked]];
 res.innerHTML=`<div class="out skc"><div class="skh">${ph?`<img src="${esc(ph)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:`<span class="ska">${esc(String(d.name||'?').charAt(0).toUpperCase())}</span>`}<div class="skn"><b>${esc(d.name)}</b><small>UID ${esc(d.uid)}${d.region?' · '+esc(d.region):''}</small><div class="skt">${d.banned===true?'<span style="color:var(--bad);border-color:var(--bad)">Diblokir</span>':d.banned===false?'<span class="ok">Aman</span>':''}${d.primeLevel?`<span>Prime ${esc(d.primeLevel)}</span>`:''}</div></div></div><div class="skg">${st.map(x=>`<div><b>${n(x[1])}</b><span>${x[0]}</span></div>`).join('')}</div>${d.bio?`<p class="skb">${esc(d.bio)}</p>`:''}${inf.length?`<div class="ski">${inf.map(x=>`<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>`:''}<div class="row"><button type="button" id="skc">Salin UID</button>${ph?unduhBtn(ph,'avatar-ff-'+esc(d.uid)+'.png','Unduh Avatar'):''}</div></div>`;
 const b=res.querySelector('#skc');if(b)b.onclick=x=>copy(String(d.uid),x.target);return true}
function mlCard(res,d){if(!d||typeof d!=='object'||!d.uid||!d.name)return false;
 const rows=[['User ID',d.uid],['Zone ID',d.zone],['Nickname',d.name]].concat(d.region?[['Region',d.region]]:[]);
 res.innerHTML=`<div class="out skc"><div class="skh"><span class="ska">${esc(String(d.name).charAt(0).toUpperCase())}</span><div class="skn"><b>${esc(d.name)}</b><small>${esc(d.uid)} (${esc(d.zone)})${d.region?' · '+esc(d.region):''}</small><div class="skt"><span class="ok">Akun ditemukan</span></div></div></div><div class="ski">${rows.map(x=>`<div><span>${x[0]}</span><b>${esc(x[1])}</b></div>`).join('')}</div><div class="row"><button type="button" id="skc">Salin ID</button><button type="button" id="skn">Salin nickname</button></div></div>`;
 const a=res.querySelector('#skc'),b=res.querySelector('#skn');if(a)a.onclick=x=>copy(d.uid+' ('+d.zone+')',x.target);if(b)b.onclick=x=>copy(String(d.name),x.target);return true}
function slopCard(res,raw){const d=raw&&typeof raw.result==='object'&&raw.result?raw.result:raw;if(!d||typeof d!=='object'||typeof d.score!=='number')return false;
 const sc=Math.max(0,Math.min(100,Math.round(d.score))),col=sc<=30?'#4fd69a':sc<=60?'#ffc83d':'#ff6b6b',lbl=sc<=30?'Kemungkinan buatan manusia':sc<=60?'Campuran / tidak pasti':'Kemungkinan buatan AI',
 cf={high:'Tinggi',medium:'Sedang',low:'Rendah'}[String(d.confidence).toLowerCase()]||esc(d.confidence||'-'),sv={high:'TINGGI',medium:'SEDANG',low:'RENDAH'},
 a=d.analysis&&typeof d.analysis==='object'?d.analysis:{},https=u=>typeof u==='string'&&/^https:\/\//.test(u),
 sig=(arr,ai)=>Array.isArray(arr)&&arr.length?`<ul class="sll">${arr.slice(0,8).map(x=>`<li>${ai&&x.severity?`<span class="sv">${sv[String(x.severity).toLowerCase()]||esc(x.severity)}</span>`:''}${esc(x.signal||'')}${x.evidence?`<small>${esc(x.evidence)}</small>`:''}</li>`).join('')}</ul>`:'<p>Tidak ada.</p>',
 shot=https(d.screenshotDisplayUrl)?`<img class="sls" src="${esc(d.screenshotDisplayUrl)}" alt="Tangkapan layar situs" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:'';
 res.innerHTML=`<div class="out rescard slc"><div class="slg"><div class="slr" style="--c:${col};--p:${sc}"><b>${sc}</b></div><div class="slv"><strong>${esc(d.verdict||lbl)}</strong><span>${lbl} · keyakinan ${cf}</span>${typeof d.remaining==='number'&&d.limit?`<span>Sisa pindai: ${d.remaining} dari ${d.limit}</span>`:''}</div></div>${d.summary?`<p>${esc(d.summary)}</p>`:''}${a.verdict_detail?`<p>${esc(a.verdict_detail)}</p>`:''}${a.visual_notes?`<h4>Catatan tampilan</h4><p>${esc(a.visual_notes)}</p>`:''}<h4>Sinyal AI</h4>${sig(a.ai_signals,true)}<h4>Sinyal manusia</h4>${sig(a.human_signals,false)}${shot}<div class="row">${https(d.reportUrl)?`<a class="btn primary" href="${esc(d.reportUrl)}" target="_blank" rel="noopener noreferrer">Buka laporan</a>`:''}<button type="button" id="slc">Salin ringkasan</button>${shot?unduhBtn(d.screenshotDisplayUrl,'tangkapan-layar.jpg','Unduh Foto'):''}</div></div>`;
 const b=res.querySelector('#slc');if(b)b.onclick=x=>copy('Skor slop '+sc+'/100 - '+(d.verdict||lbl)+(d.title?' ('+d.title+')':'')+(https(d.reportUrl)?'\n'+d.reportUrl:''),x.target);return true}
function resCard(res,data,id){
 const hum=s=>/^\d+$/.test(s)?'#'+(+s+1):s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').trim().replace(/^./,c=>c.toUpperCase());
 let rows=flat(data).filter(x=>x[1]!==null&&x[1]!==undefined&&String(x[1]).trim()!=='');
 const seg=k=>k.split('.'),skip=/^(data|result|results|response)$/i;
 rows=rows.map(([k,v])=>{let s=seg(k);while(s.length>1&&skip.test(s[0]))s.shift();return{k:s,v}});
 // Hasil berhasil: sembunyikan data teknis (status, author, waktu respons, limit, kode status, timestamp) dan nilai ganda (idr/equivalent bila sudah ada versi formatted)
 const TECH=/^(status|success|ok|author|creator|response_?time|limit_?remaining|limit_?deducted|status_?code|timestamp|elapsed|message|msg)$/i,nl=r=>String(r.k[r.k.length-1]).toLowerCase().replace(/[_-]/g,'');
 const NS=new Set(rows.map(nl));
 rows=rows.filter(r=>{const n=nl(r);if(TECH.test(String(r.k[r.k.length-1])))return false;if(!/formatted$/.test(n)&&NS.has(n.replace(/(idr|equivalent)$/,'')+'formatted'))return false;return true});
 const last={};rows.forEach(r=>{const l=r.k[r.k.length-1];last[l]=(last[l]||0)+1});
 rows.forEach(r=>{r.l=(last[r.k[r.k.length-1]]>1?r.k:[r.k[r.k.length-1]]).map(hum).join(' › ');r.l=r.l.replace(/\s+formatted$/i,'');if(r.k.length&&last[r.k[r.k.length-1]]===1)r.l=lbl(r.k[r.k.length-1],r.l)});
 const isNum=v=>typeof v==='number'||/^-?\d+(\.\d+)?$/.test(String(v));
 const fmt=v=>typeof v==='boolean'?(v?'Ya':'Tidak'):isNum(v)&&String(v).replace(/\D/g,'').length<16?Number(v).toLocaleString('id-ID'):String(v);
 const main=rows.find(r=>isNum(r.v)&&/point|total|hasil|result|nilai|harga|price|saldo|limit|prime/i.test(r.k.join('.')))||rows.find(r=>isNum(r.v));
 const rest=rows.filter(r=>r!==main);
 const okv=v=>/^(ok|success|sukses|berhasil|true|aktif|active)$/i.test(String(v)),badv=v=>/^(fail|failed|error|gagal|false|expired|inactive)$/i.test(String(v));
 const val=r=>{const v=r.v;if(/^https?:\/\//i.test(String(v)))return`<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">Buka / unduh</a>${mediaBtn(r.k.join('.'),v,'','',false,r.l)}`;if(okv(v)||badv(v))return`<span class="rcs ${okv(v)?'g':'b'}">${esc(typeof v==='boolean'?fmt(v):v)}</span>`;return esc(fmt(v))};
 res.innerHTML=`<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>Hasil cek</b></div>${main?`<div class="rcm"><span>${esc(main.l)}</span><strong>${esc(fmt(main.v))}</strong></div>`:''}${rest.length?`<ul class="rcl">${rest.map(r=>`<li><span>${esc(r.l)}</span><b>${val(r)}</b></li>`).join('')}</ul>`:''}<div class="row"><button type="button" id="rcp">Salin hasil</button></div></div>`;
 const b=res.querySelector('#rcp');if(b)b.onclick=x=>copy(rows.map(r=>r.l+': '+fmt(r.v)).join('\n'),x.target)}

function imgTool(o){return{id:o.id,name:o.name,desc:o.desc,
 html:()=>`<label class="drop" id="dz" for="f"><img class="dthumb" id="dt" alt="" hidden>${svg(IC.up)}<span><b>Pilih foto dari perangkat</b><span id="fi">JPG, PNG, atau WebP, sampai 50 MB. Foto besar dikecilkan otomatis.</span></span></label><input id="f" type="file" accept="image/*">
<label for="u">Atau link gambar</label><input id="u" type="url" inputmode="url" autocomplete="off" placeholder="https://contoh.com/foto.jpg"><div class="lpv" id="lpv" hidden><img alt="Pratinjau link"></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">${o.btn}</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),u=$(r,'#u'),f=$(r,'#f'),fi=$(r,'#fi');
  const hint=fi.textContent;
  const dz=$(r,'#dz');
  ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();if(!f.files.length)dz.classList.remove('on')}));
  dz.addEventListener('drop',e=>{const x=e.dataTransfer&&e.dataTransfer.files[0];if(x){const dt=new DataTransfer();dt.items.add(x);f.files=dt.files;f.onchange()}});
  f.onchange=()=>{const x=f.files[0];dz.classList.toggle('on',!!x);const dt=$(r,'#dt');if(dt.dataset.u)URL.revokeObjectURL(dt.dataset.u);if(x){dt.dataset.u=URL.createObjectURL(x);dt.src=dt.dataset.u;dt.hidden=false}else{dt.hidden=true;dt.removeAttribute('src');delete dt.dataset.u}dz.classList.toggle('has',!!x);fi.textContent=x?x.name+' · '+mb(x.size)+(x.size>LIMIT?' · akan dikecilkan otomatis':''):hint};
  const fail=(t,c)=>{res.innerHTML='';go.disabled=false;m.className='msg bad';m.textContent=t||'Gagal.';if(c===401)$(r,'#ac').style.display='block'};
  const run=async()=>{const file=f.files[0],v=u.value.trim();
   if(!file&&!/^https?:\/\//i.test(v)){m.className='msg bad';m.textContent='Pilih foto atau isi link gambar yang diawali https://';return}
   if(file&&file.size>MAXIN){m.className='msg bad';m.textContent='Ukuran foto maksimal 50 MB.';return}
   go.disabled=true;m.className='msg';res.innerHTML=skx(typeof o!=='undefined'&&o?o.id:'',2);
   let src=v,orig=v;
   if(file){orig=URL.createObjectURL(file);
     m.textContent='Menyiapkan foto...';let blob;
     try{blob=await prepare(file)}catch(e){return fail(e.message)}
     m.textContent='Mengunggah '+mb(blob.size)+'...';
     const up=await upload(blob,$(r,'#k').value);
     if(!up.ok)return fail(up.error,up.code);
     src=up.url}
   m.textContent=o.wait;
   const j=await api(o.id,src||'https://contoh.com/foto.jpg',$(r,'#k').value);go.disabled=false;
   if(!j.ok)return fail(j.error,j.code);
   if(!j.link)return fail('Provider tidak mengirim gambar hasil. Cek foto atau link, lalu coba lagi.');
   m.className='msg good';m.textContent=o.ok;
   const http=/^https?:/.test(j.link),isVid=!!o.vid&&(/^data:video\//i.test(j.link)||VIDX.test(j.link)),dn=isVid?o.dl.replace(/\.\w+$/,'.mp4'):o.dl,dlh=http?'/api/dl?u='+encodeURIComponent(j.link)+'&n='+encodeURIComponent(dn):j.link;
   res.innerHTML=`<div class="out"><div class="cmp"><figure><img src="${esc(orig)}" alt="Gambar asli"><figcaption>Asli</figcaption></figure><figure><img${o.chk?' class="chk"':''} src="${esc(j.link)}" alt="Hasil"><figcaption>Hasil</figcaption></figure></div><div class="row"><a class="btn primary dlb" id="dl" href="${esc(dlh)}" download="${o.dl}">${DLI}Unduh Foto</a>${http?'<button id="cp">Salin link</button>':''}</div></div>`;
   res.querySelectorAll('.cmp img').forEach(im=>{im.onclick=()=>{const lb=document.createElement('div');lb.className='lbx';lb.innerHTML='<img alt="">'+unduhBtn(im.src,o.dl||'foto.jpg','Unduh Foto');lb.firstChild.src=im.src;if(im.classList.contains('chk'))lb.firstChild.className='chk';lb.onclick=e=>{if(!(e.target.closest&&e.target.closest('.unb')))lb.remove()};document.body.appendChild(lb)}});const cp=$(r,'#cp');if(cp)cp.onclick=x=>copy(j.link,x.target);const dl=$(r,'#dl');if(dl&&http)dl.onclick=async ev=>{ev.preventDefault();const t=dl.innerHTML;dl.textContent='Mengunduh...';try{const q=await fetch(dlh,{credentials:'same-origin'});if(!q.ok)throw 0;const bl=await q.blob(),a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=dn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}catch(e){window.open(j.link,'_blank','noopener')}dl.innerHTML=t}};
  u.addEventListener('change',()=>{const p=$(r,'#lpv'),im=p.firstChild,v=u.value.trim();if(!/^https?:\/\//i.test(v)){p.hidden=true;return}im.onload=()=>{p.hidden=false};im.onerror=()=>{p.hidden=true};im.src=v});go.onclick=run;u.onkeydown=ev=>{if(ev.key==='Enter')run()}}}}
function baEl(a,b,chk,lb){const e=document.createElement('div');e.className='bax';
e.innerHTML=`<div class="bst"><div class="bl"><img alt="Asli" draggable="false"></div><div class="bl al${chk?' chk':''}"><img alt="Hasil" draggable="false"></div><i class="bhd"></i><span class="blb a">BEFORE · ASLI</span><span class="blb b">AFTER · ${lb||'HASIL'}</span></div><div class="bab"><button type="button" data-z="-" aria-label="Perkecil">−</button><output>Pas</output><button type="button" data-z="+" aria-label="Perbesar">+</button><button type="button" data-z="0">Pas</button></div><div class="bax-r"><label>Zoom</label><input class="zr" type="range" min="1" max="12" step="0.1" value="1" aria-label="Zoom"></div><div class="bax-r"><label>Before / After</label><input class="pr" type="range" min="0" max="100" value="50" aria-label="Before / After"></div>`;
const st=e.querySelector('.bst'),[i1,i2]=st.querySelectorAll('img'),al=e.querySelector('.al'),hd=e.querySelector('.bhd'),rg=e.querySelector('.pr'),zr=e.querySelector('.zr'),zo=e.querySelector('output');let P=.5,z=1,tx=0,ty=0,dg=0;const pt=new Map();
i1.src=a;i2.src=b;i1.onload=()=>{st.style.aspectRatio=i1.naturalWidth+'/'+i1.naturalHeight};
const ap=()=>{const w=st.clientWidth,h=st.clientHeight;z=Math.min(12,Math.max(1,z));tx=Math.min(0,Math.max(w-w*z,tx));ty=Math.min(0,Math.max(h-h*z,ty));i1.style.transform=i2.style.transform=`translate(${tx}px,${ty}px) scale(${z})`;al.style.clipPath=`inset(0 0 0 ${P*100}%)`;hd.style.left=P*100+'%';rg.value=P*100;zr.value=z;zo.textContent=z<1.05?'Pas':z.toFixed(1)+'×'};
const zm=(x,y,n)=>{n=Math.min(12,Math.max(1,n));const k=n/z;tx=x-(x-tx)*k;ty=y-(y-ty)*k;z=n;ap()};
new ResizeObserver(ap).observe(st);rg.oninput=()=>{P=rg.value/100;ap()};zr.oninput=()=>zm(st.clientWidth/2,st.clientHeight/2,+zr.value);
e.querySelector('.bab').onclick=ev=>{const d=ev.target.dataset.z;if(!d)return;const w=st.clientWidth,h=st.clientHeight;if(d==='0'){z=1;tx=ty=0;ap()}else zm(w/2,h/2,d==='+'?z*1.5:z/1.5)};
st.onpointerdown=ev=>{st.setPointerCapture(ev.pointerId);pt.set(ev.pointerId,[ev.clientX,ev.clientY]);dg=ev.target===hd?1:0};
st.onpointermove=ev=>{const o=pt.get(ev.pointerId);if(!o)return;const r=st.getBoundingClientRect();
if(pt.size===2){const q=[...pt].find(x=>x[0]!==ev.pointerId)[1];zm((ev.clientX+q[0])/2-r.left,(ev.clientY+q[1])/2-r.top,z*Math.hypot(ev.clientX-q[0],ev.clientY-q[1])/(Math.hypot(o[0]-q[0],o[1]-q[1])||1))}
else if(dg){P=Math.min(1,Math.max(0,(ev.clientX-r.left-st.clientLeft)/st.clientWidth));ap()}else{tx+=ev.clientX-o[0];ty+=ev.clientY-o[1];ap()}pt.set(ev.pointerId,[ev.clientX,ev.clientY])};
st.onpointerup=st.onpointercancel=ev=>pt.delete(ev.pointerId);
st.onwheel=ev=>{ev.preventDefault();const r=st.getBoundingClientRect();zm(ev.clientX-r.left,ev.clientY-r.top,z*Math.exp(-ev.deltaY*.002))};return e}
function amTool(o){return {id:o.id,name:o.name,desc:o.desc,
  html:()=>`<p class="crd" id="crd" role="status">Memuat saldo koin...</p>
<section class="amstep"><div class="amh"><span class="sn">1</span><div class="amt"><b>Kirim email verifikasi</b><small>Alight Motion mengirim email ke alamat ini.</small></div></div>
<label class="vh" for="e">Email akun</label><input id="e" type="email" inputmode="email" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="nama@email.com">
<div class="row"><button class="primary" id="go">Kirim email</button></div><p class="msg" id="m" role="status"></p></section>
<section class="amstep"><div class="amh"><span class="sn">2</span><div class="amt"><b>Aktifkan Pro</b><small>Buka email tadi, salin link-nya, lalu tempel di sini.</small></div><button type="button" class="amps" id="ps"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h2"/></svg>Tempel</button></div>
<details class="amhelp"><summary>Bingung cara verifikasi? Lihat langkahnya</summary><ol><li>Tekan <b>Kirim email</b> di langkah 1 dan tunggu pesan "Email terkirim".</li><li>Buka email dari Alight Motion, biasanya masuk dalam 1 sampai 2 menit. Belum ada? Cek folder <b>Spam</b> atau <b>Promosi</b>.</li><li>Jangan klik link di email. Tekan lama link atau tombolnya (di komputer: klik kanan), lalu pilih <b>Salin alamat tautan</b>.</li><li>Kembali ke halaman ini, tekan <b>Tempel</b> atau tempel manual di kolom langkah 2.</li><li>Tekan <b>Verifikasi</b>. Setelah muncul <b>Berhasil</b>, buka Alight Motion dan masuk dengan email yang sama.</li></ol><p>Koin hanya terpakai saat verifikasi berhasil. Kalau gagal, koin otomatis kembali. Link dari email hanya sekali pakai, jadi minta email baru bila gagal berulang.</p></details><label class="vh" for="lk">Link atau kode dari email</label><textarea id="lk" rows="3" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Tempel link atau kode dari email"></textarea>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="vf">Verifikasi</button></div><p class="msg" id="m2" role="status"></p></section><div id="res"></div>`,
 init:r=>{const e=$(r,'#e'),lk=$(r,'#lk'),res=$(r,'#res'),cd=$(r,'#crd');
  const showCr=c=>{if(!cd)return;if(!c||c.unlimited){cd.style.display='none';return}cd.style.display='';cd.classList.toggle('low',!c.unlimited&&c.left===0);
   if(c.unlimited){cd.innerHTML='<b>Koin tak terbatas</b><span>Akun developer</span>';return}
   cd.innerHTML=crHtml(c)};
  fetch('/api/tool?credits=1',{credentials:'same-origin'}).then(x=>x.json()).then(j=>showCr(j.ok?j.credits:null)).catch(()=>showCr(null));
  const show=(j,ok,m,ttl,note)=>{m.className='msg good';m.textContent=ok;
   const cf=cleanFlat(j.data).filter(x=>String(x[1])!==String(j.link||'')),http=j.link&&/^https?:/i.test(j.link);
   res.innerHTML=(j.link||cf.length)?`<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>${esc(ttl||'Berhasil')}</b></div>${note?`<p class="rcn">${esc(note)}</p>`:''}${cf.length?`<ul class="rcl">${cf.map(x=>`<li><span>${esc(x[0])}</span><b>${esc(x[1])}</b></li>`).join('')}</ul>`:''}${j.link?`<div class="row">${http?`<a class="btn primary" href="${esc(j.link)}" target="_blank" rel="noopener noreferrer">Buka link</a>`:''}<button type="button" id="cp">Salin link</button></div>`:''}</div>`:'';
   const c=$(r,'#cp');if(c)c.onclick=x=>copy(j.link,x.target)};
  const run=async(btn,m,tool,okText,link)=>{const v=e.value.trim();
   if(!v){m.className='msg bad';m.textContent='Isi email terlebih dahulu.';return}
   if(link!==undefined&&!link){m.className='msg bad';m.textContent='Tempel link atau kode dari email.';return}
   btn.disabled=true;m.className='msg';m.textContent='Memproses...';res.innerHTML='';
   const j=await api(tool,v,$(r,'#k').value,link);btn.disabled=false;
   if(j.credits)showCr(j.credits);
   if(!j.ok){m.className='msg bad';m.textContent=j.error||'Gagal.';if(j.code===401&&!/Masuk dulu/.test(j.error||''))$(r,'#ac').style.display='block';return}
   const s1=tool===o.S;show(j,okText,m,s1?'Email terkirim':'Verifikasi berhasil',s1?'Langkah berikutnya: buka email dari Alight Motion (cek folder Spam kalau belum ada), salin link-nya, lalu tempel di langkah 2.':'Selesai. Buka aplikasi Alight Motion dan masuk dengan email di atas. Kalau Pro belum terlihat, keluar lalu masuk lagi atau tutup dan buka ulang aplikasinya.');setTimeout(()=>(s1?lk:res).scrollIntoView({block:s1?'center':'nearest',behavior:'smooth'}),250)};
  $(r,'#go').onclick=ev=>run(ev.target,$(r,'#m'),o.S,'Email terkirim. Buka email, salin link-nya, lalu tempel di langkah 2.');
  $(r,'#vf').onclick=ev=>run(ev.target,$(r,'#m2'),o.V,'Verifikasi berhasil. Lihat langkah selanjutnya di bawah.',lk.value.trim());
  $(r,'#ps').onclick=async()=>{const m=$(r,'#m2');try{const t=(await navigator.clipboard.readText()).trim();if(!t)throw 0;lk.value=t;lk.focus();m.className='msg';m.textContent=''}catch(x){m.className='msg bad';m.textContent='Clipboard tidak bisa dibaca. Tempel manual di kolom di atas.'}};
  e.onkeydown=ev=>{if(ev.key==='Enter')$(r,'#go').click()}}}}
function canvasTool(o){const nowT=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+'.'+String(d.getMinutes()).padStart(2,'0')};
return{id:o.id,name:o.name,desc:o.desc,
 html:()=>o.fields.map(f=>f.select?`<label for="t-${f.key}">${f.label}</label><select id="t-${f.key}">${f.select.map(x=>`<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('')}</select>`:f.photo?`<label for="p-${f.key}">${f.label}</label><label class="drop" id="dz-${f.key}" for="p-${f.key}">${svg(IC.up)}<span><b>${f.vid?'Pilih foto atau video dari perangkat':'Pilih foto dari perangkat'}</b><span id="fi-${f.key}">${f.vid?'Foto: JPG, PNG, WebP (sampai 50 MB, dikecilkan otomatis). Video: MP4, MOV, WebM sampai 100 MB (video besar diunggah dulu, bisa agak lama).':'JPG, PNG, atau WebP, sampai 50 MB. Foto besar dikecilkan otomatis.'}</span></span></label><input id="p-${f.key}" type="file" accept="${f.vid?'image/*,video/mp4,video/quicktime,video/webm':'image/*'}"><label for="u-${f.key}">${f.vid?'Atau link foto / video':'Atau link gambar'}</label><input id="u-${f.key}" type="url" inputmode="url" autocomplete="off" placeholder="${f.vid?'https://contoh.com/video.mp4':'https://contoh.com/foto.jpg'}">`:f.area?`<label for="t-${f.key}">${f.label}</label><textarea id="t-${f.key}" rows="9" maxlength="${f.max||2000}" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off" style="font-family:'Space Mono',monospace;font-size:14px;line-height:1.5;min-height:170px;resize:vertical;white-space:pre;overflow:auto" placeholder="${esc(f.ph||'')}">${esc(f.val||'')}</textarea>`:`<label for="t-${f.key}">${f.label}</label><input id="t-${f.key}" type="text" maxlength="${f.max||100}" autocomplete="off" value="${esc(f.time?nowT():(f.val||''))}" placeholder="${esc(f.ph||'')}">`).join('')+`<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div><div class="row"><button class="primary" id="go">${o.btn}</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res');
  o.fields.filter(f=>f.photo).forEach(f=>{const fi=$(r,'#fi-'+f.key),fl=$(r,'#p-'+f.key),dz=$(r,'#dz-'+f.key),h=fi.textContent;fl.onchange=()=>{const x=fl.files[0];dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+mb(x.size):h}});
  const fail=(t,c)=>{res.innerHTML='';go.disabled=false;m.className='msg bad';m.textContent=t||'Gagal.';if(c===401)$(r,'#ac').style.display='block'};
  const bad=t=>{m.className='msg bad';m.textContent=t};const lim=j=>{const c=j&&j.credits;return c&&!c.unlimited&&c.left!=null?' Saldo koin: '+c.left+'.':''};
  go.onclick=async()=>{const code=$(r,'#k').value,vals={};
   for(const f of o.fields){
    if(f.photo){const file=$(r,'#p-'+f.key).files[0],v=$(r,'#u-'+f.key).value.trim();
     if(!file&&!/^https?:\/\//i.test(v)){if(f.req)return bad(f.label+': pilih foto atau isi link gambar yang diawali https://');continue}
     if(file&&f.vid&&/^video\//i.test(file.type)&&file.size>VIDBIG)return bad(f.label+': video dari perangkat maksimal 100 MB.');
     if(file&&file.size>MAXIN)return bad(f.label+': ukuran foto maksimal 50 MB.');
     vals[f.key]=file||v||''}
    else{const v=$(r,'#t-'+f.key).value.trim();if(!v&&f.req)return bad(f.label+' wajib diisi.');if(v)vals[f.key]=v}}
   go.disabled=true;m.className='msg';res.innerHTML=skx(typeof o!=='undefined'&&o?o.id:'');
   let orig='';{const pf=o.fields.find(f=>f.photo),pv=pf&&vals[pf.key];if(pv&&!(typeof pv!=='string'&&/^video\//i.test(pv.type))&&!(typeof pv==='string'&&VIDX.test(pv)))orig=typeof pv==='string'?pv:URL.createObjectURL(pv)}
   const fields={};
   for(const f of o.fields){let v=vals[f.key];if(v===undefined||v==='')continue;
    if(f.photo&&typeof v!=='string'){{const isV=/^video\//i.test(v.type);m.textContent=isV?'Menyiapkan video...':'Menyiapkan foto...';let blob;try{blob=isV?v:await prepare(v)}catch(e){return fail(e.message)}m.textContent='Mengunggah '+mb(blob.size)+'...';const up=(isV&&blob.size>VIDMAX)?await uploadVideoBig(blob,code,p=>{m.textContent='Mengunggah '+mb(blob.size)+' ('+p+'%)...'}):await upload(blob,code);if(!up.ok)return fail(up.error,up.code);v=up.url}}
    fields[f.key]=v}
   m.textContent=o.wait;
   const j=await api(o.id,o.asInput?fields.url:'',code,'',o.asInput?{}:fields);go.disabled=false;
   if(!j.ok)return fail(j.error,j.code);
   if(!j.link&&o.data){m.className='msg good';m.textContent=o.ok+lim(j);resCard(res,j.data||{},o.id);return}
   if(!j.link)return fail('Provider tidak mengirim gambar hasil. Cek isian, lalu coba lagi.');
   m.className='msg good';m.textContent=o.ok+lim(j);
   const http=/^https?:/.test(j.link),isVid=!!o.video||(!!o.vid&&(/^data:video\//i.test(j.link)||VIDX.test(j.link))),dn=isVid&&!o.video?o.dl.replace(/\.[A-Za-z0-9]+$/,'.mp4'):o.dl,dlh=http?'/api/dl?u='+encodeURIComponent(j.link)+'&n='+encodeURIComponent(dn):j.link;
   res.innerHTML=o.audio?`<div class="out"><div class="cmp"><figure><audio src="${esc(j.link)}" controls preload="auto" style="width:100%"></audio><figcaption>Hasil suara</figcaption></figure></div><div class="row"><a class="btn primary dlb" id="dl" href="${esc(dlh)}" download="${o.dl}">${DLI}Unduh Audio</a>${http?'<button id="cp">Salin link</button>':''}</div></div>`:(o.video||isVid)?`<div class="out"><div class="cmp"><figure><video src="${esc(j.link)}" controls playsinline loop autoplay muted style="width:100%;border-radius:12px;background:#000"></video><figcaption>Hasil</figcaption></figure></div><div class="row"><a class="btn primary dlb" id="dl" href="${esc(dlh)}" download="${dn}">${DLI}Unduh Video</a>${http?'<button id="cp">Salin link</button>':''}</div></div>`:`<div class="out"><div class="cmp"><figure><img src="${esc(j.link)}" alt="Hasil"><figcaption>Hasil</figcaption></figure></div><div class="row"><a class="btn primary dlb" id="dl" href="${esc(dlh)}" download="${o.dl}">${DLI}Unduh Foto</a>${http?'<button id="cp">Salin link</button>':''}</div></div>`;
   if(o.ba&&orig&&!o.audio&&!o.video&&!isVid){const cm=res.querySelector('.cmp');if(cm){cm.innerHTML='';cm.style.display='block';cm.append(baEl(orig,j.link,o.chk,o.lbl))}}
   if(o.xml&&j.data&&j.data.xml){const row=res.querySelector('.row'),a=document.createElement('a');a.className='btn primary dlb';a.href='/api/dl?u='+encodeURIComponent(j.data.xml)+'&n=autotrace.xml';a.download='autotrace.xml';a.innerHTML=DLI+'Unduh XML Alight Motion';row.prepend(a);const s=$(r,'#dl');if(s)s.innerHTML=DLI+'Unduh SVG'}
   const im=res.querySelector('.cmp img');if(im)im.onclick=()=>{const lb=document.createElement('div');lb.className='lbx';lb.innerHTML='<img alt="">'+unduhBtn(im.src,o.dl||'foto.jpg','Unduh Foto');lb.firstChild.src=im.src;lb.onclick=e=>{if(!(e.target.closest&&e.target.closest('.unb')))lb.remove()};document.body.appendChild(lb)};
   const cp=$(r,'#cp');if(cp)cp.onclick=x=>copy(j.link,x.target);const dl=$(r,'#dl');
   if(dl&&http)dl.onclick=async ev=>{ev.preventDefault();const t=dl.innerHTML;dl.textContent='Mengunduh...';try{const q=await fetch(dlh,{credentials:'same-origin'});if(!q.ok)throw 0;const bl=await q.blob(),a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=o.dl;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}catch(e){window.open(j.link,'_blank','noopener')}dl.innerHTML=t}}}}}
// Tool analisis gambar (hasil teks): pilih foto dari perangkat (diunggah sementara ke Blob) atau tempel link gambar.
function promptTool(o){return{id:o.id,name:o.name,desc:o.desc,
 html:()=>`<label class="drop" id="dz" for="f"><img class="dthumb" id="dt" alt="" hidden>${svg(IC.up)}<span><b>Pilih foto dari perangkat</b><span id="fi">JPG, PNG, atau WebP, sampai 50 MB. Foto besar dikecilkan otomatis.</span></span></label><input id="f" type="file" accept="image/*">
<label for="u">Atau link gambar</label><input id="u" type="url" inputmode="url" autocomplete="off" placeholder="https://contoh.com/foto.jpg">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">${o.btn}</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),u=$(r,'#u'),f=$(r,'#f'),fi=$(r,'#fi'),dz=$(r,'#dz'),hint=fi.textContent;
  f.onchange=()=>{const x=f.files[0],dt=$(r,'#dt');dz.classList.toggle('on',!!x);dz.classList.toggle('has',!!x);if(dt.dataset.u)URL.revokeObjectURL(dt.dataset.u);
   if(x){dt.dataset.u=URL.createObjectURL(x);dt.src=dt.dataset.u;dt.hidden=false}else{dt.hidden=true;dt.removeAttribute('src');delete dt.dataset.u}
   fi.textContent=x?x.name+' · '+mb(x.size)+(x.size>LIMIT?' · akan dikecilkan otomatis':''):hint};
  const fail=(t,c)=>{res.innerHTML='';go.disabled=false;m.className='msg bad';m.textContent=t||'Gagal.';if(c===401)$(r,'#ac').style.display='block'};
  const run=async()=>{const file=f.files[0],v=u.value.trim();
   if(!file&&!/^https?:\/\//i.test(v)){m.className='msg bad';m.textContent='Pilih foto atau isi link gambar yang diawali https://';return}
   if(file&&file.size>MAXIN){m.className='msg bad';m.textContent='Ukuran foto maksimal 50 MB.';return}
   go.disabled=true;m.className='msg';res.innerHTML=skx(typeof o!=='undefined'&&o?o.id:'');
   let src=v;
   if(file){m.textContent='Menyiapkan foto...';let blob;try{blob=await prepare(file)}catch(e){return fail(e.message)}
    m.textContent='Mengunggah '+mb(blob.size)+'...';const up=await upload(blob,$(r,'#k').value);if(!up.ok)return fail(up.error,up.code);src=up.url}
   m.textContent=o.wait;
   const j=await api(o.id,src||'https://contoh.com/foto.jpg',$(r,'#k').value);go.disabled=false;
   if(!j.ok)return fail(j.error,j.code);
   const p=String((j.data&&(j.data.prompt||j.data.result))||'').trim();
   if(!p)return fail('Provider tidak mengirim prompt. Cek foto atau link, lalu coba lagi.');
   m.className='msg good';m.textContent='Prompt siap.';
   res.innerHTML=`<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>Prompt</b></div><p style="white-space:pre-wrap;line-height:1.6;margin:12px 0;user-select:text;-webkit-user-select:text">${esc(p)}</p><div class="row"><button class="primary" id="cp">Salin prompt</button></div></div>`;
   $(r,'#cp').onclick=x=>copy(p,x.target)};
  go.onclick=run;u.onkeydown=ev=>{if(ev.key==='Enter')run()}}}}
// TikTok Downloader V2 (NexaDev SnapTik): tampilan dark elevated, semua ikon SVG. Server mengirim data { judul, thumbnail, video_HD, video, audio, foto_N }.
const TK2P={down:'<path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14"/>',link:'<path d="M10 13a5 5 0 007.07 0l3-3a5 5 0 00-7.07-7.07l-1.5 1.5M14 11a5 5 0 00-7.07 0l-3 3a5 5 0 007.07 7.07l1.5-1.5"/>',
paste:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>',x:'<path d="M18 6L6 18M6 6l12 12"/>',
video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-3v10l-6-3"/>',hd:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 9v6M11 9v6M7 12h4M15 15V9h1.5a3 3 0 010 6H15z"/>',
music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',img:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',check:'<circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/>',
alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',loader:'<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
drop:'<path d="M12 2.7s7 7.2 7 12.3a7 7 0 01-14 0c0-5.1 7-12.3 7-12.3z"/><path d="M4 4l16 16"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',file:'<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/>'};
const tk2I=(n,c)=>'<svg class="tk2i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+TK2P[n]+'</svg>';
function tk2Css(){if(document.getElementById('tk2css'))return;const s=document.createElement('style');s.id='tk2css';
 s.textContent='.tk2{--s1:#141416;--s2:#1a1a1d;--s3:#242426;--bg:#0b0b0d;--ln:rgba(255,255,255,.07);--ln2:rgba(255,255,255,.13);--tx:#f5f5f6;--mu:#a1a1a9;--dm:#6b6b73;--ac:#fbbf24;--ac2:#fbbf24;color:var(--tx);text-align:left}'
 +'.tk2 *{box-sizing:border-box}.tk2i{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}.tk2i.sm{width:16px;height:16px}.tk2i.spin{animation:tk2sp .8s linear infinite}@keyframes tk2sp{to{transform:rotate(360deg)}}'
 +'.tk2 .card{background:linear-gradient(180deg,var(--s2),var(--s1));border:1px solid var(--ln);border-radius:18px;box-shadow:0 18px 40px -18px rgba(0,0,0,.8),0 2px 6px rgba(0,0,0,.4)}'
 +'.tk2 .form{padding:14px}.tk2 .fld{display:flex;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--ln);border-radius:14px;padding:0 6px 0 14px;height:52px;transition:.2s}.tk2 .fld:focus-within{border-color:var(--ac);box-shadow:0 0 0 4px rgba(251,191,36,.18)}.tk2 .fld>.tk2i{color:var(--dm)}'
 +'.tk2 .fld input{flex:1;min-width:0;width:auto;height:auto;margin:0;padding:0;background:none;border:0;outline:0;box-shadow:none;color:var(--tx);font:inherit;font-size:15px}.tk2 .fld input::placeholder{color:var(--dm)}'
 +'.tk2 .ib{width:38px;height:38px;min-width:0;padding:0;margin:0;border-radius:10px;border:0;background:var(--s3);color:var(--mu);display:grid;place-items:center;cursor:pointer}.tk2 .ib:hover{color:var(--tx)}.tk2 .ib[hidden]{display:none}'
 +'.tk2 .gob{margin:12px 0 0;width:100%;height:52px;border:0;border-radius:14px;cursor:pointer;color:#fff;font-weight:600;font-size:15px;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:9px;background:var(--ac);box-shadow:none;transition:.15s}.tk2 .gob:hover{filter:brightness(1.08)}.tk2 .gob:active{transform:scale(.99)}.tk2 .gob:disabled{opacity:.6;cursor:wait}'
 +'.tk2 .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.tk2 .chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--mu);background:var(--s1);border:1px solid var(--ln);padding:6px 11px;border-radius:99px}.tk2 .chip .tk2i{color:var(--ac2);width:15px;height:15px}'
 +'.tk2 .sec{margin-top:16px}.tk2 .err{display:flex;gap:12px;padding:14px;border-radius:14px;color:#fecaca;font-size:14px;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.22)}.tk2 .err .tk2i{color:#f87171;margin-top:1px}'
 +'.tk2 .skel{padding:14px;display:flex;gap:14px}.tk2 .sk{background:linear-gradient(90deg,var(--s2),var(--s3),var(--s2));background-size:200% 100%;animation:tk2sh 1.2s infinite;border-radius:12px}@keyframes tk2sh{to{background-position:-200% 0}}'
 +'.tk2 .res{overflow:hidden;animation:tk2up .35s ease both}@keyframes tk2up{from{opacity:0;transform:translateY(10px)}}.tk2 .media{display:flex;gap:14px;padding:14px}'
 +'.tk2 .th{width:104px;aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:var(--s3);flex:none;display:grid;place-items:center;color:var(--dm);border:1px solid var(--ln);position:relative}.tk2 .th img{width:100%;height:100%;object-fit:cover;display:block}'
 +'.tk2 .th .pl{position:absolute;right:6px;bottom:6px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,.6);display:grid;place-items:center;color:#fff}'
 +'.tk2 .mt{min-width:0;flex:1;display:flex;flex-direction:column;gap:8px}.tk2 .mt h3{margin:0;font-size:15px;line-height:1.4;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}'
 +'.tk2 .tg{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}.tk2 .tag{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--mu);background:var(--bg);border:1px solid var(--ln);padding:4px 9px;border-radius:99px}.tk2 .tag .tk2i{color:#34d399}'
 +'.tk2 .dl{border-top:1px solid var(--ln);padding:12px;display:grid;gap:10px}.tk2 .dlt{font-size:12px;color:var(--dm);text-transform:uppercase;letter-spacing:.08em;padding:2px 4px}'
 +'.tk2 .row2{display:flex;align-items:center;gap:12px;padding:12px;background:var(--bg);border:1px solid var(--ln);border-radius:14px;transition:.15s}.tk2 .row2:hover{border-color:var(--ln2);transform:translateY(-1px)}'
 +'.tk2 .ico{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none}.tk2 .ico.v{background:rgba(251,191,36,.15);color:#fbbf24}.tk2 .ico.h{background:rgba(255,91,98,.13);color:#fbbf24}.tk2 .ico.a{background:rgba(52,211,153,.13);color:#34d399}.tk2 .ico.o{background:var(--s3);color:var(--mu)}'
 +'.tk2 .rt{min-width:0;flex:1}.tk2 .rt b{display:block;font-size:14px;font-weight:600;color:var(--tx)}.tk2 .rt small{color:var(--dm);font-size:12px}.tk2 .act{display:flex;gap:6px}'
 +'.tk2 .tkb{height:38px;padding:0 14px;margin:0;border-radius:11px;border:0;cursor:pointer;font-weight:600;font-size:13px;font-family:inherit;display:inline-flex;align-items:center;gap:7px;color:#fff;background:var(--ac);box-shadow:none}.tk2 .tkb:hover{filter:brightness(1.1)}.tk2 .tkb:disabled{opacity:.6;cursor:wait}'
 +'.tk2 .tkb.g{background:var(--s3);box-shadow:none;color:var(--mu);padding:0;width:38px;justify-content:center}.tk2 .tkb.g:hover{color:var(--tx)}'
 +'.tk2 .row2{flex-wrap:wrap}.tk2 .pv{flex:1 1 100%;order:9;min-width:0}.tk2 .pv .mtvw,.tk2 .pv .mtaw{margin:0!important;order:0;width:100%}.tk2 .pv .mtvn{margin:0}.tk2 .pv video{width:100%;max-height:62vh;border-radius:12px;background:#000;display:block}.tk2 .pv audio{width:100%;display:block}.tk2 .pv img{max-width:100%;height:auto;border-radius:12px;display:block;margin:0 auto}'
+'/* v432: lawan aturan global .card (flex) dan input/button ber-!important supaya form tool tidak meluber */'
 +'.tk2{width:100%;max-width:100%;min-width:0;overflow-x:clip}'
 +'.tk2 .card:not(#_):not(#__):not(#___):not(#____){display:block!important;width:100%;max-width:100%;min-width:0;margin:0!important;padding:0!important;transform:none!important;align-items:stretch!important;gap:0!important;text-decoration:none}'
 +'.tk2 .card.form:not(#_):not(#__):not(#___):not(#____){padding:14px!important;overflow:hidden}'
 +'.tk2 .fld:not(#_):not(#__):not(#___):not(#____){display:flex!important;align-items:center;gap:10px;width:100%;max-width:100%;min-width:0;margin:0!important;box-sizing:border-box}'
 +'.tk2 .fld input:not(#_):not(#__):not(#___):not(#____){flex:1 1 0!important;width:auto!important;min-width:0!important;height:100%!important;margin:0!important;padding:0!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:0!important;color:var(--tx)!important;font-size:16px!important;text-overflow:ellipsis}'
 +'.tk2 .fld input:not(#_):not(#__):not(#___):not(#____):focus{background:transparent!important;border:0!important;box-shadow:none!important}'
 +'.tk2 .ib:not(#_):not(#__):not(#___):not(#____),.tk2 .tkb.g:not(#_):not(#__):not(#___):not(#____){flex:none!important;border:0!important;box-shadow:none!important;transform:none!important}'
 +'.tk2 .gob:not(#_):not(#__):not(#___):not(#____){display:flex!important;width:100%!important;border:0!important;transform:none}'
 +'.tk2 .res.card:not(#_):not(#__):not(#___):not(#____){display:block!important;overflow:hidden}'
 +'.tk2 .media,.tk2 .dl,.tk2 .row2{max-width:100%;min-width:0}'
 +'@media(max-width:380px){.tk2 .th{width:84px}.tk2 .tkb span{display:none}.tk2 .tkb{padding:0;width:38px;justify-content:center}}';
 document.head.appendChild(s)}
function tk2Html(){return `<div class="tk2"><div class="card form"><div class="fld">${tk2I('link')}<input id="e" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://vt.tiktok.com/..." aria-label="Link TikTok"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button><button type="button" class="ib" id="tkp" aria-label="Tempel">${tk2I('paste','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('down')}<span>Ambil video</span></button>
<div class="chips"><span class="chip">${tk2I('drop')}Tanpa watermark</span><span class="chip">${tk2I('hd')}Kualitas HD</span><span class="chip">${tk2I('music')}Audio MP3</span></div></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function tk2Card(res,d){
 const slug=(String(d.judul||'tiktok').replace(/#\S+/g,'').replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-').slice(0,40)||'tiktok');
 const rows=[];
 if(d.video_HD)rows.push(['h','hd','Video HD','MP4 · tanpa watermark',d.video_HD,slug+'-hd.mp4']);
 if(d.video)rows.push(['v','video','Video','MP4 · tanpa watermark',d.video,slug+'.mp4']);
 if(d.audio)rows.push(['a','music','Audio','MP3',d.audio,slug+'.mp3']);
 Object.keys(d).filter(k=>/^foto_\d+$/.test(k)).forEach((k,i)=>rows.push(['o','img','Foto '+(i+1),'JPG',d[k],slug+'-'+(i+1)+'.jpg']));
 if(!rows.length){res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>Tidak ada tautan unduhan. Pastikan video TikTok publik.</div></div>`;return}
 const th=d.thumbnail&&/^https:/.test(d.thumbnail)?`<img src="${esc(d.thumbnail)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:tk2I('video');
 res.innerHTML=`<section class="sec card res"><div class="media"><div class="th">${th}<span class="pl">${tk2I('play','sm')}</span></div><div class="mt"><h3>${esc(d.judul||'Video TikTok')}</h3><div class="tg"><span class="tag">${tk2I('check','sm')}Siap diunduh</span><span class="tag">${tk2I('file','sm')}${rows.length} file</span></div></div></div>
<div class="dl"><div class="dlt">Pilih format</div>${rows.map((x,i)=>`<div class="row2"><div class="ico ${x[0]}">${tk2I(x[1])}</div><div class="rt"><b>${x[2]}</b><small>${x[3]}</small></div><div class="act"><button type="button" class="tkb g" data-tkw="${i}" aria-label="Putar dulu sebelum unduh" title="Putar dulu">${tk2I('play','sm')}</button><button type="button" class="tkb g" data-tkc="${i}" aria-label="Salin link">${tk2I('copy','sm')}</button><button type="button" class="tkb" data-unduh="${esc(x[4])}" data-n="${esc(x[5])}">${tk2I('down','sm')}<span>Unduh</span></button></div></div>`).join('')}</div></section>`;
 res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
 res.querySelectorAll('[data-tkc]').forEach(b=>{b.onclick=()=>{const u=rows[+b.dataset.tkc][4],ok=()=>{b.innerHTML=tk2I('check','sm');setTimeout(()=>{b.innerHTML=tk2I('copy','sm')},1200)};(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(ok,()=>{})}});
 // Pratinjau: video/audio/foto diputar langsung di bawah barisnya (satu yang aktif sekaligus)
 const stopM=el=>el.querySelectorAll('video,audio').forEach(x=>x.pause());
 res.querySelectorAll('[data-tkw]').forEach(b=>{b.onclick=()=>{
  const i=+b.dataset.tkw,row=b.closest('.row2'),old=row.querySelector('.pv');
  if(old){stopM(old);old.remove();b.innerHTML=tk2I('play','sm');return}
  res.querySelectorAll('.pv').forEach(p=>{stopM(p);const ob=p.closest('.row2').querySelector('[data-tkw]');p.remove();if(ob)ob.innerHTML=tk2I('play','sm')});
  const c=rows[i][0],u=rows[i][4];
  row.insertAdjacentHTML('beforeend','<div class="pv">'+(c==='a'?audHtml(u,true):c==='o'?imgHtml(u):vidHtml(u))+'</div>');
  b.innerHTML=tk2I('x','sm');
  const m=row.querySelector('.pv video,.pv audio');if(m)m.play().catch(()=>{});
 }});
 const thb=res.querySelector('.th'),f1=res.querySelector('[data-tkw]');
 if(thb&&f1&&(rows[0][0]==='h'||rows[0][0]==='v')){thb.style.cursor='pointer';thb.onclick=()=>f1.click()}
}
function tk2Init(r){
 tk2Css();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),pst=$(r,'#tkp');
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Memproses...</span>':tk2I('down')+'<span>Ambil video</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const v=e.value.trim();m.textContent='';
  if(!/^https?:\/\//i.test(v))return bad('Isi link TikTok yang diawali https://');
  setGo(true);res.innerHTML='<div class="sec card skel"><div class="sk" style="width:104px;height:138px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px"></div><div class="sk" style="height:16px;width:75%"></div><div class="sk" style="height:26px;width:40%"></div></div></div>';
  const j=await api('tiktok-dl2',v,$(r,'#k').value);setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  tk2Card(res,j.data||{})};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 pst.onclick=()=>{if(!navigator.clipboard||!navigator.clipboard.readText){e.focus();return}navigator.clipboard.readText().then(t=>{e.value=t.trim();sync();if(/tiktok\.com/i.test(t))run()}).catch(()=>e.focus())};
 go.onclick=run;sync()}
// AM Preset (NexaDev): cari link preset Alight Motion di komentar, balasan, dan bio video TikTok. Memakai gaya dan ikon TikTok V2 (.tk2).
Object.assign(TK2P,{user:'<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
heart:'<path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.4 5 6.6 5c2 0 3.5 1 5.4 3 1.9-2 3.4-3 5.4-3 3.2 0 5.1 3 3.9 6.3-1.8 4.6-9.3 9.2-9.3 9.2z"/>',chat:'<path d="M21 12a8 8 0 01-11.6 7.1L3 21l1.9-5.4A8 8 0 1121 12z"/>',
ext:'<path d="M15 3h6v6M10 14L21 3M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>',pin:'<path d="M12 17v5M9 3h6l-1 6 3 3H7l3-3z"/>',scan:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
code:'<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3.3 7.5L12 12.5l8.7-5M12 22V12.5"/>',star:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
badge:'<path d="M12 2l2.4 2.1 3.2-.2.9 3.1 2.7 1.8-1 3 1 3-2.7 1.8-.9 3.1-3.2-.2L12 22l-2.4-2.1-3.2.2-.9-3.1L2.8 15l1-3-1-3 2.7-1.8.9-3.1 3.2.2z"/><path d="M9 12l2 2 4-4"/>'});
function ampCss(){tk2Css();if(document.getElementById('ampcss'))return;const s=document.createElement('style');s.id='ampcss';
 s.textContent='.amp a.tkb{text-decoration:none}.amp .acr{display:flex;align-items:center;gap:12px;padding:14px}.amp .aav{width:48px;height:48px;border-radius:50%;background:var(--s3);flex:none;display:grid;place-items:center;overflow:hidden;color:var(--dm);border:1px solid var(--ln2)}.amp .aav img{width:100%;height:100%;object-fit:cover;display:block}'
 +'.amp .acr .anm{min-width:0;flex:1}.amp .acr b{display:block;font-size:15px;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.amp .acr small{display:block;color:var(--mu);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
 +'.amp .avd{display:flex;gap:12px;padding:0 14px 14px}.amp .avd .th{width:76px;align-self:flex-start}.amp .avd .avt{min-width:0;flex:1}.amp .avd p{margin:0;font-size:13px;color:var(--mu);line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}.amp .ast{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.amp .ast .tag .tk2i{color:var(--ac2)}'
 +'.amp .tabs{display:flex;gap:8px;flex-wrap:wrap;padding:2px 4px 2px}.amp .tab{height:34px;padding:0 13px;margin:0;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);font-weight:600;font-size:12.5px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer}.amp .tab.on{background:rgba(251,191,36,.18);border-color:var(--ac);color:#fde68a}'
 +'.amp .apr{padding:14px;background:var(--bg);border:1px solid var(--ln);border-radius:14px;display:grid;gap:12px;transition:.15s}.amp .apr:hover{border-color:var(--ln2)}.amp .apr[hidden]{display:none}.amp .apr .atop{display:flex;align-items:center;gap:12px}'
 +'.amp .apr .tg{margin:0;display:flex;flex-wrap:wrap;gap:6px}.amp .apr .tag .tk2i{color:#fbbf24}.amp .apr .adt{margin:0;font-size:13px;color:var(--mu);line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}'
 +'.amp .apr .abt{display:flex;gap:8px}.amp .apr .tkb.main{flex:1;justify-content:center}.amp .none{padding:18px;text-align:center;color:var(--dm);font-size:13px;line-height:1.6}.amp .none[hidden]{display:none}'
 +'.amp .abar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:2px 4px}.amp .abar .asr{flex:1 1 170px;min-width:0;width:auto;height:42px;margin:0}.amp .abar .tkb,#c .amp .abar .tkb{flex:none;width:auto;height:42px;padding:0 14px;white-space:nowrap}.amp .apr .adt{font-weight:400}'
 +'.amp .alk{display:block;font-size:12px;color:var(--dm);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}'
 +'.amp .ahs{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:12px}.amp .ahs[hidden]{display:none}.amp .ahs .ahl{font-size:12px;color:var(--dm);margin-right:2px}.amp .ahs .tab{height:30px;font-size:12px}';
 document.head.appendChild(s)}
function ampHtml(){return `<div class="tk2 amp"><div class="card form"><div class="fld">${tk2I('link')}<input id="e" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://vt.tiktok.com/..." aria-label="Link TikTok"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button><button type="button" class="ib" id="tkp" aria-label="Tempel">${tk2I('paste','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('scan')}<span>Cari preset</span></button>
<div class="chips"><span class="chip">${tk2I('chat')}Komentar dan balasan</span><span class="chip">${tk2I('code')}XML</span><span class="chip">${tk2I('box')}5MB</span></div>
<div class="ahs" id="hs" hidden></div></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
const ampN=v=>{v=Number(v)||0;const f=(x,u)=>(Math.round(x*10)/10).toString().replace('.',',')+' '+u;return v>=1e6?f(v/1e6,'jt'):v>=1e3?f(v/1e3,'rb'):String(v)};
const ampSrc={comment:'Komentar',reply:'Balasan',bio:'Bio',author:'Bio'};
const ampLab=k=>k==='5mb'?'5MB':k==='link'?'Link':String(k||'xml').toUpperCase();
// Riwayat pencarian (hanya di browser ini). Dibungkus try/catch karena storage bisa kosong atau ditolak.
const ampHist={k:'mt_amp_hist',get(){try{const a=JSON.parse(localStorage.getItem(this.k)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.u==='string'):[]}catch(e){return[]}},
 add(u,t){try{const a=this.get().filter(x=>x.u!==u);a.unshift({u,t:String(t||'').slice(0,60)});localStorage.setItem(this.k,JSON.stringify(a.slice(0,6)))}catch(e){}},clear(){try{localStorage.removeItem(this.k)}catch(e){}}};
const ampShort=u=>{try{const x=new URL(u);return(x.host+x.pathname).replace(/\/$/,'')}catch(e){return u}};
const ampList=d=>(Array.isArray(d.preset)?d.preset:[]).filter(p=>p&&/^https:/.test(p.unduh||''));
// Susun tampilan hasil (HTML saja, tanpa menyentuh DOM)
function ampResult(d){
 const a=d.penulis||{},v=d.video||{},ps=ampList(d),sc=d.dipindai||{};
 const av=a.avatar&&/^https:/.test(a.avatar)?`<img src="${esc(a.avatar)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:tk2I('user');
 const cv=v.cover&&/^https:/.test(v.cover)?`<img src="${esc(v.cover)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:tk2I('video');
 const scan=sc.komentar||sc.balasan?(sc.komentar||0)+' komentar, '+(sc.balasan||0)+' balasan dipindai':'';
 const head=`<div class="acr"><div class="aav">${av}</div><div class="anm"><b>${esc(a.nama||a.username||'Kreator TikTok')}</b><small>${a.username?'@'+esc(a.username):''}</small></div><span class="tag">${tk2I(ps.length?'check':'alert','sm')}${ps.length} preset</span></div>
<div class="avd"><div class="th">${cv}</div><div class="avt"><p>${esc(v.judul||'Video TikTok')}</p><div class="ast"><span class="tag">${tk2I('eye','sm')}${ampN(v.tayang)}</span><span class="tag">${tk2I('heart','sm')}${ampN(v.suka)}</span><span class="tag">${tk2I('chat','sm')}${ampN(v.komentar)}</span></div></div></div>`;
 if(!ps.length)return`<section class="sec card res">${head}<div class="dl"><div class="none">Tidak ada link preset di komentar, balasan, atau bio video ini.${scan?'<br>'+scan+'.':''}<br>Coba video lain, atau cek lagi nanti bila komentarnya baru.</div>${v.link?`<div class="abt" style="padding:0 14px 14px"><a class="tkb g main" href="${esc(v.link)}" target="_blank" rel="noopener noreferrer">${tk2I('ext','sm')}<span>Buka video</span></a></div>`:''}</div></section>`;
 const kinds=[...new Set(ps.map(p=>p.jenis))],nk=ps.filter(p=>p.kreator).length,np=ps.filter(p=>p.pin).length;
 const tabs=`<div class="tabs" role="group" aria-label="Filter preset"><button type="button" class="tab on" data-ft="all">${tk2I('star','sm')}Semua ${ps.length}</button>${kinds.length>1?kinds.map(k=>`<button type="button" class="tab" data-ft="${esc(k)}">${tk2I(k==='5mb'?'box':'code','sm')}${ampLab(k)} ${ps.filter(p=>p.jenis===k).length}</button>`).join(''):''}${nk&&nk<ps.length?`<button type="button" class="tab" data-fk="kreator">${tk2I('badge','sm')}Kreator ${nk}</button>`:''}${np&&np<ps.length?`<button type="button" class="tab" data-fk="pin">${tk2I('pin','sm')}Pin ${np}</button>`:''}</div>`;
 const bar=`<div class="abar">${ps.length>3?`<input id="aq" class="asr" type="search" autocomplete="off" placeholder="Cari di hasil..." aria-label="Cari di hasil">`:''}<button type="button" class="tkb g" id="aall" title="Salin semua link yang tampil">${tk2I('copy','sm')}<span>Salin semua</span></button></div>`;
 const rows=ps.map((p,i)=>`<div class="apr" data-i="${i}" data-t="${esc(p.jenis)}"><div class="atop"><div class="ico ${p.jenis==='5mb'?'h':'v'}">${tk2I(p.jenis==='5mb'?'box':'code')}</div><div class="rt"><b>Preset ${ampLab(p.jenis)}</b><small>${p.pengirim?esc(p.pengirim):'Tanpa nama'}</small></div></div>
<div class="tg"><span class="tag">${tk2I('chat','sm')}${esc(ampSrc[p.sumber]||(p.sumber?p.sumber.charAt(0).toUpperCase()+p.sumber.slice(1):'Komentar'))}</span>${p.pin?`<span class="tag">${tk2I('pin','sm')}Disematkan</span>`:''}${p.kreator?`<span class="tag">${tk2I('badge','sm')}Dari kreator</span>`:''}</div>
${p.detail?`<p class="adt">${esc(p.detail)}</p>`:''}<span class="alk">${esc(ampShort(p.unduh))}</span>
<div class="abt"><a class="tkb main" href="${esc(p.unduh)}" target="_blank" rel="noopener noreferrer">${tk2I('down','sm')}<span>Unduh</span></a><a class="tkb g" href="${esc(p.url||p.unduh)}" target="_blank" rel="noopener noreferrer" aria-label="Buka tautan" title="Buka tautan">${tk2I('ext','sm')}</a><button type="button" class="tkb g" data-ampc="${i}" aria-label="Salin link" title="Salin link">${tk2I('copy','sm')}</button></div></div>`).join('');
 return`<section class="sec card res">${head}<div class="dl"><div class="dlt">Preset ditemukan${scan?' · '+scan:''}</div>${tabs}${bar}${rows}<div class="none" id="ano" hidden>Tidak ada preset yang cocok dengan filter.</div></div></section>`}
function ampCard(res,d){
 res.innerHTML=ampResult(d);res.querySelectorAll('.card').forEach(c=>{c.dataset.fx='1'});const ps=ampList(d);
 res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
 let ft='all',fk=new Set(),q='';
 const rows=[...res.querySelectorAll('.apr')],ano=res.querySelector('#ano'),all=res.querySelector('#aall');
 const vis=()=>rows.filter(r=>!r.hidden).map(r=>ps[+r.dataset.i]);
 const apply=()=>{rows.forEach(r=>{const p=ps[+r.dataset.i];r.hidden=!((ft==='all'||p.jenis===ft)&&(!fk.has('kreator')||p.kreator)&&(!fk.has('pin')||p.pin)&&(!q||(p.pengirim+' '+p.detail+' '+p.unduh).toLowerCase().includes(q)))});
  if(ano)ano.hidden=vis().length>0;if(all)all.querySelector('span').textContent=vis().length&&vis().length<ps.length?'Salin '+vis().length+' link':'Salin semua'};
 const flash=(b,ic,t)=>{const h=b.innerHTML;b.innerHTML=tk2I('check','sm')+(t?'<span>'+t+'</span>':'');setTimeout(()=>{b.innerHTML=h},1300)};
 const copy=(txt,b,t)=>{(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash(b,'',t),()=>{const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');flash(b,'',t)}catch(e){}ta.remove()})};
 res.querySelectorAll('[data-ft]').forEach(b=>{b.onclick=()=>{ft=b.dataset.ft;res.querySelectorAll('[data-ft]').forEach(x=>x.classList.toggle('on',x===b));apply()}});
 res.querySelectorAll('[data-fk]').forEach(b=>{b.onclick=()=>{const k=b.dataset.fk;fk.has(k)?fk.delete(k):fk.add(k);b.classList.toggle('on',fk.has(k));apply()}});
 const aq=res.querySelector('#aq');if(aq)aq.oninput=()=>{q=aq.value.trim().toLowerCase();apply()};
 if(all)all.onclick=()=>{const l=vis().map(p=>p.unduh);if(l.length)copy(l.join('\n'),all,'Tersalin '+l.length)};
 res.querySelectorAll('[data-ampc]').forEach(b=>{b.onclick=()=>copy(ps[+b.dataset.ampc].unduh,b,'')})}
// id: 'am-preset' (NexaDev) atau 'am-find' (api-cloud). Keduanya memakai tampilan dan bentuk data yang sama.
function ampInit(r,id){
 id=id||'am-preset';ampCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),pst=$(r,'#tkp'),hs=$(r,'#hs');let tok=0;
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Memindai komentar...</span>':tk2I('scan')+'<span>Cari preset</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const hist=()=>{const a=ampHist.get();hs.hidden=!a.length;hs.innerHTML=a.length?'<span class="ahl">Terakhir dicari</span>'+a.map((x,i)=>`<button type="button" class="tab" data-h="${i}" title="${esc(x.u)}">${esc(x.t||ampShort(x.u).slice(0,28))}</button>`).join('')+`<button type="button" class="tab" data-hx="1" aria-label="Hapus riwayat" title="Hapus riwayat">${tk2I('x','sm')}</button>`:'';
  hs.querySelectorAll('[data-h]').forEach(b=>{b.onclick=()=>{e.value=a[+b.dataset.h].u;sync();run()}});const x=hs.querySelector('[data-hx]');if(x)x.onclick=()=>{ampHist.clear();hist()}};
 const run=async()=>{
  const u=(e.value.match(/https?:\/\/[^\s]+/)||[''])[0];m.textContent='';
  if(!u)return bad('Isi link TikTok yang diawali https://');
  if(!/tiktok\.com/i.test(u))return bad('Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).');
  e.value=u;sync();const my=++tok;
  setGo(true);res.innerHTML='<div class="sec card skel"><div class="sk" style="width:48px;height:48px;border-radius:50%"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:55%"></div><div class="sk" style="height:14px"></div><div class="sk" style="height:14px;width:70%"></div><div class="sk" style="height:38px;margin-top:6px"></div></div></div>';
  const j=await api(id,u,$(r,'#k').value);if(my!==tok)return;setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  const d=j.data||{};ampCard(res,d);
  if(ampList(d).length){const a=d.penulis||{};ampHist.add(u,a.username?'@'+a.username:'');hist()}};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 pst.onclick=()=>{if(!navigator.clipboard||!navigator.clipboard.readText){e.focus();return}navigator.clipboard.readText().then(t=>{e.value=t.trim();sync();if(/tiktok\.com/i.test(t))run()}).catch(()=>e.focus())};
 go.onclick=run;sync();hist()}
// Preset 5MB ke XML (api-cloud /tools/preset-xml?url=): ambil file XML dan media (gambar, video, audio) dari link share preset Alight Motion. Basis gaya .amp (AM Find).
function pxmCss(){ampCss();if(document.getElementById('pxmcss'))return;const s=document.createElement('style');s.id='pxmcss';
 s.textContent='.pxm .aav.sq{border-radius:12px}.pxm .apr .rt{min-width:0;flex:1}.pxm .apr .rt b{display:block;font-size:13.5px;color:var(--tx);word-break:break-all;line-height:1.35}.pxm .apr .rt small{display:block;color:var(--mu);font-size:12px;margin-top:2px}'
 +'.pxm .apr audio{display:block;width:100%;height:42px}.pxm .apr .pvi{display:block;width:100%;max-height:220px;object-fit:contain;border-radius:10px;background:var(--s3)}'
 +'.pxm .apr .ico.x{color:#fbbf24}.pxm .pxs{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 14px}.pxm .pxn{margin:0;padding:0 14px 12px;font-size:12px;color:var(--dm);line-height:1.5}';
 document.head.appendChild(s)}
function pxmHtml(){return `<div class="tk2 amp pxm"><div class="card form"><div class="fld">${tk2I('link')}<input id="e" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://alightcreative.com/am/share/..." aria-label="Link share preset Alight Motion"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button><button type="button" class="ib" id="tkp" aria-label="Tempel">${tk2I('paste','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('code')}<span>Ambil XML</span></button>
<div class="chips"><span class="chip">${tk2I('code')}XML</span><span class="chip">${tk2I('img')}Gambar</span><span class="chip">${tk2I('music')}Audio</span></div></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
const pxmSize=n=>{n=Number(n)||0;return n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':n>=1024?Math.round(n/1024)+' KB':n+' B'};
const pxmKind={audio:['Audio','music'],gambar:['Gambar','img'],video:['Video','video'],xml:['XML','code'],lain:['Berkas','file']};
const pxmOk=u=>/^https:\/\//.test(u||'');
const pxmName=n=>String(n||'file').replace(/[^A-Za-z0-9._-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)||'file';
function pxmRow(f,i,g){
 const k=pxmKind[f.jenis]||pxmKind.lain,u=esc(f.url);
 const pv=f.jenis==='audio'?`<audio controls preload="none" src="${u}"></audio>`:f.jenis==='gambar'?`<img class="pvi" src="${u}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'';
 const proxy=f.jenis==='audio'||f.jenis==='gambar'||f.jenis==='video';
 const dl=proxy?'/api/dl?u='+encodeURIComponent(f.url)+'&n='+encodeURIComponent(pxmName(f.nama)):f.url;
 return`<div class="apr" data-g="${g}" data-i="${i}"><div class="atop"><div class="ico ${f.jenis==='xml'?'x':'v'}">${tk2I(k[1])}</div><div class="rt"><b>${esc(f.nama)}</b><small>${k[0]}${f.ukuran?' · '+pxmSize(f.ukuran):''}</small></div></div>${pv}
<div class="abt"><a class="tkb main" href="${esc(dl)}"${proxy?'':` target="_blank" rel="noopener noreferrer" download="${esc(f.nama)}"`}>${tk2I('down','sm')}<span>${f.jenis==='xml'?'Unduh XML':'Unduh'}</span></a><button type="button" class="tkb g" data-pxc="${g}:${i}" aria-label="Salin link" title="Salin link">${tk2I('copy','sm')}</button></div></div>`}
function pxmResult(d){
 const xs=(Array.isArray(d.xml)?d.xml:[]).filter(f=>f&&pxmOk(f.url)),ms=(Array.isArray(d.media)?d.media:[]).filter(f=>f&&pxmOk(f.url));
 pxmResult.files={x:xs,m:ms};
 const th=pxmOk(d.thumb)?`<img src="${esc(d.thumb)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:tk2I('code');
 const head=`<div class="acr"><div class="aav sq">${th}</div><div class="anm"><b>${esc(d.judul||'Preset Alight Motion')}</b><small>${d.id?esc(d.id):'Preset 5MB'}</small></div><span class="tag">${tk2I(xs.length?'check':'alert','sm')}${xs.length} XML</span></div>
${d.deskripsi?`<div class="avd"><div class="avt"><p>${esc(d.deskripsi)}</p></div></div>`:''}
<div class="pxs"><span class="tag">${tk2I('code','sm')}${xs.length} XML</span><span class="tag">${tk2I('img','sm')}${ms.length} media</span>${d.total_ukuran?`<span class="tag">${tk2I('box','sm')}${pxmSize(d.total_ukuran)}</span>`:''}</div>`;
 const xr=xs.map((f,i)=>pxmRow(f,i,'x')).join(''),mr=ms.map((f,i)=>pxmRow(f,i,'m')).join('');
 return`<section class="sec card res">${head}<div class="dl">${xs.length?`<div class="dlt">File XML</div>${xr}`:`<div class="none">Provider tidak menemukan file XML di preset ini.</div>`}${ms.length?`<div class="dlt" style="margin-top:12px">Media (${ms.length})</div>${mr}`:''}</div></section>`}
function pxmCard(res,d){
 res.innerHTML=pxmResult(d);res.querySelectorAll('.card').forEach(c=>{c.dataset.fx='1'});
 res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
 const F=pxmResult.files||{x:[],m:[]};
 res.querySelectorAll('[data-pxc]').forEach(b=>{b.onclick=()=>{const[g,i]=b.dataset.pxc.split(':'),f=(F[g]||[])[+i];if(f)amcCopy(f.url,b)}})}
function pxmInit(r){
 pxmCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),pst=$(r,'#tkp');let tok=0;
 const AMH=/^https:\/\/([\w-]+\.)*(alightcreative\.com|alightmotion\.com)\//i;
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Mengambil XML...</span>':tk2I('code')+'<span>Ambil XML</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const u=(e.value.match(/https?:\/\/[^\s]+/)||[''])[0];m.textContent='';
  if(!u)return bad('Isi link share preset Alight Motion yang diawali https://');
  if(!AMH.test(u))return bad('Link harus berupa link share Alight Motion (alightcreative.com/am/share/...).');
  e.value=u;sync();const my=++tok;
  setGo(true);res.innerHTML='<div class="sec card skel"><div class="sk" style="width:48px;height:48px;border-radius:12px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:55%"></div><div class="sk" style="height:14px"></div><div class="sk" style="height:38px;margin-top:6px"></div></div></div>';
  const j=await api('preset-xml',u,$(r,'#k').value);if(my!==tok)return;setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  pxmCard(res,j.data||{})};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 pst.onclick=()=>{if(!navigator.clipboard||!navigator.clipboard.readText){e.focus();return}navigator.clipboard.readText().then(t=>{e.value=t.trim();sync();if(AMH.test(t.trim()))run()}).catch(()=>e.focus())};
 go.onclick=run;sync()}
// Template Viral (api-cloud /tools/templateviral?action=templates): daftar template Alight Motion dengan tombol Muat lagi. Basis gaya .amp.
function tvCss(){ampCss();if(document.getElementById('tvcss'))return;const s=document.createElement('style');s.id='tvcss';
 s.textContent='.tvl .kh{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 2px 12px}.tvl .kh b{font-size:15px;color:var(--tx)}.tvl .kh small{color:var(--mu);font-size:12.5px}'
 +'.tvl .apr .rt{min-width:0;flex:1}.tvl .apr .rt b{display:block;font-size:13.5px;color:var(--tx);word-break:break-word;line-height:1.35}.tvl .apr .rt small{display:block;color:var(--mu);font-size:12px;margin-top:2px}'
 +'.tvl .tvl-l{display:grid;gap:10px}.tvl .more{margin-top:12px;width:100%;justify-content:center}';
 document.head.appendChild(s)}
function tvHtml(){return `<div class="tk2 amp tvl"><div class="card form">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('video')}<span>Muat template</span></button>
<div class="chips"><span class="chip">${tk2I('video')}Template Alight Motion</span><span class="chip">${tk2I('code')}Slot dan durasi</span></div></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function tvRow(t,i){
 const tags=[t.ratio&&`${tk2I('video','sm')}${esc(t.ratio)}`,t.durasi&&`${tk2I('clock','sm')}${esc(t.durasi)} dtk`,t.slot&&`${tk2I('img','sm')}${t.slot} slot`,t.tier&&esc(String(t.tier).toUpperCase()),t.ai&&'AI'].filter(Boolean).map(x=>`<span class="tag">${x}</span>`).join('');
 const px=(t.proyek||[]).length?`<p class="adt">Paket ${esc(t.paket)}: ${t.proyek.map(p=>esc(p.ratio||p.judul)).join(', ')}</p>`:'';
 return`<div class="apr" style="animation-delay:${Math.min(i,12)*25}ms"><div class="atop"><div class="ico v">${tk2I('video')}</div><div class="rt"><b>${esc(t.judul)}</b><small>ID ${esc(t.id)}${t.lebar&&t.tinggi?' · '+t.lebar+'x'+t.tinggi:''}</small></div></div><div class="tg">${tags}</div>${px}</div>`}
function tvInit(r){
 tvCss();
 const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res');let tok=0,page=1,items=[],total=0,next='';
 const setGo=(b,t)=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Memuat...</span>':tk2I('video')+'<span>'+(t||'Muat template')+'</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const draw=()=>{res.innerHTML=`<section class="sec"><div class="kh"><div><b>${items.length} template</b><small>${total?'dari '+total+' tersedia':''}</small></div></div><div class="tvl-l">${items.map(tvRow).join('')}</div>${next?`<button type="button" class="tkb g more" id="tvm">${tk2I('down','sm')}<span>Muat lagi</span></button>`:''}</section>`;
  const b=res.querySelector('#tvm');if(b)b.onclick=()=>run(page+1)};
 const run=async p=>{
  m.textContent='';const my=++tok;if(p===1){items=[];setGo(true);res.innerHTML='<div class="sec card skel"><div class="sk" style="height:16px;width:55%"></div><div class="sk" style="height:38px;margin-top:10px"></div></div>'}else{const b=res.querySelector('#tvm');if(b)b.disabled=true}
  const j=await api('template-viral','',$(r,'#k').value,'',{limit:'20',page:String(p)});if(my!==tok)return;setGo(false,'Muat ulang');
  if(!j.ok){if(p===1)bad(j.error||'Gagal.');else{m.className='msg bad';m.textContent=j.error||'Gagal memuat.';draw()}if(j.code===401)$(r,'#ac').style.display='block';return}
  const d=j.data||{};page=p;const seen=new Set(items.map(x=>x.id));items=items.concat((d.items||[]).filter(x=>!seen.has(x.id)));total=d.total||0;next=d.berikutnya||'';
  if(!items.length)return bad('Template belum tersedia.');draw()};
 go.onclick=()=>run(1);run(1)}
// Cari Komik (NexaDev, kategori Anime): cari judul komik, tampil kartu cover dengan rating. Memakai gaya dan ikon TikTok V2 (.tk2).
Object.assign(TK2P,{book:'<path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/><path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5"/>',sort:'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',layers:'<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'});
function kmkCss(){tk2Css();if(document.getElementById('kmkcss'))return;const s=document.createElement('style');s.id='kmkcss';
 s.textContent='.kmk .kh{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}.kmk .kh b{display:block;font-size:15px;color:var(--tx)}.kmk .kh small{color:var(--mu);font-size:12.5px}'
 +'.kmk .tabs{display:flex;gap:8px}.kmk .tab{height:34px;padding:0 13px;margin:0;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);font-weight:600;font-size:12.5px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer}.kmk .tab.on{background:rgba(251,191,36,.18);border-color:var(--ac);color:#fde68a}'
 +'.kmk .kg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(min-width:560px){.kmk .kg{grid-template-columns:repeat(3,minmax(0,1fr))}}'
 +'.kmk .kc{display:flex;flex-direction:column;background:linear-gradient(180deg,var(--s2),var(--s1));border:1px solid var(--ln);border-radius:16px;overflow:hidden;text-decoration:none;color:var(--tx);box-shadow:0 14px 30px -16px rgba(0,0,0,.8);transition:.15s;animation:tk2up .35s ease both}.kmk .kc:hover{transform:translateY(-2px);border-color:var(--ln2)}'
 +'.kmk .cv{position:relative;aspect-ratio:3/4;background:var(--s3);display:grid;place-items:center;color:var(--dm)}.kmk .cv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
 +'.kmk .rt2{position:absolute;left:8px;top:8px;display:inline-flex;align-items:center;gap:4px;background:rgba(0,0,0,.62);color:#fde68a;font-size:12px;font-weight:700;padding:4px 8px;border-radius:99px}.kmk .rt2 .tk2i{width:13px;height:13px;fill:#fde68a;stroke:#fde68a}'
 +'.kmk .kb{padding:10px 11px 12px;display:grid;gap:8px}.kmk .kb b{font-size:13px;line-height:1.35;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;min-height:2.7em}'
 +'.kmk .km{display:flex;flex-wrap:wrap;gap:5px}.kmk .km span{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--mu);background:var(--bg);border:1px solid var(--ln);padding:3px 8px;border-radius:99px}.kmk .km .tk2i{width:12px;height:12px;color:var(--ac2)}'
 +'.kmk .rd{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px;border-radius:10px;background:var(--ac);color:#0a0a0b;font-size:12.5px;font-weight:600}'
 +'.kmk .nt{display:flex;gap:8px;align-items:flex-start;margin:12px 2px 0;font-size:12px;color:var(--dm);line-height:1.5}.kmk .nt .tk2i{width:15px;height:15px;margin-top:2px}';
 document.head.appendChild(s)}
function kmkHtml(){return `<div class="tk2 kmk"><div class="card form"><div class="fld">${tk2I('scan')}<input id="e" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cari judul komik, contoh: nano" aria-label="Judul komik"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('book')}<span>Cari komik</span></button>
<div class="chips"><span class="chip">${tk2I('img')}Cover</span><span class="chip">${tk2I('star')}Rating</span><span class="chip">${tk2I('book')}Komikindo</span></div>
<p class="nt">${tk2I('info')}<span>Hasil diambil apa adanya dari Komikindo. Sebagian judul bisa berkonten dewasa (18+).</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function kmkGrid(list){return list.map((k,i)=>`<a class="kc" style="animation-delay:${Math.min(i,12)*30}ms" href="${esc(k.link)}" target="_blank" rel="noopener noreferrer"><div class="cv">${tk2I('book')}${k.cover&&/^https:/.test(k.cover)?`<img src="${esc(k.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${k.rating?`<span class="rt2">${tk2I('star')}${Number(k.rating).toFixed(1).replace('.',',')}</span>`:''}</div><div class="kb"><b>${esc(k.judul)}</b>${k.jenis||k.bab?`<div class="km">${k.jenis?`<span>${tk2I('layers')}${esc(k.jenis)}</span>`:''}${k.bab?`<span>${tk2I('clock')}${esc(k.bab)}</span>`:''}</div>`:''}<span class="rd">${tk2I('book','sm')}Baca${tk2I('ext','sm')}</span></div></a>`).join('')}
function kmkResult(d,mode){
 const all=Array.isArray(d.hasil)?d.hasil.filter(k=>k&&k.judul&&/^https:/.test(k.link||'')):[];
 if(!all.length)return`<div class="sec err" role="alert">${tk2I('alert')}<div>Komik tidak ditemukan. Coba judul lain.</div></div>`;
 const list=mode==='rt'?all.slice().sort((a,b)=>(b.rating||0)-(a.rating||0)):all;
 return`<section class="sec"><div class="kh"><div><b>${all.length} komik</b><small>untuk “${esc(d.kata||'')}” · ${esc(d.sumber||'Komikindo')}</small></div><div class="tabs" role="tablist"><button type="button" class="tab${mode==='rt'?'':' on'}" data-ks="src">${tk2I('sort','sm')}Urutan</button><button type="button" class="tab${mode==='rt'?' on':''}" data-ks="rt">${tk2I('star','sm')}Rating</button></div></div><div class="kg">${kmkGrid(list)}</div></section>`}
function kmkCard(res,d){
 const draw=mode=>{res.innerHTML=kmkResult(d,mode);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});res.querySelectorAll('[data-ks]').forEach(b=>{b.onclick=()=>{if(!b.classList.contains('on'))draw(b.dataset.ks)}})};
 draw('src')}
function kmkInit(r){
 kmkCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx');
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Mencari...</span>':tk2I('book')+'<span>Cari komik</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const v=e.value.trim();m.textContent='';
  if(v.length<2)return bad('Isi judul komik minimal 2 huruf.');
  setGo(true);res.innerHTML='<div class="sec kg">'+'<div class="card" style="aspect-ratio:3/4.6"><div class="sk" style="width:100%;height:100%"></div></div>'.repeat(4)+'</div>';
  const j=await api('komik-search',v,$(r,'#k').value);setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  kmkCard(res,j.data||{})};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 go.onclick=run;sync()}
// Cari Preset Alight Motion (api-cloud /tools/am-preset?q=): cari video TikTok/YouTube yang memuat preset Alight Motion; tiap kartu video punya tombol Unduh dan Salin untuk preset 5MB dan XML. Basis .tk2.
function amcCss(){tk2Css();if(document.getElementById('amccss'))return;const s=document.createElement('style');s.id='amccss';
 s.textContent='.amc .kh{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}.amc .kh b{display:block;font-size:15px;color:var(--tx)}.amc .kh small{color:var(--mu);font-size:12.5px}'
 +'.amc .tabs,.amc .sg{display:flex;gap:6px;flex-wrap:wrap}.amc .sg{margin-top:12px}'
 +'.amc .tab{height:34px;padding:0 13px;margin:0;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);font-weight:600;font-size:12.5px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer;transition:.15s}.amc .tab:hover{color:var(--tx)}.amc .tab.on{background:rgba(251,191,36,.18);border-color:var(--ac);color:var(--tx)}'
 +'.amc button.chip{cursor:pointer;font-family:inherit;margin:0}.amc button.chip:hover{color:var(--tx)}'
 +'.amc .vl{display:grid;gap:12px}'
 +'.amc .vc{display:grid;grid-template-columns:92px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:12px;row-gap:8px;align-items:start;padding:12px;background:linear-gradient(180deg,var(--s2),var(--s1));border:1px solid var(--ln);border-radius:18px;box-shadow:0 16px 34px -18px rgba(0,0,0,.85),0 2px 6px rgba(0,0,0,.35);animation:tk2up .35s ease both}'
 +'.amc .th{grid-row:1/3;position:relative;width:92px;align-self:start;aspect-ratio:9/14;border-radius:14px;overflow:hidden;background:var(--s3);border:1px solid var(--ln);flex:none;display:grid;place-items:center;color:var(--dm);text-decoration:none}.amc .th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}'
 +'.amc .du{position:absolute;right:5px;bottom:5px;z-index:1;background:rgba(0,0,0,.7);color:#fff;font-size:11px;font-weight:600;padding:2px 7px;border-radius:99px}'
 +'.amc .vb{display:contents}.amc .vb h3{grid-column:2;grid-row:1}.amc .vb .km{grid-column:2;grid-row:2}.amc .vb .km{align-self:start}'
 +'.amc .vb h3{margin:0;font-size:13.5px;line-height:1.4;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}'
 +'.amc .km{display:flex;flex-wrap:wrap;gap:5px}.amc .km span{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--mu);background:var(--bg);border:1px solid var(--ln);padding:3px 8px;border-radius:99px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.amc .km .tk2i{width:12px;height:12px;color:var(--ac2)}'
 +'.amc .apl{grid-column:1/-1;display:grid;gap:7px;min-width:0}'
 +'.amc .apr{display:flex;align-items:center;gap:8px;background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:6px 6px 6px 10px;min-width:0}'
 +'.amc .apr .pt{flex:none;font-size:11px;font-weight:700;padding:3px 8px;border-radius:99px;background:rgba(251,191,36,.16);color:#fde68a}'
 +'.amc .apr .lk{display:none;flex:1;min-width:0;font-size:11.5px;color:var(--dm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
 +'.amc .apr a,.amc .apr button{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;min-width:32px;padding:0 10px;margin:0;border-radius:9px;border:0;font:inherit;font-size:12px;font-weight:600;cursor:pointer;text-decoration:none}'
 +'.amc .apr a{flex:1 1 auto;background:var(--ac);color:#0a0a0b}.amc .apr button{background:var(--s3);color:var(--mu)}.amc .apr button:hover{color:var(--tx)}'
 +'.amc .np{font-size:12px;color:var(--dm)}'
 +'.amc .nt{display:flex;gap:8px;align-items:flex-start;margin:12px 2px 0;font-size:12px;color:var(--dm);line-height:1.5}.amc .nt .tk2i{width:15px;height:15px;margin-top:2px}'
 +'.amc button.th{padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;-webkit-appearance:none;appearance:none}.amc button.th:focus-visible{outline:2px solid var(--ac);outline-offset:2px}'
 +'.amc .th .pvb{position:absolute;left:50%;top:50%;z-index:2;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.55);border:1.5px solid rgba(255,255,255,.85);color:#fff;transition:transform .15s,background-color .15s;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}.amc .th .pvb svg{width:16px;height:16px;fill:currentColor;margin-left:2px}.amc button.th:hover .pvb{transform:scale(1.08);background:rgba(0,0,0,.7)}'
 +'.amp{position:fixed;inset:0;z-index:10060;display:flex;align-items:flex-end;justify-content:center;animation:tk2up .2s ease both}.amp.out{opacity:0;transition:opacity .18s}'
 +'.amp-b{position:absolute;inset:0;background:rgba(0,0,0,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}'
 +'.amp-s{position:relative;width:min(100%,480px);max-height:100%;overflow:auto;overscroll-behavior:contain;background:var(--s1);border:1px solid var(--ln);border-radius:22px 22px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom,0px));box-shadow:0 -20px 60px -20px rgba(0,0,0,.9)}'
 +'.amp-h{display:flex;align-items:center;gap:10px;margin-bottom:10px}.amp-t{flex:1;min-width:0;font-size:14px;line-height:1.35;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}'
 +'.ampb{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px;height:40px;padding:0 12px;border-radius:12px;background:var(--s3);color:var(--tx);font-family:inherit;font-size:13px;font-weight:600;line-height:1;-webkit-tap-highlight-color:transparent}.ampb:hover{background:#2e2e31}.ampb:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.ampb:disabled{opacity:.35;cursor:default}'
 +'.amp-p{position:relative;margin:0 auto;width:min(100%,340px);height:min(54vh,500px);border-radius:16px;overflow:hidden;background:#000;border:1px solid var(--ln)}.amp-p.wide{width:100%;height:auto;aspect-ratio:16/9}.amp-p iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}'
 +'.amp-no{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;color:var(--mu);font-size:13px;line-height:1.5}.amp-no img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(14px) brightness(.45);transform:scale(1.15)}.amp-no p{position:relative;margin:0}'
 +'.amp-ld{position:absolute;inset:0;display:grid;place-items:center;color:var(--mu);pointer-events:none}.amp-ld .tk2i{width:28px;height:28px}'
 +'.amp-i{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0 8px}.amp-i span,.amp-i a{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--mu);background:var(--bg);border:1px solid var(--ln);padding:4px 10px;border-radius:99px;text-decoration:none}.amp-i a{color:var(--tx)}.amp-i .tk2i{width:12px;height:12px;color:var(--ac2)}'
 +'.amp .apl{display:grid;gap:7px;min-width:0}.amp .apr{display:flex;align-items:center;gap:8px;background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:6px 6px 6px 10px;min-width:0}.amp .apr .pt{flex:none;font-size:11px;font-weight:700;padding:3px 8px;border-radius:99px;background:rgba(251,191,36,.16);color:#fde68a}.amp .apr .lk{display:none}'
 +'.amp .apr a,.amp .apr button{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:34px;min-width:34px;padding:0 10px;margin:0;border-radius:9px;border:0;font:inherit;font-size:12px;font-weight:600;cursor:pointer;text-decoration:none;box-sizing:border-box}.amp .apr a{flex:1 1 auto;background:var(--ac);color:#0a0a0b}.amp .apr button{flex:none;background:var(--s3);color:var(--mu)}'
 +'.amp .np{font-size:12px;color:var(--dm);margin:0}'
 +'.amp-n{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}.amp-c{font-size:12px;color:var(--dm)}';
 document.head.appendChild(s)}
function amcHtml(){return `<div class="tk2 amc"><div class="card form"><div class="fld">${tk2I('scan')}<input id="e" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cari preset, contoh: kane" aria-label="Kata kunci preset"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button></div>
<div class="sg" id="src" role="tablist" aria-label="Sumber video"><button type="button" class="tab on" data-p="">Semua</button><button type="button" class="tab" data-p="tiktok">TikTok</button><button type="button" class="tab" data-p="youtube">YouTube</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('scan')}<span>Cari preset</span></button>
<div class="chips" id="qs"><button type="button" class="chip" data-q="kane">${tk2I('spark')}kane</button><button type="button" class="chip" data-q="jj">${tk2I('spark')}jj</button><button type="button" class="chip" data-q="preset xml">${tk2I('spark')}preset xml</button></div>
<p class="nt">${tk2I('info')}<span>Link diambil dari komentar dan bio video orang lain. Hanya link Alight Motion (5MB) dan Google Drive (XML) yang ditampilkan.</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function amcNum(n){n=Number(n)||0;return n>=1e6?(n/1e6).toFixed(1).replace('.',',')+' jt':n>=1e3?(n/1e3).toFixed(1).replace('.',',')+' rb':String(n)}
function amcShort(u){return String(u).replace(/^https?:\/\//,'').slice(0,40)}
function amcCopy(txt,b){const h=b.innerHTML,ok=()=>{b.innerHTML=tk2I('check','sm');setTimeout(()=>{b.innerHTML=h},1300)};
 (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(ok,()=>{const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){}ta.remove()})}
function amcRows(ps){return ps.length?ps.map(p=>`<div class="apr"><span class="pt">${p.jenis==='xml'?'XML':'5MB'}</span><span class="lk">${esc(amcShort(p.url))}</span><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${tk2I('down','sm')}<span>Unduh</span></a><button type="button" data-cp="${esc(p.url)}" aria-label="Salin link">${tk2I('copy','sm')}</button></div>`).join(''):'<p class="np">Tidak ada link preset yang valid di video ini.</p>'}
function amcResult(d,ft){
 const all=(Array.isArray(d.hasil)?d.hasil:[]).filter(v=>v&&v.judul);
 if(!all.length)return`<div class="sec err" role="alert">${tk2I('alert')}<div>Preset tidak ditemukan. Coba kata kunci lain.</div></div>`;
 const keep=all.map(v=>({v,ps:(v.preset||[]).filter(p=>/^https:/.test(p.url||'')&&(ft==='all'||p.jenis===ft))})).filter(x=>ft==='all'||x.ps.length);
 const np=keep.reduce((a,x)=>a+x.ps.length,0);
 amcResult.keep=keep;
 const tab=(k,l)=>`<button type="button" class="tab${ft===k?' on':''}" data-ft="${k}">${l}</button>`;
 const cards=keep.map((x,i)=>{const v=x.v,ok=/^https:/.test(v.link||'');
  const th=`${tk2I('video')}${v.thumb&&/^https:/.test(v.thumb)?`<img src="${esc(v.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${v.durasi?`<span class="du">${esc(v.durasi)}</span>`:''}`;
  const rows=amcRows(x.ps);
  return`<article class="vc" style="animation-delay:${Math.min(i,12)*30}ms">${v.embed&&/^https:/.test(v.embed)?`<button type="button" class="th" data-pv="${i}" aria-label="Putar pratinjau: ${esc(v.judul)}">${th}<span class="pvb" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></span></button>`:ok?`<a class="th" href="${esc(v.link)}" target="_blank" rel="noopener noreferrer" aria-label="Buka video">${th}</a>`:`<div class="th">${th}</div>`}<div class="vb"><h3>${esc(v.judul)}</h3><div class="km">${v.penulis?`<span>${tk2I('user')}@${esc(v.penulis)}</span>`:''}${v.tayang?`<span>${tk2I('eye')}${amcNum(v.tayang)}</span>`:''}</div><div class="apl">${rows}</div></div></article>`}).join('');
 return`<section class="sec"><div class="kh"><div><b>${keep.length} video · ${np} preset</b><small>untuk “${esc(d.kata||'')}”${d.total>all.length?' · '+d.total+' ditemukan':''}</small></div><div class="tabs" role="tablist">${tab('all','Semua')}${tab('5mb','5MB')}${tab('xml','XML')}</div></div><div class="vl">${cards||`<div class="sec err" role="alert">${tk2I('alert')}<div>Tidak ada preset dengan jenis ini.</div></div>`}</div></section>`}
function amcPlay(list,i0,from){
 let i=i0,tm=0;const o=document.createElement('div');o.className='tk2 amp';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Pratinjau video');
 o.innerHTML='<div class="amp-b" data-a="x"></div><div class="amp-s"><div class="amp-h"><b class="amp-t"></b><button type="button" class="ampb" data-a="x" aria-label="Tutup">'+tk2I('x')+'</button></div><div class="amp-p"></div><div class="amp-i"></div><div class="apl"></div><div class="amp-n"><button type="button" class="ampb" data-a="p">&lsaquo; Sebelumnya</button><span class="amp-c"></span><button type="button" class="ampb" data-a="n">Berikutnya &rsaquo;</button></div></div>';
 const q=s=>o.querySelector(s),P=q('.amp-p');
 const poster=v=>v.thumb&&/^https:/.test(v.thumb)?`<img src="${esc(v.thumb)}" alt="" referrerpolicy="no-referrer">`:'';
 function show(){const x=list[i],v=x.v;clearTimeout(tm);
  q('.amp-t').textContent=v.judul;q('.amp-c').textContent=(i+1)+' dari '+list.length;
  q('[data-a=p]').disabled=i<=0;q('[data-a=n]').disabled=i>=list.length-1;
  const okE=v.embed&&/^https:\/\/(www\.tiktok\.com\/embed\/v2\/\d+|www\.youtube-nocookie\.com\/embed\/[\w-]{11})/.test(v.embed);
  P.className='amp-p'+(okE&&!v.tegak&&/youtube/.test(v.embed)?' wide':'');
  const nope=()=>{P.className='amp-p';P.innerHTML=`<div class="amp-no">${poster(v)}<p>Pratinjau belum tersedia untuk video ini. Buka video aslinya untuk menonton.</p></div>`};
  if(okE){P.innerHTML=`<div class="amp-ld">${tk2I('loader','spin')}</div><iframe src="${esc(v.embed)}" title="Pratinjau: ${esc(v.judul)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation allow-popups-to-escape-sandbox"></iframe>`;
   const f=P.querySelector('iframe');f.onload=()=>{const l=P.querySelector('.amp-ld');if(l)l.remove()}}
  else nope();
  q('.amp-i').innerHTML=(v.penulis?`<span>${tk2I('user')}@${esc(v.penulis)}</span>`:'')+(v.tayang?`<span>${tk2I('eye')}${amcNum(v.tayang)}</span>`:'')+(v.durasi?`<span>${esc(v.durasi)}</span>`:'')+(/^https:/.test(v.link||'')?`<a href="${esc(v.link)}" target="_blank" rel="noopener noreferrer">Buka video asli</a>`:'');
  q('.apl').innerHTML=amcRows(x.ps)}
 function close(){clearTimeout(tm);document.removeEventListener('keydown',kd);P.innerHTML='';o.classList.add('out');document.body.style.overflow=bo;setTimeout(()=>o.remove(),180);try{from&&from.focus()}catch(e){}}
 const kd=e=>{if(e.key==='Escape')close();else if(e.key==='ArrowRight'&&i<list.length-1){i++;show()}else if(e.key==='ArrowLeft'&&i>0){i--;show()}};
 const bo=document.body.style.overflow;document.body.style.overflow='hidden';
 o.onclick=e=>{const c=e.target.closest('[data-cp]');if(c){amcCopy(c.dataset.cp,c);return}const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(a==='x')close();else if(a==='p'&&i>0){i--;show()}else if(a==='n'&&i<list.length-1){i++;show()}};
 document.addEventListener('keydown',kd);document.body.appendChild(o);show();try{q('.amp-h .ampb').focus()}catch(e){}}
function amcCard(res,d){
 const draw=ft=>{res.innerHTML=amcResult(d,ft);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
  res.querySelectorAll('[data-ft]').forEach(b=>{b.onclick=()=>{if(!b.classList.contains('on'))draw(b.dataset.ft)}});
  res.querySelectorAll('[data-cp]').forEach(b=>{b.onclick=()=>amcCopy(b.dataset.cp,b)})
  res.querySelectorAll('[data-pv]').forEach(b=>{b.onclick=()=>{const k=amcResult.keep||[],j=+b.dataset.pv;if(k[j])amcPlay(k,j,b)}})};
 draw('all')}
function amcInit(r){
 amcCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx');let src='',tok=0;
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Mencari...</span>':tk2I('scan')+'<span>Cari preset</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const v=e.value.trim();m.textContent='';
  if(v.length<2)return bad('Isi kata kunci minimal 2 huruf.');
  const my=++tok;setGo(true);res.innerHTML='<div class="sec vl">'+'<div class="card" style="height:150px"><div class="sk" style="width:100%;height:100%"></div></div>'.repeat(3)+'</div>';
  const f={q:v};if(src)f.p=src;
  const j=await api('am-cari','',$(r,'#k').value,'',f);if(my!==tok)return;setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  amcCard(res,j.data||{})};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 $(r,'#src').onclick=ev=>{const b=ev.target.closest('[data-p]');if(!b)return;src=b.dataset.p;r.querySelectorAll('#src [data-p]').forEach(x=>x.classList.toggle('on',x===b))};
 $(r,'#qs').onclick=ev=>{const b=ev.target.closest('[data-q]');if(!b)return;e.value=b.dataset.q;sync();run()};
 go.onclick=run;sync()}
// Search Anime (GenCipta, kategori Anime): cari judul anime, tampil kartu poster dengan rating, status, dan genre. UI dark elevated (basis .tk2).
Object.assign(TK2P,{tv:'<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 2l4 5 4-5"/>',tag:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L2 12V2h10l8.6 8.6a2 2 0 010 2.8z"/><circle cx="7" cy="7" r="1.5"/>',spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>',filter:'<path d="M3 5h18l-7 8v6l-4 2v-8z"/>'});
function aniCss(){tk2Css();if(document.getElementById('anicss'))return;const s=document.createElement('style');s.id='anicss';
 s.textContent='.ani .hero{display:flex;align-items:center;gap:12px;padding:14px 14px 0}.ani .hero .hi{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:#fff;background:var(--ac);box-shadow:none;flex:none}.ani .hero b{display:block;font-size:16px;color:var(--tx)}.ani .hero small{color:var(--mu);font-size:12.5px;line-height:1.4}'
 +'.ani .sg{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.ani .sgb{height:32px;padding:0 12px;margin:0;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);font:inherit;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer;transition:.15s}.ani .sgb:hover{color:var(--tx);border-color:var(--ln2);transform:translateY(-1px)}.ani .sgb .tk2i{width:14px;height:14px;color:var(--ac2)}'
 +'.ani .bar{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}.ani .bar b{display:block;font-size:15px;color:var(--tx)}.ani .bar small{color:var(--mu);font-size:12.5px}.ani .bar em{font-style:normal;color:#fde68a}'
 +'.ani .tabs{display:flex;gap:6px;flex-wrap:wrap}.ani .tab{height:34px;padding:0 13px;margin:0;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);font-weight:600;font-size:12.5px;font-family:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer;transition:.15s}.ani .tab:hover{color:var(--tx)}.ani .tab.on{background:rgba(251,191,36,.18);border-color:var(--ac);color:#fde68a;box-shadow:0 0 0 3px rgba(251,191,36,.12)}.ani .tab .n{font-size:11px;opacity:.75}'
 +'.ani .ag{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}@media(min-width:640px){.ani .ag{grid-template-columns:repeat(2,minmax(0,1fr))}}'
 +'.ani .ac{display:flex;gap:13px;padding:12px;background:linear-gradient(180deg,var(--s2),var(--s1));border:1px solid var(--ln);border-radius:18px;text-decoration:none;color:var(--tx);box-shadow:0 16px 34px -18px rgba(0,0,0,.85),0 2px 6px rgba(0,0,0,.35);transition:.18s;animation:tk2up .35s ease both}.ani .ac:hover{transform:translateY(-3px);border-color:var(--ln2);box-shadow:0 22px 40px -16px rgba(0,0,0,.9),0 0 0 1px rgba(251,191,36,.25)}'
 +'.ani .pv{position:relative;width:96px;aspect-ratio:3/4.2;border-radius:14px;overflow:hidden;background:var(--s3);border:1px solid var(--ln);flex:none;display:grid;place-items:center;color:var(--dm)}.ani .pv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.ani .pv::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,.55));pointer-events:none}'
 +'.ani .rt2{position:absolute;left:6px;bottom:6px;z-index:1;display:inline-flex;align-items:center;gap:4px;background:rgba(0,0,0,.68);color:#fde68a;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:99px}.ani .rt2 .tk2i{width:12px;height:12px;fill:#fde68a;stroke:#fde68a}'
 +'.ani .ab{min-width:0;flex:1;display:flex;flex-direction:column;gap:9px}.ani .ab h3{margin:0;font-size:14.5px;line-height:1.4;font-weight:600;color:var(--tx);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}'
 +'.ani .st{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;padding:4px 10px;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu)}.ani .st i{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:none}.ani .st.on{color:#34d399;background:rgba(52,211,153,.1);border-color:rgba(52,211,153,.25)}.ani .st.ok{color:#fbbf24;background:rgba(255,91,98,.1);border-color:rgba(255,91,98,.25)}.ani .st.dr{color:#f87171;background:rgba(248,113,113,.1);border-color:rgba(248,113,113,.25)}'
 +'.ani .gn{display:flex;flex-wrap:wrap;gap:5px}.ani .gn span{display:inline-flex;align-items:center;font-size:11px;color:var(--mu);background:var(--bg);border:1px solid var(--ln);padding:3px 9px;border-radius:99px}'
 +'.ani .go2{margin-top:auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;border-radius:11px;background:var(--ac);color:#0a0a0b;font-size:12.5px;font-weight:600;box-shadow:none}'
 +'.ani .nt{display:flex;gap:8px;align-items:flex-start;margin:12px 2px 0;font-size:12px;color:var(--dm);line-height:1.5}.ani .nt .tk2i{width:15px;height:15px;margin-top:2px}'
 +'.ani .empty{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:26px 16px;color:var(--mu);font-size:13.5px}.ani .empty .tk2i{width:30px;height:30px;color:var(--dm)}'
 +'.ani .aw{position:relative;min-width:0}.ani .aw .ac{height:100%;box-sizing:border-box}'
 +'.ani .aw .fv{position:absolute;right:20px;top:20px;left:auto;z-index:3;width:30px!important;height:30px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border-radius:50%!important;border:0!important;box-shadow:none!important;display:grid;place-items:center;line-height:1;background:rgba(0,0,0,.58);color:#fff;cursor:pointer;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);transition:transform .15s,background .15s;-webkit-tap-highlight-color:transparent}.ani .fv .tk2i{width:16px;height:16px;fill:none;stroke:currentColor}.ani .aw .fv.on{background:var(--ac)!important}.ani .fv.on .tk2i{fill:currentColor}.ani .fv:active{transform:scale(.88)}.ani .fv.pop{animation:anipop .42s cubic-bezier(.3,1.6,.5,1)}@keyframes anipop{0%{transform:scale(.7)}60%{transform:scale(1.3)}100%{transform:scale(1)}}'
 +'.ani .gt{margin:-2px 0 12px}.ani .gt .tab{height:30px;font-size:12px}.ani .tab .n,.ani .sgb .n{min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:rgba(255,255,255,.14);font-size:11px;display:inline-grid;place-items:center}.ani .sgb .n{background:var(--ac);color:#0a0a0b}.ani .sgb .n[hidden]{display:none}'
 +'.ani .hs{margin-top:12px}.ani .hs:empty{display:none}.ani .hs .hh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.ani .hs .hh b{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--mu)}.ani .hs .hx{border:0;background:none;color:var(--dm);font:inherit;font-size:12px;cursor:pointer;padding:4px 6px;margin:0}.ani .hs .ec{max-width:100%;cursor:pointer;font-family:inherit}.ani .hs .ec span{display:block;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
 +'@media(max-width:380px){.ani .pv{width:82px}}';
 document.head.appendChild(s)}
function aniHtml(){return `<div class="tk2 ani"><div class="card form"><div class="fld">${tk2I('scan')}<input id="e" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cari judul anime, contoh: naruto" aria-label="Judul anime"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('tv')}<span>Cari anime</span></button>
<div class="sg" aria-label="Coba cari">${['Naruto','One Piece','Bleach','Jujutsu Kaisen'].map(x=>`<button type="button" class="sgb" data-q="${x}">${tk2I('spark')}${x}</button>`).join('')}<button type="button" class="sgb" data-rnd>${tk2I('spark')}Acak</button><button type="button" class="sgb" data-fvv>${tk2I('heart')}Favorit <span class="n" data-fvn hidden>0</span></button></div>
<div class="chips"><span class="chip">${tk2I('img')}Poster</span><span class="chip">${tk2I('star')}Rating</span><span class="chip">${tk2I('tag')}Genre</span><span class="chip">${tk2I('tv')}Otakudesu</span></div>
<p class="nt">${tk2I('info')}<span>Hasil diambil apa adanya dari Otakudesu. Ketuk kartu untuk menonton langsung di sini (pilih episode, ganti server, lanjut ke episode berikutnya).</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function aniStat(t){const x=String(t||'').toLowerCase();return/ongoing|tayang|berjalan/.test(x)?['on','Tayang']:/complete|tamat|selesai|finish/.test(x)?['ok','Tamat']:/drop/.test(x)?['dr','Drop']:['',String(t||'')]}
/* Pengembangan tool anime: favorit (hati di kartu) dan riwayat episode disimpan di perangkat lewat localStorage, tanpa server. */
Object.assign(TK2P,{heart:'<path d="M12 20.5s-8-4.7-8-10.6A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z"/>'});
const ANI_FK='mt_ani_fav',ANI_HK='mt_ani_hist',ANI_POP=['Naruto','One Piece','Bleach','Jujutsu Kaisen','Attack on Titan','Demon Slayer','Fullmetal Alchemist','Death Note','Hunter x Hunter','One Punch Man','Spy x Family','Chainsaw Man','Tokyo Ghoul','Sword Art Online','Dragon Ball','Haikyuu','Black Clover','Boruto','Mob Psycho','Vinland Saga','Frieren','Oshi no Ko','Kaguya-sama','Re Zero','Konosuba','Gintama','Blue Lock','Dr Stone','Fairy Tail','Detective Conan'];
function aniLs(k){try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}}
function aniLsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function aniFavs(){return aniLs(ANI_FK).filter(a=>a&&a.judul&&/^https:/.test(a.link||''))}
function aniFavTog(a){const L=aniFavs(),i=L.findIndex(x=>x.link===a.link);
 if(i>=0)L.splice(i,1);else L.unshift({judul:String(a.judul).slice(0,200),link:a.link,poster:/^https:/.test(a.poster||'')?a.poster:'',status:String(a.status||'').slice(0,30),rating:+a.rating||0,episode:String(a.episode||'').slice(0,40),hari:String(a.hari||'').slice(0,20),genre:(Array.isArray(a.genre)?a.genre:[]).slice(0,5).map(g=>String(g).slice(0,30))});
 aniLsSet(ANI_FK,L.slice(0,120));return i<0}
function aniFvBtn(a,on){const j=JSON.stringify({judul:a.judul,link:a.link,poster:a.poster||'',status:a.status||'',rating:a.rating||0,episode:a.episode||'',hari:a.hari||'',genre:a.genre||[]});
 return`<button type="button" class="fv${on?' on':''}" data-fv="${esc(j)}" aria-pressed="${on?'true':'false'}" aria-label="${on?'Hapus dari favorit':'Simpan ke favorit'}">${tk2I('heart')}</button>`}
function aniFavHtml(back){const L=aniFavs();
 const bk=back?`<button type="button" class="tab" data-fvback>${tk2I('epPrv','sm')}Kembali</button>`:'';
 if(!L.length)return`<section class="sec" data-favview><div class="bar"><div><b>Favorit</b><small>Tersimpan di perangkat ini</small></div><div class="tabs">${bk}</div></div><div class="card empty">${tk2I('heart')}<span>Belum ada favorit. Ketuk ikon hati di poster anime untuk menyimpannya.</span></div></section>`;
 return`<section class="sec" data-favview><div class="bar"><div><b>${L.length} favorit</b><small>Tersimpan di perangkat ini</small></div><div class="tabs">${bk}<button type="button" class="tab" data-fvclr>${tk2I('x','sm')}Hapus semua</button></div></div><div class="ag">${aniGrid(L)}</div></section>`}
function aniBindFv(r,res,redraw){
 const cnt=()=>{const c=aniFavs().length;r.querySelectorAll('[data-fvn]').forEach(n=>{n.textContent=c;n.hidden=!c})};cnt();
 res.addEventListener('click',ev=>{const t=ev.target.closest?ev.target.closest('.fv,[data-fvclr],[data-fvback]'):null;if(!t)return;
  if(t.classList.contains('fv')){ev.preventDefault();ev.stopPropagation();let a;try{a=JSON.parse(t.dataset.fv)}catch(e){return}
   const on=aniFavTog(a);t.classList.toggle('on',on);t.setAttribute('aria-pressed',on?'true':'false');t.setAttribute('aria-label',on?'Hapus dari favorit':'Simpan ke favorit');
   t.classList.remove('pop');void t.offsetWidth;t.classList.add('pop');cnt();
   if(t.closest('[data-favview]'))setTimeout(()=>redraw('fav'),220);return}
  if(t.hasAttribute('data-fvclr')){if(confirm('Hapus semua favorit anime di perangkat ini?')){aniLsSet(ANI_FK,[]);cnt();redraw('fav')}return}
  redraw('back')});
 r.querySelectorAll('[data-fvv]').forEach(b=>{b.onclick=()=>redraw('fav')})}
function ongToday(){return ONG_D[(new Date(Date.now()+252e5).getUTCDay()+6)%7]}
function aniGrid(list){const FS=new Set(aniFavs().map(x=>x.link));return list.map((a,i)=>{const st=aniStat(a.status);return`<div class="aw">${aniFvBtn(a,FS.has(a.link))}<a class="ac" data-aw="1" style="animation-delay:${Math.min(i,12)*30}ms" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer"><div class="pv">${tk2I('tv')}${a.poster&&/^https:/.test(a.poster)?`<img src="${esc(a.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${a.rating?`<span class="rt2">${tk2I('star')}${Number(a.rating).toFixed(1).replace('.',',')}</span>`:''}</div><div class="ab"><h3>${esc(a.judul)}</h3>${st[1]?`<span class="st ${st[0]}"><i></i>${esc(st[1])}</span>`:''}${a.genre&&a.genre.length?`<div class="gn">${a.genre.slice(0,5).map(g=>`<span>${esc(g)}</span>`).join('')}</div>`:''}<span class="go2">${tk2I('play','sm')}Tonton${tk2I('ext','sm')}</span></div></a></div>`}).join('')}
function aniResult(d,sf,mode,gf){
 const all=Array.isArray(d.hasil)?d.hasil.filter(a=>a&&a.judul&&/^https:/.test(a.link||'')):[];
 if(!all.length)return`<div class="sec err" role="alert">${tk2I('alert')}<div>Anime tidak ditemukan. Coba judul lain.</div></div>`;
 const keys=['on','ok','dr'],cnt={on:0,ok:0,dr:0};all.forEach(a=>{const k=aniStat(a.status)[0];if(cnt[k]!=null)cnt[k]++});
 let list=sf?all.filter(a=>aniStat(a.status)[0]===sf):all;if(gf)list=list.filter(a=>(a.genre||[]).includes(gf));if(mode==='rt')list=list.slice().sort((a,b)=>(b.rating||0)-(a.rating||0));
 const gc={};all.forEach(a=>(a.genre||[]).forEach(g=>{gc[g]=(gc[g]||0)+1}));const gl=Object.keys(gc).filter(g=>gc[g]>=2).sort((a,b)=>gc[b]-gc[a]).slice(0,8),gt=gl.length?`<div class="tabs gt" role="group" aria-label="Filter genre">${gl.map(g=>`<button type="button" class="tab${gf===g?' on':''}" data-ag="${esc(g)}">${esc(g)} <span class="n">${gc[g]}</span></button>`).join('')}</div>`:'';
 const lbl={on:'Tayang',ok:'Tamat',dr:'Drop'},tb=(k,ic,t,n)=>`<button type="button" class="tab${sf===k?' on':''}" data-af="${k}">${ic?tk2I(ic,'sm'):''}${t}${n!=null?` <span class="n">${n}</span>`:''}</button>`;
 return`<section class="sec"><div class="bar"><div><b>${all.length} anime</b><small>untuk “<em>${esc(d.kata||'')}</em>” · Otakudesu</small></div><div class="tabs" role="tablist">${tb('', 'layers','Semua',all.length)}${keys.filter(k=>cnt[k]).map(k=>tb(k,'',lbl[k],cnt[k])).join('')}<button type="button" class="tab${mode==='rt'?' on':''}" data-am="rt">${tk2I('star','sm')}Rating</button></div></div>${gt}${list.length?`<div class="ag">${aniGrid(list)}</div>`:`<div class="card empty">${tk2I('filter')}<span>Tidak ada anime yang cocok dengan filter ini.</span></div>`}</section>`}
function aniCard(res,d){
 let sf='',mode='src',gf='';
 const draw=()=>{res.innerHTML=aniResult(d,sf,mode,gf);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
  res.querySelectorAll('[data-af]').forEach(b=>{b.onclick=()=>{sf=b.dataset.af;draw()}});
  res.querySelectorAll('[data-ag]').forEach(b=>{b.onclick=()=>{gf=gf===b.dataset.ag?'':b.dataset.ag;draw()}});
  res.querySelectorAll('[data-am]').forEach(b=>{b.onclick=()=>{mode=mode==='rt'?'src':'rt';draw()}})};
 draw()}
function aniInit(r){
 aniCss();let lastD=null;
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx');
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Mencari...</span>':tk2I('tv')+'<span>Cari anime</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const v=e.value.trim();m.textContent='';
  if(v.length<2)return bad('Isi judul anime minimal 2 huruf.');
  setGo(true);res.innerHTML='<div class="sec ag">'+'<div class="card skel"><div class="sk" style="width:96px;height:134px;border-radius:14px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:80%"></div><div class="sk" style="height:22px;width:35%"></div><div class="sk" style="height:14px"></div><div class="sk" style="height:36px;margin-top:6px"></div></div></div>'.repeat(4)+'</div>';
  const j=await api('anime-search',v,$(r,'#k').value);setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  lastD=j.data||{};aniCard(res,lastD)};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 r.querySelectorAll('[data-q]').forEach(b=>{b.onclick=()=>{e.value=b.dataset.q;sync();run()}});
 r.querySelectorAll('[data-rnd]').forEach(b=>{b.onclick=()=>{const L=ANI_POP.filter(x=>x.toLowerCase()!==e.value.trim().toLowerCase());e.value=L[Math.floor(Math.random()*L.length)];sync();run()}});
 aniBindFv(r,res,md=>{if(md==='fav'){res.innerHTML=aniFavHtml(!!lastD);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()})}else if(lastD)aniCard(res,lastD);else res.innerHTML=''});
 go.onclick=run;sync()}
/* Anime Ongoing + Completed: daftar anime per halaman. Tampilan memakai kelas yang sama dengan Search Anime (aniCss). Input API = nomor halaman. */
const ONG_D=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu','Random'];
const ONG_T={'anime-ongoing':{done:false,ph:'Filter judul di daftar tayang',lead:'Daftar rilisan anime yang sedang tayang, diambil apa adanya dari Otakudesu. Ketuk kartu untuk menonton langsung di sini (pilih episode, ganti server, lanjut ke episode berikutnya).',chips:[['img','Poster'],['play','Episode terbaru'],['clock','Hari rilis'],['tv','Otakudesu']],cnt:'anime tayang',empty:'Belum ada anime tayang yang bisa ditampilkan.'},
 'anime-completed':{done:true,ph:'Filter judul di daftar tamat',lead:'Daftar anime yang sudah tamat, diambil apa adanya dari Otakudesu. Ketuk kartu untuk menonton langsung di sini (pilih episode, ganti server, lanjut ke episode berikutnya).',chips:[['img','Poster'],['layers','Jumlah episode'],['star','Rating'],['tv','Otakudesu']],cnt:'anime tamat',empty:'Belum ada anime tamat yang bisa ditampilkan.'}};
function ongHtml(id){const c=ONG_T[id];return `<div class="tk2 ani"><div class="card form"><div class="fld">${tk2I('scan')}<input id="e" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${c.ph}" aria-label="Filter judul anime"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('tv')}<span>Muat ulang</span></button>
<div class="sg"><button type="button" class="sgb" data-fvv>${tk2I('heart')}Favorit <span class="n" data-fvn hidden>0</span></button></div>
<div class="chips">${c.chips.map(x=>`<span class="chip">${tk2I(x[0])}${x[1]}</span>`).join('')}</div>
<p class="nt">${tk2I('info')}<span>${c.lead}</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function ongEps(v){const x=String(v||'').trim(),n=x.match(/^(\d+)(?:\s*episode)?$/i);return n?n[1]+' eps':x.replace(/^Episode\s*/i,'Eps ')}
function ongGrid(list,done){const FS=new Set(aniFavs().map(x=>x.link));return list.map((a,i)=>{const bd=done&&a.rating?`${tk2I('star')}${Number(a.rating).toFixed(1).replace('.',',')}`:a.episode?`${tk2I('play','sm')}${esc(ongEps(a.episode))}`:'';
 const pill=done?`<span class="st ok"><i></i>Tamat${a.episode?' · '+esc(ongEps(a.episode)):''}</span>`:a.hari?`<span class="st on"><i></i>${a.hari==='Random'?'Jadwal acak':'Tiap '+esc(a.hari)}</span>`:'';
 return`<div class="aw">${aniFvBtn(Object.assign({status:done?'Completed':'Ongoing'},a),FS.has(a.link))}<a class="ac" data-aw="1" style="animation-delay:${Math.min(i,12)*30}ms" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer"><div class="pv">${tk2I('tv')}${a.poster&&/^https:/.test(a.poster)?`<img src="${esc(a.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${bd?`<span class="rt2">${bd}</span>`:''}</div><div class="ab"><h3>${esc(a.judul)}</h3>${pill}<span class="go2">${tk2I('play','sm')}Tonton${tk2I('ext','sm')}</span></div></a></div>`}).join('')}
function ongResult(st){
 const c=ONG_T[st.id],all=st.list;
 if(!all.length)return`<div class="sec err" role="alert">${tk2I('alert')}<div>${c.empty}</div></div>`;
 const q=st.q.trim().toLowerCase(),base=q?all.filter(a=>a.judul.toLowerCase().includes(q)):all,cnt={};
 if(!c.done)base.forEach(a=>{cnt[a.hari]=(cnt[a.hari]||0)+1});
 const days=ONG_D.filter(d=>cnt[d]),day=days.includes(st.day)?st.day:'',srt=c.done&&st.mode==='rt',f=day?base.filter(a=>a.hari===day):base,list=srt?f.slice().sort((a,b)=>(b.rating||0)-(a.rating||0)):f;
 const tb=(k,t,n)=>`<button type="button" class="tab${day===k?' on':''}" data-od="${k}">${t} <span class="n">${n}</span></button>`;
 const tabs=c.done?`<button type="button" class="tab${srt?' on':''}" data-om="rt">${tk2I('star','sm')}Rating</button>`:`${tb('','Semua',base.length)}${days.map(d=>tb(d,d+(d===ongToday()?' · hari ini':''),cnt[d])).join('')}`;
 return`<section class="sec"><div class="bar"><div><b>${base.length} ${c.cnt}</b><small>${q?'untuk “<em>'+esc(st.q.trim())+'</em>” · ':''}Otakudesu · ${st.page} halaman dimuat</small></div><div class="tabs" role="tablist">${tabs}</div></div>${list.length?`<div class="ag">${ongGrid(list,c.done)}</div>`:`<div class="card empty">${tk2I('filter')}<span>Tidak ada anime yang cocok.</span></div>`}${st.next?`<div style="margin-top:14px"><button type="button" class="gob" id="more">${tk2I('down')}<span>Muat lebih banyak</span></button></div>`:''}</section>`}
function ongInit(r,id){
 aniCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),st={id,list:[],day:'',mode:'src',q:'',page:0,next:false,fav:false};
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Memuat...</span>':tk2I('tv')+'<span>Muat ulang</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const draw=()=>{res.innerHTML=st.fav?aniFavHtml(true):ongResult(st);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
  res.querySelectorAll('[data-od]').forEach(b=>{b.onclick=()=>{st.day=b.dataset.od;draw()}});
  res.querySelectorAll('[data-om]').forEach(b=>{b.onclick=()=>{st.mode=st.mode==='rt'?'src':'rt';draw()}});
  const mb=res.querySelector('#more');if(mb)mb.onclick=()=>{mb.disabled=true;mb.innerHTML=tk2I('loader','spin')+'<span>Memuat...</span>';load(st.page+1,true)}};
 const load=async(p,add)=>{
  m.textContent='';
  if(!add){setGo(true);res.innerHTML='<div class="sec ag">'+'<div class="card skel"><div class="sk" style="width:96px;height:134px;border-radius:14px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:80%"></div><div class="sk" style="height:22px;width:35%"></div><div class="sk" style="height:14px"></div><div class="sk" style="height:36px;margin-top:6px"></div></div></div>'.repeat(4)+'</div>'}
  const j=await api(id,String(p),$(r,'#k').value);if(!add)setGo(false);
  if(!j.ok){if(j.code===401)$(r,'#ac').style.display='block';if(add){m.textContent=j.error||'Gagal memuat halaman berikutnya.';draw()}else bad(j.error||'Gagal.');return}
  const d=j.data||{},h=Array.isArray(d.hasil)?d.hasil.filter(a=>a&&a.judul&&/^https:/.test(a.link||'')):[];
  if(add){const seen=new Set(st.list.map(a=>a.link));h.forEach(a=>{if(!seen.has(a.link))st.list.push(a)})}else{st.list=h;const td=ongToday();st.day=h.some(a=>a.hari===td)?td:''}
  st.page=p;st.next=d.adaLagi===true;draw()};
 e.oninput=()=>{sync();st.fav=false;st.q=e.value;if(st.list.length)draw()};e.onkeydown=ev=>{if(ev.key==='Enter')e.blur()};
 clr.onclick=()=>{e.value='';st.q='';sync();e.focus();if(st.list.length)draw()};
 aniBindFv(r,res,md=>{st.fav=md==='fav';draw()});
 go.onclick=()=>load(1,false);sync();load(1,false)}
/* Anime Episode: ambil server streaming, mirror, dan unduhan satu episode Otakudesu lewat slug atau link episode. Tampilan memakai kelas Search Anime (aniCss) plus gaya .ep. Server diputar di halaman lewat iframe (frame-src di vercel.json mengizinkan https). */
Object.assign(TK2P,{epPrv:'<path d="M15 18l-6-6 6-6"/>',epNxt:'<path d="M9 18l6-6-6-6"/>',epFilm:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 4v5M16 4v5"/><path d="M10.5 13.2l4 2.4-4 2.4z"/>',epSrv:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>'});
function epCss(){aniCss();if(document.getElementById('epcss'))return;const s=document.createElement('style');s.id='epcss';
 s.textContent='.ep .eh{display:flex;align-items:center;gap:12px;margin-bottom:12px}.ep .ehi{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:#fff;background:var(--ac);box-shadow:none;flex:none}.ep .eh h3{margin:0;font-size:16px;line-height:1.35;color:var(--tx);word-break:break-word}.ep .eh small{display:block;margin-top:3px;color:var(--mu);font-size:12.5px}'
 +'.ep .ea{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.ep .ea a{flex:1 1 150px;text-decoration:none;margin:0}.ep .go3{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;border-radius:11px;border:1px solid var(--ln);background:var(--bg);color:var(--tx);font-size:12.5px;font-weight:600}'
 +'.ep .en{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}.ep .en .tab{text-decoration:none}.ep .en .tab[disabled]{opacity:.4;cursor:default}'
 +'.ep .h4{display:flex;align-items:center;gap:7px;margin:16px 2px 10px;font-size:13.5px;font-weight:700;color:var(--tx)}.ep .h4 .tk2i{width:15px;height:15px;color:var(--ac2)}.ep .h4 .n{font-size:11.5px;color:var(--mu);font-weight:600}'
 +'.ep .eg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(min-width:640px){.ep .eg{grid-template-columns:repeat(3,minmax(0,1fr))}}'
 +'.ep .em{display:flex;align-items:center;gap:8px;min-width:0;padding:11px 12px;border-radius:14px;border:1px solid var(--ln);background:linear-gradient(180deg,var(--s2),var(--s1));color:var(--tx);text-decoration:none;font-size:13px;font-weight:600;transition:.15s;animation:tk2up .35s ease both}.ep .em:hover{transform:translateY(-2px);border-color:var(--ln2)}.ep .em span{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ep .em small{display:block;color:var(--mu);font-weight:500;font-size:11px}.ep .em .tk2i{width:14px;height:14px;color:var(--ac2);flex:none}'
 +'.ep .eb{padding:12px;margin-bottom:10px}.ep .eb b{display:block;font-size:13.5px;color:var(--tx);margin-bottom:9px}.ep .el{display:flex;flex-wrap:wrap;gap:6px}.ep .ec{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:99px;border:1px solid var(--ln);background:var(--bg);color:var(--mu);text-decoration:none;font-size:12.5px;font-weight:600;transition:.15s}.ep .ec:hover{color:var(--tx);border-color:var(--ln2)}.ep .ec .tk2i{width:13px;height:13px;color:var(--ac2)}';
 document.head.appendChild(s)}
function epHtml(id){const B=id==='anime-batch';return `<div class="tk2 ani ep"><div class="card form"><div class="fld">${tk2I('link')}<input id="e" type="text" inputmode="url" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${B?'Slug atau link batch, contoh: boruto-batch-sub-indo':'Slug atau link episode, contoh: boruto-episode-1-sub-indo'}" aria-label="${B?'Slug atau link batch':'Slug atau link episode'}"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button><button type="button" class="ib" id="tkp" aria-label="Tempel">${tk2I('paste','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('epFilm')}<span>${B?'Ambil batch':'Ambil episode'}</span></button>
<div class="chips">${B?`<span class="chip">${tk2I('layers')}Satu paket</span><span class="chip">${tk2I('down')}Unduhan</span><span class="chip">${tk2I('tv')}Otakudesu</span>`:`<span class="chip">${tk2I('play')}Streaming</span><span class="chip">${tk2I('epSrv')}Mirror server</span><span class="chip">${tk2I('down')}Unduhan</span><span class="chip">${tk2I('tv')}Otakudesu</span>`}</div>
<div class="hs" id="hs"></div><p class="nt">${tk2I('info')}<span>${B?'Slug ada di bagian akhir link batch Otakudesu, misalnya otakudesu.blog/batch/<b>boruto-batch-sub-indo</b>. Link unduhan dibuka di situs sumber.':'Slug ada di bagian akhir link episode Otakudesu, misalnya otakudesu.blog/episode/<b>boruto-episode-1-sub-indo</b>. Video diputar langsung di halaman ini; unduhan dibuka di situs sumber.'}</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function epResult(d){
 const hs=u=>/^https:/.test(u||''),mir=(Array.isArray(d.mirror)?d.mirror:[]).filter(x=>x&&hs(x.url)),dl=(Array.isArray(d.unduh)?d.unduh:[]).map(g=>({grup:g&&g.grup,tautan:(g&&Array.isArray(g.tautan)?g.tautan:[]).filter(l=>l&&hs(l.url))})).filter(g=>g.tautan.length),nv=d.nav||{},nd=dl.reduce((a,g)=>a+g.tautan.length,0);
 const lnk=(u,ic,t,cls)=>`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${tk2I(ic,'sm')}${t}${tk2I('ext','sm')}</a>`;
 const nb=(sl,ic,t,right)=>sl?`<button type="button" class="tab" data-ep="${esc(sl)}">${right?t+tk2I(ic,'sm'):tk2I(ic,'sm')+t}</button>`:`<button type="button" class="tab" disabled>${right?t+tk2I(ic,'sm'):tk2I(ic,'sm')+t}</button>`;
 return`<section class="sec"><div class="eh"><span class="ehi">${tk2I('epFilm')}</span><div><h3>${esc(d.judul||d.slug||'Episode')}</h3><small>Otakudesu · ${mir.length?mir.length+' server · ':''}${nd} link unduhan</small></div></div>`
 +(aniSources(d).length?aniPlayerHtml(d):`<div class="ea">${hs(d.stream)?lnk(d.stream,'play','Tonton sekarang','go2'):''}</div>`)+`<div class="ea">${hs(d.sumber)?lnk(d.sumber,'link','Buka di Otakudesu','go3'):''}</div>`
 +((nv.sebelumnya||nv.berikutnya||hs(nv.semua))?`<div class="en">${nb(nv.sebelumnya,'epPrv','Sebelumnya',false)}${hs(nv.semua)?lnk(nv.semua,'layers','Semua episode','tab'):''}${nb(nv.berikutnya,'epNxt','Berikutnya',true)}</div>`:'')
 +(!aniSources(d).length&&mir.length?`<div class="h4">${tk2I('epSrv')}Server streaming <span class="n">${mir.length}</span></div><div class="eg">${mir.map((m,i)=>`<a class="em" style="animation-delay:${Math.min(i,12)*30}ms" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${tk2I('play','sm')}<span>${esc(m.nama||'Server '+(i+1))}${m.kualitas?`<small>${esc(m.kualitas)}</small>`:''}</span>${tk2I('ext','sm')}</a>`).join('')}</div>`:'')
 +(dl.length?`<div class="h4">${tk2I('down')}Unduhan <span class="n">${nd}</span></div>${dl.map(g=>`<div class="card eb"><b>${esc(g.grup||'Unduhan')}</b><div class="el">${g.tautan.map(l=>`<a class="ec" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${tk2I('down','sm')}${esc(l.nama||'Unduh')}</a>`).join('')}</div></div>`).join('')}`:'')
 +`</section>`}
function epInit(r,id){
 epCss();const B=id==='anime-batch',LB=B?'Ambil batch':'Ambil episode';
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),pst=$(r,'#tkp');

 const hs=$(r,'#hs'),hKey=x=>String(x).trim().replace(/[?#].*$/,'').replace(/\/+$/,'').split('/').pop().toLowerCase();
 const hDraw=()=>{const L=aniLs(ANI_HK).filter(x=>x&&x.id===id&&x.v);
  hs.innerHTML=L.length?`<div class="hh"><b>${tk2I('clock','sm')}Terakhir dibuka</b><button type="button" class="hx" data-hx>Hapus</button></div><div class="el">${L.map((x,i)=>`<button type="button" class="ec" data-hv="${i}"><span>${esc(x.judul||x.k)}</span></button>`).join('')}</div>`:'';
  hs.querySelectorAll('[data-hv]').forEach(b=>{b.onclick=()=>{const x=L[+b.dataset.hv];if(x){e.value=x.v;sync();run()}}});
  const hx=hs.querySelector('[data-hx]');if(hx)hx.onclick=()=>{aniLsSet(ANI_HK,aniLs(ANI_HK).filter(x=>!x||x.id!==id));hDraw()}};
 const hSave=(v,t)=>{const k=hKey(v);if(!k)return;const o=aniLs(ANI_HK).filter(x=>x&&!(x.id===id&&x.k===k));
  aniLsSet(ANI_HK,[{id,k,v:String(v).slice(0,300),judul:String(t||'').slice(0,120),t:Date.now()}].concat(o.filter(x=>x.id===id).slice(0,5),o.filter(x=>x.id!==id)).slice(0,24))};
 const sync=()=>{clr.hidden=!e.value;pst.hidden=!!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Mengambil...</span>':tk2I('epFilm')+'<span>'+LB+'</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const run=async()=>{
  const v=e.value.trim();m.textContent='';
  if(!/^(https:\/\/\S{8,300}|[a-z0-9][a-z0-9_-]{2,160})$/i.test(v))return bad(B?'Isi slug batch (contoh: boruto-batch-sub-indo) atau link batch Otakudesu.':'Isi slug episode (contoh: boruto-episode-1-sub-indo) atau link episode Otakudesu.');
  setGo(true);res.innerHTML='<div class="sec"><div class="card skel"><div class="sk" style="width:44px;height:44px;border-radius:14px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:70%"></div><div class="sk" style="height:36px"></div><div class="sk" style="height:36px"></div></div></div></div>';
  const j=await api(id,v,$(r,'#k').value);setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  aniWatchCss();res.innerHTML=epResult(j.data||{});if(!B)aniPlayerWire(res,j.data||{});hSave(v,(j.data||{}).judul);hDraw();
  res.querySelectorAll('[data-ep]').forEach(b=>{b.onclick=()=>{e.value=b.dataset.ep;sync();run()}})};
 e.oninput=sync;e.onkeydown=ev=>{if(ev.key==='Enter')run()};
 clr.onclick=()=>{e.value='';sync();e.focus()};
 pst.onclick=async()=>{try{const t=await navigator.clipboard.readText();if(t){e.value=t.trim();sync();e.focus()}}catch(x){m.textContent='Izin tempel ditolak. Tempel manual ke kolom di atas.'}};
 go.onclick=run;sync();hDraw()}
/* Nonton langsung: pemutar di dalam halaman (iframe server/mirror atau <video>), dipakai Anime Episode dan layar "Tonton" dari kartu anime.
   Daftar episode dibaca server dari halaman anime Otakudesu (tool tersembunyi anime-detail). Episode yang sudah dibuka ditandai di perangkat ini. */
const ANI_WK='mt_ani_watched',ANI_VID=/\.(mp4|webm)(\?|#|$)/i,ANI_HLS=/\.m3u8(\?|#|$)/i;
const aniSeen=()=>new Set(aniLs(ANI_WK));
const aniSeenAdd=s=>{if(!s)return;const L=aniLs(ANI_WK).filter(x=>x!==s);L.push(s);aniLsSet(ANI_WK,L.slice(-500))};
function aniSources(d){const out=[],seen=new Set(),hs=u=>/^https:/.test(u||'');
 const add=(n,u,q)=>{if(!hs(u)||seen.has(u))return;seen.add(u);out.push({nama:n,url:u,kualitas:q||''})};
 add('Utama',d.stream);(Array.isArray(d.mirror)?d.mirror:[]).forEach((m,i)=>m&&add(m.nama||'Server '+(i+1),m.url,m.kualitas));return out}
function aniPlayerHtml(d){const S=aniSources(d);if(!S.length)return'';
 return`<div class="apl"><div class="apv" data-pv></div><p class="aph">Layar kosong atau tidak bisa diputar? Ganti server di bawah. Iklan dari server pihak ketiga tidak dikendalikan Malik Tools.</p>
<div class="h4">${tk2I('epSrv')}Server <span class="n">${S.length}</span></div><div class="tabs" role="group" aria-label="Pilih server">${S.map((x,i)=>`<button type="button" class="tab${i?'':' on'}" data-ps="${i}">${esc(x.nama)}${x.kualitas?' · '+esc(x.kualitas):''}</button>`).join('')}</div>
<div class="ea" style="margin-top:10px"><button type="button" class="go3" data-pc>${tk2I('info','sm')}Mode kompatibel</button><a class="go3" data-po href="${esc(S[0].url)}" target="_blank" rel="noopener noreferrer">${tk2I('ext','sm')}Buka di tab baru</a></div></div>`}
function aniPlayerWire(root,d){const S=aniSources(d),pv=root.querySelector('[data-pv]');if(!S.length||!pv)return;
 let idx=0,compat=false;
 const mk=()=>{const u=S[idx].url;pv.textContent='';let el;
  if(ANI_VID.test(u)||(ANI_HLS.test(u)&&document.createElement('video').canPlayType('application/vnd.apple.mpegurl'))){el=document.createElement('video');el.controls=true;el.playsInline=true;el.autoplay=true;el.src=u;el.setAttribute('referrerpolicy','no-referrer')}
  else{el=document.createElement('iframe');el.allowFullscreen=true;el.setAttribute('allow','autoplay; fullscreen; picture-in-picture; encrypted-media');el.referrerPolicy='no-referrer';el.title='Pemutar anime';
   if(!compat)el.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms');el.src=u}
  pv.appendChild(el);const po=root.querySelector('[data-po]');if(po)po.href=u;const pc=root.querySelector('[data-pc]');if(pc){pc.classList.toggle('on',compat);pc.hidden=el.tagName==='VIDEO'}};
 root.querySelectorAll('[data-ps]').forEach(b=>{b.onclick=()=>{idx=+b.dataset.ps;root.querySelectorAll('[data-ps]').forEach(x=>x.classList.toggle('on',x===b));mk()}});
 const pc=root.querySelector('[data-pc]');if(pc)pc.onclick=()=>{compat=!compat;mk()};
 mk();aniSeenAdd(d.slug)}
function aniWatchCss(){if(document.getElementById('awcss'))return;const s=document.createElement('style');s.id='awcss';
 s.textContent='.apl{margin-bottom:14px}.apv{position:relative;aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;border:1px solid var(--ln)}.apv iframe,.apv video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}'
 +'.apl .aph{margin:8px 2px 0;font-size:12px;color:var(--dm);line-height:1.5}.apl .tab.on,.apl .go3.on{background:rgba(251,191,36,.18);border-color:var(--ac);color:#fde68a}.apl button.go3{cursor:pointer;font-family:inherit;padding:0 14px;margin:0}'
 +'.aov{position:fixed;inset:0;z-index:9000;background:var(--bg,#0b0c0f);overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.aov .aoc{max-width:920px;margin:0 auto;padding:14px 16px 60px}'
 +'.aov .aoh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 16px;background:var(--bg,#0b0c0f);border-bottom:1px solid var(--ln)}.aov .aoh b{min-width:0;flex:1;font-size:14.5px;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.aov .aoh .tab{flex:none}'
 +'.aov .adt0{display:flex;gap:12px;margin-bottom:14px}.aov .aop{position:relative;width:84px;flex:none;align-self:flex-start;aspect-ratio:3/4.2;border-radius:14px;overflow:hidden;background:var(--s3);border:1px solid var(--ln);display:grid;place-items:center;color:var(--dm)}.aov .aop img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.aov .adt0 p{margin:6px 0 0;font-size:12.5px;line-height:1.55;color:var(--mu);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.aov .adt0 h2{margin:0;font-size:16px;line-height:1.35;color:var(--tx)}'
 +'.aov .aeg{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;margin:8px 0 16px}.aov .aeb{height:40px;margin:0;padding:0;border-radius:11px;border:1px solid var(--ln);background:var(--bg);color:var(--tx);font:inherit;font-size:13px;font-weight:600;cursor:pointer;position:relative;transition:.15s}.aov .aeb:hover{border-color:var(--ln2)}.aov .aeb.seen{color:var(--dm)}.aov .aeb.seen::after{content:"";position:absolute;right:5px;top:5px;width:6px;height:6px;border-radius:50%;background:#34d399}.aov .aeb.on{background:var(--ac);border-color:var(--ac);color:#0a0a0b}'
 +'.aov .aot{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}.aov .aot .go2{margin:0;padding:0 14px;border:0;cursor:pointer;font-family:inherit}';
 document.head.appendChild(s)}
function aniWatchOpen(a,code){
 aniCss();epCss();aniWatchCss();
 const ov=document.createElement('div');ov.className='aov tk2 ani ep';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Tonton '+(a.judul||'anime'));
 ov.innerHTML=`<div class="aoh"><button type="button" class="tab" data-ox>${tk2I('epPrv','sm')}Tutup</button><b>${esc(a.judul||'Anime')}</b></div><div class="aoc"><div class="adt0"><div class="aop">${tk2I('tv')}${a.poster&&/^https:/.test(a.poster)?`<img src="${esc(a.poster)}" alt="" referrerpolicy="no-referrer">`:''}</div><div style="min-width:0;flex:1"><h2>${esc(a.judul||'Anime')}</h2><p data-sin></p></div></div><div data-body><div class="card skel"><div style="flex:1;display:grid;gap:10px"><div class="sk" style="height:16px;width:60%"></div><div class="sk" style="height:40px"></div></div></div></div><div data-pane></div></div>`;
 const prevOv=document.body.style.overflow;document.body.style.overflow='hidden';document.body.appendChild(ov);
 ov.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});
 const close=()=>{document.removeEventListener('keydown',onKey);ov.remove();document.body.style.overflow=prevOv;if(opener&&opener.focus)opener.focus()};
 const opener=document.activeElement,onKey=ev=>{if(ev.key==='Escape')close()};document.addEventListener('keydown',onKey);
 ov.querySelector('[data-ox]').onclick=close;ov.querySelector('[data-ox]').focus();
 const body=ov.querySelector('[data-body]'),pane=ov.querySelector('[data-pane]');let det=null,cur='',tk=0;
 const fail=(t)=>{body.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div><div class="aot" style="margin-top:12px"><a class="go2" style="text-decoration:none" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${tk2I('ext','sm')}Buka di Otakudesu</a><button type="button" class="go3" data-retry style="padding:0 14px;cursor:pointer;font-family:inherit">Coba lagi</button></div>`;const rt=body.querySelector('[data-retry]');if(rt)rt.onclick=load};
 const mark=()=>{const S=aniSeen();body.querySelectorAll('[data-es]').forEach(b=>{b.classList.toggle('seen',S.has(b.dataset.es));b.classList.toggle('on',b.dataset.es===cur)})};
 const play=async slug=>{
  const my=++tk;cur=slug;mark();pane.innerHTML='<div class="card skel" style="margin-top:6px"><div style="flex:1;display:grid;gap:10px"><div class="sk" style="aspect-ratio:16/9;border-radius:14px"></div><div class="sk" style="height:34px"></div></div></div>';pane.scrollIntoView({behavior:'smooth',block:'start'});
  const j=await api('anime-episode',slug,code);if(my!==tk)return;
  if(!j.ok){let ou='';try{const o=new URL(det&&det.sumber||a.link);if(/^https:$/.test(o.protocol)&&/^(?:www\.)?otakudesu\.[a-z]{2,10}$/i.test(o.hostname))ou=o.origin+'/episode/'+encodeURIComponent(slug)+'/'}catch(e){}
   pane.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(j.error||'Episode belum bisa diambil.')}</div></div><div class="aot" style="margin-top:12px">${ou?`<a class="go2" style="text-decoration:none" href="${esc(ou)}" target="_blank" rel="noopener noreferrer">${tk2I('ext','sm')}Buka episode di Otakudesu</a>`:''}<button type="button" class="go3" data-rt style="padding:0 14px;cursor:pointer;font-family:inherit">Coba lagi</button></div>`;
   const rb=pane.querySelector('[data-rt]');if(rb)rb.onclick=()=>play(slug);return}
  const d=j.data||{};pane.innerHTML=epResult(d);aniPlayerWire(pane,d);mark();
  pane.querySelectorAll('[data-ep]').forEach(b=>{b.onclick=()=>play(b.dataset.ep)})};
 const load=async()=>{
  body.innerHTML='<div class="card skel"><div style="flex:1;display:grid;gap:10px"><div class="sk" style="height:16px;width:60%"></div><div class="sk" style="height:40px"></div></div></div>';
  const j=await api('anime-detail',a.link,code);
  if(!j.ok){fail(j.code===401?'Kode akses diperlukan. Isi dulu di kolom kode akses halaman tool, lalu coba lagi.':(j.error||'Daftar episode belum bisa diambil.'));return}
  det=j.data||{};const eps=(det.episode||[]).slice().sort((x,y)=>(x.no||0)-(y.no||0)||0);
  const sin=ov.querySelector('[data-sin]');if(sin)sin.textContent=det.sinopsis||'';
  const S=aniSeen(),last=[...eps].reverse().find(x=>S.has(x.slug)),first=eps[0],newest=eps[eps.length-1];
  const nxt=last?(eps[eps.indexOf(last)+1]||last):null;
  body.innerHTML=`<div class="aot">${nxt?`<button type="button" class="go2" data-es="${esc(nxt.slug)}">${tk2I('play','sm')}${nxt===last?'Tonton lagi':'Lanjut'}: ${esc(nxt.no?'Eps '+nxt.no:nxt.judul)}</button>`:`<button type="button" class="go2" data-es="${esc(first.slug)}">${tk2I('play','sm')}Mulai: ${esc(first.no?'Eps '+first.no:first.judul)}</button>`}${newest&&newest!==first?`<button type="button" class="go3" data-es="${esc(newest.slug)}" style="padding:0 14px;cursor:pointer;font-family:inherit">${tk2I('clock','sm')}Terbaru: ${esc(newest.no?'Eps '+newest.no:newest.judul)}</button>`:''}${det.batch?`<button type="button" class="go3" data-bt="${esc(det.batch)}" style="padding:0 14px;cursor:pointer;font-family:inherit">${tk2I('down','sm')}Batch</button>`:''}</div>
<div class="h4">${tk2I('layers')}Episode <span class="n">${eps.length}</span></div><div class="aeg">${eps.map((x,i)=>`<button type="button" class="aeb" data-es="${esc(x.slug)}" title="${esc(x.judul)}">${esc(x.no?String(x.no):String(i+1))}</button>`).join('')}</div>`;
  body.querySelectorAll('[data-es]').forEach(b=>{b.onclick=()=>play(b.dataset.es)});
  const bt=body.querySelector('[data-bt]');if(bt)bt.onclick=async()=>{bt.disabled=true;const j2=await api('anime-batch',bt.dataset.bt,code);bt.disabled=false;pane.innerHTML=j2.ok?epResult(j2.data||{}):`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(j2.error||'Batch belum bisa diambil.')}</div></div>`;pane.scrollIntoView({behavior:'smooth',block:'start'})};
  mark();
  if(a.autoplay&&newest)play(newest.slug)};
 load()}
// Ketuk kartu anime (Search, Ongoing, Completed, Favorit) membuka layar Tonton. Klik dengan Ctrl/Cmd/Shift atau klik tengah tetap membuka situs sumber.
if(!window.__aniWatchBound){window.__aniWatchBound=1;document.addEventListener('click',ev=>{
 if(ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
 const a=ev.target.closest&&ev.target.closest('a[data-aw]');if(!a||!/^https:/.test(a.href))return;
 ev.preventDefault();const h3=a.querySelector('h3'),im=a.querySelector('.pv img'),root=a.closest('.tk2'),k=root&&root.querySelector('#k');
 aniWatchOpen({link:a.href,judul:h3?h3.textContent:'',poster:im?im.src:''},k?k.value:'')})}
/* MangaPlus (api-cloud /komik/mangaplus, type=home): update 24 jam, terbaru, dan ranking. Kartu memakai kelas Search Anime (aniCss). Baca/Buka membuka mangaplus.shueisha.co.jp di tab baru. */
function mpCss(){aniCss();if(document.getElementById('mpcss'))return;const s=document.createElement('style');s.id='mpcss';
 s.textContent='.mp .mpl{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mp .mpl label{font-size:12.5px;color:var(--mu);font-weight:600;flex:none}.mp .mpl select{flex:1;min-width:0;height:42px;padding:0 12px;border-radius:12px;border:1px solid var(--ln);background:var(--bg);color:var(--tx);font:inherit;font-size:14px}.mp .rk{position:absolute;left:6px;top:6px;z-index:1;background:rgba(0,0,0,.7);color:#fff;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:99px}.mp .bb{color:var(--mu);font-size:12.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}.mp .au{color:var(--dm);font-size:11.5px}';
 document.head.appendChild(s)}
function mpHtml(){return `<div class="tk2 ani mp"><div class="card form"><div class="mpl"><label for="lg">Bahasa</label><select id="lg" aria-label="Bahasa"><option value="ind">Indonesia</option><option value="eng">English</option><option value="esp">Español</option><option value="fra">Français</option><option value="por">Português</option><option value="rus">Русский</option><option value="tha">ไทย</option><option value="vie">Tiếng Việt</option><option value="deu">Deutsch</option></select></div>
<div class="fld">${tk2I('scan')}<input id="e" type="text" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Filter judul di daftar" aria-label="Filter judul"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I('epFilm')}<span>Muat ulang</span></button>
<div class="chips"><span class="chip">${tk2I('clock')}Update 24 jam</span><span class="chip">${tk2I('star')}Ranking</span><span class="chip">${tk2I('img')}Cover</span></div>
<p class="nt">${tk2I('info')}<span>Daftar beranda MangaPlus apa adanya dari provider, kadang bercampur beberapa bahasa. Tombol Baca membuka situs resmi MangaPlus.</span></p></div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function mpGrid(list,rank){return list.map((a,i)=>`<a class="ac" style="animation-delay:${Math.min(i,12)*30}ms" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer"><div class="pv">${tk2I('tv')}${a.poster&&/^https:/.test(a.poster)?`<img src="${esc(a.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}${rank?`<span class="rk">#${i+1}</span>`:''}</div><div class="ab"><h3>${esc(a.judul)}</h3>${!rank&&(a.nomor||a.nama)?`<span class="bb">${esc([a.nomor,a.nama].filter(Boolean).join(' · '))}</span>`:''}${a.penulis?`<span class="au">${esc(a.penulis)}</span>`:''}<span class="go2">${tk2I(rank?'link':'play','sm')}${rank?'Buka':'Baca'}${tk2I('ext','sm')}</span></div></a>`).join('')}
function mpResult(st){
 const d=st.data,tabs=[['update','Update 24 jam',d.update],['terbaru','Terbaru',d.terbaru],['ranking','Ranking',d.ranking]].filter(t=>t[2].length),tab=tabs.some(t=>t[0]===st.tab)?st.tab:(tabs[0]||[''])[0];
 if(!tabs.length)return`<div class="sec err" role="alert">${tk2I('alert')}<div>Tidak ada data yang bisa ditampilkan.</div></div>`;
 const q=st.q.trim().toLowerCase(),src=(tabs.find(t=>t[0]===tab)||[])[2]||[],list=q?src.filter(a=>a.judul.toLowerCase().includes(q)):src;
 return`<section class="sec"><div class="bar"><div><b>${list.length} judul</b><small>${q?'untuk “<em>'+esc(st.q.trim())+'</em>” · ':''}MangaPlus</small></div><div class="tabs" role="tablist">${tabs.map(t=>`<button type="button" class="tab${t[0]===tab?' on':''}" data-mt="${t[0]}">${t[1]} <span class="n">${t[2].length}</span></button>`).join('')}</div></div>${list.length?`<div class="ag">${mpGrid(list,tab==='ranking')}</div>`:`<div class="card empty">${tk2I('filter')}<span>Tidak ada judul yang cocok.</span></div>`}</section>`}
function mpInit(r){
 mpCss();
 const e=$(r,'#e'),go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),clr=$(r,'#tkx'),lg=$(r,'#lg'),st={data:null,tab:'update',q:''};
 const sync=()=>{clr.hidden=!e.value},setGo=b=>{go.disabled=b;go.innerHTML=b?tk2I('loader','spin')+'<span>Memuat...</span>':tk2I('epFilm')+'<span>Muat ulang</span>'};
 const bad=t=>{res.innerHTML=`<div class="sec err" role="alert">${tk2I('alert')}<div>${esc(t)}</div></div>`};
 const draw=()=>{res.innerHTML=mpResult(st);res.querySelectorAll('img').forEach(i=>{i.onerror=()=>i.remove()});res.querySelectorAll('[data-mt]').forEach(b=>{b.onclick=()=>{st.tab=b.dataset.mt;draw()}})};
 const run=async()=>{
  m.textContent='';setGo(true);res.innerHTML='<div class="sec ag">'+'<div class="card skel"><div class="sk" style="width:96px;height:134px;border-radius:14px"></div><div style="flex:1;display:grid;gap:10px;align-content:start"><div class="sk" style="height:16px;width:80%"></div><div class="sk" style="height:14px;width:55%"></div><div class="sk" style="height:36px;margin-top:6px"></div></div></div>'.repeat(4)+'</div>';
  const j=await api('mangaplus','',$(r,'#k').value,'',{lang:lg.value});setGo(false);
  if(!j.ok){bad(j.error||'Gagal.');if(j.code===401)$(r,'#ac').style.display='block';return}
  st.data=j.data||{update:[],terbaru:[],ranking:[]};st.tab='update';draw()};
 e.oninput=()=>{sync();st.q=e.value;if(st.data)draw()};e.onkeydown=ev=>{if(ev.key==='Enter')e.blur()};
 clr.onclick=()=>{e.value='';st.q='';sync();e.focus();if(st.data)draw()};
 lg.onchange=run;go.onclick=run;sync();run()}
// Tampilan downloader (gaya TikTok V2) untuk tool berbasis link: kolom link + tempel/hapus, tombol gradien, chip fitur. ID elemen sama dengan emailInit (#e #k #ac #go #m #res).
function dlShell(o){const ch=(o.chips||[]).map(c=>`<span class="chip">${tk2I(c[0])}${c[1]}</span>`).join('');
 return `<div class="tk2"><div class="card form"><div class="fld">${tk2I(o.ic||'link')}<input id="e" type="${o.text?'text':'url'}" inputmode="${o.text?'text':'url'}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${o.val||''}" placeholder="${o.ph||'https://...'}" aria-label="${o.label||'Link'}"><button type="button" class="ib" id="tkx" aria-label="Hapus" hidden>${tk2I('x','sm')}</button><button type="button" class="ib" id="tkp" aria-label="Tempel">${tk2I('paste','sm')}</button></div>
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<button type="button" class="gob" id="go">${tk2I(o.gi||'down')}<span>${o.btn||'Ambil'}</span></button>${ch?`<div class="chips">${ch}</div>`:''}</div>
<p class="msg" id="m" role="status"></p><div id="res"></div></div>`}
function dlWire(r){tk2gCss();const e=$(r,'#e'),clr=$(r,'#tkx'),pst=$(r,'#tkp'),go=$(r,'#go');if(!e||!clr||!pst)return;
 const sync=()=>{clr.hidden=!e.value};e.addEventListener('input',sync);sync();
 clr.onclick=()=>{e.value='';sync();e.focus()};
 pst.onclick=()=>{if(!navigator.clipboard||!navigator.clipboard.readText){e.focus();return}navigator.clipboard.readText().then(t=>{e.value=t.trim();sync();if(/^https?:\/\//i.test(e.value))go.click()}).catch(()=>e.focus())}}
function linkTool(o){return{id:o.id,name:o.name,desc:o.desc,
 html:o.dl?()=>dlShell(o):()=>`<label for="e">${o.label||'Link yang mau dilewati'}</label><input id="e" type="${o.text?'text':'url'}" inputmode="${o.text?'text':'url'}" autocomplete="off" value="${o.val||''}" placeholder="${o.ph||'https://linkvertise.com/...'}">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">${o.btn||'Lewati link'}</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{if(o.dl)dlWire(r);return emailInit(r,o.id,!o.nolink,o.text?(v=>v?'':'Isi dulu.'):(v=>/^https?:\/\//i.test(v)?'':'Isi link yang diawali https://'))}}}
const fmtIn=el=>{el.oninput=()=>{const v=el.value.replace(/\D/g,'').slice(0,13);el.value=v?Number(v).toLocaleString('id-ID'):''}},numVal=el=>Number(el.value.replace(/\D/g,''))||0;
const mkBad=(m,t)=>{m.className='msg bad';m.textContent=t};
const mkImg=(f,cb)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);cb(i)};i.onerror=()=>{URL.revokeObjectURL(u);cb(null)};i.src=u};
const mkLoad=(r,sel,m,cb)=>{$(r,sel).onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/^image\/(jpeg|png|webp|gif)$/.test(f.type))return mkBad(m,'Format harus JPG, PNG, atau WebP.');if(f.size>MAXIN)return mkBad(m,'Ukuran foto maksimal 50 MB.');mkImg(f,i=>{if(!i)return mkBad(m,'Foto tidak bisa dibaca.');m.className='msg';m.textContent='';cb(i)})}};
const mkDl=(cv,name,type,m,msg)=>cv.toBlob(b=>{if(!b)return mkBad(m,'Gagal membuat file.');const n=b.type===type?name:name.replace(/\.\w+$/,'.png'),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);m.className='msg';m.textContent=msg},type,.92);
const mkDrop=(id,t)=>`<label class="drop" for="${id}">${svg(IC.up)}<span><b>${t}</b><span>JPG, PNG, atau WebP.</span></span></label><input id="${id}" type="file" accept="image/*">`;
const mkWrap=(x,t,mw)=>{const o=[];t.split('\n').forEach(p=>{let c='';p.split(/\s+/).forEach(q=>{const n=c?c+' '+q:q;if(c&&x.measureText(n).width>mw){o.push(c);c=q}else c=n});o.push(c)});return o};
const MKGR=[['Hijau malam','#0f766e','#4fd69a'],['Senja','#ff9a4d','#db2777'],['Samudra','#1d4ed8','#06b6d4'],['Ungu neon','#7c3aed','#ec4899'],['Fajar','#ffc83d','#ef4444'],['Gelap','#0a0a0b','#3f3f46']];
/* Pembantu tool ASCII Art (PNG ke ASCII, MP4 ke ASCII): semua diproses di browser. */
const ASC_FONT='ui-monospace,Menlo,Consolas,"Courier New",monospace';
const ASC_RAMPS={std:' .:-=+*#%@',detail:' .,:;i1tfLCG08@',halus:' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',blok:' ░▒▓█',biner:' 10'};
const ASC_MONO={bw:['#fff','#111'],hijau:['#35f27a','#0a7a33'],ambar:['#ffb000','#9a5b00'],cyan:['#4de3ff','#006f88'],pink:['#ff5fc4','#b0207f']};
const ASC_PRE={klasik:{pr:'std',pm:'bw',pi:'0',pk:130,pb:0,ps:0,pv:'0',pd:'0'},terminal:{pr:'std',pm:'hijau',pi:'0',pk:140,pb:0,ps:30,pv:'0',pd:'0'},poster:{pr:'detail',pm:'bw',pi:'1',pk:150,pb:0,ps:60,pv:'0',pd:'0'},retro:{pr:'blok',pm:'warna',pi:'0',pk:120,pb:0,ps:0,pv:'0',pd:'0'},foto:{pr:'halus',pm:'warna',pi:'0',pk:125,pb:0,ps:40,pv:'0',pd:'0'},sketsa:{pr:'std',pm:'bw',pi:'1',pk:200,pb:0,ps:150,pv:'0',pd:'1'}};
const ascOpts=()=>[['std','Standar'],['detail','Detail'],['halus','Sangat halus (70 karakter)'],['blok','Blok'],['biner','Biner (0 dan 1)'],['kustom','Karakter sendiri']].map(a=>`<option value="${a[0]}">${a[1]}</option>`).join('');
const ascChar=()=>`<label for="pr">Karakter</label><select id="pr">${ascOpts()}</select><input id="pu" maxlength="24" placeholder="Urutan dari tipis ke tebal, contoh: .:-=+*#" style="display:none;margin-top:6px">`;
const ascColor=tr=>`<label for="pm">Warna</label><select id="pm"><option value="bw">Hitam putih</option><option value="hijau">Hijau terminal</option><option value="ambar">Ambar retro</option><option value="cyan">Cyan neon</option><option value="pink">Pink neon</option><option value="warna">Warna asli</option></select><label for="pi">Latar</label><select id="pi"><option value="0">Gelap</option><option value="1">Terang</option>${tr?'<option value="t">Transparan</option>':''}</select>`;
const ascTune=dith=>`<label for="pk">Kontras</label><input id="pk" type="range" min="60" max="260" value="130">
<label for="pb">Kecerahan</label><input id="pb" type="range" min="-50" max="50" value="0">
<label for="ps">Ketajaman tepi</label><input id="ps" type="range" min="0" max="200" value="0">
<label for="pv">Balik terang dan gelap</label><select id="pv"><option value="0">Tidak</option><option value="1">Ya</option></select>${dith?'<label for="pd">Dithering (tekstur titik halus)</label><select id="pd"><option value="0">Mati</option><option value="1">Hidup</option></select>':''}`;
const ascPreHtml=()=>`<p class="hint" style="margin:10px 0 4px">Gaya cepat</p><div class="row" id="pre">${[['klasik','Klasik'],['terminal','Terminal'],['poster','Poster'],['retro','Retro blok'],['foto','Foto warna'],['sketsa','Sketsa']].map(a=>`<button type="button" data-p="${a[0]}">${a[1]}</button>`).join('')}</div>`;
/* Baca semua pilihan ASCII dari tampilan jadi satu objek. */
const ascCtl=r=>{const g=s=>{const e=$(r,s);return e?e.value:''},bg=g('#pi'),rn=g('#pr');return{bg,light:bg==='1',tr:bg==='t',mode:g('#pm')||'bw',con:(+g('#pk')||130)/100,bri:(+g('#pb')||0)/100,sharp:(+g('#ps')||0)/100,inv:g('#pv')==='1',dith:g('#pd')==='1',rn,cus:g('#pu')}};
/* Terapkan gaya cepat ke kontrol lalu picu pembaruan. */
const ascApply=(r,name)=>{const p=ASC_PRE[name];if(!p)return;Object.keys(p).forEach(k=>{const e=$(r,'#'+k);if(e)e.value=p[k]});const u=$(r,'#pu');if(u)u.style.display=$(r,'#pr').value==='kustom'?'':'none';r.dispatchEvent(new Event('input',{bubbles:true}))};
const ascRamp=(rn,cus)=>{if(rn==='kustom'){const s=[...(cus||'').replace(/\s/g,'')].filter(c=>c.length===1);return[' '].concat(s.length?s:['.',':','#'])}return[...(ASC_RAMPS[rn]||ASC_RAMPS.std)]};
const ascCv=document.createElement('canvas');
/* Ukuran kanvas hasil: lebar target tw (px), jumlah kolom, rasio tinggi/lebar sumber. Sel karakter mengikuti lebar huruf monospace asli. Dikecilkan otomatis bila terlalu besar untuk kanvas HP (batas sekitar 16 juta piksel). */
const ascGeom=(tw,cols,ar)=>{const x=ascCv.getContext('2d',{willReadFrequently:true});let g;for(let k=0;k<10;k++){const fs=tw/(cols*.6);x.font=`${fs}px ${ASC_FONT}`;const cw=x.measureText('M').width,ch=fs,rows=Math.max(1,Math.round(cols*ar*cw/ch));g={fs,cw,ch,rows,W:Math.max(2,Math.round(cols*cw/2)*2),H:Math.max(2,Math.round(rows*ch/2)*2)};if(g.W*g.H<=16e6&&g.H<=16000)break;tw*=.85}return g};
/* Kecilkan sumber ke cols x rows piksel dan kembalikan datanya. deep=true menurunkan ukuran bertahap (gambar diam) supaya detailnya halus. */
const ascRead=(src,sw,sh,cols,rows,light,deep)=>{let c=src,w=sw,h=sh;const bg=light?'#fff':'#000';
 if(deep)while(w/2>=cols*2&&h/2>=rows*2){const t=document.createElement('canvas');w=Math.floor(w/2);h=Math.floor(h/2);t.width=w;t.height=h;const g=t.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);c=t}
 ascCv.width=cols;ascCv.height=rows;const x=ascCv.getContext('2d',{willReadFrequently:true});x.fillStyle=bg;x.fillRect(0,0,cols,rows);x.imageSmoothingQuality='high';x.drawImage(c,0,0,cols,rows);return x.getImageData(0,0,cols,rows).data};
/* Piksel jadi karakter: kecerahan, ketajaman tepi (unsharp), kecerahan, kontras, balik, dithering Floyd-Steinberg. Latar gelap: terang = padat. Latar terang: gelap = padat. */
const ascMake=(d,cols,rows,ramp,o)=>{const L=ramp.length-1,n=cols*rows,v=new Float32Array(n);
 for(let i=0;i<n;i++){const k=i*4;v[i]=(.299*d[k]+.587*d[k+1]+.114*d[k+2])/255}
 if(o.sharp>0){const u=v.slice();for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;v[i]=u[i]+o.sharp*(4*u[i]-u[x>0?i-1:i]-u[x<cols-1?i+1:i]-u[y>0?i-cols:i]-u[y<rows-1?i+cols:i])/4}}
 for(let i=0;i<n;i++){let a=v[i]+o.bri;a=(a-.5)*o.con+.5;a=a<0?0:a>1?1:a;if(o.light)a=1-a;if(o.inv)a=1-a;v[i]=a}
 if(o.dith&&L>1)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x,q=Math.round(Math.min(1,Math.max(0,v[i]))*L)/L,e=v[i]-q;v[i]=q;if(x<cols-1)v[i+1]+=e*7/16;if(y<rows-1){if(x>0)v[i+cols-1]+=e*3/16;v[i+cols]+=e*5/16;if(x<cols-1)v[i+cols+1]+=e/16}}
 const out=[];for(let y=0;y<rows;y++){let s='';for(let x=0;x<cols;x++){s+=ramp[Math.max(0,Math.min(L,Math.round(v[y*cols+x]*L)))]}out.push(s)}return out};
const ascPaint=(cv,g,lines,d,cols,o)=>{const x=cv.getContext('2d'),mono=(ASC_MONO[o.mode]||ASC_MONO.bw)[o.light?1:0],blok=o.rn==='blok';x.clearRect(0,0,cv.width,cv.height);if(!o.tr){x.fillStyle=o.light?'#fff':'#000';x.fillRect(0,0,cv.width,cv.height)}x.font=`${g.fs}px ${ASC_FONT}`;x.textBaseline='top';
 if(o.mode!=='warna'&&!blok){x.textAlign='left';x.fillStyle=mono;lines.forEach((s,y)=>x.fillText(s,0,y*g.ch));return}
 x.textAlign='center';
 for(let y=0;y<lines.length;y++)for(let i=0;i<cols;i++){const c=lines[y][i];if(c===' ')continue;const k=(y*cols+i)*4;x.fillStyle=o.mode==='warna'?`rgb(${d[k]},${d[k+1]},${d[k+2]})`:mono;if(blok){x.globalAlpha=ASC_RAMPS.blok.indexOf(c)/4;{const x0=Math.round(i*g.cw),y0=Math.round(y*g.ch);x.fillRect(x0,y0,Math.round((i+1)*g.cw)-x0,Math.round((y+1)*g.ch)-y0)}x.globalAlpha=1}else x.fillText(c,(i+.5)*g.cw,y*g.ch)}};
/* Halaman HTML mandiri (berwarna bila mode warna asli) supaya hasil bisa dibuka di browser mana pun. */
const ascHtml=(lines,d,cols,o)=>{const esc=c=>c==='<'?'&lt;':c==='>'?'&gt;':c==='&'?'&amp;':c,bg=o.light?'#fff':'#000',mono=(ASC_MONO[o.mode]||ASC_MONO.bw)[o.light?1:0];let h='';
 for(let y=0;y<lines.length;y++){for(let i=0;i<cols;i++){const c=lines[y][i];if(c===' '){h+=' ';continue}if(o.mode==='warna'){const k=(y*cols+i)*4;h+='<span style="color:#'+((1<<24)+(d[k]<<16)+(d[k+1]<<8)+d[k+2]).toString(16).slice(1)+'">'+esc(c)+'</span>'}else h+=esc(c)}h+='\n'}
 return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASCII Art</title></head><body style="margin:0;background:'+bg+'"><pre style="margin:0;padding:16px;overflow:auto;font:8px/8px '+ASC_FONT+';letter-spacing:0;color:'+mono+'">'+h+'</pre></body></html>'};
const ascSave=(blob,name)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
/*MP4WC_START*/
/* Render video per frame (WebCodecs: H.264 + AAC) lalu bungkus jadi MP4 biasa (moov di depan, durasi benar).
   Dipakai mp4-ke-ascii dan lagu-card; kalau browser tidak mendukung, tool kembali ke MediaRecorder. */
const wcSleep=ms=>new Promise(k=>setTimeout(k,ms||0));
const wcYield=()=>new Promise(k=>{try{const c=new MessageChannel();c.port1.onmessage=()=>k();c.port2.postMessage(0)}catch(e){setTimeout(k,0)}});
const wcU8=x=>x instanceof ArrayBuffer?new Uint8Array(x.slice(0)):new Uint8Array(x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength));
const mp4Mux=(V,A)=>{
 const cat=a=>{a=a.flat(Infinity);let n=0;a.forEach(x=>{n+=x.length});const o=new Uint8Array(n);let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
 const u8=(...a)=>Uint8Array.from(a),u16=n=>u8(n>>8&255,n&255),u32=n=>u8(n>>>24&255,n>>>16&255,n>>>8&255,n&255),S=s=>Uint8Array.from(s,c=>c.charCodeAt(0)),z=n=>new Uint8Array(n);
 const bx=(t,...p)=>{const b=cat(p);return cat([u32(b.length+8),S(t),b])},fb=(t,v,f,...p)=>bx(t,u8(v,f>>16&255,f>>8&255,f&255),...p);
 const MAT=cat([65536,0,0,0,65536,0,0,0,1073741824].map(u32)),MT=1000;
 const T=[{k:'v',ts:V.ts,n:V.s.length,dur:V.dur,s:V.s}];
 if(A&&A.s.length)T.push({k:'a',ts:A.sr,n:A.s.length,dur:A.dur,s:A.s});
 if(!T[0].n)throw new Error('Tidak ada frame');
 const secs=t=>t.n*t.dur/t.ts,mdMs=Math.round(Math.max(...T.map(secs))*MT);
 const ord=[],rel=T.map(()=>[]);let pos=0;
 {const ix=T.map(()=>0);for(;;){let b=-1,bt=1e18;T.forEach((t,k)=>{if(ix[k]<t.n){const tt=ix[k]*t.dur/t.ts;if(tt<bt){bt=tt;b=k}}});if(b<0)break;const sm=T[b].s[ix[b]];rel[b].push(pos);pos+=sm.d.length;ord.push(sm.d);ix[b]++}}
 const stbl=(t,ti,base)=>{let sd;
  if(t.k==='v')sd=bx('avc1',z(6),u16(1),z(16),u16(V.w),u16(V.h),u32(4718592),u32(4718592),z(4),u16(1),z(32),u16(24),u16(65535),bx('avcC',V.desc));
  else{const d=A.desc,br=A.br||160000,esd=cat([u8(3,23+d.length,0,1,0),u8(4,15+d.length,64,21,0,0,0),u32(br),u32(br),u8(5,d.length),d,u8(6,1,2)]);
   sd=bx('mp4a',z(6),u16(1),z(8),u16(2),u16(16),z(4),u32(A.sr*65536),fb('esds',0,0,esd))}
  const keys=[];if(t.k==='v')t.s.forEach((x,i)=>{if(x.k)keys.push(i+1)});
  return bx('stbl',fb('stsd',0,0,u32(1),sd),fb('stts',0,0,u32(1),u32(t.n),u32(t.dur)),t.k==='v'?fb('stss',0,0,u32(keys.length),keys.map(u32)):[],
   fb('stsc',0,0,u32(1),u32(1),u32(1),u32(1)),fb('stsz',0,0,u32(0),u32(t.n),t.s.map(x=>u32(x.d.length))),fb('stco',0,0,u32(t.n),rel[ti].map(p=>u32(base+p))))};
 const trak=(t,ti,base)=>{const v=t.k==='v';return bx('trak',
  fb('tkhd',0,3,u32(0),u32(0),u32(ti+1),u32(0),u32(Math.round(secs(t)*MT)),z(8),u16(0),u16(0),u16(v?0:256),u16(0),MAT,u32(v?V.w*65536:0),u32(v?V.h*65536:0)),
  bx('mdia',fb('mdhd',0,0,u32(0),u32(0),u32(t.ts),u32(t.n*t.dur),u16(21956),u16(0)),
   fb('hdlr',0,0,u32(0),S(v?'vide':'soun'),z(12),S(v?'VideoHandler':'SoundHandler'),z(1)),
   bx('minf',v?fb('vmhd',0,1,z(8)):fb('smhd',0,0,z(4)),bx('dinf',fb('dref',0,0,u32(1),fb('url ',0,1))),stbl(t,ti,base))))};
 const moov=base=>bx('moov',fb('mvhd',0,0,u32(0),u32(0),u32(MT),u32(mdMs),u32(65536),u16(256),z(10),MAT,z(24),u32(T.length+1)),T.map((t,i)=>trak(t,i,base)));
 const ft=bx('ftyp',S('isom'),u32(512),S('isom'),S('iso2'),S('avc1'),S('mp41'));
 const base=ft.length+moov(0).length+8;
 return new Blob([ft,moov(base),u32(pos+8),S('mdat'),...ord],{type:'video/mp4'})};
/* cek dukungan H.264 (+ AAC bila perlu) untuk ukuran ini; null = pakai MediaRecorder */
const wcSupport=async(W,H,fps,bps,aud)=>{try{
 if(!window.VideoEncoder||!window.VideoFrame||!VideoEncoder.isConfigSupported)return null;
 const w=W&~1,h=H&~1;let vc=null;
 for(const codec of [w*h<=2228224?'avc1.64002A':'avc1.640033','avc1.4D0033','avc1.42E033']){
  const c={codec,width:w,height:h,bitrate:bps,framerate:fps,latencyMode:'quality',avc:{format:'avc'}},s=await VideoEncoder.isConfigSupported(c);if(s&&s.supported){vc=c;break}}
 if(!vc)return null;let ac=null;
 if(aud){if(!window.AudioEncoder||!window.AudioData||!AudioEncoder.isConfigSupported)return null;
  const c={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:160000},s=await AudioEncoder.isConfigSupported(c);if(!s||!s.supported)return null;ac=c}
 return{vc,ac}}catch(e){return null}};
/* ambil PCM 48 kHz dari file audio/video: potongan [st, st+len] dengan pra-gulung `pre` detik untuk equalizer */
const wcPcm=async(file,st,len,pre,fade)=>{
 const AC=window.AudioContext||window.webkitAudioContext,SR=48000;let ac;
 try{ac=new AC({sampleRate:SR})}catch(e){ac=new AC()}
 let buf;try{buf=await ac.decodeAudioData(await file.arrayBuffer())}finally{try{ac.close()}catch(e){}}
 if(buf.sampleRate!==SR){const oc=new OfflineAudioContext(2,Math.max(1,Math.ceil(buf.duration*SR)),SR),s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();buf=await oc.startRendering()}
 const s0=Math.max(0,Math.round((st-pre)*SR)),s1=Math.min(buf.length,Math.round((st+len)*SR)),off=Math.round(st*SR)-s0;
 if(s1-s0-off<SR/10)throw new Error('Audio kosong');
 const L=buf.getChannelData(0).slice(s0,s1),R=buf.numberOfChannels>1?buf.getChannelData(1).slice(s0,s1):L.slice();
 if(fade){const fn=Math.round(fade*SR),e=L.length;for(let k=0;k<fn&&off+k<e;k++){const g=k/fn;L[off+k]*=g;R[off+k]*=g;const q=e-1-k;if(q>=off){L[q]*=g;R[q]*=g}}}
 return{L,R,off,sr:SR}};
/* pengganti AnalyserNode: lima pita equalizer dari PCM pada detik tau (relatif ke awal) */
const wcFFT=(re,im)=>{const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<l/2;k++){const x=i+k,y=x+l/2,tr=re[y]*cr-im[y]*ci,ti=re[y]*ci+im[y]*cr;re[y]=re[x]-tr;im[y]=im[x]-ti;re[x]+=tr;im[x]+=ti;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}};
const wcBands=(pc,tau,prev)=>{const N=1024,re=new Float64Array(N),im=new Float64Array(N),end=pc.off+Math.round(tau*pc.sr);
 for(let k=0;k<N;k++){const i=end-N+k,v=i>=0&&i<pc.L.length?(pc.L[i]+pc.R[i])/2:0;re[k]=v*(.5-.5*Math.cos(2*Math.PI*k/N))}
 wcFFT(re,im);const d=new Float64Array(N/2);
 for(let k=0;k<N/2;k++){prev[k]=.6*prev[k]+.4*Math.hypot(re[k],im[k])/N;const db=20*Math.log10(prev[k]+1e-12);d[k]=Math.max(0,Math.min(255,(db+100)/70*255))}
 return[[1,3],[4,8],[9,20],[21,60],[61,160]].map(q=>{let s=0;for(let k=q[0];k<=q[1];k++)s+=d[k];return Math.min(1,Math.pow(s/(q[1]-q[0]+1)/255,1.1)*1.4)})};
/* render: draw(i) menggambar frame ke-i di o.src; hasil Blob MP4 (bisa lebih pendek bila stop() true) */
const wcRender=async o=>{
 const{src,fps,n,cfg,pcm,draw,prog,stop}=o,w=src.width&~1,h=src.height&~1,ec=document.createElement('canvas');ec.width=w;ec.height=h;const ex=ec.getContext('2d',{alpha:false});
 const vs=[],as=[];let vd=null,ad=null,err=null,ve=null,ae=null;
 const grab=(c,list,md,key)=>{const b=new Uint8Array(c.byteLength);c.copyTo(b);list.push(key?{d:b,k:c.type==='key'}:{d:b});return md&&md.decoderConfig&&md.decoderConfig.description?wcU8(md.decoderConfig.description):null};
 try{
  ve=new VideoEncoder({output:(c,md)=>{const d=grab(c,vs,md,true);if(d&&!vd)vd=d},error:e=>{err=e}});ve.configure(cfg.vc);
  let i=0;
  for(;i<n;i++){
   if(err)throw err;if(stop&&stop())break;
   await draw(i);ex.drawImage(src,0,0,w,h,0,0,w,h);
   const f=new VideoFrame(ec,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});ve.encode(f,{keyFrame:i%(fps*2)===0});f.close();
   while(ve.encodeQueueSize>8){await wcSleep(3);if(err)throw err}
   if(prog)prog(i+1,n);await wcYield()}
  if(!i)throw new Error('Tidak ada frame');
  if(pcm&&cfg.ac){
   ae=new AudioEncoder({output:(c,md)=>{const d=grab(c,as,md,false);if(d&&!ad)ad=d},error:e=>{err=e}});ae.configure(cfg.ac);
   const SR=48000,len=Math.min(pcm.L.length-pcm.off,Math.round(i/fps*SR)),L=pcm.L.subarray(pcm.off),R=pcm.R.subarray(pcm.off);
   for(let p=0;p<len;p+=SR){const k=Math.min(SR,len-p),b=new Float32Array(k*2);b.set(L.subarray(p,p+k),0);b.set(R.subarray(p,p+k),k);
    const a=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:k,numberOfChannels:2,timestamp:Math.round(p*1e6/SR),data:b});ae.encode(a);a.close();await wcYield();if(err)throw err}
   await ae.flush()}
  await ve.flush();if(err)throw err;if(!vd||!vs.length)throw new Error('Encoder tidak menghasilkan data');
  return mp4Mux({w,h,ts:fps*1000,dur:1000,desc:vd,s:vs},as.length?{sr:48000,dur:1024,desc:ad||Uint8Array.of(17,144),br:160000,s:as}:null)
 }finally{try{ve&&ve.state!=='closed'&&ve.close()}catch(e){}try{ae&&ae.state!=='closed'&&ae.close()}catch(e){}}};
/*MP4WC_END*/
function waVotechTool(){
 return {id:'wa-votech',name:'Vote Polling Channel WA',desc:'Kirim vote ke postingan polling WhatsApp Channel berdasarkan nomor opsi. Memerlukan API key provider plan Enterprise. Setiap eksekusi memakai 3 koin.',
 html:()=>`<div class="wvt tk2">
 <div class="out" style="margin-top:0"><span class="tag" style="display:inline-block;background:#f472b6;color:#111827;border-radius:99px;padding:4px 10px;font-weight:800">ENTERPRISE</span><p style="margin:10px 0 0">Khusus plan Enterprise. API key provider disimpan di server Malik Tools dan tidak ditampilkan di browser.</p></div>
 <div class="row" style="margin-top:14px" role="tablist" aria-label="Mode Votech"><button type="button" class="primary" data-mode="try" aria-selected="true">Try it out</button><button type="button" data-mode="fetch" aria-selected="false">Fetch</button><button type="button" data-mode="curl" aria-selected="false">cURL</button><button type="button" data-mode="response" aria-selected="false">Response</button></div>
 <section id="wvtry"><label for="wvurl">Link Postingan Saluran <small>url wajib</small></label><input id="wvurl" type="url" inputmode="url" autocomplete="off" placeholder="https://whatsapp.com/channel/0029.../2004">
 <label for="wvopt">Nomor Opsi <small>option wajib</small></label><input id="wvopt" type="text" inputmode="numeric" maxlength="2" value="1" placeholder="1">
 <div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
 <div class="row"><button type="button" class="primary" id="wvgo">Execute</button><button type="button" id="wvcopyurl">Copy URL</button></div></section>
 <section id="wvcode" hidden><pre id="wvpre" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><div class="row"><button type="button" id="wvcopycode">Salin kode</button></div></section>
 <section id="wvresponse" hidden><pre id="wvjson" style="white-space:pre-wrap;overflow-wrap:anywhere">Response belum tersedia. Jalankan Execute untuk melihat hasil.</pre></section>
 <p class="msg" id="wvm" role="status"></p><div id="wvresult"></div>
 </div>`,
 init:r=>{const $id=s=>$(r,s),url=$id('#wvurl'),opt=$id('#wvopt'),go=$id('#wvgo'),m=$id('#wvm'),res=$id('#wvresult'),tryBox=$id('#wvtry'),codeBox=$id('#wvcode'),responseBox=$id('#wvresponse'),pre=$id('#wvpre'),json=$id('#wvjson');let mode='try',lastCode='';
  const enc=()=>({url:url.value.trim(),option:opt.value.trim()});
  const endpoint=()=>{const v=enc();return 'https://api-cloud.my.id/tools/wa-votech?url='+encodeURIComponent(v.url)+'&option='+encodeURIComponent(v.option)};
  const snippets=()=>{const u=endpoint();return mode==='curl'?`curl -s "${u}" \\
  -H "X-API-Key: YOUR_API_KEY"`:`fetch("${u}", {
  headers: { "X-API-Key": "YOUR_API_KEY" }
})
  .then(response => response.json())
  .then(console.log);`};
  const select=next=>{mode=next;tryBox.hidden=next!=='try';codeBox.hidden=!(next==='fetch'||next==='curl');responseBox.hidden=next!=='response';r.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===next;b.classList.toggle('primary',on);b.setAttribute('aria-selected',on?'true':'false')});if(next==='fetch'||next==='curl')pre.textContent=snippets()};
  r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
  const fail=(msg,code)=>{go.disabled=false;m.className='msg bad';m.textContent=msg||'Permintaan gagal.';if(code===401&&!/Masuk dulu/.test(msg||''))$id('#ac').style.display='block'};
  const updateResponse=x=>{lastCode=JSON.stringify(x,null,2);json.textContent=lastCode};
  const run=async()=>{const v=enc();m.className='msg';m.textContent='';res.innerHTML='';
   if(!/^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]{10,40}\/\d{1,12}\/?$/i.test(v.url))return fail('Isi link postingan WhatsApp Channel yang lengkap, termasuk nomor postingan.');
   if(!/^[1-9]\d?$/.test(v.option))return fail('Nomor opsi harus angka 1 sampai 99.');
   go.disabled=true;m.textContent='Mengirim vote ke WhatsApp Channel...';
   const j=await api('wa-votech','',$id('#k').value,'',v);go.disabled=false;
   if(!j.ok){const out={status:false,error:j.error||'Permintaan gagal.'};updateResponse(out);fail(j.error,j.code);return}
   const d=j.data||{},rr=d.result||{},out={creator:d.creator||'Malik Tools',status:true,time:d.time||'',result:{target:rr.target||'',option:rr.option||v.option,responseTime:rr.responseTime||''}};
   updateResponse(out);m.className='msg good';m.textContent='Vote berhasil diproses.';
   res.innerHTML='<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>Vote berhasil</b></div><ul class="rcl"><li><span>Target postingan</span><b><a href="'+esc(rr.target||'#')+'" target="_blank" rel="noopener noreferrer">Buka postingan</a></b></li><li><span>Nomor opsi</span><b>'+esc(String(rr.option||v.option))+'</b></li>'+(d.time?'<li><span>Waktu proses</span><b>'+esc(d.time)+'</b></li>':'')+(rr.responseTime?'<li><span>Respons API</span><b>'+esc(rr.responseTime)+'</b></li>':'')+'</ul><div class="row"><button type="button" id="wvcopyresult">Salin Response</button><button type="button" id="wvshowresponse">Lihat Response</button></div></div>';
   $id('#wvcopyresult').onclick=e=>copy(lastCode,e.target);$id('#wvshowresponse').onclick=()=>select('response');
  };
  const copyUrl=()=>copy(endpoint(),$id('#wvcopyurl'));
  go.onclick=run;$id('#wvcopyurl').onclick=copyUrl;$id('#wvcopycode').onclick=e=>copy(pre.textContent,e.target);
  [url,opt].forEach(el=>el.addEventListener('input',()=>{if(mode==='fetch'||mode==='curl')pre.textContent=snippets()}));
  select('try');
 }};
}


function otpTesterTool(){
 return {id:'otp-tester',name:'OTP Tester (Sandbox)',desc:'Uji alur OTP secara lokal untuk nomor milik sendiri atau yang kamu berwenang uji. Tidak mengirim SMS dan tidak menghubungi layanan pihak ketiga.',
 html:()=>`<div class="otpbox tk2">
 <div class="out" style="margin-top:0"><span class="tag" style="display:inline-block;background:#b7f7d2;color:#111827;border-radius:99px;padding:4px 10px;font-weight:800">SANDBOX · LOKAL</span><p style="margin:10px 0 0"><b>Simulasi OTP saja.</b> Kode dibuat dan diperiksa di browser perangkatmu. Tidak ada SMS yang dikirim, tidak ada layanan pihak ketiga yang dihubungi, dan data tidak disimpan.</p></div>
 <label for="otphone">Nomor HP untuk pengujian</label><input id="otphone" type="tel" inputmode="tel" autocomplete="off" maxlength="18" placeholder="08xxxxxxxxxx">
 <label style="display:flex;gap:9px;align-items:flex-start;margin:12px 0"><input id="otconsent" type="checkbox" style="width:auto;min-width:18px;margin:2px 0 0"><span>Saya menguji nomor milik sendiri atau sudah mendapat izin dari pemilik nomor.</span></label>
 <div class="row"><button type="button" class="primary" id="otgenerate">Buat OTP Demo</button><button type="button" id="otreset">Reset</button></div>
 <p class="msg" id="otmsg" role="status" aria-live="polite"></p>
 <section class="out" id="otgenerated" hidden><div class="rch"><span class="rck">✓</span><b>OTP demo berhasil dibuat</b></div><p class="hint" style="margin:4px 0 8px">Kode simulasi — bukan SMS sungguhan.</p><p id="otcode" style="font:700 32px/1.3 ui-monospace,monospace;letter-spacing:8px;margin:8px 0 12px"></p><div class="row"><button type="button" id="otcopy">Salin kode demo</button></div><p class="hint" style="margin:10px 0 0">Kode berlaku 5 menit. Maksimal 3 percobaan verifikasi.</p></section>
 <label for="otverify">Masukkan OTP untuk verifikasi</label><input id="otverify" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="6 digit OTP">
 <div class="row"><button type="button" class="primary" id="otcheck">Verifikasi OTP</button></div><p class="hint">Batas keamanan simulasi: cooldown 30 detik setiap membuat kode, masa berlaku 5 menit, dan maksimal 3 percobaan untuk satu kode.</p>
 </div>`,
 init:r=>{const el=s=>$(r,s),phone=el('#otphone'),consent=el('#otconsent'),gen=el('#otgenerate'),reset=el('#otreset'),verify=el('#otverify'),check=el('#otcheck'),msg=el('#otmsg'),out=el('#otgenerated'),codeEl=el('#otcode');let code='',expiresAt=0,nextGenerateAt=0,attempts=0,verified=false,coolTimer=0;
  const say=(t,k='')=>{msg.className='msg'+(k?' '+k:'');msg.textContent=t};
  const phoneOk=()=>{let v=phone.value.trim().replace(/[\s().-]/g,'');if(v.startsWith('+62'))v='0'+v.slice(3);else if(v.startsWith('62'))v='0'+v.slice(2);return /^08\d{8,11}$/.test(v)};
  const startCooldown=()=>{if(coolTimer)clearInterval(coolTimer);gen.disabled=true;const tick=()=>{const left=Math.ceil((nextGenerateAt-Date.now())/1000);if(left<=0){clearInterval(coolTimer);coolTimer=0;gen.disabled=false;gen.textContent='Buat OTP Demo';return}gen.textContent='Tunggu '+left+' dtk'};tick();coolTimer=setInterval(tick,500)};
  const create=()=>{if(Date.now()<nextGenerateAt){say('Tunggu cooldown selesai sebelum membuat OTP baru.','bad');return}if(!phoneOk()){say('Masukkan nomor HP Indonesia yang valid, misalnya 08xxxxxxxxxx.','bad');phone.focus();return}if(!consent.checked){say('Centang persetujuan bahwa nomor ini milikmu atau sudah mendapat izin.','bad');return}if(!globalThis.crypto||!crypto.getRandomValues){say('Browser ini tidak mendukung generator acak yang aman.','bad');return}
   const a=new Uint32Array(1);crypto.getRandomValues(a);code=String(a[0]%1000000).padStart(6,'0');expiresAt=Date.now()+5*60*1000;nextGenerateAt=Date.now()+30*1000;attempts=0;verified=false;verify.value='';codeEl.textContent=code;out.hidden=false;say('OTP demo dibuat di perangkat ini. Tidak ada SMS yang dikirim.','good');startCooldown()};
  const verifyCode=()=>{if(verified){say('OTP ini sudah berhasil diverifikasi. Buat kode baru untuk pengujian berikutnya.','good');return}if(!code){say('Buat OTP demo terlebih dahulu.','bad');return}if(Date.now()>expiresAt){code='';out.hidden=true;say('OTP sudah kedaluwarsa. Buat kode demo baru.','bad');return}if(attempts>=3){code='';out.hidden=true;nextGenerateAt=Math.max(nextGenerateAt,Date.now()+30*1000);startCooldown();say('Batas 3 percobaan tercapai. Kode dibatalkan; tunggu cooldown untuk membuat kode baru.','bad');return}const v=verify.value.trim();if(!/^\d{6}$/.test(v)){say('Masukkan tepat 6 digit angka.','bad');return}attempts++;if(v!==code){const left=3-attempts;if(!left){code='';out.hidden=true;nextGenerateAt=Math.max(nextGenerateAt,Date.now()+30*1000);startCooldown();say('Kode tidak cocok. Batas percobaan tercapai; OTP dibatalkan.','bad')}else say('Kode tidak cocok. Sisa percobaan: '+left+'.','bad');return}verified=true;code='';out.hidden=true;verify.value='';say('Verifikasi berhasil. Alur OTP simulasi berjalan dengan benar.','good')};
  gen.onclick=create;check.onclick=verifyCode;reset.onclick=()=>{code='';expiresAt=0;attempts=0;verified=false;verify.value='';out.hidden=true;phone.value='';consent.checked=false;say('Form pengujian direset.','')};el('#otcopy').onclick=e=>{if(code)copy(code,e.target)};verify.onkeydown=e=>{if(e.key==='Enter')verifyCode()};
 }};
}


function ambulkTool(){
 return {id:'ambulk',name:'Premium Ambulk',desc:'Ambil data akun Premium dari provider berdasarkan jumlah permintaan. Menampilkan email, detail akun, paket, masa berlaku, dan tautan login. Setiap eksekusi memakai 1 koin.',
 html:()=>`<div class="amb tk2">
 <div class="out" style="margin-top:0"><span class="tag" style="display:inline-block;background:#c4b5fd;color:#111827;border-radius:99px;padding:4px 10px;font-weight:800">PREMIUM</span><p style="margin:10px 0 0">API key provider disimpan di server Malik Tools. Data akun hanya ditampilkan pada hasil permintaanmu. Jumlah akhir mengikuti respons provider.</p></div>
 <div class="row" style="margin-top:14px" role="tablist" aria-label="Mode Premium Ambulk"><button type="button" class="primary" data-mode="try" aria-selected="true">Try it out</button><button type="button" data-mode="fetch" aria-selected="false">Fetch</button><button type="button" data-mode="curl" aria-selected="false">cURL</button><button type="button" data-mode="response" aria-selected="false">Response</button></div>
 <section id="abtry"><label for="abamount">Jumlah Permintaan <small>amount wajib · 1–10</small></label><input id="abamount" type="number" inputmode="numeric" min="1" max="10" step="1" value="1" placeholder="1">
 <div class="row"><button type="button" class="primary" id="abgo">Execute</button><button type="button" id="abcopyurl">Copy URL</button></div></section>
 <section id="abcode" hidden><pre id="abpre" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><div class="row"><button type="button" id="abcopycode">Salin kode</button></div></section>
 <section id="abresponse" hidden><pre id="abjson" style="white-space:pre-wrap;overflow-wrap:anywhere">Response belum tersedia. Jalankan Execute untuk melihat hasil.</pre></section>
 <p class="msg" id="abm" role="status"></p><div id="abresult"></div>
 </div>`,
 init:r=>{const $id=s=>$(r,s),amount=$id('#abamount'),go=$id('#abgo'),m=$id('#abm'),res=$id('#abresult'),tryBox=$id('#abtry'),codeBox=$id('#abcode'),responseBox=$id('#abresponse'),pre=$id('#abpre'),json=$id('#abjson');let mode='try',lastCode='';
  const enc=()=>({amount:amount.value.trim()}), endpoint=()=>`https://api-cloud.my.id/premium/ambulk?amount=${encodeURIComponent(enc().amount)}`;
  const snippets=()=>{const u=endpoint();return mode==='curl'?`curl -s "${u}" \\
  -H "X-API-Key: YOUR_API_KEY"`:`fetch("${u}", {
  headers: { "X-API-Key": "YOUR_API_KEY" }
})
  .then(response => response.json())
  .then(console.log);`};
  const select=next=>{mode=next;tryBox.hidden=next!=='try';codeBox.hidden=!(next==='fetch'||next==='curl');responseBox.hidden=next!=='response';r.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===next;b.classList.toggle('primary',on);b.setAttribute('aria-selected',on?'true':'false')});if(next==='fetch'||next==='curl')pre.textContent=snippets()};
  r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
  const fail=(msg)=>{go.disabled=false;m.className='msg bad';m.textContent=msg||'Permintaan gagal.'};
  const updateResponse=x=>{lastCode=JSON.stringify(x,null,2);json.textContent=lastCode};
  const safeLogin=v=>{try{const u=new URL(String(v||''));return u.protocol==='https:'?u.href:''}catch(e){return ''}};
  const renderAccounts=(d)=>{const rr=d.result||{},accounts=Array.isArray(rr.accounts)?rr.accounts:[];
   const cards=accounts.map((a,i)=>{const login=safeLogin(a.login_url),rows=[['Email',a.email],['Akun / Password / Kode',a.account],['Tipe',a.type],['Tier',a.tier],['Plan',a.planName],['Order ID',a.orderId],['Berlaku hingga',a.validUntil]].filter(x=>x[1]!==undefined&&x[1]!==null&&String(x[1])!=='');
    return '<article class="out rescard" style="margin-top:12px"><div class="rch"><span class="rck">'+(i+1)+'</span><b>Akun Premium '+(i+1)+'</b></div><ul class="rcl">'+rows.map(x=>'<li><span>'+esc(x[0])+'</span><b style="overflow-wrap:anywhere">'+esc(String(x[1]))+'</b></li>').join('')+(login?'<li><span>Login</span><b><a href="'+esc(login)+'" target="_blank" rel="noopener noreferrer">Buka halaman login</a></b></li>':'')+'</ul><div class="row"><button type="button" data-copy-account="'+i+'">Salin data akun</button>'+(login?'<a class="btn" href="'+esc(login)+'" target="_blank" rel="noopener noreferrer">Login</a>':'')+'</div></article>';
   }).join('');
   res.innerHTML='<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>Permintaan selesai</b></div><ul class="rcl"><li><span>Diminta provider</span><b>'+esc(String(rr.requested??0))+'</b></li><li><span>Berhasil</span><b>'+esc(String(rr.success??accounts.length))+'</b></li><li><span>Akun diterima</span><b>'+esc(String(accounts.length))+'</b></li>'+(d.time?'<li><span>Waktu proses</span><b>'+esc(d.time)+'</b></li>':'')+'</ul><div class="row"><button type="button" id="abcopyall">Salin semua akun</button><button type="button" id="abshowresponse">Lihat Response</button></div></div>'+ (cards||'<p class="hint">Provider belum mengembalikan akun pada permintaan ini.</p>');
   const accountText=a=>[['Email',a.email],['Akun / Password / Kode',a.account],['Tipe',a.type],['Tier',a.tier],['Plan',a.planName],['Order ID',a.orderId],['Berlaku hingga',a.validUntil],['Login',safeLogin(a.login_url)]].filter(x=>x[1]!==undefined&&x[1]!==null&&String(x[1])!=='').map(x=>x[0]+': '+String(x[1])).join('\n');
   res.querySelectorAll('[data-copy-account]').forEach(b=>b.onclick=()=>{const a=accounts[Number(b.dataset.copyAccount)];if(a)copy(accountText(a),b)});
   const all=res.querySelector('#abcopyall');if(all)all.onclick=()=>copy(accounts.map((a,i)=>'AKUN '+(i+1)+'\n'+accountText(a)).join('\n\n'),all);
   $id('#abshowresponse').onclick=()=>select('response');
  };
  const run=async()=>{const v=enc();m.className='msg';m.textContent='';res.innerHTML='';
   if(!/^(?:[1-9]|10)$/.test(v.amount))return fail('Jumlah permintaan harus angka 1 sampai 10.');
   go.disabled=true;m.textContent='Meminta data akun Premium...';
   const j=await api('ambulk','',$id('#k')?.value||'','',v);go.disabled=false;
   if(!j.ok){const out={status:false,error:j.error||'Permintaan gagal.'};updateResponse(out);fail(j.error);return}
   const d=j.data||{},rr=d.result||{},out={creator:d.creator||'Malik Tools',status:true,time:d.time||'',result:{requested:rr.requested??0,success:rr.success??0,accounts:Array.isArray(rr.accounts)?rr.accounts:[]}};
   updateResponse(out);m.className='msg good';m.textContent='Data akun berhasil diterima.';renderAccounts(out);
  };
  const copyUrl=()=>copy(endpoint(),$id('#abcopyurl'));go.onclick=run;$id('#abcopyurl').onclick=copyUrl;$id('#abcopycode').onclick=e=>copy(pre.textContent,e.target);
  amount.addEventListener('input',()=>{if(mode==='fetch'||mode==='curl')pre.textContent=snippets()});select('try');
 }};
}

function viuV2Tool(){
 return {id:'viu-v2',name:'Premium VIU V2',desc:'Ambil data akun VIU Premium Lifetime: nomor akun, password, paket, dan nomor telepon. Setiap eksekusi memakai 1 koin.',
 html:()=>`<div class="amb tk2"><div class="out" style="margin-top:0"><span class="tag" style="display:inline-block;background:#c4b5fd;color:#111827;border-radius:99px;padding:4px 10px;font-weight:800">VIU PREMIUM</span><p style="margin:10px 0 0">API key provider disimpan di server Malik Tools. Kredensial akun hanya ditampilkan pada hasil permintaanmu.</p></div>
 <div class="row" style="margin-top:14px" role="tablist" aria-label="Mode Premium VIU V2"><button type="button" class="primary" data-mode="try" aria-selected="true">Try it out</button><button type="button" data-mode="fetch" aria-selected="false">Fetch</button><button type="button" data-mode="curl" aria-selected="false">cURL</button><button type="button" data-mode="response" aria-selected="false">Response</button></div>
 <section id="vvtry"><p class="hint">Endpoint tidak memerlukan parameter tambahan.</p><div class="row"><button type="button" class="primary" id="vvgo">Execute</button><button type="button" id="vvcopyurl">Copy URL</button></div></section>
 <section id="vvcode" hidden><pre id="vvpre" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><div class="row"><button type="button" id="vvcopycode">Salin kode</button></div></section><section id="vvresponse" hidden><pre id="vvjson" style="white-space:pre-wrap;overflow-wrap:anywhere">Response belum tersedia. Jalankan Execute untuk melihat hasil.</pre></section><p class="msg" id="vvm" role="status"></p><div id="vvresult"></div></div>`,
 init:r=>{const $id=s=>$(r,s),go=$id('#vvgo'),m=$id('#vvm'),res=$id('#vvresult'),pre=$id('#vvpre'),json=$id('#vvjson'),tryBox=$id('#vvtry'),codeBox=$id('#vvcode'),responseBox=$id('#vvresponse');let mode='try';
 const url='https://api-cloud.my.id/premium/viuv2',snippet=()=>mode==='curl'?`curl -s "${url}" \\\n  -H "X-API-Key: YOUR_API_KEY"`:`fetch("${url}", { headers: { "X-API-Key": "YOUR_API_KEY" } }).then(r => r.json()).then(console.log);`;
 const select=n=>{mode=n;tryBox.hidden=n!=='try';codeBox.hidden=!(n==='fetch'||n==='curl');responseBox.hidden=n!=='response';r.querySelectorAll('[data-mode]').forEach(b=>{let on=b.dataset.mode===n;b.classList.toggle('primary',on);b.setAttribute('aria-selected',on?'true':'false')});if(n==='fetch'||n==='curl')pre.textContent=snippet()};
 r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));const update=d=>json.textContent=JSON.stringify(d,null,2);
 const run=async()=>{go.disabled=true;m.className='msg';m.textContent='Mengambil data akun VIU Premium...';res.innerHTML='';const j=await api('viu-v2','','',$id('#k')?.value||'');go.disabled=false;if(!j.ok){let e={status:false,error:j.error||'Permintaan gagal.'};update(e);m.className='msg bad';m.textContent=e.error;return}const a=j.data?.result||{},out={status:true,result:a};update(out);m.className='msg good';m.textContent='Data akun VIU berhasil diterima.';
 const rows=[['Nomor Akun',a.accountNumber],['Durasi Paket',a.planDuration],['Password',a.password],['Status Paket',a.packageStatus],['Nomor Telepon',a.phoneNumber]].filter(x=>x[1]!==undefined&&x[1]!==null&&String(x[1])!=='');res.innerHTML='<article class="out rescard"><div class="rch"><span class="rck">✓</span><b>Akun VIU Premium</b></div><ul class="rcl">'+rows.map(x=>'<li><span>'+esc(x[0])+'</span><b style="overflow-wrap:anywhere">'+esc(String(x[1]))+'</b></li>').join('')+'</ul><div class="row"><button type="button" id="vvcopy">Salin data akun</button><button type="button" id="vvshow">Lihat Response</button></div></article>';
 $id('#vvcopy').onclick=e=>copy(rows.map(x=>x[0]+': '+x[1]).join('\n'),e.target);$id('#vvshow').onclick=()=>select('response');};
 go.onclick=run;$id('#vvcopyurl').onclick=e=>copy(url,e.target);$id('#vvcopycode').onclick=e=>copy(pre.textContent,e.target);select('try');}
 };
}

const TOOLS_FULL=[
{id:'otp-tester',name:'OTP Tester (Sandbox)',desc:'Uji alur OTP secara lokal untuk nomor milik sendiri atau yang kamu berwenang uji. Tidak mengirim SMS dan tidak menghubungi layanan pihak ketiga.',html:otpTesterTool().html,init:otpTesterTool().init},
{id:'viu-v2',name:'Premium VIU V2',desc:'Ambil data akun VIU Premium Lifetime: nomor akun, password, paket, dan nomor telepon. Setiap eksekusi memakai 1 koin.',html:viuV2Tool().html,init:viuV2Tool().init},
{id:'ambulk',name:'Premium Ambulk',desc:'Ambil data akun Premium dari provider berdasarkan jumlah permintaan. Menampilkan email, detail akun, paket, masa berlaku, dan tautan login. Setiap eksekusi memakai 1 koin.',html:ambulkTool().html,init:ambulkTool().init},
{id:'wa-votech',name:'Vote Polling Channel WA',desc:'Kirim vote ke postingan polling WhatsApp Channel berdasarkan nomor opsi. Memerlukan API key provider plan Enterprise. Setiap eksekusi memakai 3 koin.',html:waVotechTool().html,init:waVotechTool().init},
amTool({id:'am-premium',name:'AM Premium',desc:'Aktifkan Alight Motion Pro lewat email verifikasi. Kalau satu jalur error, otomatis pindah ke jalur lain. Setiap aktivasi memakai 1 koin.',S:'am-send',V:'am-verif'}),
canvasTool({id:'capcut-pro',name:'CapCut Pro',desc:'Buat akun CapCut Pro siap pakai secara instan: email, password, dan link klaim trial. Tidak perlu isian apa pun. Setiap pembuatan memakai 1 koin.',btn:'Buat akun CapCut Pro',wait:'Membuat akun CapCut Pro, mohon tunggu...',ok:'Akun CapCut Pro siap dipakai.',data:true,fields:[]}),
linkTool({id:'spotify-play',name:'Spotify Play',desc:'Cari lagu Spotify berdasarkan judul atau artis, lalu putar atau unduh audionya (MP3).',label:'Judul lagu atau artis',ph:'Apa yang ingin kamu putar?',btn:'Cari lagu',text:true}),
linkTool({id:'ig-dl',name:'Instagram Downloader',dl:true,ic:'link',chips:[['img','Foto dan Reels'],['video','Video'],['file','Carousel']],desc:'Unduh foto, video, Reels, atau Carousel Instagram secara instan.',label:'Link Instagram',ph:'https://www.instagram.com/reel/...',btn:'Ambil media'}),
linkTool({id:'ff-stalker',name:'Free Fire Stalker',desc:'Lihat profil pemain Free Fire dari UID: nickname, region, level, rank, guild, pet, karakter, dan status akun.',label:'UID Free Fire',ph:'12345678',btn:'Cek akun',text:true,nolink:true}),
{id:'ml-stalker',name:'Mobile Legends Stalker',desc:'Cek nickname dan region akun Mobile Legends dari User ID dan Zone ID.',
 html:()=>`<label for="mi">User ID</label><input id="mi" type="text" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="2309260036">
<label for="ms">Zone ID</label><input id="ms" type="text" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="9726">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">Cek akun</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res');
  const run=async()=>{const i=$(r,'#mi').value.replace(/\s+/g,''),z=$(r,'#ms').value.replace(/[\s()]+/g,'');
   if(!/^\d{5,14}$/.test(i)){m.className='msg bad';m.textContent='User ID hanya angka (5 sampai 14 digit).';return}
   if(!/^\d{1,6}$/.test(z)){m.className='msg bad';m.textContent='Zone ID hanya angka, contoh 9726.';return}
   go.disabled=true;m.className='msg';m.textContent='Memeriksa akun...';res.innerHTML='';
   const j=await api('ml-stalker','',$(r,'#k').value,'',{id:i,server:z});go.disabled=false;
   if(!j.ok){m.className='msg bad';m.textContent=j.error||'Gagal.';if(j.code===401&&!/Masuk dulu/.test(j.error||''))$(r,'#ac').style.display='block';return}
   m.className='msg good';m.textContent='Akun ditemukan.';if(!mlCard(res,j.data)){m.className='msg bad';m.textContent='Balasan provider tidak dikenali.'}};
  go.onclick=run;$(r,'#mi').onkeydown=$(r,'#ms').onkeydown=ev=>{if(ev.key==='Enter')run()}}},
linkTool({id:'ig-stalker',name:'Instagram Stalker',desc:'Lihat profil akun Instagram publik dari username: foto, bio, jumlah pengikut, mengikuti, postingan, dan story aktif.',label:'Username Instagram',ph:'maliktools atau @maliktools',btn:'Cek akun',text:true,nolink:true}),
linkTool({id:'tiktok-stalker',name:'TikTok Stalker',desc:'Lihat profil akun TikTok publik dari username: foto, bio, jumlah pengikut, suka, video, dan video terbaru.',label:'Username TikTok',ph:'maliktools atau @maliktools',btn:'Cek akun',text:true,nolink:true}),
linkTool({id:'pinterest-dl',name:'Pinterest Downloader',dl:true,ic:'link',chips:[['img','Foto resolusi asli'],['video','Video'],['file','Pin.it dan pinterest.com']],desc:'Unduh foto atau video Pinterest dari link pin, termasuk link pendek pin.it, lengkap dengan kreator dan jumlah suka.',label:'Link Pinterest',ph:'https://pin.it/... atau https://pinterest.com/pin/...',btn:'Ambil media'}),
linkTool({id:'mediafire-dl',name:'Mediafire Downloader',dl:true,ic:'link',chips:[['file','Nama dan ukuran file'],['down','Link unduh langsung']],desc:'Ambil link unduh langsung dari URL Mediafire, lengkap dengan nama file, ukuran, dan tipe file.',label:'Link Mediafire',ph:'https://www.mediafire.com/file/...',btn:'Ambil link unduh'}),
linkTool({id:'youtube-dl',name:'YouTube Downloader',dl:true,ic:'link',chips:[['video','Video 360p'],['hd','Resolusi tinggi'],['music','Audio M4A']],desc:'Unduh video YouTube (360p dengan suara, atau resolusi tinggi tanpa suara) dan audio M4A.',label:'Link YouTube',ph:'https://www.youtube.com/watch?v=...',btn:'Ambil video'}),
canvasTool({id:'tts-google',name:'Teks ke Suara (Google)',desc:'Ubah teks menjadi suara natural dengan mesin Gemini milik Google. Hasil berupa audio MP3.',btn:'Buat suara',wait:'Membuat suara...',ok:'Suara siap diputar dan diunduh.',dl:'tts.mp3',audio:true,fields:[{key:'text',label:'Teks',req:true,area:true,max:1000,val:'Konbanwa, genki desu ka?',ph:'Tulis teks yang ingin dibacakan'},{key:'language',label:'Bahasa',select:[['ja-JP','Japanese (ja-JP)'],['id-ID','Indonesian (id-ID)'],['en-US','English US (en-US)'],['en-GB','English UK (en-GB)'],['ko-KR','Korean (ko-KR)'],['zh-CN','Chinese (zh-CN)'],['ar-XA','Arabic (ar-XA)'],['hi-IN','Hindi (hi-IN)'],['es-ES','Spanish (es-ES)'],['fr-FR','French (fr-FR)'],['de-DE','German (de-DE)'],['pt-BR','Portuguese (pt-BR)'],['ru-RU','Russian (ru-RU)'],['th-TH','Thai (th-TH)'],['vi-VN','Vietnamese (vi-VN)'],['tr-TR','Turkish (tr-TR)']]}]}),
canvasTool({id:'ssweb',name:'Screenshot Website',desc:'Tangkap screenshot situs web, bisa satu halaman penuh, dengan tampilan PC, Tablet, atau Android. Prosesnya bisa sampai 30 detik.',btn:'Ambil screenshot',wait:'Mengambil screenshot, mohon tunggu...',ok:'Screenshot siap diunduh.',dl:'screenshot.png',fields:[{key:'url',label:'Link situs',req:true,max:2000,val:'https://',ph:'https://maliktools.biz.id'},{key:'viewport',label:'Viewport',select:[['pc','PC'],['tablet','Tablet'],['android','Android']]},{key:'fullpage',label:'Full page',select:[['true','Ya, satu halaman penuh'],['false','Tidak, hanya layar pertama']]}]}),
canvasTool({id:'rch',name:'Reaksi Channel WA',desc:'Kirim reaksi emoji ke postingan channel WhatsApp. Tempel link postingan (yang ada angka di belakangnya) dan pilih emoji. Tiap kirim memakai 3 koin. Prosesnya bisa sampai 30 detik.',btn:'Kirim reaksi',wait:'Mengirim reaksi, mohon tunggu...',ok:'Reaksi terkirim.',data:true,fields:[{key:'url',label:'Link postingan channel',req:true,max:300,val:'https://whatsapp.com/channel/',ph:'https://whatsapp.com/channel/XXXX/123'},{key:'reaction',label:'Emoji (pisahkan dengan koma, maks. 6)',req:true,max:60,val:'😂,🤣',ph:'😂,🤣,❤️'}]}),
canvasTool({id:'rch2',name:'Reaksi Channel WA V2',desc:'Kirim reaksi emoji ke postingan channel WhatsApp. Tempel link postingan (yang ada angka di belakangnya) dan pilih emoji. Memakai jalur server lain (maks. 6 emoji). Tiap kirim memakai 3 koin. Prosesnya bisa sampai 30 detik.',btn:'Kirim reaksi',wait:'Mengirim reaksi, mohon tunggu...',ok:'Reaksi terkirim.',data:true,fields:[{key:'url',label:'Link postingan channel',req:true,max:300,val:'https://whatsapp.com/channel/',ph:'https://whatsapp.com/channel/XXXX/123'},{key:'reaction',label:'Emoji (pisahkan dengan koma, maks. 6)',req:true,max:60,val:'😂,🤣',ph:'😂,🤣,❤️'}]}),
canvasTool({id:'rch3',name:'Reaksi Channel WA V3',desc:'Kirim reaksi emoji ke postingan channel WhatsApp. Tempel link postingan (yang ada angka di belakangnya) dan pilih emoji. Memakai jalur server lain (1 emoji). Tiap kirim memakai 3 koin. Prosesnya bisa sampai 30 detik.',btn:'Kirim reaksi',wait:'Mengirim reaksi, mohon tunggu...',ok:'Reaksi terkirim.',data:true,fields:[{key:'url',label:'Link postingan channel',req:true,max:300,val:'https://whatsapp.com/channel/',ph:'https://whatsapp.com/channel/XXXX/123'},{key:'reaction',label:'Emoji (1 saja)',req:true,max:60,val:'😂',ph:'😂'}]}),
canvasTool({id:'qr-code',name:'Pembuat QR Code',desc:'Ubah link atau teks apa saja menjadi gambar QR Code PNG berkualitas tinggi.',btn:'Buat QR Code',wait:'Membuat QR Code...',ok:'QR Code siap diunduh.',dl:'qrcode.png',fields:[{key:'text',label:'Target URL/Teks',req:true,max:1000,val:'https://gencipta.com',ph:'https://maliktools.biz.id atau teks bebas'}]}),
canvasTool({id:'brat-v1',name:'Brat Generator V1',desc:'Buat gambar teks gaya Brat (Charli XCX) dengan warna latar dan warna teks sesuka hati.',btn:'Buat gambar',wait:'Membuat gambar...',ok:'Gambar siap diunduh.',dl:'brat.png',fields:[{key:'text',label:'Teks',req:true,max:300,val:'Hello World',ph:'Halo, Malik Tools!'},{key:'background',label:'Warna latar (hex)',max:7,val:'#ffffff',ph:'#ffffff'},{key:'color',label:'Warna teks (hex)',max:7,val:'#000000',ph:'#000000'}]}),
canvasTool({id:'bratvid',name:'Brat Video Generator',desc:'Buat video teks gaya Brat (Charli XCX) dengan warna latar dan warna teks sesuka hati.',btn:'Buat video',wait:'Membuat video...',ok:'Video siap diunduh.',dl:'brat.mp4',video:true,fields:[{key:'text',label:'Teks',req:true,max:300,val:'Malik Ganteng',ph:'Malik Tools'},{key:'background',label:'Warna latar (hex)',max:7,val:'#ffffff',ph:'#ffffff'},{key:'color',label:'Warna teks (hex)',max:7,val:'#000000',ph:'#000000'}]}),
canvasTool({id:'fake-channel',name:'Fake Channel WhatsApp',desc:'Buat mockup halaman Info Saluran WhatsApp iOS dengan foto profil, nama saluran, jumlah pengikut, dan jam status bar.',btn:'Buat mockup',wait:'Membuat mockup...',ok:'Mockup siap diunduh.',dl:'saluran.png',fields:[{key:'avatar',label:'Foto profil',photo:true,req:true},{key:'name',label:'Nama saluran',req:true,max:60,ph:'Malik Tools'},{key:'followers',label:'Pengikut',req:true,max:20,val:'3.621',ph:'12.345'},{key:'time',label:'Jam status bar',req:true,max:8,time:true,ph:'13.10'}]}),
canvasTool({id:'fake-call',name:'Fake Call WhatsApp',desc:'Buat mockup layar panggilan WhatsApp iOS dengan foto profil, nama kontak, dan durasi panggilan.',btn:'Buat mockup',wait:'Membuat mockup...',ok:'Mockup siap diunduh.',dl:'panggilan.png',fields:[{key:'avatar',label:'Foto profil',photo:true,req:true},{key:'name',label:'Nama kontak',req:true,max:60,ph:'Malik Tools'},{key:'duration',label:'Durasi panggilan',req:true,max:10,val:'01:00:39',ph:'01:00:39'}]}),
canvasTool({id:'jarvis-meme',name:'Jarvis Meme',desc:'Buat meme Jarvis dengan teks sendiri. Teks otomatis dibungkus dan disesuaikan ukurannya.',btn:'Buat meme',wait:'Membuat meme...',ok:'Meme siap diunduh.',dl:'jarvis-meme.png',fields:[{key:'text',label:'Teks meme',req:true,max:300,val:'Jarvis, tolong diapakan dulu apa itu biar ga apa kali',ph:'Jarvis, tolong buatkan website Malik Tools'}]}),
canvasTool({id:'igqc',name:'Instagram Quick Chat',desc:'Buat mockup menu pesan Instagram (Quick Chat) dengan pesan, gambar, jam menu, dan bar reaksi emoji. Semua isian opsional, isi minimal satu.',btn:'Buat mockup',wait:'Membuat mockup...',ok:'Mockup siap diunduh.',dl:'igqc.png',fields:[{key:'text',label:'Pesan',max:300,ph:'Malik Tools bikin semua jadi gampang 🔥'},{key:'image',label:'Gambar (opsional)',photo:true},{key:'time',label:'Jam menu',max:20,ph:'SAB 15.28'}]}),
canvasTool({id:'iqc-dark',name:'IQC Dark',desc:'Buat kartu kutipan chat bertema gelap dengan pesan, gambar opsional, dan jam.',btn:'Buat gambar',wait:'Membuat gambar...',ok:'Gambar siap diunduh.',dl:'iqc-dark.png',fields:[{key:'text',label:'Pesan',req:true,max:300,ph:'Halo, ini Malik Tools!'},{key:'image',label:'Gambar (opsional)',photo:true},{key:'time',label:'Jam',max:20,time:true,ph:'20.20'}]}),
canvasTool({id:'fake-ff4',name:'Fake FF Squad 4',desc:'Buat gambar gaya Free Fire dengan empat nickname pilihanmu.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'fake-ff4.png',fields:[{key:'nickname1',label:'Nickname 1',req:true},{key:'nickname2',label:'Nickname 2',req:true},{key:'nickname3',label:'Nickname 3',req:true},{key:'nickname4',label:'Nickname 4',req:true}]}),
canvasTool({id:'fake-ff5',name:'Fake FF Squad 5',desc:'Buat gambar gaya Free Fire dengan lima nickname pilihanmu.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'fake-ff5.png',fields:[{key:'nickname1',label:'Nickname 1',req:true},{key:'nickname2',label:'Nickname 2',req:true},{key:'nickname3',label:'Nickname 3',req:true},{key:'nickname4',label:'Nickname 4',req:true},{key:'nickname5',label:'Nickname 5',req:true}]}),
canvasTool({id:'fake-ffduo',name:'Fake FF Duo',desc:'Buat gambar gaya Free Fire dengan dua nickname pilihanmu.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'fake-ffduo.png',fields:[{key:'nickname1',label:'Nickname 1',req:true},{key:'nickname2',label:'Nickname 2',req:true}]}),
canvasTool({id:'fake-ffold',name:'Fake FF Lama',desc:'Buat gambar gaya Free Fire lama dengan username pilihanmu.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'fake-ffold.png',fields:[{key:'username',label:'Username',req:true}]}),
canvasTool({id:'duar-viral',name:'Duar Viral',desc:'Tempel fotomu ke latar ledakan api ala meme viral. Latar foto dihapus otomatis, hasil siap diunduh.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'duar-viral.jpg',fields:[{key:'url',label:'Gambar',photo:true,req:true}]}),
canvasTool({id:'to-figure',name:'To Figure',desc:'Ubah fotomu jadi figur koleksi di atas meja dengan AI. Hasil PNG siap diunduh. Prosesnya bisa sampai satu menit.',btn:'Jadikan figur',wait:'Membuat figur, bisa sampai satu menit...',ok:'Figur siap diunduh.',dl:'to-figure.png',fields:[{key:'image',label:'Foto',photo:true,req:true}]}),
{id:'remini-video',name:'Remini Video',desc:'Perjelas video buram jadi lebih bagus dengan AI. Video maksimal 120 detik dan 100 MB; hasil dicek otomatis sampai selesai.',
 html:()=>`<label for="rvp">Video</label><label class="drop" id="rvd" for="rvp">${svg(IC.up)}<span><b>Pilih video dari perangkat</b><span id="rvi">MP4, MOV, atau WebM, maksimal 100 MB dan 120 detik.</span></span></label><input id="rvp" type="file" accept="video/mp4,video/quicktime,video/webm">
<label for="rvu">Atau link video</label><input id="rvu" type="url" inputmode="url" autocomplete="off" placeholder="https://contoh.com/video.mp4">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">Perjelas video</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),fi=$(r,'#rvi'),fl=$(r,'#rvp'),dz=$(r,'#rvd'),h=fi.textContent;
  let run=0;
  fl.onchange=()=>{const x=fl.files[0];dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+mb(x.size):h};
  const bad=t=>{m.className='msg bad';m.textContent=t};
  const fail=(t,c)=>{res.innerHTML='';go.disabled=false;m.className='msg bad';m.textContent=t||'Gagal.';if(c===401&&!/Masuk dulu/.test(t||''))$(r,'#ac').style.display='block'};
  const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
  const show=link=>{const http=/^https?:/.test(link),dlh=http?'/api/dl?u='+encodeURIComponent(link)+'&n='+encodeURIComponent('remini-video.mp4'):link;
   res.innerHTML=`<div class="out"><div class="cmp"><figure><video src="${esc(link)}" controls playsinline preload="metadata" style="width:100%;border-radius:12px;background:#000"></video><figcaption>Hasil</figcaption></figure></div><div class="row"><a class="btn primary dlb" id="dl" href="${esc(dlh)}" download="remini-video.mp4">${DLI}Unduh Video</a><button id="cp">Salin link</button></div></div>`;
   const cp=$(r,'#cp');if(cp)cp.onclick=x=>copy(link,x.target);const dl=$(r,'#dl');
   if(dl&&http)dl.onclick=async ev=>{ev.preventDefault();const t=dl.innerHTML;dl.textContent='Mengunduh...';try{const q=await fetch(dlh,{credentials:'same-origin'});if(!q.ok)throw 0;const bl=await q.blob(),a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='remini-video.mp4';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}catch(e){window.open(link,'_blank','noopener')}dl.innerHTML=t}};
  const retryUi=(job,code)=>{go.disabled=false;m.className='msg';m.textContent='Video masih diproses di server. Job: '+job+'. Coba cek lagi sebentar lagi.';
   res.innerHTML=`<div class="out"><div class="row"><button class="primary" id="rvc">Cek hasil lagi</button></div></div>`;$(r,'#rvc').onclick=()=>poll(job,code)};
  const poll=async(job,code)=>{const my=++run;go.disabled=true;res.innerHTML=skx('remini-video');const t0=Date.now();
   while(Date.now()-t0<12*60e3){
    if(my!==run||!r.isConnected)return;
    m.className='msg';m.textContent='Memproses video... '+Math.round((Date.now()-t0)/1000)+' dtk. Jangan tutup halaman ini.';
    await sleep(6000);if(my!==run||!r.isConnected)return;
    const j=await api('remini-video','',code,'',{job});
    if(my!==run)return;
    if(!j.ok)return fail(j.error,j.code);
    const d=j.data||{};
    if(d.hasil){go.disabled=false;m.className='msg good';m.textContent='Video siap diunduh.';return show(d.hasil)}}
   retryUi(job,code)};
  go.onclick=async()=>{const code=$(r,'#k').value,file=fl.files[0],v=$(r,'#rvu').value.trim();
   if(!file&&!/^https?:\/\//i.test(v))return bad('Pilih video atau isi link yang diawali https://');
   if(file&&!(/^video\//i.test(file.type)||/\.(mp4|mov|webm)$/i.test(file.name)))return bad('File harus berupa video (MP4, MOV, atau WebM).');
   if(file&&file.size>VIDBIG)return bad('Video maksimal 100 MB.');
   go.disabled=true;res.innerHTML='';m.className='msg';run++;
   let url=v;
   if(file){const blob=file.type?file:new Blob([file],{type:/\.mov$/i.test(file.name)?'video/quicktime':/\.webm$/i.test(file.name)?'video/webm':'video/mp4'});
    m.textContent='Mengunggah '+mb(blob.size)+'...';let lastP=Date.now(),pc=0;const wd=setInterval(()=>{if(Date.now()-lastP>30000)m.textContent='Mengunggah '+mb(blob.size)+' ('+pc+'%)... koneksi lambat, mohon tunggu atau coba pakai Wi-Fi.'},5000);
    const up=blob.size>VIDMAX?await uploadVideoBig(blob,code,p=>{if(p!==pc)lastP=Date.now();pc=p;m.textContent='Mengunggah '+mb(blob.size)+' ('+p+'%)...'}).finally(()=>clearInterval(wd)):await upload(blob,code).finally(()=>clearInterval(wd));
    if(!up.ok)return fail(up.error,up.code);url=up.url}
   m.textContent='Mengirim video ke server...';
   const j=await api('remini-video','',code,'',{url});
   if(!j.ok)return fail(j.error,j.code);
   const d=j.data||{};
   if(d.hasil){go.disabled=false;m.className='msg good';m.textContent='Video siap diunduh.';return show(d.hasil)}
   if(!d.job)return fail('Provider tidak mengirim ID job. Coba lagi sebentar lagi.');
   poll(d.job,code)}}},
canvasTool({id:'autotrace',name:'Foto ke XML (Auto Trace)',desc:'Ubah foto jadi vektor. Hasilnya bisa diunduh sebagai XML Alight Motion atau SVG.',btn:'Trace foto',wait:'Menelusuri bentuk foto, mohon tunggu...',ok:'Vektor siap diunduh.',dl:'autotrace.svg',asInput:true,xml:true,fields:[{key:'url',label:'Gambar',photo:true,req:true}]}),
canvasTool({id:'remini',name:'Remini Foto',desc:'Perjelas dan pertajam foto buram jadi lebih bagus, resolusi naik 2x. Bisa dibandingkan dengan foto asli.',btn:'Perjelas foto',wait:'Memperjelas foto, mohon tunggu...',ok:'Foto yang diperjelas siap diunduh.',dl:'remini.jpg',ba:true,lbl:'REMINI',fields:[{key:'url',label:'Gambar',photo:true,req:true}]}),
canvasTool({id:'hd-gambar',name:'HD Gambar',desc:'Perbesar dan pertajam foto jadi 2x lebih jernih dengan AI. Hasil PNG, bisa dibandingkan dengan foto asli.',btn:'Jadikan HD',wait:'Memperjelas foto, mohon tunggu...',ok:'Foto HD siap diunduh.',dl:'hd-gambar.png',ba:true,lbl:'HD',fields:[{key:'url',label:'Gambar',photo:true,req:true}]}),
canvasTool({id:'hapus-background',name:'Hapus Latar Foto',desc:'Hapus latar belakang foto otomatis dan hasilkan PNG transparan.',btn:'Hapus background',wait:'Menghapus background, mohon tunggu...',ok:'Gambar transparan siap diunduh.',dl:'hapus-background.png',ba:true,chk:true,lbl:'TRANSPARAN',fields:[{key:'url',label:'Gambar',photo:true,req:true}]}),
canvasTool({id:'auvalys-poster',name:'Auvalys Poster',desc:'Buat poster Auvalys dari foto dan daftar lagu (maksimal 5). Foto bisa dipilih dari perangkat atau lewat link, hasil siap diunduh.',btn:'Buat poster',wait:'Membuat poster, mohon tunggu...',ok:'Poster siap diunduh.',dl:'auvalys-poster.jpg',fields:[{key:'songs',label:'Daftar lagu (pisahkan dengan |, maksimal 5)',req:true,max:400,ph:'Amnesia|Closer'},{key:'imageUrl',label:'Foto (opsional)',photo:true}]}),
canvasTool({id:'auralys-v2',name:'Auralys V2',desc:'Buat poster Auralys dari foto dan 1 sampai 4 lagu Spotify (link atau judul). Foto bisa dipilih dari perangkat atau lewat link, versi dan rasio bisa diatur.',btn:'Buat poster',wait:'Membuat poster, mohon tunggu...',ok:'Poster siap diunduh.',dl:'auralys-v2.png',fields:[{key:'imageUrl',label:'Foto',photo:true,req:true},{key:'spotify1',label:'Lagu 1 (link atau judul)',req:true,max:300,ph:'Contoh: Amnesia Al-Ghazali'},{key:'spotify2',label:'Lagu 2 (opsional)',max:300,ph:'Contoh: Closer The Chainsmokers'},{key:'spotify3',label:'Lagu 3 (opsional)',max:300,ph:'Link Spotify atau judul lagu'},{key:'spotify4',label:'Lagu 4 (opsional)',max:300,ph:'Link Spotify atau judul lagu'},{key:'version',label:'Versi (opsional, bawaan orbit)',max:30,val:'orbit',ph:'orbit'},{key:'ratio',label:'Rasio (opsional, bawaan 9:16)',max:10,val:'9:16',ph:'9:16'}]}),
canvasTool({id:'ketagihan',name:'Meme Ketagihan',desc:'Buat meme thumbnail "ketagihan" dengan judul dan deskripsi sendiri. Hasil siap diunduh.',btn:'Buat meme',wait:'Membuat meme, mohon tunggu...',ok:'Meme siap diunduh.',dl:'ketagihan.png',fields:[{key:'title',label:'Judul',req:true,max:120,val:'viber coder?',ph:'Ketagihan Malik Tools?'},{key:'description',label:'Deskripsi (opsional)',max:200,val:'vibe coder',ph:'pakai tools gratis tiap hari'},{key:'Format',label:'Format (opsional, bawaan png)',max:5,val:'png',ph:'png'}]}),
canvasTool({id:'peak',name:'Thumbnail Kok Bisa',desc:'Bikin thumbnail YouTube gaya "Kok Bisa? - Seberapa Peak ..." dari teks. Hasil gambar PNG 1080x1920, siap diunduh.',btn:'Buat thumbnail',wait:'Membuat thumbnail, mohon tunggu...',ok:'Thumbnail siap diunduh.',dl:'peak-thumbnail.png',fields:[{key:'text',label:'Teks',req:true,max:120,ph:'Seberapa Peak Malik Tools?'},{key:'channel',label:'Channel (opsional)',max:40,ph:'Malik Tools'},{key:'views',label:'Views (opsional)',max:20,ph:'1,2 jt x ditonton'},{key:'time',label:'Waktu (opsional)',max:20,ph:'2 hari lalu'}]}),
canvasTool({id:'lirik-code',name:'Lirik Code Video',desc:'Judul lagu jadi video lirik gaya ngetik kode (editor gelap, nomor baris, if/else, try/catch, for, function) lengkap dengan audio. Hasil video MP4.',btn:'Buat video',wait:'Merender video, bisa sampai 1 menit...',ok:'Video siap diunduh.',dl:'lirik-code.mp4',video:true,fields:[{key:'title',label:'Judul lagu (+ artis)',max:150,ph:'closer the chainsmokers'},{key:'audio',label:'Link audio mp3 (opsional)',max:2000,ph:'https://cdn.example.com/lagu.mp3'},{key:'duration',label:'Durasi video (5-60 detik)',max:3,val:'30',ph:'30'},{key:'start',label:'Mulai dari detik (opsional)',max:8,ph:'otomatis'},{key:'fade',label:'Geser lirik, detik (opsional)',max:8,ph:'-1.5 atau 2'},{key:'lyrics',label:'Lirik format LRC (opsional)',area:true,max:6000,ph:'[00:12.50] Selamat datang di Malik Tools'}]}),
canvasTool({id:'ktj',name:'Kartu Keterangan Jomok',desc:'Kartu parodi Kekaisaran Rongawi. Semua isian opsional, yang kosong diisi acak.',btn:'Buat kartu',wait:'Membuat kartu...',ok:'Kartu siap diunduh.',dl:'ktj.png',fields:[{key:'name',label:'Nama',max:40,ph:'Budi Santoso'},{key:'age',label:'Umur (18-37)',max:2,ph:'21'},{key:'title',label:'Gelar Rongawi',max:40,ph:'Jomok Sejati, JMK5'},{key:'city',label:'Domisili',max:60,ph:'Robogor, Kekaisaran Rongawi'},{key:'level',label:'Level jomok (0-10)',max:2,ph:'7'},{key:'note',label:'Keterangan',max:50,ph:'Jomok sejati, amanah'},{key:'status',label:'Status kartu',max:24,ph:'terverifikasi'},{key:'memo',label:'Catatan petugas',max:300,ph:'Telah diperiksa oleh tim KKJ'},{key:'foto',label:'Foto (opsional)',photo:true},{key:'seed',label:'Seed (kunci hasil acak)',max:40,ph:'abc123'}]}),
canvasTool({id:'profile-ff',name:'Profil Free Fire V2',desc:'Buat gambar profil Free Fire MAX dari template: isi nama, region, level, like, UID, dan bio.',btn:'Buat gambar',wait:'Membuat gambar...',ok:'Gambar siap diunduh.',dl:'profile-ff.png',fields:[{key:'nama',label:'Nama',req:true,max:24,ph:'Malik Tools'},{key:'region',label:'Region',req:true,max:30,ph:'Indonesia',val:'Indonesia'},{key:'lv',label:'Level',req:true,max:3,ph:'90'},{key:'like',label:'Like',req:true,max:9,ph:'1000'},{key:'id',label:'UID',req:true,max:12,ph:'1234567890'},{key:'bio',label:'Bio (opsional)',max:100,ph:'Main bareng Malik Tools'}]}),
canvasTool({id:'music-card',name:'Music Card V2',desc:'Buat kartu pemutar musik dari judul lagu dan nama artis. Cover diambil otomatis, hasil siap diunduh.',btn:'Buat kartu',wait:'Membuat kartu...',ok:'Kartu siap diunduh.',dl:'music-card.png',fields:[{key:'lagu',label:'Judul lagu',req:true,max:100,ph:'amnesia'},{key:'artis',label:'Artis (opsional)',max:100,ph:'Al-Ghazali'}]}),
canvasTool({id:'quote-card',name:'Kartu Quote IG',desc:'Tulis teks pendek di atas latar tetap jadi kartu kutipan ala status WA/IG. Latar selalu sama, yang bisa diganti hanya teksnya.',btn:'Buat gambar',wait:'Membuat gambar...',ok:'Gambar siap diunduh.',dl:'quote-card.jpg',fields:[{key:'text',label:'Teks',req:true,max:200,ph:'Malik Tools bikin hidup lebih gampang'},{key:'bold',label:'Gaya teks',select:[['0','Normal'],['1','Tebal']]},{key:'template',label:'Template',select:[['','Default'],['1','Template 1 (asli)'],['2','Template 2'],['3','Template 3 (ayam)'],['4','Template 4'],['5','Template 5']]}]}),
canvasTool({id:'carbon',name:'Carbon Code',desc:'Ubah potongan kode menjadi gambar bersyntax highlight bergaya Carbon. Prosesnya bisa sampai 15 detik.',btn:'Buat gambar',wait:'Membuat gambar, mohon tunggu...',ok:'Gambar siap diunduh.',dl:'carbon.png',fields:[{key:'code',label:'Kode',req:true,area:true,max:5000,val:"console.log('Hello Carbon!');",ph:'console.log("Halo, Malik Tools!")'}]}),
linkTool({id:'soundcloud-dl',name:'SoundCloud Player',dl:true,ic:'link',gi:'play',chips:[['play','Putar langsung'],['music','Unduh MP3 bila ada']],desc:'Putar lagu SoundCloud langsung di sini lewat pemutar resmi. Bila provider menyediakan file MP3, tombol unduh ikut muncul.',label:'Link SoundCloud',ph:'https://soundcloud.com/...',btn:'Putar lagu'}),
linkTool({id:'dailymotion-dl',name:'Dailymotion Downloader',dl:true,ic:'link',chips:[['hd','1080p, 720p, 480p'],['video','Judul dan durasi']],desc:'Ambil link unduh video Dailymotion publik dalam beberapa kualitas (1080p, 720p, 480p) beserta judul dan durasi.',label:'Link Dailymotion',ph:'https://www.dailymotion.com/video/...',btn:'Ambil video'}),
linkTool({id:'tiktok-dl',name:'TikTok Downloader',dl:true,ic:'link',chips:[['drop','Tanpa watermark'],['hd','Kualitas HD'],['music','Audio MP3']],desc:'Unduh video TikTok tanpa watermark, termasuk versi HD dan audio MP3.',label:'Link TikTok',ph:'https://vt.tiktok.com/...',btn:'Ambil video'}),
{id:'tiktok-dl2',name:'TikTok Downloader V2',desc:'Unduh video TikTok tanpa watermark lewat jalur Nexa: pilih MP4, MP4 HD, atau audio MP3.',html:tk2Html,init:tk2Init},
{id:'am-preset',name:'Preset AM dari TikTok',desc:'Cari link preset Alight Motion (XML dan 5MB) dari komentar, balasan, dan bio video TikTok.',html:ampHtml,init:r=>ampInit(r,'am-preset')},
{id:'anime-search',name:'Cari Anime',desc:'Cari anime berdasarkan judul dari Otakudesu, lengkap dengan poster, rating, status, genre, dan tombol tonton.',html:aniHtml,init:aniInit},
{id:'anime-ongoing',name:'Anime Sedang Tayang',desc:'Daftar anime yang sedang tayang dari Otakudesu, lengkap dengan poster, episode terbaru, dan hari rilis.',html:()=>ongHtml('anime-ongoing'),init:r=>ongInit(r,'anime-ongoing')},
{id:'anime-completed',name:'Anime Tamat',desc:'Daftar anime yang sudah tamat dari Otakudesu, lengkap dengan poster, jumlah episode, dan rating.',html:()=>ongHtml('anime-completed'),init:r=>ongInit(r,'anime-completed')},
{id:'anime-episode',name:'Episode Anime',desc:'Ambil server streaming, mirror, dan link unduhan satu episode anime dari Otakudesu lewat slug atau link episode.',html:()=>epHtml('anime-episode'),init:r=>epInit(r,'anime-episode')},
{id:'anime-batch',name:'Batch Anime',desc:'Ambil link unduhan batch (seluruh episode dalam satu paket) dari Otakudesu lewat slug atau link batch.',html:()=>epHtml('anime-batch'),init:r=>epInit(r,'anime-batch')},
{id:'am-cari',name:'Cari Preset AM',desc:'Cari preset Alight Motion (5MB dan XML) lewat kata kunci, dari video TikTok atau YouTube. Hasil lengkap dengan thumbnail, kreator, dan tombol unduh.',html:amcHtml,init:amcInit},
{id:'komik-search',name:'Cari Komik',desc:'Cari komik berdasarkan judul dari Komikindo, lengkap dengan cover, rating, dan tombol baca.',html:kmkHtml,init:kmkInit},
{id:'mangaplus',name:'MangaPlus',desc:'Daftar beranda MangaPlus: update 24 jam, chapter terbaru, dan ranking judul, lengkap dengan cover dan tombol baca.',html:mpHtml,init:mpInit},
linkTool({id:'open-graph',name:'Cek Preview Link',desc:'Ambil metadata Open Graph sebuah situs: judul, deskripsi, gambar pratinjau, dan favicon.',label:'Link situs',ph:'https://maliktools.biz.id',btn:'Ambil metadata',nolink:true}),
linkTool({id:'cek-situs',name:'Cek Status Situs',desc:'Periksa apakah sebuah situs online: status HTTP, waktu respons, redirect, dan masa berlaku SSL.',label:'Alamat situs',ph:'maliktools.biz.id atau https://maliktools.biz.id',btn:'Periksa situs',nolink:true,text:true}),
{id:'konversi-gambar',name:'Konversi Gambar',desc:'Ubah format gambar (JPG, PNG, WebP), kecilkan ukuran file, atau atur lebar. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label class="drop" id="cvd" for="cvf">${svg(IC.up)}<span><b>Pilih gambar dari perangkat</b><span id="cvi">JPG, PNG, atau WebP, sampai 50 MB.</span></span></label><input id="cvf" type="file" accept="image/*">
<label for="cvt">Format hasil</label><select id="cvt"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select>
<label for="cvq">Kualitas JPG dan WebP: <span id="cvqv">80</span>%</label><input id="cvq" type="range" min="30" max="100" value="80">
<label for="cvw">Lebar maksimal (px), kosongkan jika tidak diubah</label><input id="cvw" type="number" inputmode="numeric" min="16" max="8000" placeholder="contoh: 1080">
<div class="row"><button class="primary" id="go">Konversi</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const f=$(r,'#cvf'),dz=$(r,'#cvd'),fi=$(r,'#cvi'),h0=fi.textContent,m=$(r,'#m'),res=$(r,'#res'),q=$(r,'#cvq'),qv=$(r,'#cvqv');let prev='';
  q.oninput=()=>{qv.textContent=q.value};
  f.onchange=()=>{const x=f.files[0];dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+mb(x.size):h0};
  $(r,'#go').onclick=async()=>{const x=f.files[0],bad=t=>{m.className='msg bad';m.textContent=t};
   if(!x)return bad('Pilih gambar dulu.');
   if(!/^image\/(jpeg|png|webp)$/.test(x.type))return bad('Format harus JPG, PNG, atau WebP.');
   if(x.size>MAXIN)return bad('Ukuran gambar maksimal 50 MB.');
   m.className='msg';m.textContent='Memproses...';
   try{const bm=await createImageBitmap(x);let w=bm.width,hh=bm.height;const mw=parseInt($(r,'#cvw').value,10);if(mw>0&&mw<w){hh=Math.max(1,Math.round(hh*mw/w));w=mw}
    const cv=document.createElement('canvas');cv.width=w;cv.height=hh;const cx=cv.getContext('2d'),type=$(r,'#cvt').value;
    if(type==='image/jpeg'){cx.fillStyle='#fff';cx.fillRect(0,0,w,hh)}
    cx.drawImage(bm,0,0,w,hh);if(bm.close)bm.close();
    const blob=await new Promise(ok=>cv.toBlob(ok,type,q.value/100));if(!blob)throw new Error('x');
    if(prev)URL.revokeObjectURL(prev);prev=URL.createObjectURL(blob);
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type],base=(x.name.replace(/\.[^.]+$/,'')||'gambar').slice(0,60),
     diff=blob.size<x.size?'hemat '+Math.round((1-blob.size/x.size)*100)+'%':'lebih besar '+Math.round((blob.size/x.size-1)*100)+'%';
    res.innerHTML=`<div class="out"><div class="cmp"><figure><img src="${prev}" alt="Hasil konversi"><figcaption>${w} x ${hh} px · ${mb(blob.size)} (${diff})</figcaption></figure></div><div class="row"><a class="btn primary dlb" href="${prev}" download="${esc(base)}.${ext}">${DLI}Unduh ${ext.toUpperCase()}</a></div></div>`;
    m.textContent='Selesai. Ukuran awal '+mb(x.size)+'.'}
   catch(e){res.innerHTML='';bad('Gambar tidak bisa diproses. Coba file lain.')}}}},
{id:'am-find',name:'Preset AM dari Komentar',desc:'Cari link preset Alight Motion di komentar dan balasan sebuah video TikTok. Prosesnya bisa sampai satu menit.',html:ampHtml,init:r=>ampInit(r,'am-find')},
{id:'template-viral',name:'Template AM Viral',desc:'Daftar template viral Alight Motion: judul, rasio, durasi, jumlah slot, dan paket proyek. Dimuat bertahap dengan tombol Muat lagi.',html:tvHtml,init:tvInit},
{id:'preset-xml',name:'Preset AM 5MB ke XML',desc:'Ambil file XML beserta media (gambar, video, audio) dari link share preset Alight Motion 5MB, lengkap dengan pratinjau audio dan tombol unduh.',html:pxmHtml,init:pxmInit},
linkTool({id:'am-data',name:'Data Preset AM',desc:'Ambil metadata proyek, UID, dan PID dari link share Alight Motion. Berguna untuk analisis atau pengelolaan preset.',label:'Link share Alight Motion',ph:'https://alightcreative.com/am/share/u/.../p/...',btn:'Ambil data',nolink:true}),
promptTool({id:'image-to-prompt',name:'Gambar ke Prompt',desc:'Analisis sebuah gambar lalu hasilkan prompt teks AI yang detail untuk menggambarkannya.',btn:'Buat prompt',wait:'Menganalisis gambar, mohon tunggu...'}),
{id:'getcontact-start',name:'GetContact Verifikasi',desc:'Mulai verifikasi GetContact lewat WhatsApp: dapatkan link dan kode, lalu kirim pesan yang sudah disiapkan dari nomor yang sama.',
 html:()=>`<label for="ph">Nomor WhatsApp</label><input id="ph" type="tel" inputmode="tel" autocomplete="off" placeholder="+6281234567890">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">Mulai verifikasi</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res'),ph=$(r,'#ph'),bad=t=>{m.className='msg bad';m.textContent=t};let tm=0;
  const run=async()=>{const v=ph.value.trim();if(!/^\+?[\d\s().-]{8,20}$/.test(v))return bad('Isi nomor WhatsApp, contoh +6281234567890 atau 081234567890.');
   clearInterval(tm);go.disabled=true;m.className='msg';m.textContent='Memulai verifikasi...';res.innerHTML='';
   const j=await api('getcontact-start',v,$(r,'#k').value);go.disabled=false;
   if(!j.ok){bad(j.error||'Gagal.');if(j.code===401&&!/Masuk dulu/.test(j.error||''))$(r,'#ac').style.display='block';return}
   const d=j.data||{},link=String(j.link||''),kode=String(d.kode||'');
   if(!/^https:\/\//.test(link)||!kode)return bad('Provider tidak mengirim link verifikasi. Coba lagi.');
   m.className='msg good';m.textContent='Verifikasi dimulai. Kirim pesan WhatsApp-nya sebelum waktu habis.';
   const end=Date.now()+(+d.berlaku_detik||900)*1e3;
   res.innerHTML=`<div class="out rescard"><div class="rch"><span class="rck">✓</span><b>Siap dikirim</b></div><ul class="rcl"><li><span>Nomor</span><b>${esc(d.nomor||v)}</b></li><li><span>Kode</span><b style="word-break:break-all;user-select:text;-webkit-user-select:text">${esc(kode)}</b></li><li><span>Berlaku</span><b id="gcx">-</b></li>${d.flow_id?`<li><span>Flow ID</span><b style="word-break:break-all;user-select:text;-webkit-user-select:text">${esc(d.flow_id)}</b></li>`:''}</ul><p class="sub" style="margin:10px 0">Ketuk Buka WhatsApp, kirim pesan yang sudah terisi tanpa diubah dari nomor yang sama, lalu kembali ke aplikasi GetContact.</p><div class="row"><a class="btn primary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Buka WhatsApp</a><button type="button" id="cpk">Salin kode</button><button type="button" id="cpl">Salin link</button></div></div>`;
   $(r,'#cpk').onclick=e=>copy(kode,e.target);$(r,'#cpl').onclick=e=>copy(link,e.target);
   const cx=$(r,'#gcx'),tick=()=>{if(!cx.isConnected){clearInterval(tm);return}const s=Math.max(0,Math.ceil((end-Date.now())/1e3));cx.textContent=s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Habis, ulangi dari awal';if(!s)clearInterval(tm)};tick();tm=setInterval(tick,1000)};
  go.onclick=run;ph.onkeydown=ev=>{if(ev.key==='Enter')run()}}},
{id:'bypass-cf',name:'Bypass Turnstile',desc:'Buat token Cloudflare Turnstile yang valid untuk sebuah situs. Token sekali pakai dan cepat kedaluwarsa, jadi langsung dipakai.',
 html:()=>`<label for="u">Link situs target</label><input id="u" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://maliktools.biz.id/">
<label for="sk">Site key (opsional)</label><input id="sk" type="text" maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="0x4AAAAAAA...">
<div id="ac"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button class="primary" id="go">Buat token</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const go=$(r,'#go'),m=$(r,'#m'),res=$(r,'#res');
  const run=async()=>{const u=$(r,'#u').value.trim(),sk=$(r,'#sk').value.trim();
   if(!/^https?:\/\//i.test(u)){m.className='msg bad';m.textContent='Isi link situs yang diawali https://';return}
   go.disabled=true;m.className='msg';m.textContent='Membuat token, biasanya 5 sampai 15 detik...';res.innerHTML='';
   const f={url:u};if(sk)f.sitekey=sk;
   const j=await api('bypass-cf','',$(r,'#k').value,'',f);go.disabled=false;
   if(!j.ok){m.className='msg bad';m.textContent=j.error||'Gagal.';if(j.code===401&&!/Masuk dulu/.test(j.error||''))$(r,'#ac').style.display='block';return}
   const d=j.data||{};m.className='msg good';m.textContent='Token siap. Langsung pakai sebelum kedaluwarsa.';
   res.innerHTML=`<div class="out"><code style="display:block;word-break:break-all;max-height:9em;overflow:auto">${esc(d.token||'')}</code><div class="row"><button class="primary" id="cp">Salin token</button></div>${d.mode||d.durasi?`<dl>${d.mode?`<dt>Mode</dt><dd>${esc(d.mode)}</dd>`:''}${d.durasi?`<dt>Durasi</dt><dd>${esc(d.durasi)}</dd>`:''}</dl>`:''}</div>`;
   $(r,'#cp').onclick=x=>copy(d.token||'',x.target)};
  go.onclick=run;$(r,'#u').onkeydown=ev=>{if(ev.key==='Enter')run()}}},
{id:'link-wa',name:'Link WhatsApp',desc:'Buat link chat WhatsApp dengan pesan yang sudah terisi. Diproses di browser.',
 html:()=>`<label for="n">Nomor WhatsApp</label>
<div class="phone"><span class="cc">+62</span><input id="n" inputmode="tel" autocomplete="off" placeholder="812 3456 7890"></div>
<label for="t">Pesan (opsional)</label><textarea id="t" maxlength="500" placeholder="Tulis pesan pembuka..."></textarea>
<div class="chips" id="ch"><button type="button">Halo, saya mau tanya</button><button type="button">Mau order</button><button type="button">Info harga dong</button></div>
<div class="wa"><div class="hd"><b id="pn">+62 ...</b><span>online</span></div><div class="bd"><p class="bub" id="pv"></p></div></div>
<div class="out"><code id="o">Isi nomor untuk membuat link.</code><div class="row"><button class="primary" id="cp">Salin link</button><a class="btn wag" id="op" target="_blank" rel="noopener noreferrer" href="#">Buka WhatsApp</a></div></div>`,
 init:r=>{const n=$(r,'#n'),t=$(r,'#t'),o=$(r,'#o'),op=$(r,'#op'),pv=$(r,'#pv'),pn=$(r,'#pn');let url='';
  const up=()=>{let d=n.value.replace(/\D/g,'');if(d.startsWith('0'))d='62'+d.slice(1);else if(!d.startsWith('62'))d='62'+d;
   const ok=d.length>=10&&d.length<=15&&n.value.replace(/\D/g,'').length>0;
   url=ok?'https://wa.me/'+d+(t.value?'?text='+encodeURIComponent(t.value):''):'';
   o.textContent=url||'Isi nomor untuk membuat link.';op.href=url||'#';op.setAttribute('aria-disabled',url?'false':'true');
   pn.textContent=ok?'+'+d.replace(/^(\d{2})(\d{3})(\d{4})(\d*)$/,'$1 $2-$3-$4').replace(/-$/,''):'+62 ...';
   pv.textContent=t.value||'Pesan kamu tampil di sini';pv.classList.toggle('ph',!t.value)};
  n.oninput=t.oninput=up;
  $(r,'#ch').onclick=e=>{if(e.target.tagName==='BUTTON'){t.value=e.target.textContent;up()}};
  $(r,'#cp').onclick=e=>{if(url)copy(url,e.target)};up()}},
{id:'kompres-gambar',name:'Kompres Gambar',desc:'Kecilkan foto sampai di bawah batas ukuran yang kamu tentukan, misalnya 200 KB untuk formulir online. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label class="drop" id="kgd" for="kgf">${svg(IC.up)}<span><b>Pilih foto dari perangkat</b><span id="kgi">JPG, PNG, atau WebP, sampai 50 MB.</span></span></label><input id="kgf" type="file" accept="image/*">
<label for="kgs">Ukuran maksimal hasil (KB)</label><input id="kgs" type="number" inputmode="numeric" min="10" max="10000" value="200">
<div class="chips" id="kgc"><button type="button">100 KB</button><button type="button">200 KB</button><button type="button">500 KB</button><button type="button">1000 KB</button></div>
<label for="kgt">Format hasil</label><select id="kgt"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select>
<div class="row"><button class="primary" id="go">Kompres</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const f=$(r,'#kgf'),dz=$(r,'#kgd'),fi=$(r,'#kgi'),h0=fi.textContent,m=$(r,'#m'),res=$(r,'#res'),s=$(r,'#kgs');let prev='';
  const fs=n=>n>=1048576?mb(n):Math.round(n/1024)+' KB';
  f.onchange=()=>{const x=f.files[0];dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+fs(x.size):h0};
  $(r,'#kgc').onclick=e=>{if(e.target.tagName==='BUTTON')s.value=parseInt(e.target.textContent,10)};
  $(r,'#go').onclick=async()=>{const x=f.files[0],bad=t=>{m.className='msg bad';m.textContent=t};
   if(!x)return bad('Pilih foto dulu.');
   if(!/^image\/(jpeg|png|webp)$/.test(x.type))return bad('Format harus JPG, PNG, atau WebP.');
   if(x.size>MAXIN)return bad('Ukuran foto maksimal 50 MB.');
   const kb=parseInt(s.value,10);if(!(kb>=10&&kb<=10000))return bad('Isi batas ukuran antara 10 dan 10000 KB.');
   m.className='msg';m.textContent='Memproses...';res.innerHTML='';
   try{const bm=await createImageBitmap(x),type=$(r,'#kgt').value,target=kb*1024;let scale=1,out=null,ow=0,oh=0;
    for(let i=0;i<10&&!out;i++){
     const w=Math.max(16,Math.round(bm.width*scale)),h=Math.max(16,Math.round(bm.height*scale));
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');
     cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(bm,0,0,w,h);
     const enc=q=>new Promise(ok=>cv.toBlob(ok,type,q));
     let b=await enc(.92);
     if(b&&b.size<=target){out=b}
     else{let lo=.3,hi=.92,lb=await enc(lo);
      if(lb&&lb.size<=target){out=lb;for(let k=0;k<6;k++){const mid=(lo+hi)/2,mb2=await enc(mid);if(mb2&&mb2.size<=target){out=mb2;lo=mid}else hi=mid}}}
     if(out){ow=w;oh=h}else scale*=.8}
    if(bm.close)bm.close();
    if(!out)return bad('Batas '+kb+' KB terlalu kecil untuk foto ini. Coba naikkan batasnya.');
    if(prev)URL.revokeObjectURL(prev);prev=URL.createObjectURL(out);
    const ext=type==='image/webp'?'webp':'jpg',base=(x.name.replace(/\.[^.]+$/,'')||'foto').slice(0,60),
     diff=out.size<x.size?'hemat '+Math.round((1-out.size/x.size)*100)+'%':'tidak lebih kecil dari aslinya';
    res.innerHTML=`<div class="out"><div class="cmp"><figure><img src="${prev}" alt="Hasil kompres"><figcaption>${ow} x ${oh} px · ${fs(out.size)} (${diff})</figcaption></figure></div><div class="row"><a class="btn primary dlb" href="${prev}" download="${esc(base)}-kompres.${ext}">${DLI}Unduh ${ext.toUpperCase()}</a></div></div>`;
    m.textContent='Selesai. Ukuran awal '+fs(x.size)+', sekarang '+fs(out.size)+'.'}
   catch(e){bad('Foto tidak bisa diproses. Coba foto lain.')}}}},
{id:'svg-ke-xml',name:'SVG ke XML AM',desc:'Ubah file SVG atau foto berwarna (PNG, JPG, WebP) jadi layer vektor XML untuk Alight Motion: atur durasi, FPS, ukuran kanvas, jumlah warna, dan detail, lalu periksa layernya sebelum mengunduh. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label class="drop" id="sxd" for="sxf">${svg(IC.up)}<span><b>Pilih file SVG atau foto</b><span id="sxi">SVG, PNG, JPG, atau WebP, maksimal 10 MB. Teks, mask, dan filter di SVG dibaca otomatis lewat mode Render.</span></span></label><input id="sxf" type="file" accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp,text/xml,application/xml">
<div class="chips"><button type="button" id="sxs">Coba file contoh</button></div>
<div class="sxsec"><label for="sxt">Nama XML</label><input id="sxt" type="text" maxlength="60" autocomplete="off" spellcheck="false" placeholder="Otomatis dari nama file"><p class="hint" id="sxfn">Dipakai sebagai nama file dan judul proyek di Alight Motion.</p></div>
<div class="sx2"><div><label for="sxu">Durasi (detik)</label><input id="sxu" type="number" inputmode="decimal" min="0.5" max="600" step="0.5" value="3"></div><div><label for="sxp">FPS</label><select id="sxp"><option>24</option><option>25</option><option selected>30</option><option>50</option><option>60</option></select></div></div>
<label for="sxc">Ukuran kanvas</label><select id="sxc"><option value="auto">Otomatis (ikuti SVG)</option><option value="1080x1080">1080 x 1080 (1:1)</option><option value="1080x1920">1080 x 1920 (9:16)</option><option value="1920x1080">1920 x 1080 (16:9)</option><option value="custom">Kustom</option></select>
<div id="sxw" hidden><label for="sxx">Lebar (px)</label><input id="sxx" type="number" inputmode="numeric" min="16" max="8192" value="1080"><label for="sxy">Tinggi (px)</label><input id="sxy" type="number" inputmode="numeric" min="16" max="8192" value="1080"></div>
<div id="sxo" hidden><label for="sxk">Jumlah warna</label><select id="sxk"><option>8</option><option>12</option><option>16</option><option selected>24</option><option>32</option><option>48</option><option>64</option><option>96</option><option>128</option></select>
<label for="sxq">Detail</label><select id="sxq"><option value="rendah">Ringan (cepat, file kecil)</option><option value="sedang" selected>Sedang</option><option value="tinggi">Tinggi (lambat, file besar)</option></select>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sxb" checked> Ilustrasi bersih (warna rata, tanpa pinggiran piksel)</label>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sxg" checked> Pertahankan garis tipis (outline)</label>
<p class="msg">Foto dipecah jadi bentuk berwarna yang bertumpuk. Makin banyak warna dan detail, makin mirip aslinya tapi makin berat di Alight Motion.</p></div>
<details class="sxadv"><summary>Pengaturan lanjutan</summary><label for="sxh">Bentuk berlubang</label><select id="sxh"><option value="pecah">Pecah per bidang (seperti file contoh)</option><option value="jembatan">Jembatan (1 layer per bentuk)</option></select>
<label for="sxm">Cara membaca SVG</label><select id="sxm"><option value="auto" selected>Otomatis (vektor presisi bila bisa, render bila SVG memakai teks, mask, atau filter)</option><option value="render">Render dulu lalu trace (hasil sama dengan tampilan SVG, bersih seperti foto)</option><option value="vektor">Vektor langsung (garis, gradasi, dan clip-path dibaca presisi)</option></select>
<label for="sxs">Penyederhanaan titik</label><select id="sxs"><option value="0.2" selected>Otomatis (titik sejajar dan rapat digabung)</option><option value="0.5">Kuat (lebih ringan, sedikit kurang halus)</option><option value="0">Mati (titik apa adanya)</option></select><label for="sxr">Warna gradasi</label><select id="sxr"><option value="sedang" selected>Sedang (pita warna bertumpuk)</option><option value="tinggi">Halus (lapisan lebih banyak)</option><option value="rendah">Ringan (lapisan sedikit)</option><option value="rata">Warna rata-rata (1 warna per bentuk)</option></select>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sxe" checked> Rapikan vektor dobel (buang bentuk kembar dan yang tertutup penuh, tampilan tetap sama)</label></details>
<div class="row"><button class="primary" id="go">Buat XML</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const f=$(r,'#sxf'),dz=$(r,'#sxd'),fi=$(r,'#sxi'),h0=fi.textContent,m=$(r,'#m'),res=$(r,'#res'),cs=$(r,'#sxc');let url='',useSample=false,defName='',curUpd=null;
  const nm=$(r,'#sxt'),fnl=$(r,'#sxfn'),cleanName=()=>nm.value.replace(/[\u0000-\u001f]/g,'').trim().slice(0,60),
   fname=()=>((cleanName()||defName||'xml').replace(/[\\\/:*?"<>|]+/g,'-').trim()||'xml'),
   refName=()=>{const n=cleanName()||defName;fnl.textContent=n?'Disimpan sebagai '+fname()+'.xml, juga jadi judul proyek di Alight Motion.':'Dipakai sebagai nama file dan judul proyek di Alight Motion.'};
  nm.oninput=()=>{refName();if(curUpd)curUpd()};
  cs.onchange=()=>{$(r,'#sxw').hidden=cs.value!=='custom'};
  const showOpt=()=>{const x=f.files[0],sm=$(r,'#sxm').value,on=isImg(x)||(!!x&&sm!=='vektor');$(r,'#sxo').hidden=!on;if(on){$(r,'#sxh').value=isImg(x)||sm==='render'?'jembatan':'pecah';if(!isImg(x))$(r,'#sxq').value='tinggi'}};
  $(r,'#sxm').onchange=showOpt;
  const isImg=x=>!!x&&(/^image\/(png|jpe?g|webp)$/.test(x.type)||/\.(png|jpe?g|webp)$/i.test(x.name));
  f.onchange=()=>{const x=f.files[0];useSample=false;defName=x?x.name.replace(/\.[^.]+$/,'').replace(/[^\w\- ]+/g,'-').trim().slice(0,40):'';nm.placeholder=defName||'Otomatis dari nama file';refName();dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+(x.size>=1048576?mb(x.size):Math.round(x.size/1024)+' KB'):h0;showOpt()};
  $(r,'#sxs').onclick=()=>{f.value='';defName='contoh';nm.placeholder='contoh';refName();$(r,'#sxo').hidden=true;useSample=true;dz.classList.add('on');fi.textContent='contoh.svg (file contoh)';m.className='msg';m.textContent='File contoh dipilih. Ketuk Buat XML.'};
  $(r,'#go').onclick=async()=>{const x=f.files[0],bad=t=>{m.className='msg bad';m.textContent=t};
   if(!x&&!useSample)return bad('Pilih file SVG atau foto dulu.');
   const ras=isImg(x);
   if(x&&!ras&&!/\.svg$/i.test(x.name)&&x.type!=='image/svg+xml')return bad('Formatnya harus SVG, PNG, JPG, atau WebP.');
   if(x&&x.size>10*1048576)return bad('Ukuran file maksimal 10 MB.');
   const dur=parseFloat($(r,'#sxu').value);if(!(dur>=0.5&&dur<=600))return bad('Durasi antara 0,5 dan 600 detik.');
   let cw=0,ch=0;if(cs.value==='custom'){cw=parseInt($(r,'#sxx').value,10);ch=parseInt($(r,'#sxy').value,10);if(!(cw>=16&&cw<=8192&&ch>=16&&ch<=8192))return bad('Lebar dan tinggi kanvas antara 16 dan 8192 px.')}
   m.className='msg';m.textContent='Memproses...';res.innerHTML='';
   try{await loadMod('svgam');await new Promise(k=>setTimeout(k,30));
    const base=(x?x.name.replace(/\.[^.]+$/,''):'contoh').replace(/[^\w\- ]+/g,'-').trim().slice(0,40)||(ras?'foto':'svg'),ttl=(defName=base,cleanName()||base),opt={title:ttl,duration:dur,fps:parseInt($(r,'#sxp').value,10),canvas:cs.value,width:cw,height:ch,holes:$(r,'#sxh').value,grad:$(r,'#sxr').value,simp:parseFloat($(r,'#sxs').value),tidy:$(r,'#sxe').checked};
    let out=null,note='';
    const sm=$(r,'#sxm').value,UN={teks:'teks',gambar:'gambar',pola:'pola',clip:'clip-path rumit',mask:'mask',filter:'filter'};
    let rend=!ras&&!!x&&sm==='render';
    if(!ras&&!!x&&sm==='auto'){let vo=null;
     try{vo=SVGAM.convert(await x.text(),Object.assign({},opt,{holes:'pecah'}))}catch(_){}
     if(vo&&!vo.unsupported.length)out=vo;
     else{rend=true;opt.holes='jembatan';note=vo?'SVG ini memakai '+vo.unsupported.map(k=>UN[k]||k).join(', ')+', jadi dibaca lewat mode Render supaya hasilnya sama dengan tampilan aslinya.':'SVG ini tidak punya bentuk yang bisa dibaca langsung, jadi dibaca lewat mode Render.'}}
    if(!out&&(ras||rend)){
     const det=$(r,'#sxq').value,u=URL.createObjectURL(rend?new Blob([await x.text()],{type:'image/svg+xml'}):x);let im;
     try{im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(rend?'SVG tidak bisa dirender browser. Pastikan filenya SVG yang valid.':'Foto tidak bisa dibuka. Coba foto lain.'));i.src=u})}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}
     const iw=im.naturalWidth||1024,ih=im.naturalHeight||1024,sd=SVGAM.PHOTO_DETAIL[det].side,mx=Math.max(iw,ih),k=rend?sd/mx:(mx<sd*0.7?Math.min(3,sd*0.75/mx):Math.min(1,sd/mx)),W=Math.max(2,Math.round(iw*k)),H=Math.max(2,Math.round(ih*k)),c=document.createElement('canvas');
     c.width=W;c.height=H;const cx=c.getContext('2d',{willReadFrequently:true});
    cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(im,0,0,W,H);
     out=await SVGAM.fromImageAsync(cx.getImageData(0,0,W,H).data,W,H,Object.assign(opt,{colors:parseInt($(r,'#sxk').value,10),detail:det,bersih:$(r,'#sxb').checked,ink:$(r,'#sxg').checked&&!$(r,'#sxb').checked,srcW:iw,srcH:ih,onStep:t=>{m.textContent=t}}))}
    else if(!out)out=SVGAM.convert(x?await x.text():SVGAM.SAMPLE,opt);
    if(note)out.warnings.unshift(note);
    const md=out.model,st=out.stats;
    const sw=l=>{const a=parseInt(l.fill.slice(1,3),16)/255;return 'rgba('+parseInt(l.fill.slice(3,5),16)+','+parseInt(l.fill.slice(5,7),16)+','+parseInt(l.fill.slice(7,9),16)+','+a+')'};
    res.innerHTML=`<div class="out"><div class="chk" style="border-radius:12px;overflow:hidden"><canvas id="sxv" style="display:block;width:100%;height:auto" aria-label="Pratinjau hasil"></canvas></div>
<div class="sxst" id="sxz"></div><p class="msg" id="sxn"></p>${out.warnings.length?'<div class="sxwn" role="note"><b>Catatan</b><ul>'+out.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>':''}
<p class="sxlh"><b>Layer (${md.layers.length})</b><span>${md.layers.length>1?'Centang yang mau dibawa ke Alight Motion':'Akan dibawa ke Alight Motion'}</span></p>
<div id="sxl" class="sxly">${md.layers.map((l,i)=>`<label class="sxr">${md.layers.length>1?`<input type="checkbox" data-i="${i}" checked>`:''}<i class="sxsw" style="--c:${sw(l)}"></i><span class="sxrn">${esc(l.label)}</span><small>${l.rings.length} bidang · ${l.rings.reduce((s,q)=>s+q.length,0)} titik</small></label>`).join('')}</div>
<div class="row"><a class="btn primary dlb" id="sxa" href="#">${DLI}Unduh XML</a></div>
<p class="msg">Impor file XML ke Alight Motion, lalu periksa bentuk, warna, dan urutan layer. ${ras||rend?'Hasil berupa bentuk berwarna datar bertumpuk, jadi gradasi halus tampak seperti poster.':'Garis (stroke, termasuk putus-putus), gradasi, dan clip-path ikut diubah. Teks, mask, dan filter tidak, pakai mode Otomatis atau Render untuk SVG seperti itu.'}</p></div>`;
    const cv=$(res,'#sxv'),sc=Math.min(1,900/Math.max(md.width,md.height));cv.width=Math.round(md.width*sc);cv.height=Math.round(md.height*sc);
    const dl=$(res,'#sxa'),info=$(res,'#sxn');
    const upd=()=>{md.title=cleanName()||defName;const cx=cv.getContext('2d');cx.clearRect(0,0,cv.width,cv.height);SVGAM.draw(cx,md,sc);
     const on=md.layers.filter(l=>l.on!==false);if(url)URL.revokeObjectURL(url);
     if(!on.length){dl.removeAttribute('href');dl.classList.add('off');dl.style.opacity='.45';dl.style.pointerEvents='none';info.textContent='Pilih minimal satu layer.';return}
     const xml=SVGAM.toXML(md);url=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));dl.href=url;dl.download=fname()+'.xml';dl.classList.remove('off');dl.style.opacity='';dl.style.pointerEvents='';
     info.textContent='';$(res,'#sxz').innerHTML=[[md.width+' x '+md.height,'Kanvas'],[Math.round(md.totalTime/10)/100+' dtk','Durasi'],[md.fps,'FPS'],[on.length,'Layer'],[on.reduce((s,l)=>s+l.rings.length,0),'Bidang'],[on.reduce((s,l)=>s+l.rings.reduce((a,q)=>a+q.length,0),0),'Titik'],[Math.max(1,Math.round(xml.length/1024))+' KB','Ukuran XML']].map(q=>'<div><b>'+q[0]+'</b><span>'+q[1]+'</span></div>').join('');dl.lastChild.textContent='Unduh '+fname()+'.xml'};
    $(res,'#sxl').onchange=e=>{const i=e.target.dataset&&e.target.dataset.i;if(i===undefined)return;md.layers[+i].on=e.target.checked;upd()};
    curUpd=upd;upd();m.textContent='Selesai. '+st.layers+' layer, '+st.pieces+' bidang.'}
   catch(e){bad(e&&e.message&&!/^Modul /.test(e.message)?e.message:'SVG tidak bisa diproses. Coba file lain atau muat ulang halaman.')}}}},
{id:'ss-ke-xml',name:'Screenshot ke XML AM',desc:'Ubah screenshot (PNG, JPG, WebP) menjadi layer vektor berwarna untuk Alight Motion. OCR dan teks tambahan tersedia secara opsional. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label class="drop" id="ssd" for="ssf">${svg(IC.up)}<span><b>Pilih screenshot</b><span id="ssi">PNG, JPG, atau WebP, maksimal 10 MB.</span></span></label><input id="ssf" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">
<div class="sxsec"><label for="sst">Teks (1 baris)</label><input id="sst" type="text" maxlength="80" autocomplete="off" placeholder="Tulis teks tambahan (opsional)" value=""><p class="hint">Jadi layer teks terpisah di Alight Motion, jadi isinya bisa diganti kapan saja.</p></div>
<div class="sx2"><div><label for="ssc">Warna teks</label><input id="ssc" type="color" value="#ffffff" style="height:44px;padding:4px"></div><div><label for="ssp">Posisi teks</label><select id="ssp"><option value="atas">Atas</option><option value="tengah">Tengah</option><option value="bawah" selected>Bawah</option></select></div></div>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="ssy"> Sertakan layer teks tambahan</label>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sso"> Baca teks otomatis (OCR) jadi layer teks terpisah</label><p class="hint">Opsional. OCR bisa salah membaca tulisan dan tidak mempertahankan font atau ukuran aslinya. Untuk hasil yang paling mendekati screenshot, biarkan OCR mati. Jika diaktifkan, teks hasil OCR bisa diedit tetapi tampilannya dapat berbeda. Pertama kali perlu internet untuk mengunduh mesin OCR (beberapa MB).</p>
<div class="sxsec"><label for="ssn">Nama XML</label><input id="ssn" type="text" maxlength="60" autocomplete="off" spellcheck="false" placeholder="Otomatis dari nama file"><p class="hint" id="ssfn">Dipakai sebagai nama file dan judul proyek di Alight Motion.</p></div>
<div class="sx2"><div><label for="ssu">Durasi (detik)</label><input id="ssu" type="number" inputmode="decimal" min="0.5" max="600" step="0.5" value="3"></div><div><label for="ssr">FPS</label><select id="ssr"><option>24</option><option>25</option><option selected>30</option><option>50</option><option>60</option></select></div></div>
<label for="ssk">Ukuran kanvas</label><select id="ssk"><option value="auto">Otomatis (ikuti screenshot)</option><option value="1080x1920">1080 x 1920 (9:16)</option><option value="1080x1080">1080 x 1080 (1:1)</option><option value="1920x1080">1920 x 1080 (16:9)</option></select>
<label for="ssq">Kualitas vektor</label><select id="ssq"><option value="cepat">Ringan (cepat, file kecil)</option><option value="seimbang">Seimbang</option><option value="tajam" selected>Tajam (detail tinggi)</option><option value="maksimal">Maksimal (128 warna, kontur bersih, file sangat besar)</option></select>
<p class="msg">Mode Tajam mempertahankan detail lebih baik. Semua mode SS kini menonaktifkan lapisan garis tambahan agar tepi teks dan ikon tidak tergambar dua kali. Mode Maksimal memakai hingga 128 warna dan menjaga piksel sumber: gambar tidak diperbesar secara buatan, hanya diperkecil bila melewati batas ukuran atau 4 juta piksel. Karena tetap berupa vektor, hasil tidak selalu identik 100% dengan screenshot asli. OCR dan teks tambahan tetap opsional.</p>
<div class="row"><button class="primary" id="go">Buat XML</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const f=$(r,'#ssf'),dz=$(r,'#ssd'),fi=$(r,'#ssi'),h0=fi.textContent,m=$(r,'#m'),res=$(r,'#res'),nm=$(r,'#ssn'),fnl=$(r,'#ssfn');let url='',defName='',curUpd=null;
  const cleanName=()=>nm.value.replace(/[\u0000-\u001f]/g,'').trim().slice(0,60),fname=()=>((cleanName()||defName||'screenshot').replace(/[\\\/:*?"<>|]+/g,'-').trim()||'screenshot'),
   refName=()=>{const n=cleanName()||defName;fnl.textContent=n?'Disimpan sebagai '+fname()+'.xml, juga jadi judul proyek di Alight Motion.':'Dipakai sebagai nama file dan judul proyek di Alight Motion.'};
  nm.oninput=()=>{refName();if(curUpd)curUpd()};
  const loadOcr=()=>window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=()=>ok();s.onerror=()=>{s.remove();no(new Error('Mesin OCR gagal dimuat. Cek internet.'))};document.head.appendChild(s)});
  const ocrLines=async(c,W,H,say)=>{await loadOcr();const o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0);const d=g.getImageData(0,0,W,H),p=d.data;let sum=0,n=0;for(let i=0;i<p.length;i+=388){sum+=p[i]*.3+p[i+1]*.59+p[i+2]*.11;n++}
   const inv=sum/n<110;for(let i=0;i<p.length;i+=4){const y=p[i]*.3+p[i+1]*.59+p[i+2]*.11;p[i]=p[i+1]=p[i+2]=inv?255-y:y}g.putImageData(d,0,0);
   say('Menyiapkan OCR (pertama kali agak lama)...');const wk=await Tesseract.createWorker('ind+eng',1,{logger:q=>{if(q.status==='recognizing text')say('Membaca teks '+Math.round((q.progress||0)*100)+'%...')}});
   try{const r=await wk.recognize(o);return((r.data&&r.data.lines)||[]).map(l=>({text:l.text||'',conf:l.confidence||0,x0:l.bbox.x0,y0:l.bbox.y0,x1:l.bbox.x1,y1:l.bbox.y1,words:(l.words||[]).map(q=>({text:q.text,confidence:q.confidence,bbox:q.bbox}))}))}finally{try{await wk.terminate()}catch(e){}}};
  const txt=()=>({value:$(r,'#sst').value,color:$(r,'#ssc').value,pos:$(r,'#ssp').value,on:$(r,'#ssy').checked});
  ['#sst','#ssc','#ssp','#ssy'].forEach(s=>{const e=$(r,s);e.oninput=e.onchange=()=>{if(curUpd)curUpd()}});
  f.onchange=()=>{const x=f.files[0];defName=x?x.name.replace(/\.[^.]+$/,'').replace(/[^\w\- ]+/g,'-').trim().slice(0,40):'';nm.placeholder=defName||'Otomatis dari nama file';refName();dz.classList.toggle('on',!!x);fi.textContent=x?x.name+' · '+(x.size>=1048576?mb(x.size):Math.round(x.size/1024)+' KB'):h0};
  $(r,'#go').onclick=async()=>{const x=f.files[0],bad=t=>{m.className='msg bad';m.textContent=t};
   if(!x)return bad('Pilih screenshot dulu.');
   if(!/^image\/(png|jpe?g|webp)$/.test(x.type)&&!/\.(png|jpe?g|webp)$/i.test(x.name))return bad('Formatnya harus PNG, JPG, atau WebP.');
   if(x.size>10*1048576)return bad('Ukuran file maksimal 10 MB.');
   const dur=parseFloat($(r,'#ssu').value);if(!(dur>=0.5&&dur<=600))return bad('Durasi antara 0,5 dan 600 detik.');
   m.className='msg';m.textContent='Memproses...';res.innerHTML='';
   try{await loadMod('svgam');await new Promise(k=>setTimeout(k,30));
    const Q={cepat:{c:16,d:'sedang',t:0.7,s:1600,i:false},seimbang:{c:32,d:'tinggi',t:0.5,s:2400,i:false},tajam:{c:64,d:'tinggi',t:0.25,s:3000,i:false},maksimal:{c:128,d:'tinggi',t:0.14,s:3200,i:false,p:true,m:0.3}}[$(r,'#ssq').value]||{c:64,d:'tinggi',t:0.25,s:3000,i:true};
    const base=x.name.replace(/\.[^.]+$/,'').replace(/[^\w\- ]+/g,'-').trim().slice(0,40)||'screenshot',ttl=(defName=base,cleanName()||base);
    const u=URL.createObjectURL(x);let im;
    try{im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('Screenshot tidak bisa dibuka. Coba file lain.'));i.src=u})}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}
    const iw=im.naturalWidth||1024,ih=im.naturalHeight||1024,sd=Q.s,mx=Math.max(iw,ih),pixelCap=4000000,k=Math.min(1,sd/mx,Math.sqrt(pixelCap/(iw*ih))),W=Math.max(2,Math.round(iw*k)),H=Math.max(2,Math.round(ih*k)),c=document.createElement('canvas');
    c.width=W;c.height=H;const cx=c.getContext('2d',{willReadFrequently:true});cx.imageSmoothingEnabled=Q.p?false:k<1; if(k<1&&!Q.p)cx.imageSmoothingQuality='high';cx.drawImage(im,0,0,W,H);
    const imd=cx.getImageData(0,0,W,H);let items=[],ocrNote='';
    if($(r,'#sso').checked){try{const ln=await ocrLines(c,W,H,t=>{m.textContent=t});items=SVGAM.ocrPrepare(imd.data,W,H,ln);if(!items.length)ocrNote='OCR tidak menemukan tulisan yang jelas, jadi hasil dibuat tanpa layer teks OCR.'}catch(e){items=[];ocrNote='OCR gagal ('+(e&&e.message||'error')+'), hasil dibuat tanpa OCR.'}}
    if(items.length)$(r,'#ssy').checked=false;m.textContent='Membentuk vektor...';
    const out=await SVGAM.fromImageAsync(imd.data,W,H,{title:ttl,duration:dur,fps:parseInt($(r,'#ssr').value,10),canvas:$(r,'#ssk').value,holes:'jembatan',colors:Q.c,detail:Q.d,ui:true,uiTol:Q.t,uiPrecision:!!Q.p,uiMixed:Q.m,bersih:false,ink:Q.i,srcW:iw,srcH:ih,onStep:t=>{m.textContent=t}});
    const md=out.model,st=out.stats;md.text=txt();
    {const sc2=Math.min(md.width/W,md.height/H),ox=(md.width-W*sc2)/2,oy=(md.height-H*sc2)/2;md.texts=items.map(i=>({value:i.value,color:i.color,x:ox+i.cx*sc2,y:oy+i.cy*sc2,size:i.h*sc2,maxW:i.w*sc2*1.03,on:true}))}
    if(ocrNote)out.warnings.push(ocrNote);
    const sw=l=>{const a=parseInt(l.fill.slice(1,3),16)/255;return 'rgba('+parseInt(l.fill.slice(3,5),16)+','+parseInt(l.fill.slice(5,7),16)+','+parseInt(l.fill.slice(7,9),16)+','+a+')'};
    res.innerHTML=`<div class="out"><div class="chk" style="border-radius:12px;overflow:hidden"><canvas id="ssv" style="display:block;width:100%;height:auto" aria-label="Pratinjau hasil"></canvas></div>
<div class="sxst" id="ssz"></div><p class="msg" id="ssm"></p>${out.warnings.length?'<div class="sxwn" role="note"><b>Catatan</b><ul>'+out.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>':''}
<p class="sxlh"><b>Layer gambar (${md.layers.length})</b><span>${md.layers.length>1?'Centang yang mau dibawa ke Alight Motion':'Akan dibawa ke Alight Motion'}</span></p>
<div id="ssl" class="sxly">${md.layers.map((l,i)=>`<label class="sxr">${md.layers.length>1?`<input type="checkbox" data-i="${i}" checked>`:''}<i class="sxsw" style="--c:${sw(l)}"></i><span class="sxrn">${esc(l.label)}</span><small>${l.rings.length} bidang · ${l.rings.reduce((s,q)=>s+q.length,0)} titik</small></label>`).join('')}</div>
${md.texts.length?`<p class="sxlh"><b>Teks terbaca (${md.texts.length})</b><span>Perbaiki yang salah baca, hilangkan centang untuk membuang</span></p><div id="sst2" class="sxly">${md.texts.map((t,i)=>`<label class="sxr"><input type="checkbox" data-t="${i}" checked><input type="text" data-tv="${i}" value="${esc(t.value)}" maxlength="120" autocomplete="off" spellcheck="false" style="flex:1;min-width:0"><i class="sxsw" style="--c:${t.color}"></i></label>`).join('')}</div>`:''}
<div class="row"><a class="btn primary dlb" id="ssa" href="#">${DLI}Unduh XML</a></div>
<p class="msg">Impor file XML ke Alight Motion, lalu ketuk dua kali layer Teks untuk mengganti isinya. Ukuran dan font teks diatur di Alight Motion; pratinjau di atas hanya perkiraan. Bila Alight Motion gagal membuka file, hilangkan centang Sertakan layer teks lalu tambah teks sendiri di Alight Motion.</p></div>`;
    const cv=$(res,'#ssv'),sc=Math.min(1,900/Math.max(md.width,md.height));cv.width=Math.round(md.width*sc);cv.height=Math.round(md.height*sc);
    const dl=$(res,'#ssa'),info=$(res,'#ssm');
    const upd=()=>{md.title=cleanName()||defName;md.text=txt();const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);SVGAM.draw(g,md,sc);
     const on=md.layers.filter(l=>l.on!==false),hasT=md.text.on&&md.text.value.replace(/[\u0000-\u001f]/g,' ').trim()!=='';if(url)URL.revokeObjectURL(url);
     if(!on.length){dl.removeAttribute('href');dl.classList.add('off');dl.style.opacity='.45';dl.style.pointerEvents='none';info.textContent='Pilih minimal satu layer gambar.';return}
     const xml=SVGAM.toXML(md);url=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));dl.href=url;dl.download=fname()+'.xml';dl.classList.remove('off');dl.style.opacity='';dl.style.pointerEvents='';
     info.textContent=md.text.on&&!hasT?'Teks masih kosong, jadi layer teks tidak ikut dibuat.':'';
     $(res,'#ssz').innerHTML=[[md.width+' x '+md.height,'Kanvas'],[Math.round(md.totalTime/10)/100+' dtk','Durasi'],[md.fps,'FPS'],[on.length+(hasT?1:0)+(md.texts||[]).filter(t=>t.on!==false).length,'Layer'],[hasT?'1 baris':'Tidak','Teks'],[on.reduce((s,l)=>s+l.rings.reduce((a,q)=>a+q.length,0),0),'Titik'],[Math.max(1,Math.round(xml.length/1024))+' KB','Ukuran XML']].map(q=>'<div><b>'+q[0]+'</b><span>'+q[1]+'</span></div>').join('');dl.lastChild.textContent='Unduh '+fname()+'.xml'};
    const tl=$(res,'#sst2');if(tl){tl.onchange=e=>{const i=e.target.dataset&&e.target.dataset.t;if(i===undefined)return;md.texts[+i].on=e.target.checked;upd()};tl.oninput=e=>{const i=e.target.dataset&&e.target.dataset.tv;if(i===undefined)return;md.texts[+i].value=e.target.value;upd()}}
    $(res,'#ssl').onchange=e=>{const i=e.target.dataset&&e.target.dataset.i;if(i===undefined)return;md.layers[+i].on=e.target.checked;upd()};
    curUpd=upd;upd();m.textContent='Selesai. '+st.layers+' layer gambar'+(md.text.on?' + 1 layer teks':'')+'.'}
   catch(e){bad(e&&e.message&&!/^Modul /.test(e.message)?e.message:'Screenshot tidak bisa diproses. Coba file lain atau muat ulang halaman.')}}}},
{id:'kalkulator-cicilan',name:'Kalkulator Cicilan',desc:'Hitung cicilan bulanan KPR, kendaraan, atau pinjaman dengan bunga anuitas atau flat, lengkap dengan tabel angsuran. Diproses di browser.',
 html:()=>`<label for="cp">Harga atau jumlah pinjaman (Rp)</label><input id="cp" inputmode="numeric" autocomplete="off" placeholder="500.000.000">
<label for="cd">Uang muka: <span id="cdv">20</span>%</label><input id="cd" type="range" min="0" max="90" step="5" value="20">
<label for="cb">Bunga per tahun (%)</label><input id="cb" inputmode="decimal" autocomplete="off" value="8">
<label for="ct">Tenor (tahun)</label><input id="ct" type="number" inputmode="decimal" min="0.5" max="30" step="0.5" value="15">
<label for="cj">Jenis bunga</label><select id="cj"><option value="a">Anuitas atau efektif (KPR, bank)</option><option value="f">Flat (kendaraan, multiguna)</option></select>
<div class="row"><button class="primary" id="go">Hitung cicilan</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const p=$(r,'#cp'),d=$(r,'#cd'),m=$(r,'#m'),res=$(r,'#res');
  p.oninput=()=>{const v=p.value.replace(/\D/g,'').slice(0,13);p.value=v?Number(v).toLocaleString('id-ID'):''};
  d.oninput=()=>{$(r,'#cdv').textContent=d.value};
  $(r,'#go').onclick=()=>{const bad=t=>{m.className='msg bad';m.textContent=t;res.innerHTML=''};
   const price=Number(p.value.replace(/\D/g,'')),dp=Number(d.value),rate=parseFloat($(r,'#cb').value.replace(',','.')),yrs=parseFloat($(r,'#ct').value),flat=$(r,'#cj').value==='f';
   if(!(price>0))return bad('Isi harga atau jumlah pinjaman dulu.');
   if(!(rate>=0&&rate<=100))return bad('Bunga harus antara 0 dan 100 persen per tahun.');
   if(!(yrs>=0.5&&yrs<=30))return bad('Tenor harus antara 0,5 dan 30 tahun.');
   const n=Math.round(yrs*12),loan=price*(1-dp/100),i=rate/100/12;let pmt;
   if(flat)pmt=(loan+loan*(rate/100)*(n/12))/n;else pmt=i===0?loan/n:loan*i/(1-Math.pow(1+i,-n));
   const total=pmt*n,bunga=total-loan;let bal=loan,rows='';
   for(let k=1;k<=Math.min(12,n);k++){const it=flat?loan*rate/100/12:bal*i,pr=pmt-it;bal=Math.max(0,bal-pr);rows+=`<tr><td>${k}</td><td>${rp(Math.round(pr))}</td><td>${rp(Math.round(it))}</td><td>${rp(Math.round(bal))}</td></tr>`}
   m.className='msg';m.textContent='';
   res.innerHTML=`<div class="out"><p class="hint" style="margin:0">Cicilan per bulan selama ${n} bulan</p><p style="font-size:28px;font-weight:800;margin:4px 0 12px">${rp(Math.round(pmt))}</p>
<table class="ktb"><tr><th>Pinjaman</th><td>${rp(Math.round(loan))}</td></tr><tr><th>Uang muka</th><td>${rp(Math.round(price-loan))}</td></tr><tr><th>Total bunga</th><td>${rp(Math.round(bunga))}</td></tr><tr><th>Total yang dibayar</th><td>${rp(Math.round(total))}</td></tr></table>
<details style="margin-top:12px"><summary>Tabel angsuran 12 bulan pertama</summary><div style="overflow-x:auto"><table class="ktb"><tr><th>Bulan</th><th>Pokok</th><th>Bunga</th><th>Sisa</th></tr>${rows}</table></div></details>
<p class="hint" style="margin:12px 0 0">Ini perkiraan. Biaya provisi, administrasi, dan asuransi dari bank belum dihitung.</p></div>`}}},
{id:'generator-password',name:'Pembuat Password',desc:'Buat password acak yang kuat dengan panjang dan jenis karakter pilihanmu. Dibuat di perangkatmu, tidak dikirim ke server.',
 html:()=>`<label for="gl">Panjang: <span id="glv">16</span> karakter</label><input id="gl" type="range" min="8" max="64" value="16">
<label><input type="checkbox" id="gu" checked> Huruf besar (A-Z)</label>
<label><input type="checkbox" id="gk" checked> Huruf kecil (a-z)</label>
<label><input type="checkbox" id="gn" checked> Angka (0-9)</label>
<label><input type="checkbox" id="gs" checked> Simbol (!@#$)</label>
<label><input type="checkbox" id="gm"> Hindari karakter mirip (0, O, 1, l, I)</label>
<div class="out"><code id="o"></code><p class="hint" id="st" style="margin:0 0 12px"></p><div class="row"><button class="primary" id="cp">Salin password</button><button id="rg" type="button">Buat ulang</button></div></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const o=$(r,'#o'),st=$(r,'#st'),m=$(r,'#m'),L=$(r,'#gl');let pw='';
  const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n};
  const gen=()=>{let sets=[['gu','ABCDEFGHIJKLMNOPQRSTUVWXYZ'],['gk','abcdefghijklmnopqrstuvwxyz'],['gn','0123456789'],['gs','!@#$%^&*()-_=+[]{};:,.?']].filter(x=>$(r,'#'+x[0]).checked).map(x=>x[1]);
   if($(r,'#gm').checked)sets=sets.map(s=>s.replace(/[0O1lI|]/g,''));
   if(!sets.length){pw='';o.textContent='Pilih minimal satu jenis karakter.';st.textContent='';return}
   m.textContent='';const len=+L.value,pool=sets.join(''),c=sets.map(s=>s[rnd(s.length)]);
   while(c.length<len)c.push(pool[rnd(pool.length)]);
   for(let i=c.length-1;i>0;i--){const j=rnd(i+1);[c[i],c[j]]=[c[j],c[i]]}
   pw=c.join('');o.textContent=pw;
   const bits=Math.round(len*Math.log2(pool.length));st.textContent='Kekuatan: '+(bits<40?'lemah':bits<60?'cukup':bits<80?'kuat':'sangat kuat')+' (sekitar '+bits+' bit)'};
  L.oninput=()=>{$(r,'#glv').textContent=L.value;gen()};
  r.querySelectorAll('input[type=checkbox]').forEach(c=>c.onchange=gen);
  $(r,'#rg').onclick=gen;
  $(r,'#cp').onclick=e=>{if(pw)copy(pw,e.target)};gen()}},
{id:'pengubah-satuan',name:'Pengubah Satuan',desc:'Ubah satuan panjang, berat, suhu, volume, luas, kecepatan, data, dan waktu dengan cepat. Diproses di browser.',
 html:()=>`<label for="uk">Jenis</label><select id="uk"></select>
<label for="uv">Nilai</label><input id="uv" inputmode="decimal" autocomplete="off" value="1">
<label for="ua">Dari</label><select id="ua"></select>
<label for="ub">Ke</label><select id="ub"></select>
<div class="row"><button type="button" id="sw">Tukar satuan</button></div>
<div class="out"><code id="o"></code><div class="row"><button class="primary" id="cp">Salin hasil</button></div></div>`,
 init:r=>{const U={'Panjang':[['mm',.001],['cm',.01],['m',1],['km',1000],['inci',.0254],['kaki',.3048],['yard',.9144],['mil',1609.344]],
   'Berat':[['mg',1e-6],['g',.001],['kg',1],['ton',1000],['ons',.0283495],['pon (lb)',.45359237]],
   'Suhu':[['Celsius'],['Fahrenheit'],['Kelvin']],
   'Volume':[['ml',.001],['liter',1],['m³',1000],['sendok teh',.00492892],['sendok makan',.0147868],['cangkir',.236588],['galon AS',3.78541]],
   'Luas':[['cm²',1e-4],['m²',1],['hektare',1e4],['km²',1e6],['are',100],['kaki²',.092903],['acre',4046.86]],
   'Kecepatan':[['m/s',1],['km/jam',1/3.6],['mil/jam',.44704],['knot',.514444]],
   'Data':[['bit',.125],['byte',1],['KB',1024],['MB',1048576],['GB',1073741824],['TB',1099511627776]],
   'Waktu':[['detik',1],['menit',60],['jam',3600],['hari',86400],['minggu',604800],['bulan (30 hari)',2592000],['tahun (365 hari)',31536000]]};
  const k=$(r,'#uk'),a=$(r,'#ua'),b=$(r,'#ub'),v=$(r,'#uv'),o=$(r,'#o');let out='';
  k.innerHTML=Object.keys(U).map(x=>`<option>${x}</option>`).join('');
  const fill=()=>{const h=U[k.value].map((x,i)=>`<option value="${i}">${esc(x[0])}</option>`).join('');a.innerHTML=h;b.innerHTML=h;b.value=U[k.value].length>1?'1':'0';calc()};
  const fmt=n=>Number(n.toPrecision(10)).toLocaleString('id-ID',{maximumFractionDigits:8});
  const calc=()=>{const x=parseFloat(v.value.replace(',','.'));if(!isFinite(x)){out='';o.textContent='Isi nilai angka.';return}
   const s=U[k.value],i=+a.value,j=+b.value;let y;
   if(k.value==='Suhu'){const c=i===0?x:i===1?(x-32)*5/9:x-273.15;y=j===0?c:j===1?c*9/5+32:c+273.15}
   else y=x*s[i][1]/s[j][1];
   out=fmt(y)+' '+s[j][0];o.textContent=fmt(x)+' '+s[i][0]+' = '+out};
  k.onchange=fill;a.onchange=b.onchange=v.oninput=calc;
  $(r,'#sw').onclick=()=>{const t=a.value;a.value=b.value;b.value=t;calc()};
  $(r,'#cp').onclick=e=>{if(out)copy(out,e.target)};fill()}},
{id:'hitung-kata',name:'Hitung Kata',desc:'Hitung kata, karakter, kalimat, dan perkiraan waktu baca dari teks. Bisa juga mengubah huruf besar atau kecil. Diproses di browser.',
 html:()=>`<label for="t">Teks</label><textarea id="t" rows="8" placeholder="Tempel atau ketik teks di sini..."></textarea>
<div class="chips" id="hc"><button type="button" data-a="u">HURUF BESAR</button><button type="button" data-a="l">huruf kecil</button><button type="button" data-a="t">Kapital Tiap Kata</button><button type="button" data-a="s">Rapikan spasi</button></div>
<div class="out"><table class="ktb"><tr><th>Kata</th><td id="w">0</td></tr><tr><th>Karakter</th><td id="c">0</td></tr><tr><th>Karakter tanpa spasi</th><td id="cs">0</td></tr><tr><th>Kalimat</th><td id="k">0</td></tr><tr><th>Paragraf</th><td id="p">0</td></tr><tr><th>Waktu baca</th><td id="rt">0 detik</td></tr></table></div>`,
 init:r=>{const t=$(r,'#t');
  const up=()=>{const s=t.value,w=(s.trim().match(/\S+/g)||[]).length,sec=Math.round(w/200*60);
   $(r,'#w').textContent=w.toLocaleString('id-ID');$(r,'#c').textContent=s.length.toLocaleString('id-ID');$(r,'#cs').textContent=s.replace(/\s/g,'').length.toLocaleString('id-ID');
   $(r,'#k').textContent=(s.match(/[^.!?\n]+[.!?]*/g)||[]).filter(x=>/\w/.test(x)).length;
   $(r,'#p').textContent=s.split(/\n\s*\n/).filter(x=>x.trim()).length;
   $(r,'#rt').textContent=sec<60?sec+' detik':Math.floor(sec/60)+' menit '+(sec%60)+' detik'};
  t.oninput=up;
  $(r,'#hc').onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;let s=t.value;
   if(a==='u')s=s.toUpperCase();else if(a==='l')s=s.toLowerCase();
   else if(a==='t')s=s.toLowerCase().replace(/(^|\s)(\S)/g,(_,x,y)=>x+y.toUpperCase());
   else s=s.replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
   t.value=s;up()};up()}},
{id:'kalkulator-zakat',name:'Kalkulator Zakat',desc:'Hitung zakat penghasilan, zakat maal (tabungan dan harta), atau zakat emas berdasarkan nisab 85 gram emas. Diproses di browser.',
 html:()=>`<label for="zj">Jenis zakat</label><select id="zj"><option value="p">Zakat penghasilan</option><option value="m">Zakat maal (tabungan dan harta)</option><option value="e">Zakat emas</option></select>
<label for="zg">Harga emas per gram hari ini (Rp)</label><input id="zg" inputmode="numeric" autocomplete="off" placeholder="1.500.000">
<div id="zf-p"><label for="zp">Penghasilan per bulan (Rp)</label><input id="zp" inputmode="numeric" autocomplete="off" placeholder="10.000.000"><label for="zb">Bonus atau penghasilan lain per bulan (Rp)</label><input id="zb" inputmode="numeric" autocomplete="off" placeholder="0"></div>
<div id="zf-m" hidden><label for="zh">Total harta yang sudah dimiliki 1 tahun (Rp)</label><input id="zh" inputmode="numeric" autocomplete="off" placeholder="150.000.000"><label for="zu">Utang yang jatuh tempo (Rp)</label><input id="zu" inputmode="numeric" autocomplete="off" placeholder="0"></div>
<div id="zf-e" hidden><label for="zw">Emas yang disimpan 1 tahun (gram)</label><input id="zw" inputmode="decimal" autocomplete="off" placeholder="100"></div>
<div class="row"><button class="primary" id="go">Hitung zakat</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const m=$(r,'#m'),res=$(r,'#res'),j=$(r,'#zj');
  ['#zg','#zp','#zb','#zh','#zu'].forEach(x=>fmtIn($(r,x)));
  j.onchange=()=>{['p','m','e'].forEach(k=>{$(r,'#zf-'+k).hidden=k!==j.value});res.innerHTML='';m.textContent=''};
  $(r,'#go').onclick=()=>{const bad=t=>{m.className='msg bad';m.textContent=t;res.innerHTML=''};
   const gold=numVal($(r,'#zg'));if(!(gold>0))return bad('Isi harga emas per gram dulu. Cek harga terbaru di situs toko emas.');
   const nisab=85*gold,k=j.value;let basis,limit,label,zakat,wajib,note;
   if(k==='p'){basis=numVal($(r,'#zp'))+numVal($(r,'#zb'));if(!(basis>0))return bad('Isi penghasilan per bulan.');limit=nisab/12;label='Penghasilan per bulan';wajib=basis>=limit;zakat=basis*.025;note='Nisab per bulan dihitung dari nisab setahun (85 gram emas) dibagi 12.'}
   else if(k==='m'){basis=numVal($(r,'#zh'))-numVal($(r,'#zu'));if(!(basis>0))return bad('Isi total harta, dikurangi utang yang jatuh tempo.');limit=nisab;label='Harta bersih';wajib=basis>=limit;zakat=basis*.025;note='Harta wajib sudah dimiliki penuh selama satu tahun (haul).'}
   else{const w=parseFloat($(r,'#zw').value.replace(',','.'));if(!(w>0))return bad('Isi jumlah emas dalam gram.');basis=w;limit=85;label='Emas';wajib=w>=85;zakat=w*.025*gold;note='Emas wajib sudah disimpan selama satu tahun (haul).'}
   m.className='msg';m.textContent='';
   const fb=k==='e'?basis.toLocaleString('id-ID')+' gram':rp(Math.round(basis)),fl=k==='e'?'85 gram':rp(Math.round(limit));
   res.innerHTML=`<div class="out"><p class="hint" style="margin:0">${wajib?'Zakat yang perlu dikeluarkan':'Belum mencapai nisab'}</p><p style="font-size:28px;font-weight:800;margin:4px 0 12px">${wajib?(k==='e'?rp(Math.round(zakat)):rp(Math.round(zakat))):'Rp0'}</p>
<table class="ktb"><tr><th>${label}</th><td>${fb}</td></tr><tr><th>Batas nisab</th><td>${fl}</td></tr><tr><th>Nisab setahun (85 g emas)</th><td>${rp(Math.round(nisab))}</td></tr><tr><th>Tarif</th><td>2,5%</td></tr></table>
<p class="hint" style="margin:12px 0 0">${note} Ini perkiraan. Untuk kepastian, tanyakan ke BAZNAS atau lembaga zakat terdekat.</p></div>`}}},
{id:'tanda-tangan',name:'Pembuat Tanda Tangan',desc:'Gambar tanda tangan dengan jari atau mouse, lalu unduh sebagai PNG berlatar transparan yang dipotong rapi. Diproses di perangkatmu.',
 html:()=>`<canvas id="sg" width="720" height="280" style="width:100%;aspect-ratio:720/280;background:#fff;border-radius:12px;touch-action:none;display:block;cursor:crosshair" aria-label="Area menggambar tanda tangan"></canvas>
<label for="sc">Warna tinta</label><select id="sc"><option value="#111111">Hitam</option><option value="#1e3a8a">Biru tua</option><option value="#7f1d1d">Merah tua</option></select>
<label for="sw">Ketebalan: <span id="swv">4</span></label><input id="sw" type="range" min="2" max="10" value="4">
<div class="row"><button class="primary" id="dl">Unduh PNG</button><button type="button" id="cl">Hapus</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#sg'),cx=cv.getContext('2d'),m=$(r,'#m');let on=false,last=null,box=null;
  const pos=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height]};
  const st=()=>{cx.strokeStyle=$(r,'#sc').value;cx.lineWidth=+$(r,'#sw').value*1.6;cx.lineCap='round';cx.lineJoin='round'};
  const mark=p=>{const w=cx.lineWidth;box=box?[Math.min(box[0],p[0]-w),Math.min(box[1],p[1]-w),Math.max(box[2],p[0]+w),Math.max(box[3],p[1]+w)]:[p[0]-w,p[1]-w,p[0]+w,p[1]+w]};
  cv.onpointerdown=e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);on=true;st();last=pos(e);mark(last);cx.beginPath();cx.arc(last[0],last[1],cx.lineWidth/2,0,7);cx.fillStyle=cx.strokeStyle;cx.fill();m.textContent=''};
  cv.onpointermove=e=>{if(!on)return;const p=pos(e);cx.beginPath();cx.moveTo(last[0],last[1]);cx.lineTo(p[0],p[1]);cx.stroke();mark(p);last=p};
  cv.onpointerup=cv.onpointercancel=()=>{on=false};
  $(r,'#sw').oninput=()=>{$(r,'#swv').textContent=$(r,'#sw').value};
  $(r,'#cl').onclick=()=>{cx.clearRect(0,0,cv.width,cv.height);box=null;m.textContent=''};
  $(r,'#dl').onclick=()=>{if(!box){m.className='msg bad';m.textContent='Gambar tanda tangan dulu.';return}
   const pad=16,x=Math.max(0,box[0]-pad),y=Math.max(0,box[1]-pad),w=Math.min(cv.width,box[2]+pad)-x,h=Math.min(cv.height,box[3]+pad)-y;
   const o=document.createElement('canvas');o.width=Math.round(w);o.height=Math.round(h);o.getContext('2d').drawImage(cv,x,y,w,h,0,0,o.width,o.height);
   o.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='tanda-tangan.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);m.className='msg';m.textContent='Tanda tangan diunduh sebagai PNG transparan.'},'image/png')}}},
{id:'kalkulator-umur',name:'Kalkulator Umur',desc:'Hitung umur tepat dalam tahun, bulan, dan hari, lengkap dengan hari lahir dan hitung mundur ulang tahun berikutnya. Diproses di browser.',
 html:()=>`<label for="ub">Tanggal lahir</label><input id="ub" type="date">
<label for="ua">Hitung sampai tanggal</label><input id="ua" type="date">
<div class="out"><code id="o">Isi tanggal lahir untuk melihat umur.</code><table class="ktb" id="tb" hidden></table></div>`,
 init:r=>{const b=$(r,'#ub'),a=$(r,'#ua'),o=$(r,'#o'),tb=$(r,'#tb'),n=new Date();
  a.value=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  const P=s=>{const x=s.split('-').map(Number);return{y:x[0],m:x[1],d:x[2]}},U=p=>Date.UTC(p.y,p.m-1,p.d),HR=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const calc=()=>{if(!b.value||!a.value){tb.hidden=true;o.textContent='Isi tanggal lahir untuk melihat umur.';return}
   const B=P(b.value),A=P(a.value);if(U(B)>U(A)){tb.hidden=true;o.textContent='Tanggal lahir harus sebelum tanggal hitung.';return}
   let y=A.y-B.y,mo=A.m-B.m,d=A.d-B.d;let my=A.y,mm=A.m-1;while(d<0){mo--;d+=new Date(Date.UTC(my,mm,0)).getUTCDate();mm--;if(mm<1){mm=12;my--}}while(mo<0){y--;mo+=12}
   const tot=Math.floor((U(A)-U(B))/864e5);let nx=Date.UTC(A.y,B.m-1,B.d);if(nx<U(A))nx=Date.UTC(A.y+1,B.m-1,B.d);const left=Math.round((nx-U(A))/864e5);
   o.textContent=y+' tahun '+mo+' bulan '+d+' hari';tb.hidden=false;
   tb.innerHTML=`<tr><th>Total hari</th><td>${tot.toLocaleString('id-ID')}</td></tr><tr><th>Total minggu</th><td>${Math.floor(tot/7).toLocaleString('id-ID')}</td></tr><tr><th>Total bulan</th><td>${(y*12+mo).toLocaleString('id-ID')}</td></tr><tr><th>Hari lahir</th><td>${HR[new Date(U(B)).getUTCDay()]}</td></tr><tr><th>Ulang tahun berikutnya</th><td>${left===0?'Hari ini':left+' hari lagi'}</td></tr>`};
  b.oninput=a.oninput=calc;calc()}},
{id:'kalkulator-diskon',name:'Kalkulator Diskon',desc:'Hitung harga setelah diskon, diskon bertingkat, dan PPN 11 persen, lengkap dengan jumlah yang dihemat. Diproses di browser.',
 html:()=>`<label for="dh">Harga satuan (Rp)</label><input id="dh" inputmode="numeric" autocomplete="off" placeholder="250.000">
<label for="dq">Jumlah barang</label><input id="dq" type="number" inputmode="numeric" min="1" max="100000" value="1">
<label for="d1">Diskon (%)</label><input id="d1" inputmode="decimal" autocomplete="off" placeholder="20">
<label for="d2">Diskon tambahan (%), opsional</label><input id="d2" inputmode="decimal" autocomplete="off" placeholder="0">
<label><input type="checkbox" id="dp"> Tambahkan PPN 11%</label>
<div class="out"><code id="o">Isi harga untuk melihat hasil.</code><table class="ktb" id="tb" hidden></table></div>`,
 init:r=>{const h=$(r,'#dh'),o=$(r,'#o'),tb=$(r,'#tb');fmtIn(h);
  const pc=id=>{const v=parseFloat($(r,id).value.replace(',','.'));return isFinite(v)?Math.min(100,Math.max(0,v)):0};
  const calc=()=>{const p=numVal(h),q=Math.max(1,parseInt($(r,'#dq').value,10)||1);if(!(p>0)){tb.hidden=true;o.textContent='Isi harga untuk melihat hasil.';return}
   const base=p*q,a1=base*(1-pc('#d1')/100),a2=a1*(1-pc('#d2')/100),ppn=$(r,'#dp').checked?a2*.11:0,fin=a2+ppn;
   o.textContent=rp(Math.round(fin));tb.hidden=false;
   tb.innerHTML=`<tr><th>Harga normal</th><td>${rp(Math.round(base))}</td></tr><tr><th>Setelah diskon</th><td>${rp(Math.round(a2))}</td></tr><tr><th>Kamu hemat</th><td>${rp(Math.round(base-a2))} (${(base?(1-a2/base)*100:0).toLocaleString('id-ID',{maximumFractionDigits:1})}%)</td></tr>${ppn?`<tr><th>PPN 11%</th><td>${rp(Math.round(ppn))}</td></tr>`:''}<tr><th>Total bayar</th><td>${rp(Math.round(fin))}</td></tr>`};
  r.querySelectorAll('input').forEach(i=>{i.oninput=i.onchange=calc});calc()}},
{id:'kalkulator-bmi',name:'Kalkulator BMI',desc:'Hitung indeks massa tubuh (BMI) dari tinggi dan berat badan, lengkap dengan rentang berat badan normal untuk tinggimu. Diproses di browser.',
 html:()=>`<label for="bt">Tinggi badan (cm)</label><input id="bt" type="number" inputmode="decimal" min="100" max="250" step="0.1" placeholder="165">
<label for="bw">Berat badan (kg)</label><input id="bw" type="number" inputmode="decimal" min="20" max="300" step="0.1" placeholder="60">
<div class="row"><button class="primary" id="go">Hitung BMI</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const m=$(r,'#m'),res=$(r,'#res');
  $(r,'#go').onclick=()=>{const bad=t=>{m.className='msg bad';m.textContent=t;res.innerHTML=''};
   const h=parseFloat($(r,'#bt').value.replace(',','.')),w=parseFloat($(r,'#bw').value.replace(',','.'));
   if(!(h>=100&&h<=250))return bad('Isi tinggi badan antara 100 dan 250 cm.');
   if(!(w>=20&&w<=300))return bad('Isi berat badan antara 20 dan 300 kg.');
   const hm=h/100,bmi=w/(hm*hm),cat=bmi<18.5?'Berat badan kurang':bmi<25?'Berat badan normal':bmi<30?'Berat badan berlebih':'Obesitas',
    lo=18.5*hm*hm,hi=24.9*hm*hm,f=n=>n.toLocaleString('id-ID',{maximumFractionDigits:1});
   m.className='msg';m.textContent='';
   res.innerHTML=`<div class="out"><p class="hint" style="margin:0">${cat}</p><p style="font-size:28px;font-weight:800;margin:4px 0 12px">BMI ${f(bmi)}</p>
<table class="ktb"><tr><th>Berat normal untuk ${f(h)} cm</th><td>${f(lo)} sampai ${f(hi)} kg</td></tr><tr><th>Kurang</th><td>di bawah 18,5</td></tr><tr><th>Normal</th><td>18,5 sampai 24,9</td></tr><tr><th>Berlebih</th><td>25 sampai 29,9</td></tr><tr><th>Obesitas</th><td>30 atau lebih</td></tr></table>
<p class="hint" style="margin:12px 0 0">Kategori mengikuti standar WHO untuk orang dewasa. BMI hanya gambaran kasar dan bukan diagnosis, jadi tanyakan ke dokter untuk penilaian kesehatanmu.</p></div>`}}},
{id:'split-bill',name:'Bagi Tagihan',desc:'Bagi tagihan makan atau patungan ke beberapa orang, termasuk pajak dan service charge, dengan opsi pembulatan. Diproses di browser.',
 html:()=>`<label for="sb">Total tagihan sebelum pajak (Rp)</label><input id="sb" inputmode="numeric" autocomplete="off" placeholder="450.000">
<label for="sp">Pajak (%)</label><input id="sp" inputmode="decimal" autocomplete="off" value="10">
<label for="ss">Service charge (%)</label><input id="ss" inputmode="decimal" autocomplete="off" value="0">
<label for="sn">Jumlah orang</label><input id="sn" type="number" inputmode="numeric" min="1" max="500" value="2">
<label><input type="checkbox" id="sr" checked> Bulatkan ke atas per Rp1.000</label>
<div class="out"><code id="o">Isi total tagihan untuk melihat hasil.</code><table class="ktb" id="tb" hidden></table><div class="row" id="cr" hidden><button class="primary" id="cp">Salin hasil</button></div></div>`,
 init:r=>{const b=$(r,'#sb'),o=$(r,'#o'),tb=$(r,'#tb'),cr=$(r,'#cr');let txt='';fmtIn(b);
  const pc=id=>{const v=parseFloat($(r,id).value.replace(',','.'));return isFinite(v)?Math.min(100,Math.max(0,v)):0};
  const calc=()=>{const base=numVal(b),n=Math.max(1,Math.min(500,parseInt($(r,'#sn').value,10)||1));
   if(!(base>0)){tb.hidden=true;cr.hidden=true;txt='';o.textContent='Isi total tagihan untuk melihat hasil.';return}
   const svc=base*pc('#ss')/100,tax=(base+svc)*pc('#sp')/100,total=base+svc+tax;let per=total/n;if($(r,'#sr').checked)per=Math.ceil(per/1000)*1000;
   const pay=per*n;o.textContent=rp(Math.round(per))+' per orang';txt='Tagihan '+rp(Math.round(total))+' dibagi '+n+' orang: '+rp(Math.round(per))+' per orang';
   tb.hidden=false;cr.hidden=false;
   tb.innerHTML=`<tr><th>Tagihan awal</th><td>${rp(Math.round(base))}</td></tr>${svc?`<tr><th>Service charge</th><td>${rp(Math.round(svc))}</td></tr>`:''}${tax?`<tr><th>Pajak</th><td>${rp(Math.round(tax))}</td></tr>`:''}<tr><th>Total tagihan</th><td>${rp(Math.round(total))}</td></tr><tr><th>Jumlah orang</th><td>${n}</td></tr><tr><th>Terkumpul dari semua</th><td>${rp(Math.round(pay))}</td></tr>`};
  r.querySelectorAll('input').forEach(i=>{const f=i.oninput;i.oninput=e=>{if(f)f(e);calc()};i.onchange=calc});
  $(r,'#cp').onclick=e=>{if(txt)copy(txt,e.target)};calc()}},
{id:'nomor-acak',name:'Nomor Acak & Undian',desc:'Acak angka dalam rentang tertentu atau undi pemenang dari daftar nama. Hasil adil karena memakai pengacak aman dari browser.',
 html:()=>`<label for="nm">Mode</label><select id="nm"><option value="a">Angka acak</option><option value="n">Undi dari daftar nama</option></select>
<div id="fa"><label for="n1">Angka terkecil</label><input id="n1" type="number" inputmode="numeric" value="1"><label for="n2">Angka terbesar</label><input id="n2" type="number" inputmode="numeric" value="100"><label for="nc">Berapa angka</label><input id="nc" type="number" inputmode="numeric" min="1" max="1000" value="1"><label><input type="checkbox" id="nu" checked> Tanpa angka kembar</label></div>
<div id="fn" hidden><label for="nl">Daftar nama (satu nama per baris)</label><textarea id="nl" rows="6" placeholder="Andi&#10;Budi&#10;Citra"></textarea><label for="nw">Jumlah pemenang</label><input id="nw" type="number" inputmode="numeric" min="1" max="1000" value="1"></div>
<div class="row"><button class="primary" id="go">Acak sekarang</button></div><p class="msg" id="m" role="status"></p>
<div class="out" id="ou" hidden><code id="o"></code><div class="row"><button type="button" id="cp">Salin hasil</button></div></div>`,
 init:r=>{const m=$(r,'#m'),o=$(r,'#o'),ou=$(r,'#ou'),md=$(r,'#nm');let txt='';
  const rnd=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n};
  const pick=(arr,k)=>{const c=arr.slice();for(let i=0;i<k;i++){const j=i+rnd(c.length-i);[c[i],c[j]]=[c[j],c[i]]}return c.slice(0,k)};
  md.onchange=()=>{$(r,'#fa').hidden=md.value!=='a';$(r,'#fn').hidden=md.value!=='n';ou.hidden=true;m.textContent=''};
  $(r,'#go').onclick=()=>{const bad=t=>{m.className='msg bad';m.textContent=t;ou.hidden=true};let out;
   if(md.value==='a'){const lo=parseInt($(r,'#n1').value,10),hi=parseInt($(r,'#n2').value,10),k=parseInt($(r,'#nc').value,10),u=$(r,'#nu').checked;
    if(!isFinite(lo)||!isFinite(hi)||!(k>=1&&k<=1000))return bad('Isi angka terkecil, terbesar, dan jumlahnya (1 sampai 1000).');
    if(lo>hi)return bad('Angka terkecil harus lebih kecil dari angka terbesar.');
    if(Math.abs(lo)>1e9||Math.abs(hi)>1e9)return bad('Rentang angka maksimal 1 miliar.');
    const size=hi-lo+1;if(u&&k>size)return bad('Rentang hanya berisi '+size+' angka, kurang dari '+k+'. Kecilkan jumlahnya atau izinkan angka kembar.');
    if(!u){out=Array.from({length:k},()=>lo+rnd(size))}
    else if(size<=100000){out=pick(Array.from({length:size},(_,i)=>lo+i),k)}
    else{const s=new Set();while(s.size<k)s.add(lo+rnd(size));out=[...s]}
    out=out.map(x=>x.toLocaleString('id-ID')).join(', ')}
   else{const names=$(r,'#nl').value.split('\n').map(x=>x.trim()).filter(Boolean),k=parseInt($(r,'#nw').value,10);
    if(names.length<1)return bad('Isi daftar nama dulu.');
    if(!(k>=1))return bad('Isi jumlah pemenang.');
    if(k>names.length)return bad('Jumlah pemenang melebihi jumlah nama ('+names.length+').');
    out=pick(names,k).map((x,i)=>(k>1?(i+1)+'. ':'')+x).join('\n')}
   txt=out;o.textContent=out;o.style.whiteSpace='pre-wrap';ou.hidden=false;m.className='msg';m.textContent=''};
  $(r,'#cp').onclick=e=>{if(txt)copy(txt,e.target)}}},
{id:'daftar-tugas',name:'Daftar Tugas',desc:'Catat tugas atau daftar belanja, centang yang sudah selesai. Tersimpan di browser perangkatmu, tidak dikirim ke server.',
 html:()=>`<label for="tt">Tugas baru</label><input id="tt" maxlength="120" autocomplete="off" placeholder="Contoh: beli beras 5 kg">
<div class="row"><button class="primary" id="ta">Tambah</button><button type="button" id="tc">Hapus yang selesai</button></div>
<p class="hint" id="tn" style="margin:12px 0 4px"></p><ul id="tl" style="list-style:none;margin:0;padding:0"></ul>`,
 init:r=>{const K='mt_todo',inp=$(r,'#tt'),ul=$(r,'#tl'),tn=$(r,'#tn');let items=Array.isArray(ls.get(K))?ls.get(K).filter(x=>x&&typeof x.t==='string'):[];
  const save=()=>ls.set(K,items);
  const draw=()=>{const left=items.filter(x=>!x.d).length;tn.textContent=items.length?left+' belum selesai dari '+items.length+' tugas':'Belum ada tugas. Tambahkan yang pertama.';
   ul.innerHTML=items.map((x,i)=>`<li style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--bd)"><input type="checkbox" data-i="${i}" ${x.d?'checked':''} aria-label="Selesai"><span style="flex:1;word-break:break-word;${x.d?'text-decoration:line-through;opacity:.6':''}">${esc(x.t)}</span><button type="button" data-x="${i}" aria-label="Hapus tugas">×</button></li>`).join('')};
  const add=()=>{const t=inp.value.trim().slice(0,120);if(!t)return;items.unshift({t,d:false});if(items.length>200)items.length=200;inp.value='';save();draw();inp.focus()};
  $(r,'#ta').onclick=add;inp.onkeydown=e=>{if(e.key==='Enter')add()};
  $(r,'#tc').onclick=()=>{items=items.filter(x=>!x.d);save();draw()};
  ul.onchange=e=>{const i=e.target.dataset&&e.target.dataset.i;if(i===undefined||!items[i])return;items[i].d=e.target.checked;save();draw()};
  ul.onclick=e=>{const i=e.target.dataset&&e.target.dataset.x;if(i===undefined)return;items.splice(+i,1);save();draw()};draw()}},
{id:'kode-warna',name:'Kode Warna dan Palet',desc:'Pilih warna lalu dapatkan kode HEX, RGB, dan HSL, plus palet warna serasi yang bisa disalin satu per satu. Diproses di browser.',
 html:()=>`<label for="cw">Pilih warna</label><input id="cw" type="color" value="#8f9aff" style="width:100%;height:56px;padding:4px">
<label for="ch">Atau tulis kode HEX</label><input id="ch" autocomplete="off" maxlength="7" value="#8f9aff" placeholder="#8f9aff">
<div class="out"><table class="ktb"><tr><th>HEX</th><td id="vh"></td></tr><tr><th>RGB</th><td id="vr"></td></tr><tr><th>HSL</th><td id="vl"></td></tr></table></div>
<div id="pal"></div>`,
 init:r=>{const cw=$(r,'#cw'),ch=$(r,'#ch'),pal=$(r,'#pal');
  const h2r=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),r2h=(a,b,c)=>'#'+[a,b,c].map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
  const r2l=(R,G,B)=>{R/=255;G/=255;B/=255;const mx=Math.max(R,G,B),mn=Math.min(R,G,B),l=(mx+mn)/2;let h=0,s=0;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===R?(G-B)/d+(G<B?6:0):mx===G?(B-R)/d+2:(R-G)/d+4;h*=60}return[h,s*100,l*100]};
  const l2h=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const f=n=>{const k=(n+h/30)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return r2h(f(0)*255,f(8)*255,f(4)*255)};
  const ink=hx=>{const[R,G,B]=h2r(hx).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});const L=.2126*R+.7152*G+.0722*B;return(L+.05)/.05>=1.05/(L+.05)?'#111111':'#ffffff'};
  const sw=(hx,t)=>`<button type="button" data-c="${hx}" style="background:${hx};color:${ink(hx)};min-width:92px;padding:14px 8px;border-radius:10px;border:1px solid var(--bd);flex:1 1 92px">${hx.toUpperCase()}</button>`;
  const row=(t,a)=>`<p class="hint" style="margin:16px 0 6px">${t}</p><div style="display:flex;flex-wrap:wrap;gap:8px">${a.map(x=>sw(x)).join('')}</div>`;
  const draw=hx=>{const[R,G,B]=h2r(hx),[H,S,L]=r2l(R,G,B);
   $(r,'#vh').textContent=hx.toUpperCase();$(r,'#vr').textContent='rgb('+R+', '+G+', '+B+')';$(r,'#vl').textContent='hsl('+Math.round(H)+', '+Math.round(S)+'%, '+Math.round(L)+'%)';
   pal.innerHTML=row('Lebih terang dan lebih gelap',[l2h(H,S,85),l2h(H,S,70),hx,l2h(H,S,35),l2h(H,S,20)])+row('Komplementer',[hx,l2h(H+180,S,L)])+row('Analog',[l2h(H-30,S,L),hx,l2h(H+30,S,L)])+row('Triad',[hx,l2h(H+120,S,L),l2h(H+240,S,L)])};
  const norm=v=>{v=v.trim().replace(/^#/,'');if(/^[0-9a-fA-F]{3}$/.test(v))v=v.split('').map(c=>c+c).join('');return/^[0-9a-fA-F]{6}$/.test(v)?'#'+v.toLowerCase():''};
  cw.oninput=()=>{ch.value=cw.value;draw(cw.value)};
  ch.oninput=()=>{const n=norm(ch.value);if(n){cw.value=n;draw(n)}};
  r.onclick=e=>{const b=e.target.closest&&e.target.closest('button[data-c]');if(b)copy(b.dataset.c.toUpperCase(),b)};
  draw(cw.value)}},
{id:'hitung-hari',name:'Hitung Selisih Hari',desc:'Hitung selisih hari antara dua tanggal (termasuk hari kerja) atau cari tanggal setelah sekian hari. Diproses di browser.',
 html:()=>`<label for="hm">Mode</label><select id="hm"><option value="s">Selisih dua tanggal</option><option value="t">Tambah atau kurangi hari</option></select>
<label for="h1">Tanggal awal</label><input id="h1" type="date">
<div id="fs"><label for="h2">Tanggal akhir</label><input id="h2" type="date"></div>
<div id="ft" hidden><label for="hn">Jumlah hari (minus untuk mundur)</label><input id="hn" type="number" inputmode="numeric" min="-36500" max="36500" value="30"></div>
<div class="out"><code id="o">Isi tanggal untuk melihat hasil.</code><table class="ktb" id="tb" hidden></table></div>`,
 init:r=>{const hm=$(r,'#hm'),h1=$(r,'#h1'),h2=$(r,'#h2'),o=$(r,'#o'),tb=$(r,'#tb'),n=new Date();
  h1.value=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');
  const P=s=>{const x=s.split('-').map(Number);return{y:x[0],m:x[1],d:x[2]}},U=p=>Date.UTC(p.y,p.m-1,p.d),L=u=>new Date(u).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const calc=()=>{$(r,'#fs').hidden=hm.value!=='s';$(r,'#ft').hidden=hm.value!=='t';
   if(!h1.value){tb.hidden=true;o.textContent='Isi tanggal untuk melihat hasil.';return}
   if(hm.value==='t'){const k=parseInt($(r,'#hn').value,10);if(!isFinite(k)||Math.abs(k)>36500){tb.hidden=true;o.textContent='Isi jumlah hari antara -36500 dan 36500.';return}
    const u=U(P(h1.value))+k*864e5;o.textContent=L(u);tb.hidden=true;return}
   if(!h2.value){tb.hidden=true;o.textContent='Isi tanggal akhir untuk melihat selisih.';return}
   let A=P(h1.value),B=P(h2.value);if(U(A)>U(B))[A,B]=[B,A];
   const tot=Math.round((U(B)-U(A))/864e5);let y=B.y-A.y,mo=B.m-A.m,d=B.d-A.d,my=B.y,mm=B.m-1;
   while(d<0){mo--;d+=new Date(Date.UTC(my,mm,0)).getUTCDate();mm--;if(mm<1){mm=12;my--}}while(mo<0){y--;mo+=12}
   let kerja=0;for(let i=0;i<=tot&&i<=200000;i++){const w=new Date(U(A)+i*864e5).getUTCDay();if(w!==0&&w!==6)kerja++}
   o.textContent=tot.toLocaleString('id-ID')+' hari';tb.hidden=false;
   tb.innerHTML=`<tr><th>Dalam tahun, bulan, hari</th><td>${y} tahun ${mo} bulan ${d} hari</td></tr><tr><th>Dalam minggu</th><td>${Math.floor(tot/7).toLocaleString('id-ID')} minggu ${tot%7} hari</td></tr><tr><th>Hari kerja (Senin sampai Jumat)</th><td>${kerja.toLocaleString('id-ID')} hari</td></tr><tr><th>Dari</th><td>${L(U(A))}</td></tr><tr><th>Sampai</th><td>${L(U(B))}</td></tr>`};
  r.querySelectorAll('input,select').forEach(i=>{i.oninput=i.onchange=calc});calc()}},
{id:'pembersih-teks',name:'Pembersih Teks',desc:'Rapikan teks sekali klik: hapus baris kosong atau duplikat, hapus emoji, buang nomor di awal baris, urutkan, dan balik urutan. Diproses di browser.',
 html:()=>`<label for="t">Teks</label><textarea id="t" rows="9" placeholder="Tempel teks di sini..."></textarea>
<div class="chips" id="hc"><button type="button" data-a="blank">Hapus baris kosong</button><button type="button" data-a="dup">Hapus baris duplikat</button><button type="button" data-a="emoji">Hapus emoji</button><button type="button" data-a="space">Rapikan spasi</button><button type="button" data-a="num">Buang nomor/bullet</button><button type="button" data-a="az">Urutkan A-Z</button><button type="button" data-a="rev">Balik urutan baris</button></div>
<div class="row"><button class="primary" id="cp">Salin hasil</button><button type="button" id="un">Urungkan</button></div><p class="hint" id="st" style="margin:12px 0 0"></p>`,
 init:r=>{const t=$(r,'#t'),st=$(r,'#st');let prev=null;
  const info=()=>{const l=t.value?t.value.split('\n').length:0;st.textContent=l+' baris, '+t.value.length.toLocaleString('id-ID')+' karakter'};
  const A={blank:s=>s.split('\n').filter(x=>x.trim()).join('\n'),
   dup:s=>{const seen=new Set();return s.split('\n').filter(x=>{const k=x.trim();if(!k)return true;if(seen.has(k))return false;seen.add(k);return true}).join('\n')},
   emoji:s=>s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,''),
   space:s=>s.replace(/[ \t]+/g,' ').split('\n').map(x=>x.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim(),
   num:s=>s.split('\n').map(x=>x.replace(/^\s*(?:\d+[.)]|[-*\u2022])\s+/,'')).join('\n'),
   az:s=>s.split('\n').sort((a,b)=>a.localeCompare(b,'id')).join('\n'),
   rev:s=>s.split('\n').reverse().join('\n')};
  t.oninput=info;
  $(r,'#hc').onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a||!A[a])return;prev=t.value;t.value=A[a](t.value);info()};
  $(r,'#un').onclick=()=>{if(prev===null)return;const c=t.value;t.value=prev;prev=c;info()};
  $(r,'#cp').onclick=e=>{if(t.value)copy(t.value,e.target)};info()}},
{id:'kalkulator-kalori',name:'Kalkulator Kalori Harian',desc:'Perkirakan kebutuhan energi harian (BMR dan TDEE) dari umur, tinggi, berat, dan tingkat aktivitas. Diproses di browser.',
 html:()=>`<label for="kg">Jenis kelamin</label><select id="kg"><option value="m">Laki-laki</option><option value="f">Perempuan</option></select>
<label for="ku">Umur (tahun)</label><input id="ku" type="number" inputmode="numeric" min="15" max="90" placeholder="25">
<label for="kt">Tinggi badan (cm)</label><input id="kt" type="number" inputmode="decimal" min="120" max="230" placeholder="165">
<label for="kw">Berat badan (kg)</label><input id="kw" type="number" inputmode="decimal" min="30" max="250" placeholder="60">
<label for="ka">Aktivitas</label><select id="ka"><option value="1.2">Jarang bergerak (kerja duduk, tanpa olahraga)</option><option value="1.375">Ringan (olahraga 1 sampai 3 kali seminggu)</option><option value="1.55" selected>Sedang (olahraga 3 sampai 5 kali seminggu)</option><option value="1.725">Aktif (olahraga 6 sampai 7 kali seminggu)</option><option value="1.9">Sangat aktif (kerja fisik berat)</option></select>
<div class="row"><button class="primary" id="go">Hitung kebutuhan kalori</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const m=$(r,'#m'),res=$(r,'#res');
  $(r,'#go').onclick=()=>{const bad=t=>{m.className='msg bad';m.textContent=t;res.innerHTML=''};
   const u=parseFloat($(r,'#ku').value),h=parseFloat($(r,'#kt').value.replace(',','.')),w=parseFloat($(r,'#kw').value.replace(',','.')),act=parseFloat($(r,'#ka').value),male=$(r,'#kg').value==='m';
   if(!(u>=15&&u<=90))return bad('Isi umur antara 15 dan 90 tahun.');
   if(!(h>=120&&h<=230))return bad('Isi tinggi badan antara 120 dan 230 cm.');
   if(!(w>=30&&w<=250))return bad('Isi berat badan antara 30 dan 250 kg.');
   const bmr=10*w+6.25*h-5*u+(male?5:-161),tdee=bmr*act,f=n=>Math.round(n).toLocaleString('id-ID');
   m.className='msg';m.textContent='';
   res.innerHTML=`<div class="out"><p class="hint" style="margin:0">Perkiraan kebutuhan energi per hari</p><p style="font-size:28px;font-weight:800;margin:4px 0 12px">${f(tdee)} kkal</p>
<table class="ktb"><tr><th>BMR (energi saat istirahat)</th><td>${f(bmr)} kkal</td></tr><tr><th>TDEE (dengan aktivitas)</th><td>${f(tdee)} kkal</td></tr></table>
<p class="hint" style="margin:12px 0 0">Angka ini perkiraan untuk menjaga berat badan saat ini, memakai rumus Mifflin-St Jeor. Kebutuhan tiap orang berbeda, jadi tanyakan ke dokter atau ahli gizi sebelum mengubah pola makan.</p></div>`}}},
{id:'json-formatter',name:'JSON Formatter',desc:'Rapikan, padatkan, dan periksa JSON apakah valid. Diproses di browser, data tidak dikirim ke server.',
 html:()=>`<label for="t">JSON</label><textarea id="t" rows="10" spellcheck="false" placeholder='{"nama":"Malik","tool":53}'></textarea>
<label for="sp">Indentasi</label><select id="sp"><option value="2">2 spasi</option><option value="4">4 spasi</option><option value="t">Tab</option></select>
<div class="row"><button class="primary" id="go">Rapikan</button><button type="button" id="mn">Padatkan</button><button type="button" id="cp">Salin</button></div><p class="msg" id="m" role="status"></p>
<p class="hint" style="margin:0">Angka lebih dari 15 digit bisa berubah saat diproses karena batas presisi JavaScript.</p>`,
 init:r=>{const t=$(r,'#t'),m=$(r,'#m'),sp=$(r,'#sp');
  const run=min=>{if(!t.value.trim()){m.className='msg bad';m.textContent='Tempel JSON dulu.';return}
   try{const o=JSON.parse(t.value);t.value=min?JSON.stringify(o):JSON.stringify(o,null,sp.value==='t'?'\t':+sp.value);m.className='msg';m.textContent=min?'JSON valid dan sudah dipadatkan.':'JSON valid dan sudah dirapikan.'}
   catch(e){m.className='msg bad';m.textContent='JSON tidak valid: '+e.message}};
  $(r,'#go').onclick=()=>run(false);$(r,'#mn').onclick=()=>run(true);
  $(r,'#cp').onclick=e=>{if(t.value)copy(t.value,e.target)}}},
{id:'encode-decode',name:'Encode & Decode',desc:'Ubah teks ke Base64 atau URL encoding, dan kembalikan lagi. Mendukung huruf Indonesia dan emoji. Diproses di browser.',
 html:()=>`<label for="em">Jenis</label><select id="em"><option value="b">Base64</option><option value="u">URL (persen)</option></select>
<label for="t">Teks</label><textarea id="t" rows="6" spellcheck="false" placeholder="Tempel teks di sini..."></textarea>
<div class="row"><button class="primary" id="en">Encode</button><button type="button" id="de">Decode</button></div><p class="msg" id="m" role="status"></p>
<div class="out" id="ou" hidden><code id="o" style="white-space:pre-wrap"></code><div class="row"><button class="primary" id="cp">Salin hasil</button></div></div>`,
 init:r=>{const t=$(r,'#t'),m=$(r,'#m'),o=$(r,'#o'),ou=$(r,'#ou'),md=$(r,'#em');let out='';
  const b64e=s=>{const b=new TextEncoder().encode(s);let x='';for(let i=0;i<b.length;i++)x+=String.fromCharCode(b[i]);return btoa(x)};
  const b64d=s=>{let x=s.replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/');while(x.length%4)x+='=';const bin=atob(x);return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))};
  const go=d=>{if(!t.value){m.className='msg bad';m.textContent='Isi teks dulu.';ou.hidden=true;return}
   try{out=md.value==='b'?(d?b64d(t.value):b64e(t.value)):(d?decodeURIComponent(t.value):encodeURIComponent(t.value));o.textContent=out;ou.hidden=false;m.className='msg';m.textContent=d?'Berhasil di-decode.':'Berhasil di-encode.'}
   catch(e){ou.hidden=true;m.className='msg bad';m.textContent=md.value==='b'?'Teks bukan Base64 yang valid.':'Teks bukan URL encoding yang valid.'}};
  $(r,'#en').onclick=()=>go(false);$(r,'#de').onclick=()=>go(true);
  $(r,'#cp').onclick=e=>{if(out)copy(out,e.target)}}},
{id:'generator-hash',name:'Pembuat Hash',desc:'Hitung hash SHA-1, SHA-256, SHA-384, dan SHA-512 dari teks atau file, misalnya untuk memeriksa keaslian unduhan. Diproses di perangkatmu.',
 html:()=>`<label for="t">Teks</label><textarea id="t" rows="4" spellcheck="false" placeholder="Ketik teks untuk dihitung hash-nya..."></textarea>
<label class="drop" id="hd" for="hf"><span><b>Atau pilih file</b><span id="hi">Sampai 50 MB, tidak diunggah ke server.</span></span></label><input id="hf" type="file">
<p class="msg" id="m" role="status"></p><div class="out" id="ou" hidden></div>`,
 init:r=>{const t=$(r,'#t'),f=$(r,'#hf'),m=$(r,'#m'),ou=$(r,'#ou'),hi=$(r,'#hi'),h0=hi.textContent;let tok=0;
  const hx=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  const run=async()=>{const my=++tok,x=f.files[0];let data,src;
   if(!(window.crypto&&crypto.subtle)){m.className='msg bad';m.textContent='Browser ini tidak mendukung perhitungan hash. Buka lewat HTTPS.';return}
   if(x){if(x.size>MAXIN){m.className='msg bad';m.textContent='Ukuran file maksimal 50 MB.';ou.hidden=true;return}data=await x.arrayBuffer();src='File: '+x.name}
   else if(t.value){data=new TextEncoder().encode(t.value);src='Teks ('+data.length+' byte)'}
   else{ou.hidden=true;m.textContent='';return}
   const A=['SHA-1','SHA-256','SHA-384','SHA-512'],H=await Promise.all(A.map(a=>crypto.subtle.digest(a,data).then(hx)));
   if(my!==tok)return;m.className='msg';m.textContent=src;ou.hidden=false;
   ou.innerHTML=A.map((a,i)=>`<p class="hint" style="margin:${i?14:0}px 0 4px">${a}</p><code style="display:block;word-break:break-all;margin-bottom:8px">${H[i]}</code><button type="button" data-c="${H[i]}">Salin ${a}</button>`).join('')};
  t.oninput=()=>{if(f.value)f.value='';hi.textContent=h0;run()};
  f.onchange=()=>{const x=f.files[0];hi.textContent=x?x.name+' · '+mb(x.size):h0;if(x)t.value='';run()};
  ou.onclick=e=>{const b=e.target.closest&&e.target.closest('button[data-c]');if(b)copy(b.dataset.c,b)}}},
{id:'konversi-timestamp',name:'Konversi Timestamp',desc:'Ubah Unix timestamp ke tanggal dan jam yang mudah dibaca, atau tanggal ke timestamp. Mendukung detik dan milidetik. Diproses di browser.',
 html:()=>`<label for="ts">Unix timestamp (detik atau milidetik)</label><input id="ts" inputmode="numeric" autocomplete="off" placeholder="1763700000">
<div class="row"><button type="button" id="nw">Pakai waktu sekarang</button></div>
<div class="out"><table class="ktb" id="t1"></table></div>
<label for="dt">Tanggal dan jam (waktu lokal)</label><input id="dt" type="datetime-local">
<div class="out"><table class="ktb" id="t2"></table></div>`,
 init:r=>{const ts=$(r,'#ts'),dt=$(r,'#dt'),t1=$(r,'#t1'),t2=$(r,'#t2'),tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){return'lokal'}})();
  const F=(d,z)=>d.toLocaleString('id-ID',{dateStyle:'full',timeStyle:'long',timeZone:z});
  const c1=()=>{const v=ts.value.replace(/\D/g,'');if(!v){t1.innerHTML='<tr><th>Hasil</th><td>Isi timestamp di atas.</td></tr>';return}
   const n=Number(v),ms=n>=1e11?n:n*1000,d=new Date(ms);
   if(!isFinite(d.getTime())){t1.innerHTML='<tr><th>Hasil</th><td>Timestamp di luar jangkauan.</td></tr>';return}
   t1.innerHTML=`<tr><th>Dibaca sebagai</th><td>${n>=1e11?'milidetik':'detik'}</td></tr><tr><th>Waktu lokal (${esc(tz)})</th><td>${esc(F(d))}</td></tr><tr><th>UTC</th><td>${esc(F(d,'UTC'))}</td></tr><tr><th>ISO 8601</th><td>${d.toISOString()}</td></tr>`};
  const c2=()=>{const d=new Date(dt.value);if(!dt.value||!isFinite(d.getTime())){t2.innerHTML='<tr><th>Hasil</th><td>Isi tanggal dan jam di atas.</td></tr>';return}
   const ms=d.getTime();t2.innerHTML=`<tr><th>Timestamp (detik)</th><td>${Math.floor(ms/1000)}</td></tr><tr><th>Timestamp (milidetik)</th><td>${ms}</td></tr>`};
  const now=()=>{const n=new Date();ts.value=Math.floor(n.getTime()/1000);dt.value=new Date(n.getTime()-n.getTimezoneOffset()*6e4).toISOString().slice(0,16);c1();c2()};
  ts.oninput=c1;dt.oninput=dt.onchange=c2;$(r,'#nw').onclick=now;now()}},
{id:'angka-terbilang',name:'Angka ke Terbilang',desc:'Ubah angka menjadi tulisan dalam bahasa Indonesia, cocok untuk kwitansi dan surat. Contoh: 1.250.000 menjadi satu juta dua ratus lima puluh ribu rupiah.',
 html:()=>`<label for="an">Angka</label><input id="an" inputmode="numeric" autocomplete="off" placeholder="1.250.000">
<label><input type="checkbox" id="ar" checked> Tambahkan kata "rupiah"</label>
<div class="out"><code id="o" style="white-space:pre-wrap">Isi angka untuk melihat terbilang.</code><div class="row"><button class="primary" id="cp">Salin terbilang</button></div></div>`,
 init:r=>{const a=$(r,'#an'),o=$(r,'#o');let txt='';
  const S=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
  const tb=n=>{if(n<12)return S[n];if(n<20)return S[n-10]+' belas';if(n<100)return S[Math.floor(n/10)]+' puluh'+(n%10?' '+S[n%10]:'');
   if(n<200)return'seratus'+(n%100?' '+tb(n%100):'');if(n<1e3)return S[Math.floor(n/100)]+' ratus'+(n%100?' '+tb(n%100):'');
   if(n<2e3)return'seribu'+(n%1e3?' '+tb(n%1e3):'');if(n<1e6)return tb(Math.floor(n/1e3))+' ribu'+(n%1e3?' '+tb(n%1e3):'');
   if(n<1e9)return tb(Math.floor(n/1e6))+' juta'+(n%1e6?' '+tb(n%1e6):'');if(n<1e12)return tb(Math.floor(n/1e9))+' miliar'+(n%1e9?' '+tb(n%1e9):'');
   return tb(Math.floor(n/1e12))+' triliun'+(n%1e12?' '+tb(n%1e12):'')};
  const calc=()=>{const v=a.value.replace(/\D/g,'').slice(0,15);a.value=v?Number(v).toLocaleString('id-ID'):'';
   if(!v){txt='';o.textContent='Isi angka untuk melihat terbilang.';return}
   const n=Number(v),w=n===0?'nol':tb(n);txt=w.charAt(0).toUpperCase()+w.slice(1)+($(r,'#ar').checked?' rupiah':'');o.textContent=txt};
  a.oninput=calc;$(r,'#ar').onchange=calc;$(r,'#cp').onclick=e=>{if(txt)copy(txt,e.target)}}},
{id:'meme-maker',name:'Meme Maker',desc:'Pasang teks atas dan bawah di foto jadi meme klasik bergaya Impact. Hasilnya langsung terlihat saat kamu mengetik. Diproses di perangkatmu.',
 html:()=>`${mkDrop('mf','Pilih foto meme')}
<label for="mt">Teks atas</label><input id="mt" maxlength="80" placeholder="Pas lagi santai">
<label for="mb">Teks bawah</label><input id="mb" maxlength="80" placeholder="Eh tiba-tiba ada tugas">
<canvas id="cv" style="width:100%;border-radius:12px;display:none;margin-top:12px"></canvas>
<div class="row"><button class="primary" id="dl">Unduh meme</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null;
  const draw=()=>{if(!im)return;const s=Math.min(1,1080/im.width),w=Math.round(im.width*s),h=Math.round(im.height*s);cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0,w,h);
   const fs=Math.round(w/9);x.font=`900 ${fs}px Impact,"Arial Black",sans-serif`;x.textAlign='center';x.lineJoin='round';x.lineWidth=fs/6;x.strokeStyle='#000';x.fillStyle='#fff';
   const put=(t,top)=>{t=t.toUpperCase().trim();if(!t)return;const ls=mkWrap(x,t,w*.94);ls.forEach((l,i)=>{const y=top?fs*1.05+i*fs*1.05:h-fs*.3-(ls.length-1-i)*fs*1.05;x.strokeText(l,w/2,y);x.fillText(l,w/2,y)})};
   put($(r,'#mt').value,1);put($(r,'#mb').value,0)};
  mkLoad(r,'#mf',m,i=>{im=i;cv.style.display='block';draw()});r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih foto dulu.');draw();mkDl(cv,'meme.jpg','image/jpeg',m,'Meme diunduh.')}}},
{id:'sticker-wa',name:'Stiker WhatsApp',desc:'Ubah foto jadi stiker berukuran 512 x 512 dengan latar transparan, pilih bentuk asli, bulat, atau kotak membulat, plus garis tepi putih. Diproses di perangkatmu.',
 html:()=>`${mkDrop('sf','Pilih gambar stiker')}
<label for="ss">Bentuk</label><select id="ss"><option value="a">Asli (tanpa dipotong)</option><option value="c">Bulat</option><option value="r">Kotak membulat</option></select>
<label for="so">Garis tepi putih</label><select id="so"><option value="1">Ya</option><option value="0">Tidak</option></select>
<canvas id="cv" width="512" height="512" style="width:100%;max-width:320px;aspect-ratio:1;border-radius:12px;display:none;margin:12px auto 0;background:repeating-conic-gradient(#8884 0 25%,#0000 0 50%) 0 0/20px 20px"></canvas>
<div class="row"><button class="primary" id="dl">Unduh stiker</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null;
  const draw=()=>{if(!im)return;const x=cv.getContext('2d'),S=512,P=16,st=document.createElement('canvas');st.width=st.height=S;const g=st.getContext('2d'),sh=$(r,'#ss').value,iw=im.width,ih=im.height;
   if(sh==='a'){const s=Math.min((S-2*P)/iw,(S-2*P)/ih);g.drawImage(im,(S-iw*s)/2,(S-ih*s)/2,iw*s,ih*s)}
   else{g.save();g.beginPath();if(sh==='c')g.arc(S/2,S/2,S/2-P,0,7);else g.roundRect(P,P,S-2*P,S-2*P,70);g.clip();const s=Math.max((S-2*P)/iw,(S-2*P)/ih);g.drawImage(im,(S-iw*s)/2,(S-ih*s)/2,iw*s,ih*s);g.restore()}
   x.clearRect(0,0,S,S);
   if($(r,'#so').value==='1'){const w=document.createElement('canvas');w.width=w.height=S;const q=w.getContext('2d');q.drawImage(st,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,S,S);for(let a=0;a<28;a++)x.drawImage(w,Math.cos(a/28*6.2832)*8,Math.sin(a/28*6.2832)*8)}
   x.drawImage(st,0,0)};
  mkLoad(r,'#sf',m,i=>{im=i;cv.style.display='block';draw()});r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih gambar dulu.');draw();mkDl(cv,'stiker.webp','image/webp',m,'Stiker diunduh. Impor ke WhatsApp lewat aplikasi pembuat stiker.')}}},
{id:'png-ke-ascii',name:'Foto ke ASCII',desc:'Ubah foto atau gambar PNG, JPG, dan WebP jadi seni ASCII dari huruf dan simbol. Pilih gaya cepat, atur lebar, karakter, warna, kontras, ketajaman, dan dithering, lalu unduh sebagai PNG, teks, atau HTML. Diproses di perangkatmu.',
 html:()=>`${mkDrop('pa','Pilih gambar')}
${ascPreHtml()}
<label for="pc">Lebar (jumlah karakter)</label><input id="pc" type="range" min="30" max="300" value="110"><p class="hint" id="pcv" style="margin:4px 0 0">110 karakter</p>
${ascChar()}
${ascColor(true)}
${ascTune(true)}
<label for="pw">Ukuran gambar hasil</label><select id="pw"><option value="1200">Sedang (1200 px)</option><option value="1600" selected>Besar (1600 px)</option><option value="2400">Sangat besar (2400 px)</option><option value="3600">Maksimal (3600 px)</option></select>
<canvas id="cv" style="width:100%;border-radius:12px;display:none;margin-top:12px"></canvas>
<p class="hint" id="inf"></p>
<div class="row"><button class="primary" id="dl">Unduh PNG</button><button type="button" id="tx">Unduh teks</button><button type="button" id="ht">Unduh HTML</button><button type="button" id="cp">Salin teks</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m'),inf=$(r,'#inf');let im=null,txt='',cur=null,pix=null,pk='',pend=0;
  const draw=()=>{pend=0;if(!im)return;const o=ascCtl(r),cols=+$(r,'#pc').value,g=ascGeom(+$(r,'#pw').value,cols,im.height/im.width),key=cols+'|'+g.rows+'|'+o.light;
   if(key!==pk){pix=ascRead(im,im.width,im.height,cols,g.rows,o.light,true);pk=key}
   const lines=ascMake(pix,cols,g.rows,ascRamp(o.rn,o.cus),o);cv.width=g.W;cv.height=g.H;ascPaint(cv,g,lines,pix,cols,o);txt=lines.join('\n');cur={lines,o,cols};
   $(r,'#pcv').textContent=cols+' karakter';inf.textContent=cols+' × '+g.rows+' karakter, gambar '+g.W+' × '+g.H+' px, teks '+(txt.length/1024).toFixed(1)+' KB'};
  const sched=()=>{if(!pend){pend=1;requestAnimationFrame(draw)}};
  mkLoad(r,'#pa',m,i=>{im=i;pk='';cv.style.display='block';draw()});
  r.addEventListener('input',e=>{if(e.target.id==='pa')return;const u=$(r,'#pu');u.style.display=$(r,'#pr').value==='kustom'?'':'none';sched()});r.addEventListener('change',e=>{if(e.target.id!=='pa')sched()});
  $(r,'#pre').onclick=e=>{const b=e.target.closest('button[data-p]');if(!b)return;ascApply(r,b.dataset.p);m.className='msg';m.textContent=im?'':'Pilih gambar dulu untuk melihat hasilnya.'};
  const need=()=>{if(im)return true;mkBad(m,'Pilih gambar dulu.');return false};
  $(r,'#dl').onclick=()=>{if(need())mkDl(cv,'ascii-art.png','image/png',m,'ASCII art diunduh sebagai PNG.')};
  $(r,'#tx').onclick=()=>{if(!need())return;ascSave(new Blob([txt],{type:'text/plain'}),'ascii-art.txt');m.className='msg';m.textContent='Teks ASCII diunduh.'};
  $(r,'#ht').onclick=()=>{if(!need())return;ascSave(new Blob([ascHtml(cur.lines,pix,cur.cols,cur.o)],{type:'text/html'}),'ascii-art.html');m.className='msg';m.textContent='Halaman HTML diunduh. Buka di browser mana pun.'};
  $(r,'#cp').onclick=()=>{if(!need())return;const ok=()=>{m.className='msg';m.textContent='Teks ASCII disalin.'};try{navigator.clipboard.writeText(txt).then(ok,()=>mkBad(m,'Gagal menyalin. Pakai Unduh teks.'))}catch(e){mkBad(m,'Gagal menyalin. Pakai Unduh teks.')}}}},
{id:'mp4-ke-ascii',name:'Video ke ASCII',desc:'Ubah video MP4 jadi video ASCII art dari huruf dan simbol, lengkap dengan suara aslinya. Pilih bagian video, resolusi, warna, dan gaya cepat. Maksimal 90 detik hasil. Prosesnya berjalan di perangkatmu, tanpa unggah ke server.',
 html:()=>`<label class="drop" for="vf">${svg(IC.up)}<span><b>Pilih video</b><span>MP4, WebM, atau MOV sampai 100 MB. Hasil maksimal 90 detik; video lebih panjang bisa dipotong lewat titik mulai.</span></span></label><input id="vf" type="file" accept="video/*">
${ascPreHtml()}
<label for="vc">Lebar (jumlah karakter)</label><input id="vc" type="range" min="40" max="160" value="90"><p class="hint" id="vcv" style="margin:4px 0 0">90 karakter</p>
${ascChar()}
${ascColor(false)}
${ascTune(false)}
<label for="vw">Resolusi video hasil</label><select id="vw"><option value="480">480 p (ringan)</option><option value="720" selected>720 p</option><option value="1080">1080 p (tajam, lebih berat)</option></select>
<label for="vp">Kecepatan frame</label><select id="vp"><option value="15">15 fps (ringan)</option><option value="24" selected>24 fps</option><option value="30">30 fps (halus)</option></select>
<label for="vt">Mulai dari</label><input id="vt" type="range" min="0" max="0" step="0.1" value="0" disabled><p class="hint" id="vtv" style="margin:4px 0 0">0:00</p>
<label for="vd">Durasi hasil</label><select id="vd"><option value="0" selected>Sampai habis (maks. 90 detik)</option><option value="10">10 detik</option><option value="30">30 detik</option><option value="60">60 detik</option></select>
<label for="vs">Suara</label><select id="vs"><option value="1">Ikut suara video</option><option value="0">Tanpa suara</option></select>
<canvas id="cv" style="width:100%;border-radius:12px;display:none;margin-top:12px"></canvas>
<progress id="pbar" max="100" value="0" style="width:100%;display:none;margin-top:10px"></progress>
<div class="row"><button class="primary" id="go">Mulai ubah ke ASCII</button><button type="button" id="sn">Simpan frame PNG</button></div>
<p class="hint" id="pg"></p>
<video id="pv" controls playsinline style="width:100%;border-radius:12px;display:none;margin-top:12px;background:#000"></video>
<div class="row" id="dr" style="display:none"><button class="primary" id="dl">Unduh video ASCII</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m'),go=$(r,'#go'),dl=$(r,'#dl'),pg=$(r,'#pg'),pv=$(r,'#pv'),dr=$(r,'#dr'),bar=$(r,'#pbar'),tt=$(r,'#vt'),ctl=[...r.querySelectorAll('input,select,button[data-p]')],mid=document.createElement('canvas');
  let vid=null,vfile=null,url='',busy=false,geo=null,out=null,ext='webm',purl='',rec=null,raf=0,stopFn=null;
  const tm=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const opt=()=>Object.assign(ascCtl(r),{cols:+$(r,'#vc').value,tw:+$(r,'#vw').value,fps:+$(r,'#vp').value,rn:$(r,'#pr').value});
  const total=()=>{const sel=+$(r,'#vd').value;return Math.max(0,Math.min(sel||90,90,(vid?vid.duration:0)-(+tt.value)))};
  const frame=()=>{if(!vid||!vid.videoWidth)return;const o=opt(),key=o.cols+'|'+o.tw;
   if(!geo||geo.key!==key){geo=Object.assign(ascGeom(o.tw,o.cols,vid.videoHeight/vid.videoWidth),{key});mid.width=Math.min(vid.videoWidth,o.cols*3);mid.height=Math.min(vid.videoHeight,geo.rows*3)}
   if(cv.width!==geo.W||cv.height!==geo.H){cv.width=geo.W;cv.height=geo.H}
   const mx=mid.getContext('2d');mx.fillStyle=o.light?'#fff':'#000';mx.fillRect(0,0,mid.width,mid.height);mx.imageSmoothingQuality='high';mx.drawImage(vid,0,0,mid.width,mid.height);
   const d=ascRead(mid,mid.width,mid.height,o.cols,geo.rows,o.light,false),lines=ascMake(d,o.cols,geo.rows,ascRamp(o.rn,o.cus),o);ascPaint(cv,geo,lines,d,o.cols,o)};
  const lock=v=>{ctl.forEach(e=>{e.disabled=v||(e===tt&&!vid)})};
  $(r,'#vf').onchange=e=>{const f=e.target.files[0];if(!f)return;if(busy)return;
   if(!/^video\//.test(f.type))return mkBad(m,'Pilih file video (MP4, WebM, atau MOV).');if(f.size>VIDBIG)return mkBad(m,'Ukuran video maksimal 100 MB.');
   if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);const v=document.createElement('video');v.playsInline=true;v.preload='auto';v.src=url;
   const ready=()=>{if(!isFinite(v.duration)||v.duration<1)return mkBad(m,'Durasi video tidak terbaca.');if(!v.videoWidth)return mkBad(m,'Video tidak bisa dibaca di browser ini. Coba MP4 (H.264).');
    vid=v;vfile=f;geo=null;out=null;dr.style.display='none';pv.style.display='none';bar.style.display='none';cv.style.display='block';m.className='msg';m.textContent='';
    tt.max=Math.max(0,Math.floor((v.duration-1)*10)/10);tt.value=0;tt.disabled=false;$(r,'#vtv').textContent='0:00';
    pg.textContent='Durasi video '+tm(v.duration)+'. Hasil dibuat mulai titik awal yang kamu pilih, maksimal 90 detik.';v.currentTime=Math.min(.1,v.duration/2)};
   v.onloadedmetadata=()=>{if(v.duration===Infinity){v.addEventListener('timeupdate',()=>{v.currentTime=0;ready()},{once:true});v.currentTime=1e101}else ready()};
   v.onseeked=()=>{if(!busy)frame()};v.onerror=()=>mkBad(m,'Video tidak bisa dibaca. Coba format MP4 (H.264).')};
  r.addEventListener('input',e=>{const id=e.target.id;if(id==='vf')return;$(r,'#vcv').textContent=$(r,'#vc').value+' karakter';$(r,'#pu').style.display=$(r,'#pr').value==='kustom'?'':'none';
   if(id==='vt'){$(r,'#vtv').textContent=tm(+tt.value);if(vid&&!busy)vid.currentTime=+tt.value;return}
   if(vid&&!busy)frame()});
  r.addEventListener('change',e=>{if(e.target.id!=='vf'&&e.target.id!=='vt'&&vid&&!busy)frame()});
  $(r,'#pre').onclick=e=>{const b=e.target.closest('button[data-p]');if(!b||busy)return;ascApply(r,b.dataset.p)};
  $(r,'#sn').onclick=()=>{if(!vid)return mkBad(m,'Pilih video dulu.');frame();mkDl(cv,'ascii-frame.png','image/png',m,'Frame diunduh sebagai PNG.')};
  dl.onclick=()=>{if(out)ascSave(out,'ascii-video.'+ext)};
  const fail=t=>{busy=false;cancelAnimationFrame(raf);if(vid)vid.pause();if(rec){rec.onstop=null;try{if(rec.state!=='inactive')rec.stop()}catch(e){}}lock(false);bar.style.display='none';go.textContent='Mulai ubah ke ASCII';mkBad(m,t)};
  /* render per frame (WebCodecs): frame persis tiap 1/fps detik, jadi mulus dan durasi MP4 benar */
  const seekTo=t=>new Promise(ok=>{t=Math.max(0,Math.min(t,vid.duration-.001));if(Math.abs(vid.currentTime-t)<.002&&vid.readyState>=2)return ok();let d=false,to=0;const f=()=>{if(d)return;d=true;clearTimeout(to);vid.removeEventListener('seeked',f);ok()};to=setTimeout(f,4000);vid.addEventListener('seeked',f);vid.currentTime=t});
  const goWC=async(o,st0,tot,canFb)=>{
   busy=true;lock(true);go.textContent='Berhenti dan simpan';dr.style.display='none';pv.style.display='none';m.className='msg';m.textContent='';out=null;bar.value=0;bar.style.display='block';
   let stopReq=false,started=false,pcm=null;stopFn=()=>{stopReq=true;pg.textContent='Menyimpan hasil...'};
   try{
    vid.pause();await seekTo(st0);frame();
    const fps=o.fps,bps=o.tw>=1080?8e6:o.tw>=720?5e6:2.5e6,sound=$(r,'#vs').value==='1',wc=await wcSupport(cv.width,cv.height,fps,bps,sound);
    if(!wc)throw new Error('wc');
    if(sound){pg.textContent='Menyiapkan suara video...';try{pcm=await wcPcm(vfile,st0,tot,0,0)}catch(e){pcm=null}}
    const n=Math.floor(tot*fps),t0=performance.now();
    const blob=await wcRender({src:cv,fps,n,cfg:wc,pcm,stop:()=>stopReq||!r.isConnected,
     draw:async i=>{await seekTo(st0+i/fps);frame()},
     prog:(k,N)=>{started=true;bar.value=k/N*100;const eta=(performance.now()-t0)/1000/k*(N-k);pg.textContent='Merender frame '+k+' dari '+N+(k>5?'. Perkiraan sisa '+tm(eta)+'.':'.')+(document.hidden?' Tab sedang di latar, proses jadi lambat. Kembali ke tab ini.':' Jangan tutup atau pindah tab dulu.')}});
    if(!r.isConnected)return true;
    out=blob;ext='mp4';if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(out);pv.src=purl;pv.style.display='block';dr.style.display='flex';
    busy=false;stopFn=null;lock(false);go.textContent='Ubah lagi';bar.style.display='none';pg.textContent='';m.className='msg';m.textContent='Selesai ('+(out.size/1048576).toFixed(1)+' MB). Hasil MP4 mulus'+(pcm?' dengan suara.':'.');
    return true
   }catch(e){busy=false;stopFn=null;lock(false);bar.style.display='none';go.textContent='Mulai ubah ke ASCII';pg.textContent='';
    if(canFb&&!started)return false;
    mkBad(m,started?'Proses terhenti di tengah jalan. Coba lagi, turunkan resolusi, atau pakai browser lain.':'Browser ini belum bisa membuat video. Pakai Chrome atau Safari versi terbaru.');return true}};
  go.onclick=async()=>{
   if(busy){if(stopFn)stopFn();return}
   if(!vid)return mkBad(m,'Pilih video dulu.');
   const hasMR=typeof MediaRecorder!=='undefined'&&!!cv.captureStream,wcOn=!!(window.VideoEncoder&&window.VideoFrame);
   if(!hasMR&&!wcOn)return mkBad(m,'Browser ini belum bisa merekam hasilnya. Pakai Chrome atau Safari versi terbaru.');
   const o=opt(),st0=+tt.value,tot=total(),mime=hasMR?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)):null;
   if(tot<1)return mkBad(m,'Titik mulai terlalu dekat ke akhir video.');
   if(wcOn&&await goWC(o,st0,tot,!!mime))return;
   if(!mime)return mkBad(m,'Browser ini belum mendukung format rekaman video.');
   busy=true;lock(true);go.textContent='Berhenti dan simpan';dr.style.display='none';pv.style.display='none';m.className='msg';m.textContent='';out=null;bar.value=0;bar.style.display='block';
   try{
    vid.pause();vid.currentTime=st0;await new Promise(ok=>{if(Math.abs(vid.currentTime-st0)<.05)return ok();vid.addEventListener('seeked',ok,{once:true});setTimeout(ok,2000)});
    frame();const st=cv.captureStream(o.fps);let sound=false;
    if($(r,'#vs').value==='1'){try{if(!vid._dst){const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),s=ac.createMediaElementSource(vid),d=ac.createMediaStreamDestination();s.connect(d);vid._ac=ac;vid._dst=d}
     await vid._ac.resume();vid.muted=false;vid._dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));sound=true}catch(e){sound=false}}
    if(!sound&&!vid._dst)vid.muted=true;
    const end=st0+tot,chunks=[],bps=o.tw>=1080?5e6:o.tw>=720?2.5e6:1.5e6;rec=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:bps});
    rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{busy=false;cancelAnimationFrame(raf);lock(false);go.textContent='Ubah lagi';bar.style.display='none';
     if(!chunks.length)return mkBad(m,'Rekaman kosong. Coba lagi.');
     out=new Blob(chunks,{type:mime.split(';')[0]});ext=mime.indexOf('mp4')>-1?'mp4':'webm';if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(out);pv.src=purl;pv.style.display='block';dr.style.display='flex';
     pg.textContent='';m.className='msg';m.textContent='Selesai ('+(out.size/1048576).toFixed(1)+' MB). Hasil berformat '+ext.toUpperCase()+(sound?' dengan suara.':'.')};
    stopFn=()=>{if(!busy||!rec||rec.state==='inactive')return;busy=false;cancelAnimationFrame(raf);vid.pause();frame();setTimeout(()=>{try{rec.stop()}catch(e){}},250)};
    vid.onended=()=>stopFn&&stopFn();
    rec.start(1000);await vid.play();
    let last=0;const tick=ts=>{if(!busy)return;if(!r.isConnected){busy=false;vid.pause();try{rec.stop()}catch(e){}return}
     const t=vid.currentTime;if(t>=end){stopFn();return}
     if(ts-last>=1000/o.fps-4){last=ts;frame()}
     const done=Math.max(0,t-st0);bar.value=Math.min(100,done/tot*100);pg.textContent='Merekam '+Math.round(done)+' dari '+Math.round(tot)+' detik'+(document.hidden?'. Tab sedang di latar, rekaman bisa tersendat. Kembali ke tab ini.':'. Jangan tutup atau pindah tab dulu.');raf=requestAnimationFrame(tick)};
    raf=requestAnimationFrame(tick);
   }catch(e){fail('Gagal memulai perekaman. Coba lagi atau pakai browser lain.')}}}},
{id:'lagu-card',name:'Lagu Card',desc:'Ubah lagu MP3 jadi video pemutar musik ala Apple Music atau Spotify: cover, judul, artis, lirik berjalan, equalizer, bar progres, dan tombol kontrol, lengkap dengan suara lagunya. Diproses di perangkatmu, tanpa unggah ke server.',
 html:()=>`<label class="drop" for="lf">${svg(IC.up)}<span><b>Pilih lagu (MP3)</b><span>MP3, M4A, WAV, atau OGG. Maksimal 50 MB. Judul, artis, dan cover diisi otomatis dari tag lagu bila ada.</span></span></label><input id="lf" type="file" accept="audio/*,.mp3">
<label for="lt">Gaya kartu</label><select id="lt"><option value="apple">Apple Music (gelap)</option><option value="terang">Apple Music (terang)</option><option value="spotify">Spotify</option></select>
<label for="lz">Ukuran video</label><select id="lz"><option value="9:16">9:16 (Story, Reels, TikTok)</option><option value="4:5">4:5 (Feed)</option><option value="1:1">1:1 (Persegi)</option></select>
<label for="lq">Kualitas</label><select id="lq"><option value="1">720p (cepat)</option><option value="1.5">1080p (tajam, lebih berat)</option></select>
<label for="lj">Judul lagu</label><input id="lj" maxlength="60" placeholder="Judul Lagu">
<label for="la">Artis</label><input id="la" maxlength="40" placeholder="Nama Artis">
${mkDrop('lc','Cover lagu (opsional)')}
<label for="ly">Lirik berjalan (opsional)</label><textarea id="ly" rows="6" placeholder="[00:12.50] Baris lirik pertama&#10;[00:17.00] Baris lirik kedua"></textarea>
<p class="hint" style="margin:4px 0 8px">Format LRC: tiap baris diawali waktu [menit:detik.sepersen]. Belum punya waktunya? Tempel lirik biasa lalu pakai Sinkronkan, ketuk tiap baris saat dinyanyikan. Tanpa lirik, kartu menampilkan tiga titik.</p>
<div class="row"><button type="button" id="lsy">Sinkronkan lirik dengan ketukan</button><button type="button" id="lim">Impor file .lrc</button></div><input id="lif" type="file" accept=".lrc,.txt,text/plain" style="display:none">
<div id="tsp" style="display:none;margin-top:10px;padding:12px;border-radius:12px;border:1px solid rgba(128,128,128,.4)"><p class="hint" id="tsh" style="margin:0 0 6px"></p><p id="tsl" style="font-weight:700;font-size:18px;margin:4px 0"></p><p class="hint" id="tsn" style="margin:0 0 10px"></p><div class="row"><button class="primary" type="button" id="tst">Ketuk saat baris ini dinyanyikan</button><button type="button" id="tsg">Jeda instrumental</button></div><div class="row"><button type="button" id="tsu">Mundur satu</button><button type="button" id="tsx">Batal</button></div></div>
<label for="ls">Mulai dari (menit:detik)</label><input id="ls" maxlength="5" inputmode="numeric" value="0:00">
<label for="lr">Durasi video</label><select id="lr"><option value="0" selected>Sampai lagu selesai (maks. 3 menit)</option><option value="30">30 detik</option><option value="60">60 detik</option><option value="90">90 detik</option><option value="120">2 menit</option></select>
<label for="lp">Pratinjau posisi lagu</label><input id="lp" type="range" min="0" max="100" value="30">
<canvas id="cv" width="720" height="1280" style="width:100%;max-width:300px;border-radius:14px;display:block;margin:12px auto 0"></canvas>
<progress id="pbar" max="100" value="0" style="width:100%;max-width:300px;display:none;margin:10px auto 0"></progress>
<div class="row"><button class="primary" id="go">Buat video</button><button type="button" id="pp">Putar pratinjau</button><button type="button" id="sn">Simpan pratinjau PNG</button></div>
<p class="hint" id="pg"></p>
<video id="pv" controls playsinline style="width:100%;max-width:300px;border-radius:14px;display:none;margin:12px auto 0;background:#000"></video>
<div class="row" id="dr" style="display:none"><button class="primary" id="dl">Unduh video</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m'),go=$(r,'#go'),dl=$(r,'#dl'),pg=$(r,'#pg'),pv=$(r,'#pv'),dr=$(r,'#dr'),bar=$(r,'#pbar'),ppb=$(r,'#pp'),ctl=[...r.querySelectorAll('input,select,textarea,#lsy,#lim')];
  let au=null,curFile=null,aurl='',dur=0,cov=null,covMan=false,bgc=null,base=null,busy=false,play=false,rec=null,raf=0,stopFn=null,out=null,ext='webm',purl='',an=null,fb=null,lines=[],ts=null;
  const CW=520,CH=890,FN='"Plus Jakarta Sans",Inter,system-ui,-apple-system,"Segoe UI",Arial,sans-serif';
  const P=s=>new Path2D(s),IP={star:P('M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z'),rew:P('M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z'),fwd:P('M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z'),lo:P('M7 9v6h4l5 5V4l-5 5H7z'),hi:P('M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'),note:P('M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z'),shuf:P('M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z'),rep:P('M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z'),prv:P('M6 6h2v12H6zm3.5 6l8.5 6V6z'),nxt:P('M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z'),chk:P('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z')};
  const ico=(x,p,cx,cy,s,col)=>{x.save();x.translate(cx-s/2,cy-s/2);x.scale(s/24,s/24);x.fillStyle=col;x.fill(p);x.restore()};
  const tm=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  const tmx=s=>{const c=Math.floor(Math.max(0,s)*100),mm=Math.floor(c/6000),ss=(c%6000)/100;return String(mm).padStart(2,'0')+':'+(ss<10?'0':'')+ss.toFixed(2)};
  const fit=(x,t,mw)=>{if(x.measureText(t).width<=mw)return t;while(t.length>1&&x.measureText(t+'…').width>mw)t=t.slice(0,-1);return t+'…'};
  const PAL={apple:{a:'rgba(30,26,37,.97)',b:'rgba(46,44,56,.95)',c:'rgba(41,39,51,.96)',rgb:'255,255,255',fg:'#fff',sh:'rgba(0,0,0,.45)'},terang:{a:'rgba(252,252,255,.97)',b:'rgba(243,243,249,.96)',c:'rgba(238,238,246,.97)',rgb:'22,22,29',fg:'#16161d',sh:'rgba(0,0,20,.25)'}};
  const geo=()=>{const a=$(r,'#lz').value.split(':').map(Number),Q=+$(r,'#lq').value,W0=720,H0=Math.round(W0*a[1]/a[0]),s=Math.min(1,(W0-60)/CW,(H0-60)/CH);return{Q,W0,H0,s,W:Math.round(W0*Q),H:Math.round(H0*Q),ox:(W0-CW*s)/2,oy:(H0-CH*s)/2}};
  const tf=(x,G)=>{x.setTransform(G.Q,0,0,G.Q,0,0);x.translate(G.ox,G.oy);x.scale(G.s,G.s)};
  /* tag ID3v2 (MP3): judul, artis, dan gambar cover */
  const id3=async f=>{const o={};try{const b=new Uint8Array(await f.slice(0,Math.min(f.size,6*1024*1024)).arrayBuffer());
    if(b[0]!==73||b[1]!==68||b[2]!==51)return o;
    const ver=b[3],ss=(a,i)=>(a[i]&127)*2097152+(a[i+1]&127)*16384+(a[i+2]&127)*128+(a[i+3]&127),end=Math.min(b.length,10+ss(b,6));let p=10;
    if(b[5]&64){p+=ver===4?ss(b,p):(b[p]*16777216+(b[p+1]<<16)+(b[p+2]<<8)+b[p+3])+4}
    const dec=(a,e)=>{if(e===1||e===2){let le=e===1,s=a;if(e===1&&a.length>1){if(a[0]===255&&a[1]===254){le=true;s=a.subarray(2)}else if(a[0]===254&&a[1]===255){le=false;s=a.subarray(2)}}return new TextDecoder(le?'utf-16le':'utf-16be').decode(s)}return new TextDecoder(e===3?'utf-8':'iso-8859-1').decode(a)};
    while(p+10<=end){const id=String.fromCharCode(b[p],b[p+1],b[p+2],b[p+3]);if(!/^[A-Z0-9]{4}$/.test(id))break;
     const sz=ver===4?ss(b,p+4):(b[p+4]*16777216+(b[p+5]<<16)+(b[p+6]<<8)+b[p+7]);if(sz<=0||p+10+sz>b.length)break;const d=b.subarray(p+10,p+10+sz);
     if(id==='TIT2'||id==='TPE1'){const t=dec(d.subarray(1),d[0]).replace(/\0+/g,' ').replace(/\uFEFF/g,'').trim();if(t)o[id]=t}
     else if(id==='APIC'&&!o.pic){const e=d[0];let i=1;while(i<d.length&&d[i])i++;const mime=String.fromCharCode(...d.subarray(1,i));i+=2;
      if(e===1||e===2){while(i+1<d.length&&!(d[i]===0&&d[i+1]===0))i+=2;i+=2}else{while(i<d.length&&d[i])i++;i++}
      if(i<d.length)o.pic=new Blob([d.subarray(i)],{type:/^image\//.test(mime)?mime:'image/jpeg'})}
     p+=10+sz}}catch(e){}return o};
  /* lirik LRC: [mm:ss.xx] teks (boleh beberapa waktu per baris) */
  const lrc=t=>{const L=[];t.split(/\r?\n/).forEach(ln=>{const ts=[],s=ln.replace(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g,(a,mm,ss,ff)=>{ts.push(+mm*60+ +ss+(ff?+('0.'+ff):0));return ''}).trim();ts.forEach(k=>L.push({t:k,s}))});return L.sort((a,b)=>a.t-b.t)};
  /* baris lirik aktif; baris sebelumnya memudar keluar saat baris baru masuk */
  const lyr=t=>{let i=-1;for(let k=0;k<lines.length;k++){if(lines[k].t<=t)i=k;else break}if(i<0)return{};const l=lines[i],nx=lines[i+1],ex=nx?Math.min(nx.t,l.t+9):l.t+9,a=Math.min(1,(t-l.t)/.28),o={};
   if(l.s&&t<ex){const to=l.t+9<(nx?nx.t:1e9);o.c={s:l.s,a:a*(to?Math.max(0,Math.min(1,(ex-t)/.3)):1),dy:(1-a)*12}}
   const pv=lines[i-1];if(pv&&pv.s&&a<1&&l.t-pv.t<=9)o.p={s:pv.s,a:1-a,dy:-a*12};return o};
  const lyText=(x,s,px,py,mw,al,f0,f1,lh,col,a,dy)=>{x.globalAlpha=Math.max(0,Math.min(1,a));x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';let fs=f0;x.font='700 '+fs+'px '+FN;while(fs>f1&&x.measureText(s).width>mw){fs--;x.font='700 '+fs+'px '+FN}
   if(x.measureText(s).width<=mw)x.fillText(s,px,py+dy);else{const w=s.split(' ');let q='',k=0;for(;k<w.length;k++){const z=q?q+' '+w[k]:w[k];if(x.measureText(z).width>mw&&q)break;q=z}x.fillText(fit(x,q,mw),px,py-lh/2+dy);x.fillText(fit(x,w.slice(k).join(' '),mw),px,py+lh/2+dy)}x.globalAlpha=1};
  /* warna dominan cover (condong ke warna yang jenuh) */
  const dom=()=>{if(!cov)return[91,60,196];const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(cov,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let R=0,Gg=0,B=0,w=0;for(let i=0;i<d.length;i+=4){const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),k=(mx-mn)/255+.04;R+=d[i]*k;Gg+=d[i+1]*k;B+=d[i+2]*k;w+=k}return[R/w,Gg/w,B/w]};
  const rgb=(c,k)=>'rgb('+c.map(v=>Math.round(Math.min(255,v*k))).join(',')+')';
  /* latar: cover diburamkan sangat halus (Apple) atau gradasi warna cover (Spotify) */
  const mkBg=(G,th)=>{const c=document.createElement('canvas');c.width=G.W;c.height=G.H;const x=c.getContext('2d');
   if(th==='spotify'){const d=dom(),g=x.createLinearGradient(0,0,0,G.H);g.addColorStop(0,rgb(d,.8));g.addColorStop(.72,'#121212');g.addColorStop(1,'#121212');x.fillStyle=g;x.fillRect(0,0,G.W,G.H);return c}
   if(cov){const sw=90,sh=Math.round(90*G.H/G.W);let a=document.createElement('canvas');a.width=sw;a.height=sh;const g=a.getContext('2d');g.imageSmoothingQuality='high';const k=Math.max(sw/cov.width,sh/cov.height);g.drawImage(cov,(sw-cov.width*k)/2,(sh-cov.height*k)/2,cov.width*k,cov.height*k);
    const im=g.getImageData(0,0,sw,sh),A=im.data,B=new Uint8ClampedArray(A.length),R=5,N=2*R+1,cl=(v,n)=>v<0?0:v>n-1?n-1:v;
    for(let ps=0;ps<3;ps++){
     for(let y=0;y<sh;y++)for(let c=0;c<3;c++){const o=y*sw*4+c;let sm=0;for(let i=-R;i<=R;i++)sm+=A[o+cl(i,sw)*4];for(let xx=0;xx<sw;xx++){B[o+xx*4]=sm/N;sm+=A[o+cl(xx+R+1,sw)*4]-A[o+cl(xx-R,sw)*4]}}
     for(let xx=0;xx<sw;xx++)for(let c=0;c<3;c++){const o=xx*4+c;let sm=0;for(let i=-R;i<=R;i++)sm+=B[o+cl(i,sh)*sw*4];for(let y=0;y<sh;y++){A[o+y*sw*4]=sm/N;sm+=B[o+cl(y+R+1,sh)*sw*4]-B[o+cl(y-R,sh)*sw*4]}}}
    for(let i=3;i<A.length;i+=4)A[i]=255;g.putImageData(im,0,0);
    for(const s of [[Math.round(G.W/2),Math.round(G.H/2)],[G.W,G.H]]){const b=document.createElement('canvas');b.width=s[0];b.height=s[1];const q=b.getContext('2d');q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(a,0,0,s[0],s[1]);a=b}
    x.drawImage(a,0,0)}
   else{const g=x.createLinearGradient(0,0,G.W,G.H);g.addColorStop(0,'#27408b');g.addColorStop(1,'#1a1030');x.fillStyle=g;x.fillRect(0,0,G.W,G.H)}
   const o=x.createLinearGradient(0,0,0,G.H);if(th==='terang'){o.addColorStop(0,'rgba(248,248,254,.86)');o.addColorStop(.4,'rgba(248,248,254,.45)');o.addColorStop(.75,'rgba(248,248,254,.58)');o.addColorStop(1,'rgba(248,248,254,.84)')}else{o.addColorStop(0,'rgba(0,0,10,.9)');o.addColorStop(.4,'rgba(0,0,10,.28)');o.addColorStop(.75,'rgba(0,0,10,.45)');o.addColorStop(1,'rgba(8,8,16,.72)')}x.fillStyle=o;x.fillRect(0,0,G.W,G.H);return c};
  /* lapisan statis: latar, kartu, cover, judul, artis, track progres, tombol, volume */
  const mkBase=()=>{const G=geo(),th=$(r,'#lt').value;if(!bgc)bgc=mkBg(G,th);const c=document.createElement('canvas');c.width=G.W;c.height=G.H;const x=c.getContext('2d');x.drawImage(bgc,0,0);x.save();tf(x,G);
   const ttl=$(r,'#lj').value.trim()||'Judul Lagu',art=$(r,'#la').value.trim()||'Nama Artis';
   const art2=(px,py,w,h,rad)=>{x.save();x.beginPath();x.roundRect(px,py,w,h,rad);x.clip();if(cov){const sc=Math.max(w/cov.width,h/cov.height);x.drawImage(cov,px+w/2-cov.width*sc/2,py+h/2-cov.height*sc/2,cov.width*sc,cov.height*sc)}else{const q=x.createLinearGradient(px,py,px+w,py+h);q.addColorStop(0,'#7c3aed');q.addColorStop(1,'#ec4899');x.fillStyle=q;x.fillRect(px,py,w,h);ico(x,IP.note,px+w/2,py+h/2,w*.42,'rgba(255,255,255,.55)')}x.restore()};
   x.textBaseline='middle';x.textAlign='left';
   if(th==='spotify'){
    x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=36;x.shadowOffsetY=12;x.fillStyle='#222';x.beginPath();x.roundRect(32,30,456,456,10);x.fill();x.restore();art2(32,30,456,456,10);
    x.fillStyle='#fff';x.font='700 30px '+FN;x.fillText(fit(x,ttl,380),32,532);x.fillStyle='#b3b3b3';x.font='500 21px '+FN;x.fillText(fit(x,art,380),32,568);ico(x,IP.chk,468,548,36,'#1ed760');
    x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.roundRect(32,611,456,5,2.5);x.fill();
    ico(x,IP.shuf,52,716,30,'#b3b3b3');ico(x,IP.prv,150,716,46,'#fff');x.fillStyle='#fff';x.beginPath();x.arc(260,716,40,0,7);x.fill();x.fillStyle='#000';x.beginPath();x.roundRect(246,700,9,32,2);x.fill();x.beginPath();x.roundRect(265,700,9,32,2);x.fill();ico(x,IP.nxt,370,716,46,'#fff');ico(x,IP.rep,468,716,30,'#b3b3b3');
    x.fillStyle=rgb(dom(),.5);x.beginPath();x.roundRect(32,780,456,100,16);x.fill()}
   else{const Pl=PAL[th]||PAL.apple;
    x.save();x.shadowColor=Pl.sh;x.shadowBlur=50;x.shadowOffsetY=18;x.fillStyle=Pl.b;x.beginPath();x.roundRect(0,0,CW,CH,42);x.fill();x.restore();
    const g=x.createLinearGradient(0,0,0,CH);g.addColorStop(0,Pl.a);g.addColorStop(.55,Pl.b);g.addColorStop(1,Pl.c);x.fillStyle=g;x.beginPath();x.roundRect(0,0,CW,CH,42);x.fill();
    art2(32,32,456,452,18);
    x.fillStyle=Pl.fg;x.font='600 28px '+FN;x.fillText(fit(x,ttl,362),32,613);
    x.fillStyle='rgba('+Pl.rgb+',.5)';x.font='500 21px '+FN;x.fillText(fit(x,art,362),32,647);
    x.fillStyle='rgba('+Pl.rgb+',.38)';for(let i=0;i<4;i++){x.beginPath();x.arc(467+i*8.5,634,2.1,0,7);x.fill()}
    x.fillStyle='rgba('+Pl.rgb+',.22)';x.beginPath();x.roundRect(32,680,456,4,2);x.fill();x.fillStyle='rgba('+Pl.rgb+',.5)';x.beginPath();x.arc(486,682,3.5,0,7);x.fill();
    ico(x,IP.star,47,770,34,Pl.fg);ico(x,IP.rew,180,770,46,Pl.fg);x.fillStyle=Pl.fg;x.beginPath();x.roundRect(248,752,9,36,2);x.fill();x.beginPath();x.roundRect(263,752,9,36,2);x.fill();ico(x,IP.fwd,340,770,46,Pl.fg);
    ico(x,IP.lo,38,848,22,'rgba('+Pl.rgb+',.55)');x.fillStyle='rgba('+Pl.rgb+',.22)';x.beginPath();x.roundRect(58,846,390,4,2);x.fill();x.fillStyle=Pl.fg;x.beginPath();x.roundRect(58,846,320,4,2);x.fill();x.fillStyle='rgba('+Pl.rgb+',.5)';x.beginPath();x.arc(446,848,3.5,0,7);x.fill();ico(x,IP.hi,474,848,30,'rgba('+Pl.rgb+',.85)')}
   x.restore();return c};
  /* lapisan bergerak: lirik, equalizer, progres, waktu */
  const draw=(t,lv)=>{if(!base)base=mkBase();const G=geo(),th=$(r,'#lt').value,x=cv.getContext('2d');if(cv.width!==G.W||cv.height!==G.H){cv.width=G.W;cv.height=G.H;cv.style.aspectRatio=G.W+'/'+G.H}x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.drawImage(base,0,0);x.save();tf(x,G);
   const D=dur||225,p=Math.max(0,Math.min(1,t/D)),hs=lv||[0,1,2,3,4].map(i=>.3+.55*Math.abs(Math.sin(t*2.6+i*1.9))),L=lyr(t);x.textBaseline='middle';
   if(th==='spotify'){
    x.fillStyle='#fff';x.beginPath();x.roundRect(32,611,Math.max(5,456*p),5,2.5);x.fill();x.beginPath();x.arc(32+456*p,613.5,7,0,7);x.fill();
    x.fillStyle='#b3b3b3';x.font='500 15px '+FN;x.textAlign='left';x.fillText(tm(t),32,642);x.textAlign='right';x.fillText('-'+tm(Math.floor(D)-Math.floor(t)),488,642);
    x.fillStyle='rgba(255,255,255,.9)';hs.forEach((v,i)=>{const h=4+Math.max(0,Math.min(1,v))*22;x.beginPath();x.roundRect(436+i*9,812-h,5,h,2);x.fill()});
    if(L.p)lyText(x,L.p.s,56,830,372,'left',22,17,26,'#fff',L.p.a,L.p.dy);
    if(L.c)lyText(x,L.c.s,56,830,372,'left',22,17,26,'#fff',L.c.a,L.c.dy);
    else if(!L.p){x.textAlign='left';for(let i=0;i<3;i++){x.fillStyle='rgba(255,255,255,'+(.3+.5*(.5+.5*Math.sin(t*3.2-i*.9))).toFixed(3)+')';x.beginPath();x.arc(62+i*16,830,4,0,7);x.fill()}}}
   else{const Pl=PAL[th]||PAL.apple;
    x.fillStyle=Pl.fg;x.beginPath();x.roundRect(32,680,Math.max(4,456*p),4,2);x.fill();
    x.fillStyle='rgba('+Pl.rgb+',.55)';x.font='500 16px '+FN;x.textAlign='left';x.fillText(tm(t),32,704);x.textAlign='right';x.fillText('-'+tm(Math.floor(D)-Math.floor(t)),488,704);
    x.fillStyle=Pl.fg;hs.forEach((v,i)=>{const h=4+Math.max(0,Math.min(1,v))*20;x.beginPath();x.roundRect(413+i*9,641-h,5,h,2);x.fill()});
    if(L.p)lyText(x,L.p.s,260,536,456,'center',23,20,30,Pl.fg,L.p.a,L.p.dy);
    if(L.c)lyText(x,L.c.s,260,536,456,'center',23,20,30,Pl.fg,L.c.a,L.c.dy);
    else if(!L.p){for(let i=0;i<3;i++){x.fillStyle='rgba('+Pl.rgb+','+(.28+.42*(.5+.5*Math.sin(t*3.2-i*.9))).toFixed(3)+')';x.beginPath();x.arc(246+i*14,536,3.4,0,7);x.fill()}}}
   x.restore()};
  const bands=()=>{if(!an)return null;const d=fb||(fb=new Uint8Array(an.frequencyBinCount));an.getByteFrequencyData(d);return[[1,3],[4,8],[9,20],[21,60],[61,160]].map(q=>{let s=0;for(let k=q[0];k<=q[1];k++)s+=d[k];return Math.min(1,Math.pow(s/(q[1]-q[0]+1)/255,1.1)*1.4)})};
  /* graf audio: sumber, volume (fade), analyser untuk equalizer, tujuan rekaman */
  const graph=()=>{if(au._ac)return;const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),s=ac.createMediaElementSource(au),g=ac.createGain(),a=ac.createAnalyser(),d=ac.createMediaStreamDestination();a.fftSize=1024;a.smoothingTimeConstant=.6;s.connect(g);g.connect(a);a.connect(d);au._ac=ac;au._dst=d;au._an=a;au._g=g;au._out=false};
  const hear=on=>{graph();if(on&&!au._out){au._an.connect(au._ac.destination);au._out=true}else if(!on&&au._out){au._an.disconnect(au._ac.destination);au._out=false}};
  const pt=()=>(+$(r,'#lp').value/100)*(dur||225);
  const redraw=()=>{if(!busy&&!play)draw(pt())};
  const startSec=()=>{const v=$(r,'#ls').value.trim(),mt=/^(\d{1,3}):([0-5]?\d)$/.exec(v);return mt?+mt[1]*60+ +mt[2]:/^\d+$/.test(v)?+v:0};
  const total=()=>{const sel=+$(r,'#lr').value;return Math.min(sel||180,Math.max(0,dur-startSec()),180)};
  const lock=v=>{ctl.forEach(e=>{e.disabled=v});ppb.disabled=v};
  const fonts=()=>document.fonts&&document.fonts.load?Promise.all(['600 28px','700 23px','700 30px','500 21px','500 16px'].map(f=>document.fonts.load(f+' "Plus Jakarta Sans"'))).catch(()=>{}):Promise.resolve();
  const stopPrev=()=>{if(!play)return;play=false;cancelAnimationFrame(raf);if(au)au.pause();an=null;ppb.textContent='Putar pratinjau';redraw()};
  $(r,'#lf').onchange=e=>{const f=e.target.files[0];if(!f||busy)return;
   if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(f.name))return mkBad(m,'Pilih file audio (MP3, M4A, WAV, atau OGG).');
   if(f.size>MAXIN)return mkBad(m,'Ukuran lagu maksimal 50 MB.');
   stopPrev();if(ts)tsEnd(false);if(aurl)URL.revokeObjectURL(aurl);aurl=URL.createObjectURL(f);const a=new Audio();a.preload='auto';a.src=aurl;
   const ready=async()=>{if(!isFinite(a.duration)||a.duration<3)return mkBad(m,'Lagu tidak bisa dibaca atau terlalu pendek.');
    if(au){au.pause();if(au._ac)au._ac.close().catch(()=>{})}
    au=a;curFile=f;dur=a.duration;out=null;dr.style.display='none';pv.style.display='none';m.className='msg';m.textContent='';a.currentTime=0;
    const t=await id3(f),nm=f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
    $(r,'#lj').value=(t.TIT2||nm).slice(0,60);$(r,'#la').value=(t.TPE1||'').slice(0,40);
    if(t.pic){mkImg(t.pic,i=>{if(i&&!covMan){cov=i;bgc=null;base=null;redraw()}})}else if(!covMan){cov=null}
    bgc=null;base=null;pg.textContent='Durasi lagu '+tm(dur)+(t.pic?'. Cover diambil dari tag lagu.':'.');redraw()};
   a.onloadedmetadata=()=>{if(a.duration===Infinity){a.addEventListener('timeupdate',()=>{a.currentTime=0;ready()},{once:true});a.currentTime=1e101}else ready()};
   a.onerror=()=>mkBad(m,'Lagu tidak bisa dibaca di browser ini. Coba format MP3.')};
  mkLoad(r,'#lc',m,i=>{cov=i;covMan=true;bgc=null;base=null;redraw()});
  r.addEventListener('input',e=>{const id=e.target.id;if(id==='lf'||id==='lc'||id==='lif'||busy)return;if(id==='ly')lines=lrc(e.target.value);if(id==='lj'||id==='la'||id==='lt'||id==='lz'||id==='lq'){base=null;if(id!=='lj'&&id!=='la')bgc=null}if(id==='lp'&&play&&au)au.currentTime=pt();redraw()});
  /* impor file .lrc */
  $(r,'#lim').onclick=()=>$(r,'#lif').click();
  $(r,'#lif').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>400*1024)return mkBad(m,'File lirik terlalu besar (maksimal 400 KB).');const t=await f.text();$(r,'#ly').value=t.slice(0,60000);lines=lrc(t);m.className='msg';m.textContent=lines.length?'Lirik diimpor: '+lines.length+' baris.':'File dibaca, tapi tidak ada waktu LRC di dalamnya. Pakai Sinkronkan untuk memberi waktu.';redraw()};
  /* sinkron lirik dengan ketukan */
  const tsShow=()=>{const n=ts.src.length;$(r,'#tsh').textContent='Baris '+Math.min(ts.i+1,n)+' dari '+n+'. Lagu diputar, ketuk tepat saat baris ini mulai dinyanyikan.';$(r,'#tsl').textContent=ts.src[ts.i]||'';$(r,'#tsn').textContent=ts.src[ts.i+1]?'Berikutnya: '+ts.src[ts.i+1]:'Baris terakhir.'};
  const tsEnd=ok=>{if(!ts)return;const T=ts;ts=null;T.a.pause();$(r,'#tsp').style.display='none';lock(false);
   if(ok&&T.out.length){const v=T.out.map(o=>'['+tmx(o.t)+'] '+o.s).join('\n');$(r,'#ly').value=v;lines=lrc(v);m.className='msg';m.textContent='Lirik tersinkron ('+T.out.length+' baris). Putar pratinjau untuk memeriksa.';redraw()}};
  $(r,'#lsy').onclick=async()=>{if(!au)return mkBad(m,'Pilih lagu dulu.');if(busy)return;stopPrev();
   const src=$(r,'#ly').value.split(/\r?\n/).map(s=>s.replace(/\[[^\]]*\]/g,'').trim()).filter(Boolean);if(!src.length)return mkBad(m,'Tempel lirik dulu di kolom lirik (satu baris per kalimat).');
   const a=new Audio(aurl);a.preload='auto';ts={src,i:0,out:[],kind:[],a};lock(true);$(r,'#tsp').style.display='block';tsShow();
   try{a.currentTime=Math.min(startSec(),Math.max(0,dur-1));await a.play()}catch(e){tsEnd(false);mkBad(m,'Lagu tidak bisa diputar untuk sinkron. Coba lagi.')}};
  const tap=gap=>{if(!ts)return;const t=Math.max(0,ts.a.currentTime-.12);if(gap){ts.out.push({t,s:''});ts.kind.push(0)}else{if(ts.i>=ts.src.length)return;ts.out.push({t,s:ts.src[ts.i]});ts.kind.push(1);ts.i++}
   if(ts.i>=ts.src.length){setTimeout(()=>tsEnd(true),400);$(r,'#tsl').textContent='Selesai';$(r,'#tsn').textContent='';return}tsShow()};
  $(r,'#tst').onclick=()=>tap(false);$(r,'#tsg').onclick=()=>tap(true);
  $(r,'#tsu').onclick=()=>{if(!ts||!ts.out.length)return;ts.out.pop();if(ts.kind.pop())ts.i--;tsShow()};
  $(r,'#tsx').onclick=()=>tsEnd(false);
  /* pratinjau suara dan animasi tanpa merekam */
  ppb.onclick=async()=>{if(play)return stopPrev();if(!au)return mkBad(m,'Pilih lagu dulu.');if(busy||ts)return;
   try{graph();hear(true);au._g.gain.value=1;await au._ac.resume();au.currentTime=pt();await au.play()}catch(e){return mkBad(m,'Pratinjau suara gagal diputar.')}
   play=true;an=au._an;ppb.textContent='Hentikan pratinjau';
   const tick=()=>{if(!play)return;const t=au.currentTime;draw(t,bands());$(r,'#lp').value=Math.min(100,Math.round(100*t/dur));if(au.ended||t>=dur-.05){stopPrev();return}raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)};
  $(r,'#sn').onclick=()=>{if(play)stopPrev();draw(pt());mkDl(cv,'lagu-card.png','image/png',m,'Pratinjau diunduh sebagai PNG.')};
  dl.onclick=()=>{if(out)ascSave(out,'lagu-card.'+ext)};
  const fail=t=>{busy=false;cancelAnimationFrame(raf);if(au)au.pause();if(rec){rec.onstop=null;try{if(rec.state!=='inactive')rec.stop()}catch(e){}}an=null;lock(false);bar.style.display='none';go.textContent='Buat video';mkBad(m,t)};
  /* render per frame (WebCodecs): 30 fps tepat, equalizer dihitung dari suara lagu, MP4 berdurasi benar */
  const goWC=async(st0,tot,canFb)=>{
   busy=true;lock(true);go.textContent='Berhenti dan simpan';dr.style.display='none';pv.style.display='none';m.className='msg';m.textContent='';out=null;bar.value=0;bar.style.display='block';
   let stopReq=false,started=false;stopFn=()=>{stopReq=true;pg.textContent='Menyimpan hasil...'};
   try{
    const fps=30,G=geo(),wc=await wcSupport(G.W,G.H,fps,G.Q>1?8e6:5e6,true);if(!wc)throw new Error('wc');
    await fonts();base=null;draw(st0);pg.textContent='Menyiapkan suara lagu...';
    const pc=await wcPcm(curFile,st0,tot,.1,.35),prev=new Float32Array(512),n=Math.floor(tot*fps);
    const blob=await wcRender({src:cv,fps,n,cfg:wc,pcm:pc,stop:()=>stopReq||!r.isConnected,
     draw:i=>{const t=i/fps;draw(st0+t,wcBands(pc,t,prev))},
     prog:(k,N)=>{started=true;bar.value=k/N*100;pg.textContent='Merender '+Math.round(k/fps)+' dari '+Math.round(N/fps)+' detik'+(document.hidden?'. Tab sedang di latar, proses jadi lambat. Kembali ke tab ini.':'. Jangan tutup atau pindah tab dulu.')}});
    if(!r.isConnected)return true;
    out=blob;ext='mp4';if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(out);pv.src=purl;pv.style.display='block';dr.style.display='flex';
    busy=false;stopFn=null;lock(false);go.textContent='Buat lagi';bar.style.display='none';pg.textContent='';m.className='msg';m.textContent='Selesai ('+(out.size/1048576).toFixed(1)+' MB). Hasil MP4 dengan suara lagu.';
    return true
   }catch(e){busy=false;stopFn=null;lock(false);bar.style.display='none';go.textContent='Buat video';pg.textContent='';
    if(canFb&&!started)return false;
    mkBad(m,started?'Proses terhenti di tengah jalan. Coba lagi, pilih 720p, atau pakai browser lain.':'Browser ini belum bisa membuat video. Pakai Chrome atau Safari versi terbaru.');return true}};
  go.onclick=async()=>{
   if(busy){if(stopFn)stopFn();return}
   if(!au)return mkBad(m,'Pilih lagu dulu.');if(ts)return mkBad(m,'Selesaikan atau batalkan sinkron lirik dulu.');stopPrev();
   const hasMR=typeof MediaRecorder!=='undefined'&&!!cv.captureStream,wcOn=!!(window.VideoEncoder&&window.VideoFrame);
   if(!hasMR&&!wcOn)return mkBad(m,'Browser ini belum bisa merekam video. Pakai Chrome atau Safari versi terbaru.');
   const mime=hasMR?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)):null;
   const st0=startSec(),tot=total();if(st0>=dur-2||tot<3)return mkBad(m,'Titik mulai terlalu dekat ke akhir lagu.');
   if(wcOn&&await goWC(st0,tot,!!mime))return;
   if(!mime)return mkBad(m,'Browser ini belum mendukung format rekaman video.');
   busy=true;lock(true);go.textContent='Berhenti dan simpan';dr.style.display='none';pv.style.display='none';m.className='msg';m.textContent='';out=null;bar.value=0;bar.style.display='block';
   try{
    await fonts();base=null;draw(st0);const stm=cv.captureStream(24);
    graph();hear(false);an=au._an;await au._ac.resume();au.muted=false;au._g.gain.value=0;au._dst.stream.getAudioTracks().forEach(t=>stm.addTrack(t));
    au.currentTime=st0;await new Promise(ok=>{if(Math.abs(au.currentTime-st0)<.05)return ok();au.addEventListener('seeked',ok,{once:true});setTimeout(ok,1500)});
    const end=st0+tot,chunks=[],G=geo();rec=new MediaRecorder(stm,{mimeType:mime,videoBitsPerSecond:G.Q>1?6e6:3e6,audioBitsPerSecond:160000});
    rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{busy=false;cancelAnimationFrame(raf);an=null;lock(false);go.textContent='Buat lagi';bar.style.display='none';au._g.gain.value=1;
     if(!chunks.length)return mkBad(m,'Rekaman kosong. Coba lagi.');
     out=new Blob(chunks,{type:mime.split(';')[0]});ext=mime.indexOf('mp4')>-1?'mp4':'webm';if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(out);pv.src=purl;pv.style.display='block';dr.style.display='flex';
     pg.textContent='';m.className='msg';m.textContent='Selesai ('+(out.size/1048576).toFixed(1)+' MB). Hasil berformat '+ext.toUpperCase()+' dengan suara lagu.'};
    stopFn=()=>{if(!busy||!rec||rec.state==='inactive')return;busy=false;cancelAnimationFrame(raf);draw(Math.min(au.currentTime,end),bands());au.pause();setTimeout(()=>{try{rec.stop()}catch(e){}},300)};
    au.onended=()=>stopFn&&stopFn();
    rec.start(1000);await au.play();
    let last=0;const tick=ts2=>{if(!busy)return;if(!r.isConnected){busy=false;au.pause();try{rec.stop()}catch(e){}return}
     const t=au.currentTime;if(t>=end){stopFn();return}
     au._g.gain.value=Math.max(0,Math.min(1,(t-st0)/.35,(end-t)/.35));
     if(ts2-last>=1000/24-4){last=ts2;draw(t,bands())}
     bar.value=Math.min(100,(t-st0)/tot*100);pg.textContent='Merekam '+Math.round(t-st0)+' dari '+Math.round(tot)+' detik'+(document.hidden?'. Tab sedang di latar, rekaman bisa tersendat. Kembali ke tab ini.':'. Jangan tutup atau pindah tab dulu.');raf=requestAnimationFrame(tick)};
    raf=requestAnimationFrame(tick);
   }catch(e){fail('Gagal memulai perekaman. Coba lagi atau pakai browser lain.')}};
  draw(pt());fonts().then(()=>{base=null;redraw()})}},
{id:'watermark-foto',name:'Watermark Foto',desc:'Tempel teks watermark di foto: pojok, tengah, atau berulang miring menutupi seluruh foto. Atur warna, ukuran, dan transparansinya. Diproses di perangkatmu.',
 html:()=>`${mkDrop('wf','Pilih foto')}
<label for="wt">Teks watermark</label><input id="wt" maxlength="40" value="@maliktools">
<label for="wp">Posisi</label><select id="wp"><option value="br">Pojok kanan bawah</option><option value="bl">Pojok kiri bawah</option><option value="c">Tengah</option><option value="t">Berulang miring</option></select>
<label for="wc">Warna</label><select id="wc"><option value="#ffffff">Putih</option><option value="#000000">Hitam</option></select>
<label for="wz">Ukuran</label><input id="wz" type="range" min="2" max="12" value="5">
<label for="wo">Transparansi</label><input id="wo" type="range" min="10" max="100" value="60">
<canvas id="cv" style="width:100%;border-radius:12px;display:none;margin-top:12px"></canvas>
<div class="row"><button class="primary" id="dl">Unduh foto</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null;
  const draw=()=>{if(!im)return;const s=Math.min(1,2400/Math.max(im.width,im.height)),w=Math.round(im.width*s),h=Math.round(im.height*s);cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0,w,h);
   const t=$(r,'#wt').value.trim();if(!t)return;const fs=Math.max(12,w*$(r,'#wz').value/100),p=$(r,'#wp').value,col=$(r,'#wc').value;
   x.font=`700 ${fs}px system-ui,Arial,sans-serif`;x.globalAlpha=$(r,'#wo').value/100;x.fillStyle=col;x.shadowColor=col==='#ffffff'?'#0008':'#fff8';x.shadowBlur=fs/8;
   if(p==='t'){x.save();x.translate(w/2,h/2);x.rotate(-.5);x.textAlign='center';const gx=x.measureText(t).width+fs*2,gy=fs*3,R=Math.hypot(w,h);for(let yy=-R,k=0;yy<R;yy+=gy,k++)for(let xx=-R;xx<R;xx+=gx)x.fillText(t,xx+(k%2?gx/2:0),yy);x.restore()}
   else{x.textAlign=p==='br'?'right':p==='bl'?'left':'center';const px=p==='br'?w-fs*.6:p==='bl'?fs*.6:w/2,py=p==='c'?h/2+fs/3:h-fs*.6;x.fillText(t,px,py)}};
  mkLoad(r,'#wf',m,i=>{im=i;cv.style.display='block';draw()});r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih foto dulu.');draw();mkDl(cv,'watermark.jpg','image/jpeg',m,'Foto berwatermark diunduh.')}}},
{id:'avatar-bulat',name:'Avatar Bulat',desc:'Potong foto jadi foto profil bulat atau kotak membulat dengan bingkai warna. Geser dan zoom foto sampai pas, lalu unduh PNG 1024 px. Diproses di perangkatmu.',
 html:()=>`${mkDrop('af','Pilih foto profil')}
<label for="as">Bentuk</label><select id="as"><option value="c">Bulat</option><option value="r">Kotak membulat</option></select>
<label for="ar">Bingkai</label><select id="ar"><option value="">Tanpa bingkai</option><option value="#ffffff">Putih</option><option value="#111111">Hitam</option><option value="#4fd69a">Hijau</option></select>
<label for="az">Zoom</label><input id="az" type="range" min="100" max="300" value="100">
<canvas id="cv" width="600" height="600" style="width:100%;max-width:320px;aspect-ratio:1;display:none;margin:12px auto 0;touch-action:none;cursor:grab;background:repeating-conic-gradient(#8884 0 25%,#0000 0 50%) 0 0/20px 20px;border-radius:12px"></canvas>
<p class="hint" id="ah" hidden>Geser foto di dalam bingkai untuk mengatur posisinya.</p>
<div class="row"><button class="primary" id="dl">Unduh avatar</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null,ox=0,oy=0,on=null;
  const paint=(c,S)=>{c.width=c.height=S;const x=c.getContext('2d');if(!im)return;const col=$(r,'#ar').value,rw=col?S*.035:0,sc=S/Math.min(im.width,im.height)*($(r,'#az').value/100),mx=Math.max(0,(im.width*sc-S)/2/S),my=Math.max(0,(im.height*sc-S)/2/S);
   ox=Math.max(-mx,Math.min(mx,ox));oy=Math.max(-my,Math.min(my,oy));
   const pth=i=>{x.beginPath();if($(r,'#as').value==='c')x.arc(S/2,S/2,S/2-i,0,7);else x.roundRect(i,i,S-2*i,S-2*i,S*.22)};
   x.save();pth(rw);x.clip();x.drawImage(im,S/2+ox*S-im.width*sc/2,S/2+oy*S-im.height*sc/2,im.width*sc,im.height*sc);x.restore();
   if(col){pth(rw/2);x.lineWidth=rw;x.strokeStyle=col;x.stroke()}};
  const draw=()=>paint(cv,600);
  mkLoad(r,'#af',m,i=>{im=i;ox=oy=0;cv.style.display='block';$(r,'#ah').hidden=false;draw()});r.addEventListener('input',draw);
  cv.onpointerdown=e=>{on=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'};
  cv.onpointermove=e=>{if(!on)return;const b=cv.getBoundingClientRect();ox+=(e.clientX-on[0])/b.width;oy+=(e.clientY-on[1])/b.height;on=[e.clientX,e.clientY];draw()};
  cv.onpointerup=cv.onpointercancel=()=>{on=null;cv.style.cursor='grab'};
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih foto dulu.');const o=document.createElement('canvas');paint(o,1024);mkDl(o,'avatar.png','image/png',m,'Avatar diunduh sebagai PNG transparan.')}}},
{id:'like-menu',name:'Like Menu (Foto/Video)',desc:'Bikin tampilan menu tahan-lama ala TikTok (Sematkan ke atas, Jadikan privat, Bagikan, atau Batal suka) dengan foto atau video sendiri dan username yang bisa diganti. Foto jadi PNG, video jadi MP4. Link TikTok juga bisa dipakai, dan latar belakang bisa pakai screenshot TikTok aslimu. Diproses di perangkatmu.',
 html:()=>`<style>
main[data-tool="like-menu"] .lm{display:grid;gap:14px}
main[data-tool="like-menu"] .lm-st{display:grid;justify-items:center;gap:10px;padding:16px 14px;border:1px solid var(--bd,#2b2b30);border-radius:18px;background:var(--field,#121214)}
main[data-tool="like-menu"] .lm-st canvas{margin:0!important;box-shadow:0 12px 32px rgba(0,0,0,.38)}
main[data-tool="like-menu"] .lm-st .row,main[data-tool="like-menu"] .lm-st .msg,main[data-tool="like-menu"] .lm-st .hint{width:100%;max-width:300px;margin:0;text-align:center}
main[data-tool="like-menu"] .lm-st .row>button{flex:1}
main[data-tool="like-menu"] .lm-fm{display:grid;gap:12px;min-width:0}
main[data-tool="like-menu"] .lm-sc{display:grid;gap:12px;padding:14px;border:1px solid var(--bd,#2b2b30);border-radius:18px;min-width:0}
main[data-tool="like-menu"] .lm-sc>h3{margin:0;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#9a9aa2)}
main[data-tool="like-menu"] .lm-sc>h3::before{content:"";width:3px;height:14px;border-radius:2px;background:var(--tc,#ff6b9a)}
main[data-tool="like-menu"] .lm-sc label:not(.drop){display:block;margin:0 0 6px}
main[data-tool="like-menu"] .lm-sc .drop{margin:0}
main[data-tool="like-menu"] .lm-sc input[type=range]{margin:0;width:100%}
main[data-tool="like-menu"] .lm-sc .row{margin:0}
main[data-tool="like-menu"] .lm-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
main[data-tool="like-menu"] .lm-g2>div{min-width:0}
main[data-tool="like-menu"] .lm-sc select,main[data-tool="like-menu"] .lm-sc input:not([type=file]):not([type=range]){width:100%;box-sizing:border-box}
@media(min-width:900px){main[data-tool="like-menu"] .lm{grid-template-columns:330px minmax(0,1fr);align-items:start}main[data-tool="like-menu"] .lm-st{position:sticky;top:84px}}
</style>
<div class="lm">
<div class="lm-st"><canvas id="cv" style="width:100%;max-width:260px;display:block;border-radius:14px;touch-action:manipulation"></canvas>
<p class="hint" id="lh" hidden>Ketuk pratinjau untuk memutar atau menjeda video.</p>
<div class="row"><button class="primary" id="dl">Unduh PNG</button></div><p class="msg" id="m" role="status"></p></div>
<div class="lm-fm">
<section class="lm-sc"><h3>Media</h3>
<div><label for="lu">Username (@ ditambahkan otomatis)</label><input id="lu" type="text" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" value="maliktools" placeholder="maliktools"></div>
<label class="drop" for="lm">${svg(IC.up)}<span><b>Foto atau video dari perangkat</b><span>JPG, PNG, WebP, atau video MP4 (video diambil maksimal 30 detik).</span></span></label><input id="lm" type="file" accept="image/*,video/*">
<div><label for="ll">Atau link video / foto TikTok</label><div class="row"><input id="ll" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://vt.tiktok.com/..."><button type="button" class="primary" id="lg">Ambil</button></div></div>
<div id="ac" style="display:none"><label for="k">Kode akses</label><input id="k" type="password" autocomplete="off"></div>
<div class="row"><button type="button" id="lv">Hapus media</button></div></section>
<section class="lm-sc"><h3>Tampilan menu</h3>
<div><label for="lt">Jenis menu</label><select id="lt"><option value="p">Video profil: Sematkan ke atas, Jadikan privat, Bagikan</option><option value="s">Video disukai: Batal suka, Bagikan</option></select></div>
<div class="lm-g2"><div><label for="lr">Rasio media</label><select id="lr"><option value="portrait">Potret (9:16)</option><option value="square">Kotak (1:1)</option><option value="landscape">Lanskap (16:9)</option></select></div>
<div><label for="lc">Warna bar username</label><input id="lc" type="color" value="#3b475f" style="height:48px;padding:4px"></div></div></section>
<section class="lm-sc"><h3>Latar belakang</h3>
<label class="drop" for="lb">${svg(IC.up)}<span><b>Screenshot TikTok aslimu</b><span>Opsional. Tanpa latar, dipakai latar gelap polos.</span></span></label><input id="lb" type="file" accept="image/*">
<div class="lm-g2"><div><label for="ld">Gelap latar</label><input id="ld" type="range" min="30" max="90" value="62"></div>
<div><label for="lk">Blur latar</label><input id="lk" type="range" min="0" max="12" value="2"></div></div>
<div class="row"><button type="button" id="lx">Hapus latar</button></div></section>
<section class="lm-sc"><h3>Foto di baris Bagikan</h3>
<label class="drop" for="la">${svg(IC.up)}<span><b>Foto kecil (sampai 3)</b><span>Opsional. Kosong: siluet bawaan.</span></span></label><input id="la" type="file" accept="image/*" multiple></section>
</div></div>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m'),dl=$(r,'#dl'),st={med:null,vid:null,vurl:'',vfile:null,mw:0,mh:0,bg:null,av:[],busy:false};
  const F='700 29px "TikTok Sans","Proxima Nova",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  const cover=(x,im,iw,ih,dx,dy,dw,dh)=>{const s=Math.max(dw/iw,dh/ih),w=iw*s,h=ih*s;x.drawImage(im,dx+(dw-w)/2,dy+(dh-h)/2,w,h)};
  const rr=(x,a,b,w,h,q)=>{x.beginPath();x.roundRect?x.roundRect(a,b,w,h,q):x.rect(a,b,w,h)};
  const IC2={pin:'M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
   lock:'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4M12 15.5v2',
   heart:'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z'};
  const icon=(x,k,cx,cy,s)=>{x.save();x.translate(cx,cy);if(k==='pin')x.rotate(Math.PI/4);x.scale(s/24,s/24);x.translate(-12,-12);x.strokeStyle='#fff';x.lineWidth=2.1;x.lineCap=x.lineJoin='round';x.stroke(new Path2D(IC2[k]));x.restore()};
  const face=(x,cx,cy,d,im,i)=>{x.save();x.beginPath();x.arc(cx,cy,d/2+3,0,7);x.fillStyle='#313439';x.fill();x.beginPath();x.arc(cx,cy,d/2,0,7);x.clip();
   if(im)cover(x,im,im.width,im.height,cx-d/2,cy-d/2,d,d);else{x.fillStyle=['#8c8378','#d0d2d6','#a99772'][i%3];x.fillRect(cx-d/2,cy-d/2,d,d);x.fillStyle=i===1?'#fff':'rgba(255,255,255,.55)';x.beginPath();x.arc(cx,cy-d*.1,d*.17,0,7);x.fill();x.beginPath();x.ellipse(cx,cy+d*.46,d*.34,d*.3,0,Math.PI,0);x.fill()}x.restore()};
  const scene=(x,W,H,o)=>{const k=W/720;x.save();x.scale(k,k);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
   x.fillStyle='#1d2029';x.fillRect(0,0,720,1600);
   if(o.bg){x.save();if(o.blur>0&&'filter' in x)x.filter='blur('+o.blur*k+'px)';cover(x,o.bg,o.bg.width,o.bg.height,-24,-24,768,1648);x.restore();x.fillStyle='rgba(10,12,18,'+o.dark/100+')';x.fillRect(0,0,720,1600)}
   const R=o.ratio,cw=R==='landscape'?520:450,mh=R==='portrait'?797:R==='square'?450:Math.round(520*9/16),bh=72,ch=mh+bh,gap=34,rows=o.type==='s'?[['Batal suka','heart'],['Bagikan','share']]:[['Sematkan ke atas','pin'],['Jadikan privat','lock'],['Bagikan','share']],
    mH=Math.round(rows.length*96.5+23.5),top=Math.round((1600-(ch+gap+mH))/2-24),cx=(720-cw)/2;
   x.save();rr(x,cx,top,cw,ch,42);x.clip();x.fillStyle=o.bar;x.fillRect(cx,top+mh,cw,bh);x.fillStyle='#000';x.fillRect(cx,top,cw,mh);
   x.save();x.beginPath();x.rect(cx,top,cw,mh);x.clip();
   if(o.med&&o.mw)cover(x,o.med,o.mw,o.mh,cx,top,cw,mh);else{const g=x.createLinearGradient(0,top,0,top+mh);g.addColorStop(0,'#2b2f3b');g.addColorStop(1,'#151822');x.fillStyle=g;x.fillRect(cx,top,cw,mh);x.fillStyle='rgba(255,255,255,.4)';x.font='600 24px system-ui,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Pilih foto atau video',cx+cw/2,top+mh/2)}
   x.restore();
   x.font=F;x.textAlign='left';x.textBaseline='middle';x.fillStyle='#fff';let t='@'+(o.user||'username');const mw=cw-50;if(x.measureText(t).width>mw){while(t.length>2&&x.measureText(t+'…').width>mw)t=t.slice(0,-1);t+='…'}x.fillText(t,cx+25,top+mh+bh/2+1);x.restore();
   const mx=118,mw2=484,my=top+ch+gap;x.fillStyle='#313439';rr(x,mx,my,mw2,mH,44);x.fill();
   rows.forEach((q,i)=>{const cy=my+60+i*96.5;x.font=F;x.textAlign='left';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(q[0],mx+41,cy+1);
    if(q[1]==='share')[0,1,2].forEach(j=>face(x,mx+mw2-132+j*36,cy,40,o.av[j]||null,j));else icon(x,q[1],mx+mw2-67,cy,36)});
   x.restore()};
  const opt=()=>({user:$(r,'#lu').value.trim().replace(/^@+/,''),bar:$(r,'#lc').value,ratio:$(r,'#lr').value,type:$(r,'#lt').value,dark:+$(r,'#ld').value,blur:+$(r,'#lk').value,bg:st.bg,med:st.vid||st.med,mw:st.mw,mh:st.mh,av:st.av});
  const paint=(c,W)=>{c.width=W;c.height=Math.round(W*1600/720);scene(c.getContext('2d'),c.width,c.height,opt())};
  const draw=()=>{if(!st.busy)paint(cv,540)};
  const lbl=()=>{dl.textContent=st.vid?'Unduh MP4':'Unduh PNG';$(r,'#lh').hidden=!st.vid};
  const stopVid=()=>{if(st.vid){st.vid.pause();st.vid.removeAttribute('src');st.vid.load()}if(st.vurl)URL.revokeObjectURL(st.vurl);st.vid=null;st.vurl='';st.vfile=null};
  const mkVideo=u=>new Promise((ok,no)=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.onloadeddata=()=>v.videoWidth?ok(v):no(new Error('x'));v.onerror=()=>no(new Error('x'));v.src=u});
  const setFile=async f=>{
   if(/^image\/(jpeg|png|webp|gif)$/.test(f.type)){if(f.size>MAXIN)return mkBad(m,'Ukuran foto maksimal 50 MB.');
    mkImg(f,i=>{if(!i)return mkBad(m,'Foto tidak bisa dibaca.');stopVid();st.med=i;st.mw=i.width;st.mh=i.height;m.className='msg';m.textContent='';lbl();draw()});return}
   if(!/^video\//.test(f.type))return mkBad(m,'Pilih foto (JPG, PNG, WebP) atau video MP4.');
   if(f.size>200*1048576)return mkBad(m,'Ukuran video maksimal 200 MB.');
   m.className='msg';m.textContent='Membaca video...';const u=URL.createObjectURL(f);
   try{const v=await mkVideo(u);stopVid();st.med=null;st.vid=v;st.vurl=u;st.vfile=f;st.mw=v.videoWidth;st.mh=v.videoHeight;v.loop=true;v.currentTime=Math.min(.1,(v.duration||1)/2);v.onseeked=()=>{if(v.paused)draw()};m.textContent='';lbl();draw()}
   catch(e){URL.revokeObjectURL(u);mkBad(m,'Video tidak bisa dibaca di browser ini. Coba MP4 (H.264).')}};
  $(r,'#lm').onchange=e=>{const f=e.target.files[0];if(f)setFile(f)};
  mkLoad(r,'#lb',m,i=>{st.bg=i;draw()});
  $(r,'#la').onchange=e=>{const fs=[...e.target.files].filter(f=>/^image\//.test(f.type)).slice(0,3);if(!fs.length)return;const out=[];let n=0;fs.forEach((f,j)=>mkImg(f,i=>{out[j]=i;if(++n===fs.length){st.av=out.filter(Boolean);draw()}}))};
  $(r,'#lx').onclick=()=>{st.bg=null;$(r,'#lb').value='';draw()};
  $(r,'#lv').onclick=()=>{stopVid();st.med=null;st.mw=st.mh=0;$(r,'#lm').value='';lbl();draw()};
  r.addEventListener('input',draw);
  let raf=0;const loop=()=>{if(!st.vid||st.vid.paused){raf=0;return}paint(cv,540);raf=requestAnimationFrame(loop)};
  cv.onclick=()=>{const v=st.vid;if(!v)return;if(v.paused){v.play().then(()=>{if(!raf)loop()},()=>{})}else{v.pause();draw()}};
  $(r,'#lg').onclick=async()=>{const lg=$(r,'#lg'),v=$(r,'#ll').value.trim();
   if(!/^https?:\/\/[^\s]*tiktok\.com/i.test(v))return mkBad(m,'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).');
   lg.disabled=true;m.className='msg';m.textContent='Mengambil media dari TikTok...';
   try{const j=await api('tiktok-dl2',v,$(r,'#k').value);
    if(!j.ok){if(j.code===401&&!/Masuk dulu/.test(j.error||''))$(r,'#ac').style.display='block';return mkBad(m,j.error||'Gagal mengambil media.')}
    const d=j.data||{},u=d.video_HD||d.video||d.foto_1;if(!u||!/^https:/.test(u))return mkBad(m,'Tidak ada video atau foto yang bisa diambil. Pastikan postingan TikTok publik.');
    m.textContent='Mengunduh media...';const q=await fetch('/api/dl?u='+encodeURIComponent(u)+'&n='+encodeURIComponent(d.video_HD||d.video?'tiktok.mp4':'tiktok.jpg'),{credentials:'same-origin'});
    if(!q.ok){const e=await q.json().catch(()=>({}));return mkBad(m,e.error||'Media tidak bisa diunduh.')}
    const b=await q.blob();await setFile(new File([b],d.video_HD||d.video?'tiktok.mp4':'tiktok.jpg',{type:b.type||(d.video_HD||d.video?'video/mp4':'image/jpeg')}))}
   catch(e){mkBad(m,'Gagal mengambil media dari TikTok.')}finally{lg.disabled=false}};
  $(r,'#ll').onkeydown=e=>{if(e.key==='Enter')$(r,'#lg').click()};
  const seek=(v,t)=>new Promise(ok=>{if(Math.abs(v.currentTime-t)<.0005&&v.readyState>=2)return ok();let d=0;const f=()=>{if(d)return;d=1;v.removeEventListener('seeked',f);if(v.readyState>=2)return ok();const w=Date.now(),q=()=>v.readyState>=2||Date.now()-w>400?ok():setTimeout(q,8);q()};v.addEventListener('seeked',f);v.currentTime=t;setTimeout(f,1500)});
  /* baca laju frame asli video (median selisih waktu frame), dibulatkan 24-60 fps; tanpa dukungan atau gagal: 30 */
  const probeFps=v=>new Promise(ok=>{if(!v.requestVideoFrameCallback)return ok(30);const ts=[];let done=0;
   const fin=()=>{if(done)return;done=1;try{v.pause()}catch(e){}const d=[];for(let i=1;i<ts.length;i++){const q=ts[i]-ts[i-1];if(q>.004&&q<.2)d.push(q)}
    if(d.length<4)return ok(30);d.sort((a,b)=>a-b);let f=Math.round(1/d[d.length>>1]);if(1/d[Math.floor(d.length*.1)]>45)f=60;ok(Math.max(24,Math.min(60,f)))};
   const cb=(n,md)=>{if(done)return;ts.push(md.mediaTime);if(ts.length>=30)return fin();v.requestVideoFrameCallback(cb)};
   try{v.muted=true;v.currentTime=0;v.requestVideoFrameCallback(cb);v.play().then(()=>setTimeout(fin,1500),fin)}catch(e){fin()}});
  const recFallback=(v,dur,sx,paintF)=>new Promise(async(ok,no)=>{
   const mime=typeof MediaRecorder!=='undefined'&&sx.captureStream?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)):'';
   if(!mime)return no(new Error('Browser ini belum mendukung membuat video. Coba Chrome atau Edge terbaru.'));
   const stm=sx.captureStream(30);let ac=null;
   try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();const s=ac.createMediaElementSource(v),dd=ac.createMediaStreamDestination();s.connect(dd);dd.stream.getAudioTracks().forEach(t=>stm.addTrack(t));v.muted=false}catch(e){}
   const rec=new MediaRecorder(stm,{mimeType:mime,videoBitsPerSecond:8e6}),ch=[];rec.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
   rec.onstop=()=>{try{ac&&ac.close()}catch(e){}ok(new Blob(ch,{type:mime.split(';')[0]}))};
   try{v.loop=false;v.currentTime=0;await v.play()}catch(e){return no(new Error('Video tidak bisa diputar untuk direkam.'))}
   rec.start(500);const lp=()=>{paintF();m.textContent='Merekam video '+Math.min(99,Math.round(v.currentTime/dur*100))+'%...';if(v.currentTime>=dur-.05||v.ended){v.pause();rec.stop();return}requestAnimationFrame(lp)};lp()});
  dl.onclick=async()=>{if(st.busy)return;
   const o=opt();if(!/^[A-Za-z0-9._]{1,39}$/.test(o.user))return mkBad(m,'Username hanya boleh huruf, angka, titik, dan garis bawah (maksimal 39 karakter).');
   if(!st.vid){const c=document.createElement('canvas');paint(c,1080);return mkDl(c,'like-menu.png','image/png',m,'Gambar diunduh sebagai PNG.')}
   st.busy=true;dl.disabled=true;if(st.vid)st.vid.pause();m.className='msg';m.textContent='Menyiapkan video...';
   try{const ev=await mkVideo(st.vurl),dur=Math.min(ev.duration||0,30);if(!(dur>0))throw new Error('Durasi video tidak terbaca.');
    m.textContent='Membaca suara dan laju frame...';
    let W=720,H=1600,sx=document.createElement('canvas'),x=null;const o2=Object.assign(opt(),{med:ev,mw:ev.videoWidth,mh:ev.videoHeight}),paintF=()=>scene(x,W,H,o2),size=(w,h)=>{W=w;H=h;sx.width=w;sx.height=h;x=sx.getContext('2d',{alpha:false})};
    let pcm=null;try{pcm=await wcPcm(st.vfile,0,dur,0,0)}catch(e){}
    const fps=await probeFps(ev);
    if(pcm&&!(await wcSupport(720,1600,30,1e6,true)))pcm=null;
    /* utamakan 1080x2400 (HD) dengan bitrate tinggi; bila encoder tidak mendukung, turun ke 720x1600 */
    let cfg=null;
    for(const q of [[1080,2400,12e6],[720,1600,8e6]]){const bps=Math.round(q[2]*(fps>45?1.4:1));cfg=await wcSupport(q[0],q[1],fps,bps,!!pcm);if(cfg){size(q[0],q[1]);break}}
    if(!cfg)size(720,1600);
    const n=Math.max(1,Math.round(dur*fps)),half=.5/fps;
    let blob,ext='mp4';
    /* ambil frame dengan memutar video pelan dan menangkap tiap frame yang benar-benar tampil (requestVideoFrameCallback):
       lompat waktu (seek) di sebagian HP mengembalikan frame lama sehingga separuh frame kembar dan gerak kedat-kedut */
    const useCap=!!ev.requestVideoFrameCallback,q=[];let end=false,mode=useCap?'cap':'seek',lastM=0;
    const drawSeek=async i=>{o2.med=ev;o2.mw=ev.videoWidth;o2.mh=ev.videoHeight;await seek(ev,Math.max(0,Math.min((i+.5)/fps,(ev.duration||dur)-half)));paintF()};
    const onFrame=(now,md)=>{if(end)return;const c=document.createElement('canvas');c.width=ev.videoWidth;c.height=ev.videoHeight;c.getContext('2d').drawImage(ev,0,0);q.push({m:md.mediaTime,c});lastM=md.mediaTime;
     if(q.length>=8)ev.pause();ev.requestVideoFrameCallback(onFrame)};
    const drawCap=async i=>{const t=i/fps+.004;let w=0;
     for(;;){while(q.length>1&&q[1].m<=t)q.shift();if(q.length>1||end&&q.length)break;
      if(end&&!q.length)return drawSeek(i);
      if(ev.paused&&q.length<4&&!ev.ended)ev.play().catch(()=>{});
      if(ev.ended){end=true;continue}
      await wcSleep(4);w+=4;if(w>4000){mode='seek';end=true;return drawSeek(i)}}
     if(ev.paused&&q.length<4&&!ev.ended)ev.play().catch(()=>{});
     const f=q[0];o2.med=f.c;o2.mw=f.c.width;o2.mh=f.c.height;paintF()};
    if(cfg&&mode==='cap'){ev.muted=true;ev.loop=false;ev.playbackRate=.3;await seek(ev,0);ev.requestVideoFrameCallback(onFrame);ev.play().catch(()=>{mode='seek'})}
    if(cfg){blob=await wcRender({src:sx,fps,n,cfg,pcm:cfg.ac?pcm:null,draw:async i=>{if(mode==='cap')await drawCap(i);else await drawSeek(i)},prog:(i,t)=>{m.textContent='Merender video '+Math.round(i/t*100)+'% ('+W+'x'+H+', '+fps+' fps)...'}})}
    else{blob=await recFallback(ev,dur,sx,paintF);ext=/mp4/.test(blob.type)?'mp4':'webm'}
    end=true;try{ev.pause()}catch(e){}ascSave(blob,'like-menu.'+ext);m.className='msg';m.textContent='Video diunduh sebagai '+ext.toUpperCase()+(cfg?' ('+W+'x'+H+', '+fps+' fps).':'.')}
   catch(e){mkBad(m,(e&&e.message&&e.message!=='x'?e.message:'Gagal membuat video.'))}
   finally{st.busy=false;dl.disabled=false;draw()}};
  lbl();draw()}},
{id:'story-teks',name:'Story Teks',desc:'Tulis teks di atas latar gradasi untuk status, story, atau postingan. Pilih rasio 9:16, 4:5, atau 1:1, lalu unduh sebagai PNG. Diproses di perangkatmu.',
 html:()=>`<label for="st">Teks</label><textarea id="st" rows="4" maxlength="400" placeholder="Tulis kata-katamu di sini"></textarea>
<label for="sr">Rasio</label><select id="sr"><option value="1080x1920">Story 9:16</option><option value="1080x1350">Postingan 4:5</option><option value="1080x1080">Persegi 1:1</option></select>
<label for="sg">Latar</label><select id="sg">${MKGR.map((g,i)=>`<option value="${i}">${g[0]}</option>`).join('')}</select>
<label for="sk">Warna teks</label><select id="sk"><option value="#ffffff">Putih</option><option value="#111111">Hitam</option></select>
<label for="sz">Ukuran teks</label><input id="sz" type="range" min="4" max="14" value="8">
<canvas id="cv" style="width:100%;max-width:300px;border-radius:12px;display:block;margin:12px auto 0"></canvas>
<div class="row"><button class="primary" id="dl">Unduh gambar</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');
  const draw=()=>{const [w,h]=$(r,'#sr').value.split('x').map(Number),g=MKGR[$(r,'#sg').value];cv.width=w;cv.height=h;const x=cv.getContext('2d'),gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,g[1]);gr.addColorStop(1,g[2]);x.fillStyle=gr;x.fillRect(0,0,w,h);
   const raw=$(r,'#st').value.trim(),fs=w*$(r,'#sz').value/100;x.font=`800 ${fs}px system-ui,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=$(r,'#sk').value;x.globalAlpha=raw?1:.45;
   const ls=mkWrap(x,raw||'Tulis teks kamu',w*.82),lh=fs*1.3,y0=h/2-(ls.length-1)*lh/2;ls.forEach((l,i)=>x.fillText(l,w/2,y0+i*lh))};
  draw();r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{if(!$(r,'#st').value.trim())return mkBad(m,'Tulis teks dulu.');draw();mkDl(cv,'story-teks.png','image/png',m,'Gambar diunduh.')}}},
{id:'kalkulator-persen',name:'Kalkulator Persen',desc:'Hitung persen dengan cepat: berapa X persen dari Y, A adalah berapa persen dari B, dan kenaikan atau penurunan dari nilai lama ke nilai baru. Diproses di browser.',
 html:()=>`<label for="pm">Jenis hitungan</label><select id="pm"><option value="a">X persen dari Y</option><option value="b">A adalah berapa persen dari B</option><option value="c">Naik atau turun berapa persen</option></select>
<label for="p1" id="l1"></label><input id="p1" inputmode="decimal" autocomplete="off" placeholder="0">
<label for="p2" id="l2"></label><input id="p2" inputmode="decimal" autocomplete="off" placeholder="0">
<div class="out"><code id="o">-</code><div class="row"><button class="primary" id="cp" type="button">Salin hasil</button></div></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const o=$(r,'#o'),m=$(r,'#m');let res='';
  const L={a:['Persen (X)','Dari angka (Y)'],b:['Angka (A)','Dari total (B)'],c:['Nilai lama','Nilai baru']};
  const num=v=>parseFloat(String(v).trim().replace(/\./g,'').replace(',','.')),fmt=n=>n.toLocaleString('id-ID',{maximumFractionDigits:4});
  const calc=()=>{const k=$(r,'#pm').value;$(r,'#l1').textContent=L[k][0];$(r,'#l2').textContent=L[k][1];
   const a=num($(r,'#p1').value),b=num($(r,'#p2').value);res='';m.textContent='';
   if(isNaN(a)||isNaN(b)){o.textContent='-';return}
   if(k==='a')res=fmt(a/100*b);
   else if(k==='b'){if(b===0){o.textContent='Total tidak boleh 0';return}res=fmt(a/b*100)+'%'}
   else{if(a===0){o.textContent='Nilai lama tidak boleh 0';return}const d=(b-a)/Math.abs(a)*100;res=(d>=0?'Naik ':'Turun ')+fmt(Math.abs(d))+'%'}
   o.textContent=res};
  r.addEventListener('input',calc);calc();
  $(r,'#cp').onclick=e=>{if(res)copy(res,e.target);else mkBad(m,'Isi angka dulu.')}}},
{id:'jadwal-imsakiyah',name:'Jadwal Imsakiyah',desc:'Jadwal imsak, subuh, dzuhur, ashar, maghrib, dan isya selama 30 hari untuk kotamu, lengkap dengan zona WIB, WITA, atau WIT. Bisa disalin untuk dibagikan. Dihitung di browser, tanpa internet.',
 html:()=>`<label for="imk">Kota</label><select id="imk"></select>
<label for="imz">Zona waktu</label><select id="imz"><option value="7">WIB</option><option value="8">WITA</option><option value="9">WIT</option></select>
<label for="imt">Tanggal hari pertama</label><input id="imt" type="date">
<p class="hint">Bawaan: 1 Ramadan menurut kalender Umm al-Qura. Ubah tanggalnya bila pemerintah menetapkan hari yang berbeda.</p>
<div class="out"><div style="overflow-x:auto"><table id="imo" style="width:100%;border-collapse:collapse;font-size:13px;text-align:center"></table></div><div class="row"><button class="primary" id="imc" type="button">Salin jadwal</button></div></div>
<p class="msg" id="m" role="status"></p>`,
 init:r=>{let TZ=7;
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
    function sin(d) { return Math.sin(d * D2R); }
    function cos(d) { return Math.cos(d * D2R); }
    function tan(d) { return Math.tan(d * D2R); }
    function asin(x) { return Math.asin(x) * R2D; }
    function acos(x) { return Math.acos(x) * R2D; }
    function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
    function jd(y, m, d) {
      if (m <= 2) { y -= 1; m += 12; }
      var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
      return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    }
    function sunPos(j) {
      var D = j - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360),
        L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D,
        RA = fix(Math.atan2(cos(e) * sin(L), cos(L)) * R2D / 15, 24);
      return { d: asin(sin(e) * sin(L)), eq: q / 15 - RA };
    }
    /* Menit sejak 00:00 WIB untuk [Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya] */
    function calc(y, m, d, lat, lng) {
      var J = jd(y, m, d) - lng / (15 * 24);
      function mid(t) { return fix(12 - sunPos(J + t).eq, 24); }
      function ang(a, t, ccw) {
        var dec = sunPos(J + t).d, v = (-sin(a) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat));
        if (v > 1) v = 1; if (v < -1) v = -1;
        var h = acos(v) / 15;
        return mid(t) + (ccw ? -h : h);
      }
      function asr(t) {
        var dec = sunPos(J + t).d, a = -Math.atan(1 / (1 + tan(Math.abs(lat - dec)))) * R2D;
        return ang(a, t, false);
      }
      var t = { f: 5, r: 6, z: 12, a: 13, m: 18, i: 18 }, k;
      for (k = 0; k < 2; k++) {
        t = { f: ang(20, t.f / 24, true), r: ang(0.833, t.r / 24, true), z: mid(t.z / 24), a: asr(t.a / 24), m: ang(0.833, t.m / 24, false), i: ang(18, t.i / 24, false) };
      }
      var off = TZ - lng / 15, ih = 2;
      return [t.f + off, t.r + off, t.z + off, t.a + off, t.m + off, t.i + off].map(function (h, i) {
        return Math.round(h * 60 + (i === 1 ? -ih : ih));
      });
    }
  function hfmt(){return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'})}
  function toH(F,y,m,d){var o={};F.formatToParts(new Date(Date.UTC(y,m-1,d,12))).forEach(function(p){o[p.type]=p.value});return{y:parseInt(o.relatedYear||o.year,10),m:parseInt(o.month,10),d:parseInt(o.day,10)}}
  function fromH(F,hy,hm,hd){var est=Math.floor(hy*0.970229+621.5744),t0=Date.UTC(est-1,0,1);for(var i=0;i<800;i++){var dt=new Date(t0+i*864e5),g={y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate()},h=toH(F,g.y,g.m,g.d);if(h.y===hy&&h.m===hm&&h.d===hd)return g}return null}
  const C=[['Jakarta',-6.2088,106.8456,7],['Bogor',-6.5971,106.806,7],['Bandung',-6.9175,107.6191,7],['Semarang',-6.9667,110.4167,7],['Yogyakarta',-7.7956,110.3695,7],['Surabaya',-7.2575,112.7521,7],['Malang',-7.9666,112.6326,7],['Medan',3.5952,98.6722,7],['Palembang',-2.9761,104.7754,7],['Padang',-0.9471,100.4172,7],['Pekanbaru',0.5071,101.4478,7],['Pontianak',-0.0263,109.3425,7],['Bandar Lampung',-5.4292,105.261,7],['Banda Aceh',5.5483,95.3238,7],['Denpasar',-8.6705,115.2126,8],['Balikpapan',-1.2379,116.8529,8],['Makassar',-5.1477,119.4327,8],['Manado',1.4748,124.8421,8],['Jayapura',-2.5337,140.7181,9]];
  const sel=$(r,'#imk'),zn=$(r,'#imz'),dt=$(r,'#imt'),tb=$(r,'#imo'),m=$(r,'#m'),ZN={7:'WIB',8:'WITA',9:'WIT'},DN=['Min','Sen','Sel','Rab','Kam','Jum','Sab'],MN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const p2=n=>(n<10?'0':'')+n,hm=x=>{x=((x%1440)+1440)%1440;return p2(Math.floor(x/60))+':'+p2(x%60)};
  sel.innerHTML=C.map((c,i)=>'<option value="'+i+'">'+c[0]+'</option>').join('');
  const n0=new Date(Date.now()+7*36e5),t0=Date.UTC(n0.getUTCFullYear(),n0.getUTCMonth(),n0.getUTCDate()),F=hfmt();let st=null;
  for(let i=0;i<420&&st==null;i++){const d=new Date(t0+i*864e5),h=toH(F,d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());if(h.m===9&&h.d===1)st=t0+i*864e5}
  dt.value=new Date(st==null?t0:st).toISOString().slice(0,10);
  let txt='';
  const draw=()=>{const c=C[sel.value],v=dt.value.split('-').map(Number);
   if(v.length!==3||v.some(isNaN)){tb.innerHTML='';txt='';return mkBad(m,'Isi tanggal hari pertama.')}
   m.className='msg';m.textContent='';TZ=parseInt(zn.value,10);
   const hd='<tr>'+['Ke','Tanggal','Imsak','Subuh','Dzuhur','Ashar','Maghrib','Isya'].map(x=>'<th style="padding:6px 4px;border-bottom:1px solid currentColor;opacity:.8">'+x+'</th>').join('')+'</tr>';
   const lines=['Jadwal Imsakiyah '+c[0]+' ('+ZN[TZ]+')','Ke\tTanggal\tImsak\tSubuh\tDzuhur\tAshar\tMaghrib\tIsya'];let body='';
   for(let i=0;i<30;i++){const d=new Date(Date.UTC(v[0],v[1]-1,v[2])+i*864e5),t=calc(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),c[1],c[2]),
     cols=[hm(t[0]-10),hm(t[0]),hm(t[2]),hm(t[3]),hm(t[4]),hm(t[5])],tg=DN[d.getUTCDay()]+' '+d.getUTCDate()+' '+MN[d.getUTCMonth()];
    body+='<tr><td style="padding:5px 4px">'+(i+1)+'</td><td style="padding:5px 4px;white-space:nowrap">'+tg+'</td>'+cols.map(x=>'<td style="padding:5px 4px">'+x+'</td>').join('')+'</tr>';
    lines.push((i+1)+'\t'+tg+'\t'+cols.join('\t'))}
   tb.innerHTML=hd+body;txt=lines.join('\n')};
  sel.onchange=()=>{zn.value=String(C[sel.value][3]);draw()};zn.onchange=dt.onchange=draw;
  $(r,'#imc').onclick=e=>{if(txt)copy(txt,e.target);else mkBad(m,'Isi tanggal dulu.')};
  draw()}},
{id:'konversi-hijriah',name:'Konversi Tanggal Hijriah',desc:'Ubah tanggal Masehi ke Hijriah dan sebaliknya, misalnya untuk mengecek 1 Ramadan, Idulfitri, atau Idul Adha. Memakai kalender Umm al-Qura, bisa berbeda sehari dengan keputusan pemerintah. Dihitung di browser.',
 html:()=>`<h3 style="margin:0 0 6px">Masehi ke Hijriah</h3>
<label for="hg">Tanggal Masehi</label><input id="hg" type="date">
<div class="out"><code id="ho1">-</code></div>
<h3 style="margin:18px 0 6px">Hijriah ke Masehi</h3>
<label for="hd">Tanggal</label><input id="hd" type="number" inputmode="numeric" min="1" max="30" value="1">
<label for="hb">Bulan</label><select id="hb"></select>
<label for="hy">Tahun Hijriah</label><input id="hy" type="number" inputmode="numeric" min="1300" max="1600">
<div class="out"><code id="ho2">-</code></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{
  function hfmt(){return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'})}
  function toH(F,y,m,d){var o={};F.formatToParts(new Date(Date.UTC(y,m-1,d,12))).forEach(function(p){o[p.type]=p.value});return{y:parseInt(o.relatedYear||o.year,10),m:parseInt(o.month,10),d:parseInt(o.day,10)}}
  function fromH(F,hy,hm,hd){var est=Math.floor(hy*0.970229+621.5744),t0=Date.UTC(est-1,0,1);for(var i=0;i<800;i++){var dt=new Date(t0+i*864e5),g={y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate()},h=toH(F,g.y,g.m,g.d);if(h.y===hy&&h.m===hm&&h.d===hd)return g}return null}
  const HM=['Muharram','Safar','Rabiulawal','Rabiulakhir','Jumadilawal','Jumadilakhir','Rajab','Syakban','Ramadan','Syawal','Zulkaidah','Zulhijah'],MN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],DN=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  const F=hfmt(),g=$(r,'#hg'),o1=$(r,'#ho1'),o2=$(r,'#ho2'),hd=$(r,'#hd'),hb=$(r,'#hb'),hy=$(r,'#hy'),m=$(r,'#m');
  hb.innerHTML=HM.map((x,i)=>'<option value="'+(i+1)+'">'+x+'</option>').join('');
  const n=new Date(Date.now()+7*36e5),ty=n.getUTCFullYear(),tm=n.getUTCMonth()+1,td=n.getUTCDate(),th=toH(F,ty,tm,td);
  g.value=ty+'-'+String(tm).padStart(2,'0')+'-'+String(td).padStart(2,'0');hd.value=th.d;hb.value=th.m;hy.value=th.y;
  const a=()=>{const v=g.value.split('-').map(Number);if(v.length!==3||v.some(isNaN)){o1.textContent='-';return}
   const h=toH(F,v[0],v[1],v[2]),w=new Date(Date.UTC(v[0],v[1]-1,v[2])).getUTCDay();o1.textContent=DN[w]+', '+h.d+' '+HM[h.m-1]+' '+h.y+' H'};
  const b=()=>{const d=parseInt(hd.value,10),mo=parseInt(hb.value,10),y=parseInt(hy.value,10);m.className='msg';m.textContent='';
   if(!(d>=1&&d<=30)||!(y>=1300&&y<=1600)){o2.textContent='-';return}
   const x=fromH(F,y,mo,d);if(!x){o2.textContent='-';return mkBad(m,'Tanggal Hijriah tidak ada. Bulan Hijriah hanya 29 atau 30 hari.')}
   o2.textContent=DN[new Date(Date.UTC(x.y,x.m-1,x.d)).getUTCDay()]+', '+x.d+' '+MN[x.m-1]+' '+x.y};
  g.oninput=a;hd.oninput=hb.onchange=hy.oninput=b;a();b()}},
{id:'teks-ke-pdf',name:'Teks ke PDF',desc:'Ubah teks biasa jadi file PDF rapi dengan pilihan ukuran huruf, langsung dari browser. Cocok untuk surat, catatan, atau naskah singkat. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label for="tpt">Teks</label><textarea id="tpt" rows="10" placeholder="Tulis atau tempel teks di sini"></textarea>
<label for="tps">Ukuran huruf</label><select id="tps"><option value="11">Kecil (11)</option><option value="12" selected>Sedang (12)</option><option value="14">Besar (14)</option><option value="16">Sangat besar (16)</option></select>
<p class="hint">Huruf Latin dan aksen umum didukung. Huruf Arab, emoji, dan aksara lain diganti tanda tanya.</p>
<div class="row"><button class="primary" id="go" type="button">Buat PDF</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const m=$(r,'#m'),res=$(r,'#res');let prev='';
  var HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  function chW(c){var k=c.charCodeAt(0);return k>=32&&k<=126?HW[k-32]:556}
  function wrapText(txt,size,maxW){var out=[];String(txt).replace(/\r/g,'').split('\n').forEach(function(par){if(!par.trim()){out.push('');return}var line='',w=0;par.split(/(\s+)/).forEach(function(tok){if(!tok)return;var tw=0,i;for(i=0;i<tok.length;i++)tw+=chW(tok[i])*size/1000;if(w+tw>maxW&&line.trim()){out.push(line.replace(/\s+$/,''));line='';w=0;if(/^\s+$/.test(tok))return}
   if(tw>maxW){for(i=0;i<tok.length;i++){var cw=chW(tok[i])*size/1000;if(w+cw>maxW){out.push(line);line='';w=0}line+=tok[i];w+=cw}return}
   line+=tok;w+=tw});out.push(line.replace(/\s+$/,''))});return out}
  function latin1(s){var u=new Uint8Array(s.length),i,k;for(i=0;i<s.length;i++){k=s.charCodeAt(i);u[i]=k===9?32:(k>=32&&k<256&&!(k>126&&k<160))?k:63}return u}
  function esc1(u){var o=[],i;for(i=0;i<u.length;i++){var c=u[i];if(c===40||c===41||c===92)o.push(92);o.push(c)}return o}
  function textPdf(txt,size){var A=[595.28,841.89],mg=56,lead=Math.round(size*1.4*100)/100,per=Math.max(1,Math.floor((A[1]-2*mg)/lead)),lines=wrapText(txt,size,A[0]-2*mg),pages=[],i;
   for(i=0;i<lines.length;i+=per)pages.push(lines.slice(i,i+per));if(!pages.length)pages.push(['']);
   var parts=[],offs=[],len=0,enc=new TextEncoder();
   var put=function(d){var u=typeof d==='string'?enc.encode(d):d;parts.push(u);len+=u.length};
   var obj=function(n,fn){offs[n]=len;put(n+' 0 obj\n');fn();put('\nendobj\n')};
   var n=pages.length;
   put('%PDF-1.4\n');
   obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>')});
   obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+pages.map(function(_,k){return(4+2*k)+' 0 R'}).join(' ')+'] >>')});
   obj(3,function(){put('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')});
   pages.forEach(function(ls,k){
    var body=[],h=enc.encode('BT /F1 '+size+' Tf '+lead+' TL '+mg+' '+(A[1]-mg-size).toFixed(2)+' Td\n');body.push.apply(body,h);
    ls.forEach(function(l){body.push(40);body.push.apply(body,esc1(latin1(l)));body.push.apply(body,enc.encode(') Tj T*\n'))});
    body.push.apply(body,enc.encode('ET'));
    obj(4+2*k,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+A[0]+' '+A[1]+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(5+2*k)+' 0 R >>')});
    obj(5+2*k,function(){put('<< /Length '+body.length+' >>\nstream\n');put(new Uint8Array(body));put('\nendstream')})});
   var xr=len,tot=4+2*n,x='xref\n0 '+tot+'\n0000000000 65535 f \n',j;
   for(j=1;j<tot;j++)x+=String(offs[j]).padStart(10,'0')+' 00000 n \n';
   put(x+'trailer\n<< /Size '+tot+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
   return {parts:parts,pages:n}}
  $(r,'#go').onclick=()=>{const v=$(r,'#tpt').value;if(!v.trim())return mkBad(m,'Tulis teksnya dulu.');
   if(v.length>200000)return mkBad(m,'Teks terlalu panjang (maksimal 200.000 karakter).');
   try{const o=textPdf(v,parseInt($(r,'#tps').value,10)),blob=new Blob(o.parts,{type:'application/pdf'});
    if(prev)URL.revokeObjectURL(prev);prev=URL.createObjectURL(blob);
    res.innerHTML=`<div class="out"><div class="row"><a class="btn primary dlb" href="${prev}" download="teks.pdf">${DLI}Unduh PDF</a></div></div>`;
    m.className='msg';m.textContent='Selesai. '+o.pages+' halaman.'}catch(e){mkBad(m,'PDF gagal dibuat. Coba teks yang lebih pendek.')}}}},
{id:'tasbih-digital',name:'Tasbih Digital',desc:'Penghitung zikir di layar HP: pilih bacaan dan target hitungan, ketuk untuk menghitung, getar saat target tercapai. Hitunganmu tersimpan di perangkat. Dipakai tanpa internet.',
 html:()=>`<label for="tbz">Bacaan</label><select id="tbz"><option>Subhanallah</option><option>Alhamdulillah</option><option>Allahu Akbar</option><option>Istighfar</option><option>La ilaha illallah</option><option>Shalawat</option><option>Bebas</option></select>
<label for="tbt">Target per putaran</label><input id="tbt" type="number" inputmode="numeric" min="1" max="10000" value="33">
<div class="out" style="text-align:center"><code id="tbc" style="font-size:64px;line-height:1.1;display:block">0</code><p class="hint" id="tbp">Putaran selesai: 0</p>
<button class="primary" id="tbb" type="button" style="width:100%;padding:34px 0;font-size:22px;border-radius:22px">Ketuk untuk menghitung</button>
<div class="row"><button type="button" id="tbr">Ulangi dari 0</button></div></div>`,
 init:r=>{const KEY='mt_tasbih',s={c:0,p:0,t:33,z:'Subhanallah'};
  try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x){s.c=Math.max(0,x.c|0);s.p=Math.max(0,x.p|0);s.t=Math.min(10000,Math.max(1,x.t|0||33));s.z=String(x.z||s.z).slice(0,30)}}catch(e){}
  const c=$(r,'#tbc'),p=$(r,'#tbp'),t=$(r,'#tbt'),z=$(r,'#tbz');
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}},paint=()=>{c.textContent=s.c;p.textContent='Putaran selesai: '+s.p+(s.t?' · target '+s.t:'')};
  t.value=s.t;if([...z.options].some(o=>o.value===s.z))z.value=s.z;paint();
  $(r,'#tbb').onclick=()=>{s.c++;if(s.c>=s.t){s.c=0;s.p++;try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}}else{try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}paint();save()};
  t.onchange=()=>{const v=parseInt(t.value,10);s.t=v>=1&&v<=10000?v:33;t.value=s.t;paint();save()};
  z.onchange=()=>{s.z=z.value;save()};
  $(r,'#tbr').onclick=()=>{s.c=0;s.p=0;paint();save()}}},
{id:'gambar-ke-pdf',name:'Gambar ke PDF',desc:'Gabungkan satu atau beberapa foto (JPG, PNG, WebP) menjadi satu file PDF. Pilih halaman A4 atau sesuai ukuran foto. Diproses di perangkatmu, tidak diunggah ke server.',
 html:()=>`<label class="drop" id="gpd" for="gpf">${svg(IC.up)}<span><b>Pilih foto dari perangkat</b><span id="gpi">Bisa lebih dari satu, maksimal 30. JPG, PNG, atau WebP.</span></span></label><input id="gpf" type="file" accept="image/*" multiple>
<label for="gpz">Ukuran halaman</label><select id="gpz"><option value="a4">A4 (foto ditaruh di tengah)</option><option value="fit">Sesuai ukuran foto</option></select>
<div class="row"><button class="primary" id="go">Buat PDF</button></div><p class="msg" id="m" role="status"></p><div id="res"></div>`,
 init:r=>{const f=$(r,'#gpf'),dz=$(r,'#gpd'),fi=$(r,'#gpi'),h0=fi.textContent,m=$(r,'#m'),res=$(r,'#res');let prev='';
  function buildPdf(pages,fit){const enc=new TextEncoder(),parts=[],offs=[];let len=0;
   const put=d=>{const u=typeof d==='string'?enc.encode(d):d;parts.push(u);len+=u.length};
   const obj=(n,fn)=>{offs[n]=len;put(n+' 0 obj\n');fn();put('\nendobj\n')};
   const n=pages.length,A4=[595.28,841.89];
   put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
   obj(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
   obj(2,()=>put('<< /Type /Pages /Count '+n+' /Kids ['+pages.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>'));
   pages.forEach((p,i)=>{let pw,ph,dw,dh,ox,oy;
    if(fit){pw=p.w*.75;ph=p.h*.75;dw=pw;dh=ph;ox=0;oy=0}
    else{pw=A4[0];ph=A4[1];if(p.w>p.h){pw=A4[1];ph=A4[0]}const mg=24,s=Math.min((pw-2*mg)/p.w,(ph-2*mg)/p.h);dw=p.w*s;dh=p.h*s;ox=(pw-dw)/2;oy=(ph-dh)/2}
    const c='q '+dw.toFixed(2)+' 0 0 '+dh.toFixed(2)+' '+ox.toFixed(2)+' '+oy.toFixed(2)+' cm /Im0 Do Q';
    obj(3+3*i,()=>put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw.toFixed(2)+' '+ph.toFixed(2)+'] /Resources << /XObject << /Im0 '+(5+3*i)+' 0 R >> >> /Contents '+(4+3*i)+' 0 R >>'));
    obj(4+3*i,()=>put('<< /Length '+c.length+' >>\nstream\n'+c+'\nendstream'));
    obj(5+3*i,()=>{put('<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.d.length+' >>\nstream\n');put(p.d);put('\nendstream')})});
   const xr=len,tot=3+3*n;let x='xref\n0 '+tot+'\n0000000000 65535 f \n';
   for(let i=1;i<tot;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
   put(x+'trailer\n<< /Size '+tot+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
   return parts}
  f.onchange=()=>{const n=f.files.length;dz.classList.toggle('on',n>0);fi.textContent=n?n+' foto dipilih':h0};
  $(r,'#go').onclick=async()=>{const xs=[...f.files],bad=t=>mkBad(m,t);
   if(!xs.length)return bad('Pilih foto dulu.');
   if(xs.length>30)return bad('Maksimal 30 foto sekali proses.');
   if(xs.some(x=>!/^image\/(jpeg|png|webp)$/.test(x.type)))return bad('Format harus JPG, PNG, atau WebP.');
   if(xs.some(x=>x.size>MAXIN))return bad('Ukuran tiap foto maksimal 50 MB.');
   m.className='msg';m.textContent='Memproses...';res.innerHTML='';
   try{const pages=[];
    for(const x of xs){const bm=await createImageBitmap(x);let w=bm.width,h=bm.height;const k=Math.min(1,2000/Math.max(w,h));w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(bm,0,0,w,h);if(bm.close)bm.close();
     const b=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.85));if(!b)throw 0;
     pages.push({w,h,d:new Uint8Array(await b.arrayBuffer())})}
    const blob=new Blob(buildPdf(pages,$(r,'#gpz').value==='fit'),{type:'application/pdf'});
    if(prev)URL.revokeObjectURL(prev);prev=URL.createObjectURL(blob);
    res.innerHTML=`<div class="out"><div class="row"><a class="btn primary dlb" href="${prev}" download="gambar-ke-pdf.pdf">${DLI}Unduh PDF</a></div></div>`;
    m.textContent='Selesai. '+pages.length+' halaman, '+(blob.size>=1048576?(blob.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(blob.size/1024))+' KB')+'.'}
   catch(e){bad('Foto tidak bisa diproses. Coba foto lain.')}}}},
{id:'arah-kiblat',name:'Arah Kiblat',desc:'Cari arah kiblat dari kota atau lokasimu dalam derajat dari utara, lengkap dengan kompas di layar HP. Dihitung di browser, lokasi tidak dikirim ke server.',
 html:()=>`<label for="kbk">Kota</label><select id="kbk"></select>
<div class="row"><button type="button" id="kbg">Pakai lokasi saya</button></div>
<label for="kla">Lintang</label><input id="kla" inputmode="decimal" autocomplete="off" placeholder="-6.2088">
<label for="klo">Bujur</label><input id="klo" inputmode="decimal" autocomplete="off" placeholder="106.8456">
<div class="out"><code id="kbo">-</code>
<svg viewBox="-60 -60 120 120" width="220" height="220" role="img" aria-label="Kompas arah kiblat" style="display:block;margin:12px auto"><g id="kbd"><circle r="54" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/><text y="-40" text-anchor="middle" font-size="10" fill="currentColor">U</text><text x="44" y="4" text-anchor="middle" font-size="10" fill="currentColor">T</text><text y="50" text-anchor="middle" font-size="10" fill="currentColor">S</text><text x="-44" y="4" text-anchor="middle" font-size="10" fill="currentColor">B</text><g id="kba"><path d="M0 -36L7 -18H-7Z" fill="currentColor"/><path d="M0 -18V8" stroke="currentColor" stroke-width="3"/></g></g></svg></div>
<div class="row"><button type="button" id="kbc">Aktifkan kompas HP</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const m=$(r,'#m'),o=$(r,'#kbo'),sel=$(r,'#kbk'),la=$(r,'#kla'),lo=$(r,'#klo');
  function qiblaDeg(la,lo){const R=Math.PI/180,p1=la*R,p2=21.4225*R,dl=(39.8262-lo)*R;
   return (Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))/R+360)%360}
  const C=[['Jakarta',-6.2088,106.8456],['Bogor',-6.5971,106.806],['Bandung',-6.9175,107.6191],['Semarang',-6.9667,110.4167],['Yogyakarta',-7.7956,110.3695],['Surabaya',-7.2575,112.7521],['Malang',-7.9666,112.6326],['Denpasar',-8.6705,115.2126],['Medan',3.5952,98.6722],['Palembang',-2.9761,104.7754],['Padang',-0.9471,100.4172],['Pekanbaru',0.5071,101.4478],['Pontianak',-0.0263,109.3425],['Balikpapan',-1.2379,116.8529],['Makassar',-5.1477,119.4327],['Manado',1.4748,124.8421],['Jayapura',-2.5337,140.7181]];
  sel.innerHTML='<option value="">Pilih kota</option>'+C.map((c,i)=>'<option value="'+i+'">'+c[0]+'</option>').join('');
  const D=['utara','timur laut','timur','tenggara','selatan','barat daya','barat','barat laut'];
  const num=v=>parseFloat(String(v).trim().replace(',','.'));
  const show=()=>{const a=num(la.value),b=num(lo.value);
   if(isNaN(a)||isNaN(b)||Math.abs(a)>90||Math.abs(b)>180){o.textContent='-';$(r,'#kba').setAttribute('transform','rotate(0)');return}
   const d=qiblaDeg(a,b);o.textContent=d.toFixed(1)+'° dari utara ('+D[Math.round(d/45)%8]+')';$(r,'#kba').setAttribute('transform','rotate('+d.toFixed(2)+')')};
  sel.onchange=()=>{const c=C[sel.value];if(c){la.value=c[1];lo.value=c[2]}show()};
  la.oninput=lo.oninput=()=>{sel.value='';show()};
  $(r,'#kbg').onclick=()=>{if(!navigator.geolocation)return mkBad(m,'Perangkat ini tidak mendukung lokasi.');m.className='msg';m.textContent='Mencari lokasi...';
   navigator.geolocation.getCurrentPosition(p=>{la.value=p.coords.latitude.toFixed(4);lo.value=p.coords.longitude.toFixed(4);sel.value='';m.textContent='';show()},()=>mkBad(m,'Lokasi tidak diizinkan. Pilih kota atau isi lintang dan bujur sendiri.'),{timeout:10000})};
  const onO=e=>{if(!r.isConnected){removeEventListener('deviceorientationabsolute',onO,true);removeEventListener('deviceorientation',onO,true);return}
   let h=e.webkitCompassHeading;if(h==null&&e.absolute&&e.alpha!=null)h=360-e.alpha;if(h==null)return;$(r,'#kbd').setAttribute('transform','rotate('+(-h).toFixed(1)+')')};
  $(r,'#kbc').onclick=async()=>{try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission&&(await DeviceOrientationEvent.requestPermission())!=='granted')return mkBad(m,'Izin kompas ditolak.');
   addEventListener('deviceorientationabsolute',onO,true);addEventListener('deviceorientation',onO,true);m.className='msg';m.textContent='Kompas aktif. Putar HP sampai panah mengarah ke atas layar. Jauhkan dari benda logam dan magnet.'}catch(e){mkBad(m,'Kompas tidak tersedia di perangkat ini.')}}}},
{id:'konversi-huruf',name:'Ubah Gaya Huruf',desc:'Ubah teks ke HURUF BESAR, huruf kecil, Huruf Awal Kapital, camelCase, snake_case, kebab-case, slug URL, dan gaya aLaY. Salin hasilnya satu per satu. Diproses di browser.',
 html:()=>`<label for="kt">Teks</label><textarea id="kt" rows="4" placeholder="Tulis atau tempel teks di sini"></textarea><div id="kr"></div>`,
 init:r=>{const kr=$(r,'#kr'),kt=$(r,'#kt');
  const words=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const S=[['HURUF BESAR',s=>s.toUpperCase()],['huruf kecil',s=>s.toLowerCase()],['Huruf Awal Kapital',s=>s.toLowerCase().replace(/(^|[\s(\-])(\S)/g,(a,b,c)=>b+c.toUpperCase())],['Kalimat',s=>s.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu,(a,b,c)=>b+c.toUpperCase())],
   ['camelCase',s=>{const w=words(s);return w.map((x,i)=>i?x[0].toUpperCase()+x.slice(1):x).join('')}],['snake_case',s=>words(s).join('_')],['kebab-case',s=>words(s).join('-')],['Slug URL',s=>words(s).join('-')],
   ['aLaY',s=>[...s.toLowerCase()].map((c,i)=>i%2?c.toUpperCase():c).join('')]];
  let outs=[];
  const draw=()=>{const v=kt.value;outs=S.map(x=>v.trim()?x[1](v):'');
   kr.innerHTML=S.map((x,i)=>`<p class="hint" style="margin:14px 0 4px">${x[0]}</p><div class="out"><code>${esc(outs[i])||'-'}</code><div class="row"><button type="button" data-i="${i}">Salin</button></div></div>`).join('')};
  kt.oninput=draw;draw();
  kr.onclick=e=>{const i=e.target.dataset&&e.target.dataset.i;if(i===undefined||!outs[i])return;copy(outs[i],e.target)}}},
{id:'timer-pomodoro',name:'Timer Pomodoro',desc:'Fokus 25 menit lalu istirahat 5 menit, atau atur durasimu sendiri. Timer tetap akurat walau layar dikunci sebentar dan bergetar saat waktu habis. Diproses di browser.',
 html:()=>`<label for="tf">Fokus (menit)</label><input id="tf" type="number" inputmode="numeric" min="1" max="180" value="25">
<label for="tb">Istirahat (menit)</label><input id="tb" type="number" inputmode="numeric" min="1" max="60" value="5">
<div class="out" style="text-align:center"><p class="hint" id="tm" style="margin:0">Fokus</p><code id="tt" style="font-size:48px;display:block;padding:8px 0">25:00</code><p class="hint" id="tc" style="margin:0 0 12px">Sesi fokus selesai: 0</p>
<div class="row"><button class="primary" id="ts" type="button">Mulai</button><button id="tr" type="button">Reset</button></div></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const tt=$(r,'#tt'),tm=$(r,'#tm'),tc=$(r,'#tc'),ts=$(r,'#ts'),m=$(r,'#m');let mode='f',left=0,end=0,iv=null,done=0;
  const mins=()=>Math.max(1,Math.min(mode==='f'?180:60,+$(r,mode==='f'?'#tf':'#tb').value||1));
  const show=()=>{const s=Math.max(0,Math.ceil(left/1000));tt.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');tm.textContent=mode==='f'?'Fokus':'Istirahat';tc.textContent='Sesi fokus selesai: '+done};
  const stop=()=>{clearInterval(iv);iv=null;ts.textContent='Mulai'};
  const tick=()=>{if(!r.isConnected)return stop();left=end-Date.now();if(left<=0){if(mode==='f')done++;mode=mode==='f'?'b':'f';left=mins()*60000;end=Date.now()+left;try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}m.className='msg ok';m.textContent=mode==='b'?'Waktunya istirahat.':'Waktunya fokus lagi.'}show()};
  const reset=()=>{stop();mode='f';left=mins()*60000;m.textContent='';show()};
  ts.onclick=()=>{if(iv){left=end-Date.now();stop();ts.textContent='Lanjut';return}m.textContent='';if(left<=0)left=mins()*60000;end=Date.now()+left;iv=setInterval(tick,250);ts.textContent='Jeda';tick()};
  $(r,'#tr').onclick=reset;$(r,'#tf').onchange=$(r,'#tb').onchange=()=>{if(!iv)reset()};reset()}},
{id:'gradient-maker',name:'Gradient Maker',desc:'Buat wallpaper atau latar gradasi dua warna dengan sudut dan rasio pilihanmu, lalu unduh sebagai PNG. Cocok untuk latar story dan layar HP. Diproses di perangkatmu.',
 html:()=>`<label for="g1">Warna awal</label><input id="g1" type="color" value="#4fd69a" style="width:100%;height:48px;padding:4px">
<label for="g2">Warna akhir</label><input id="g2" type="color" value="#8f9aff" style="width:100%;height:48px;padding:4px">
<label for="ga">Sudut: <span id="gav">135</span> derajat</label><input id="ga" type="range" min="0" max="360" value="135">
<label for="gr">Ukuran</label><select id="gr"><option value="1080x1920">Wallpaper HP 9:16</option><option value="1080x1350">Postingan 4:5</option><option value="1080x1080">Persegi 1:1</option><option value="1920x1080">Layar lebar 16:9</option></select>
<canvas id="cv" style="width:100%;max-width:300px;max-height:420px;border-radius:12px;display:block;margin:12px auto 0;object-fit:contain"></canvas>
<div class="row"><button class="primary" id="dl" type="button">Unduh gambar</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');
  const draw=()=>{const [w,h]=$(r,'#gr').value.split('x').map(Number),a=$(r,'#ga').value*Math.PI/180,c=Math.cos(a),s=Math.sin(a),L=Math.abs(w*s)+Math.abs(h*c);
   cv.width=w;cv.height=h;const x=cv.getContext('2d'),g=x.createLinearGradient(w/2-s*L/2,h/2+c*L/2,w/2+s*L/2,h/2-c*L/2);g.addColorStop(0,$(r,'#g1').value);g.addColorStop(1,$(r,'#g2').value);x.fillStyle=g;x.fillRect(0,0,w,h);$(r,'#gav').textContent=$(r,'#ga').value};
  draw();r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{draw();mkDl(cv,'gradient.png','image/png',m,'Gambar diunduh.')}}},
{id:'putar-foto',name:'Putar dan Balik Foto',desc:'Putar foto 90 derajat ke kiri atau kanan dan balik secara horizontal atau vertikal, lalu unduh hasilnya. Foto tidak diunggah, semuanya diproses di perangkatmu.',
 html:()=>`${mkDrop('pf','Pilih foto')}
<div class="row"><button type="button" data-a="l">Putar kiri</button><button type="button" data-a="r">Putar kanan</button><button type="button" data-a="h">Balik horizontal</button><button type="button" data-a="v">Balik vertikal</button></div>
<canvas id="cv" style="width:100%;max-width:320px;max-height:420px;display:none;margin:12px auto 0;border-radius:12px;object-fit:contain"></canvas>
<div class="row"><button class="primary" id="dl" type="button">Unduh foto</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null,rot=0,fh=1,fv=1;
  const draw=()=>{if(!im)return;const k=Math.min(1,4096/Math.max(im.width,im.height)),W=Math.round(im.width*k),H=Math.round(im.height*k),sw=rot%2;
   cv.width=sw?H:W;cv.height=sw?W:H;const x=cv.getContext('2d');x.save();x.translate(cv.width/2,cv.height/2);x.rotate(rot*Math.PI/2);x.scale(fh,fv);x.drawImage(im,-W/2,-H/2,W,H);x.restore()};
  mkLoad(r,'#pf',m,i=>{im=i;rot=0;fh=fv=1;m.textContent='';cv.style.display='block';draw()});
  r.onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;if(!im)return mkBad(m,'Pilih foto dulu.');
   if(a==='l')rot=(rot+3)%4;else if(a==='r')rot=(rot+1)%4;else if(a==='h')rot%2?fv*=-1:fh*=-1;else rot%2?fh*=-1:fv*=-1;draw()};
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih foto dulu.');draw();mkDl(cv,'foto.png','image/png',m,'Foto diunduh.')}}},
{id:'angka-romawi',name:'Angka Romawi',desc:'Ubah angka biasa ke angka Romawi dan sebaliknya, untuk 1 sampai 3999. Ketik salah satunya, hasilnya langsung muncul. Diproses di browser.',
 html:()=>`<label for="rv">Angka atau angka Romawi</label><input id="rv" autocomplete="off" autocapitalize="characters" placeholder="Contoh: 2026 atau MMXXVI">
<div class="out"><code id="o">-</code><div class="row"><button class="primary" id="cp" type="button">Salin hasil</button></div></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const o=$(r,'#o'),m=$(r,'#m');let res='';
  const T=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  const to=n=>{let s='';T.forEach(([v,c])=>{while(n>=v){s+=c;n-=v}});return s};
  const from=s=>{const V={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let n=0;for(let i=0;i<s.length;i++){const a=V[s[i]],b=V[s[i+1]]||0;n+=a<b?-a:a}return n};
  const calc=()=>{const v=$(r,'#rv').value.trim().toUpperCase();res='';m.textContent='';
   if(!v){o.textContent='-';return}
   if(/^\d+$/.test(v)){const n=+v;if(n<1||n>3999){o.textContent='Isi 1 sampai 3999';return}res=to(n)}
   else if(/^[IVXLCDM]+$/.test(v)){const n=from(v);if(n<1||n>3999||to(n)!==v){o.textContent='Angka Romawi tidak valid';return}res=String(n)}
   else{o.textContent='Isi angka atau huruf I V X L C D M';return}
   o.textContent=res};
  $(r,'#rv').oninput=calc;calc();
  $(r,'#cp').onclick=e=>{if(res)copy(res,e.target);else mkBad(m,'Isi dulu.')}}},
{id:'kalkulator-tabungan',name:'Kalkulator Tabungan',desc:'Hitung hasil tabungan atau investasi dengan bunga majemuk: setoran awal, setoran tiap bulan, bunga per tahun, dan lama menabung. Diproses di browser.',
 html:()=>`<label for="ta">Setoran awal (Rp)</label><input id="ta" inputmode="numeric" autocomplete="off" value="1000000">
<label for="tb">Setoran tiap bulan (Rp)</label><input id="tb" inputmode="numeric" autocomplete="off" value="500000">
<label for="tr">Bunga atau imbal hasil per tahun (%)</label><input id="tr" inputmode="decimal" autocomplete="off" value="6">
<label for="ty">Lama menabung (tahun)</label><input id="ty" inputmode="numeric" autocomplete="off" value="5">
<div class="out"><table class="ktb"><tr><th>Total akhir</th><td id="o1"></td></tr><tr><th>Total setoran</th><td id="o2"></td></tr><tr><th>Bunga didapat</th><td id="o3"></td></tr></table></div><p class="hint">Perkiraan: bunga dihitung per bulan dan setoran bulanan masuk di akhir bulan.</p>`,
 init:r=>{const num=v=>{const n=parseFloat(String(v).replace(/\./g,'').replace(',','.'));return isNaN(n)?0:n},rp=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
  const calc=()=>{const P=num($(r,'#ta').value),M=num($(r,'#tb').value),i=num($(r,'#tr').value)/1200,n=Math.min(100,Math.max(0,Math.round(num($(r,'#ty').value))))*12;
   const g=Math.pow(1+i,n),fv=i?P*g+M*(g-1)/i:P+M*n,dep=P+M*n;
   $(r,'#o1').textContent=rp(fv);$(r,'#o2').textContent=rp(dep);$(r,'#o3').textContent=rp(fv-dep)};
  r.addEventListener('input',calc);calc()}},
{id:'generator-uuid',name:'Pembuat UUID',desc:'Buat UUID versi 4 acak, satu atau banyak sekaligus, dengan pilihan huruf besar dan tanpa tanda hubung. Dibuat di perangkatmu.',
 html:()=>`<label for="un">Jumlah: <span id="unv">5</span></label><input id="un" type="range" min="1" max="50" value="5">
<label><input type="checkbox" id="uu"> Huruf besar</label><label><input type="checkbox" id="uh"> Tanpa tanda hubung</label>
<div class="out"><code id="o" style="display:block;white-space:pre;overflow-x:auto;overflow-wrap:normal;word-break:normal;font-size:12px;line-height:1.8;letter-spacing:0"></code><div class="row"><button class="primary" id="cp" type="button">Salin semua</button><button id="rg" type="button">Buat ulang</button></div></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const o=$(r,'#o');let txt='';
  const one=()=>{if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)};
  const gen=()=>{$(r,'#unv').textContent=$(r,'#un').value;let a=Array.from({length:+$(r,'#un').value},one);if($(r,'#uh').checked)a=a.map(x=>x.replace(/-/g,''));if($(r,'#uu').checked)a=a.map(x=>x.toUpperCase());txt=a.join('\n');o.textContent=txt};
  $(r,'#un').oninput=gen;$(r,'#uu').onchange=$(r,'#uh').onchange=gen;$(r,'#rg').onclick=gen;$(r,'#cp').onclick=e=>copy(txt,e.target);gen()}},
{id:'stopwatch',name:'Stopwatch',desc:'Stopwatch akurat dengan putaran (lap): mulai, jeda, catat putaran, dan salin daftar waktunya. Diproses di browser.',
 html:()=>`<div class="out" style="text-align:center"><code id="sw" style="font-size:44px;display:block;padding:8px 0">00:00.00</code>
<div class="row"><button class="primary" id="ss" type="button">Mulai</button><button id="sl" type="button">Putaran</button><button id="sr" type="button">Reset</button></div></div>
<div id="lp"></div><div class="row"><button id="cp" type="button">Salin putaran</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const sw=$(r,'#sw'),ss=$(r,'#ss'),lp=$(r,'#lp'),m=$(r,'#m');let acc=0,t0=0,iv=null,laps=[];
  const cur=()=>acc+(iv?performance.now()-t0:0);
  const f=ms=>{const c=Math.floor(ms/10)%100,s=Math.floor(ms/1000)%60,mi=Math.floor(ms/60000)%60,h=Math.floor(ms/3600000);return(h?h+':'+String(mi).padStart(2,'0'):String(mi).padStart(2,'0'))+':'+String(s).padStart(2,'0')+'.'+String(c).padStart(2,'0')};
  const paint=()=>{if(!r.isConnected){clearInterval(iv);iv=null;return}sw.textContent=f(cur())};
  const list=()=>{lp.innerHTML=laps.map((x,i)=>`<p class="hint" style="margin:6px 0">Putaran ${i+1}: <b>${f(x.l)}</b> (total ${f(x.t)})</p>`).reverse().join('')};
  ss.onclick=()=>{if(iv){acc+=performance.now()-t0;clearInterval(iv);iv=null;ss.textContent='Lanjut';paint()}else{t0=performance.now();iv=setInterval(paint,30);ss.textContent='Jeda'}};
  $(r,'#sl').onclick=()=>{const t=cur();if(t<=0)return;laps.push({t,l:t-(laps.length?laps[laps.length-1].t:0)});list()};
  $(r,'#sr').onclick=()=>{clearInterval(iv);iv=null;acc=0;laps=[];ss.textContent='Mulai';sw.textContent=f(0);list();m.textContent=''};
  $(r,'#cp').onclick=e=>{if(!laps.length)return mkBad(m,'Belum ada putaran.');copy(laps.map((x,i)=>'Putaran '+(i+1)+': '+f(x.l)+' (total '+f(x.t)+')').join('\n'),e.target)}}},
{id:'bandingkan-teks',name:'Bandingkan Teks',desc:'Tempel dua versi teks lalu lihat baris mana yang ditambah, dihapus, atau sama. Cocok untuk membandingkan draf, kode, atau daftar. Diproses di browser.',
 html:()=>`<label for="d1">Teks asli</label><textarea id="d1" rows="5" placeholder="Tempel teks pertama"></textarea>
<label for="d2">Teks baru</label><textarea id="d2" rows="5" placeholder="Tempel teks kedua"></textarea>
<div class="row"><button class="primary" id="go" type="button">Bandingkan</button></div><p class="msg" id="m" role="status"></p><div id="rs"></div>`,
 init:r=>{const m=$(r,'#m'),rs=$(r,'#rs');
  $(r,'#go').onclick=()=>{const a=$(r,'#d1').value.split('\n'),b=$(r,'#d2').value.split('\n');m.className='msg';m.textContent='';
   if(a.length>1500||b.length>1500)return mkBad(m,'Maksimal 1500 baris per teks.');
   const n=a.length,k=b.length,W=k+1,L=new Uint16Array((n+1)*W);
   for(let i=n-1;i>=0;i--)for(let j=k-1;j>=0;j--)L[i*W+j]=a[i]===b[j]?L[(i+1)*W+j+1]+1:Math.max(L[(i+1)*W+j],L[i*W+j+1]);
   const out=[];let i=0,j=0,add=0,del=0;
   while(i<n&&j<k){if(a[i]===b[j]){out.push([' ',a[i]]);i++;j++}else if(L[(i+1)*W+j]>=L[i*W+j+1]){out.push(['-',a[i]]);i++;del++}else{out.push(['+',b[j]]);j++;add++}}
   while(i<n){out.push(['-',a[i++]]);del++}while(j<k){out.push(['+',b[j++]]);add++}
   m.className='msg ok';m.textContent=add||del?add+' baris ditambah, '+del+' baris dihapus.':'Kedua teks sama persis.';
   const bg={'+':'#4fd69a33','-':'#ff6b6b33',' ':'transparent'};
   rs.innerHTML='<div class="out" style="padding:0;overflow:auto"><div style="font-family:ui-monospace,monospace;font-size:13px;min-width:max-content">'+out.map(x=>`<div style="background:${bg[x[0]]};padding:2px 10px;white-space:pre-wrap">${x[0]===' '?'&nbsp;':x[0]} ${esc(x[1])}</div>`).join('')+'</div></div>'}}},
{id:'cek-kontras',name:'Cek Kontras Warna',desc:'Cek rasio kontras warna teks dan latar sesuai standar WCAG (AA dan AAA) supaya tulisan mudah dibaca, lengkap dengan pratinjau langsung. Diproses di browser.',
 html:()=>`<label for="k1">Warna teks</label><input id="k1" type="color" value="#111111" style="width:100%;height:48px;padding:4px">
<label for="k2">Warna latar</label><input id="k2" type="color" value="#4fd69a" style="width:100%;height:48px;padding:4px">
<div id="kp" style="margin:12px 0;padding:18px;border-radius:12px;border:1px solid var(--bd)"><b style="font-size:22px">Contoh teks besar</b><p style="margin:6px 0 0">Contoh teks biasa untuk melihat keterbacaan.</p></div>
<div class="out"><table class="ktb"><tr><th>Rasio</th><td id="kr"></td></tr><tr><th>Teks biasa AA</th><td id="a1"></td></tr><tr><th>Teks biasa AAA</th><td id="a2"></td></tr><tr><th>Teks besar AA</th><td id="a3"></td></tr><tr><th>Teks besar AAA</th><td id="a4"></td></tr></table></div>`,
 init:r=>{const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const calc=()=>{const a=$(r,'#k1').value,b=$(r,'#k2').value,l1=lum(a),l2=lum(b),ra=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),ok=v=>ra>=v?'Lulus':'Tidak lulus';
   const kp=$(r,'#kp');kp.style.color=a;kp.style.background=b;
   $(r,'#kr').textContent=ra.toFixed(2)+' : 1';$(r,'#a1').textContent=ok(4.5);$(r,'#a2').textContent=ok(7);$(r,'#a3').textContent=ok(3);$(r,'#a4').textContent=ok(4.5)};
  r.addEventListener('input',calc);calc()}},
{id:'filter-foto',name:'Filter Foto',desc:'Atur kecerahan, kontras, dan saturasi foto, atau pakai gaya hitam putih dan sepia, lalu unduh hasilnya. Foto tidak diunggah, semuanya diproses di perangkatmu.',
 html:()=>`${mkDrop('ff','Pilih foto')}
<label for="fs">Gaya</label><select id="fs"><option value="">Asli</option><option value="g">Hitam putih</option><option value="s">Sepia</option></select>
<label for="fb">Kecerahan</label><input id="fb" type="range" min="-100" max="100" value="0">
<label for="fc">Kontras</label><input id="fc" type="range" min="-100" max="100" value="0">
<label for="fa">Saturasi</label><input id="fa" type="range" min="0" max="200" value="100">
<canvas id="cv" style="width:100%;max-width:320px;max-height:420px;display:none;margin:12px auto 0;border-radius:12px;object-fit:contain"></canvas>
<div class="row"><button class="primary" id="dl" type="button">Unduh foto</button><button id="rs" type="button">Atur ulang</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let im=null,raf=0;
  const draw=()=>{if(!im)return;const k=Math.min(1,2400/Math.max(im.width,im.height)),W=Math.round(im.width*k),H=Math.round(im.height*k);cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(im,0,0,W,H);
   const st=$(r,'#fs').value,br=+$(r,'#fb').value*2.55,c=+$(r,'#fc').value*2.55,sa=$(r,'#fa').value/100,f=259*(c+255)/(255*(259-c));
   if(!st&&!br&&!c&&sa===1)return;const d=x.getImageData(0,0,W,H),p=d.data;
   for(let i=0;i<p.length;i+=4){let R=p[i],G=p[i+1],B=p[i+2];const l=.299*R+.587*G+.114*B;
    if(st==='g'){R=G=B=l}else if(st==='s'){const a=.393*R+.769*G+.189*B,b=.349*R+.686*G+.168*B,e=.272*R+.534*G+.131*B;R=a;G=b;B=e}
    if(sa!==1){const q=.299*R+.587*G+.114*B;R=q+(R-q)*sa;G=q+(G-q)*sa;B=q+(B-q)*sa}
    p[i]=f*(R-128)+128+br;p[i+1]=f*(G-128)+128+br;p[i+2]=f*(B-128)+128+br}
   x.putImageData(d,0,0)};
  const soon=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)};
  mkLoad(r,'#ff',m,i=>{im=i;cv.style.display='block';draw()});r.addEventListener('input',soon);
  $(r,'#rs').onclick=()=>{$(r,'#fs').value='';$(r,'#fb').value=0;$(r,'#fc').value=0;$(r,'#fa').value=100;draw()};
  $(r,'#dl').onclick=()=>{if(!im)return mkBad(m,'Pilih foto dulu.');draw();mkDl(cv,'foto-filter.jpg','image/jpeg',m,'Foto diunduh.')}}},
{id:'kolase-foto',name:'Kolase Foto',desc:'Gabungkan 2 sampai 4 foto jadi satu kolase: berjajar, bertumpuk, atau kisi. Atur jarak dan warna latar, lalu unduh PNG. Diproses di perangkatmu.',
 html:()=>`${mkDrop('kf','Pilih 2 sampai 4 foto').replace('type="file"','type="file" multiple')}
<label for="kl">Susunan</label><select id="kl"><option value="g">Kisi</option><option value="h">Berjajar</option><option value="v">Bertumpuk</option></select>
<label for="kz">Ukuran</label><select id="kz"><option value="1080x1080">Persegi 1:1</option><option value="1080x1350">Postingan 4:5</option><option value="1080x1920">Story 9:16</option></select>
<label for="kg">Jarak: <span id="kgv">12</span> px</label><input id="kg" type="range" min="0" max="60" value="12">
<label for="kc">Warna latar</label><input id="kc" type="color" value="#ffffff" style="width:100%;height:44px;padding:4px">
<canvas id="cv" style="width:100%;max-width:320px;max-height:420px;display:none;margin:12px auto 0;border-radius:12px;object-fit:contain"></canvas>
<div class="row"><button class="primary" id="dl" type="button">Unduh kolase</button></div><p class="msg" id="m" role="status"></p>`,
 init:r=>{const cv=$(r,'#cv'),m=$(r,'#m');let ims=[];
  const cells=(n,l,W,H,g)=>{const o=[];if(l==='h'){const w=(W-g*(n+1))/n;for(let i=0;i<n;i++)o.push([g+i*(w+g),g,w,H-2*g])}
   else if(l==='v'){const h=(H-g*(n+1))/n;for(let i=0;i<n;i++)o.push([g,g+i*(h+g),W-2*g,h])}
   else{const cols=n===1?1:2,rows=Math.ceil(n/cols),w=(W-g*(cols+1))/cols,h=(H-g*(rows+1))/rows;for(let i=0;i<n;i++){const rr=Math.floor(i/cols),cc=i%cols,last=i===n-1&&n%2===1&&n>1;o.push([last?g:g+cc*(w+g),g+rr*(h+g),last?W-2*g:w,h])}}return o};
  const draw=()=>{if(!ims.length)return;const [W,H]=$(r,'#kz').value.split('x').map(Number),g=+$(r,'#kg').value;$(r,'#kgv').textContent=g;cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle=$(r,'#kc').value;x.fillRect(0,0,W,H);
   cells(ims.length,$(r,'#kl').value,W,H,g).forEach((c,i)=>{const im=ims[i],s=Math.max(c[2]/im.width,c[3]/im.height),w=im.width*s,h=im.height*s;x.save();x.beginPath();x.rect(c[0],c[1],c[2],c[3]);x.clip();x.drawImage(im,c[0]+(c[2]-w)/2,c[1]+(c[3]-h)/2,w,h);x.restore()})};
  $(r,'#kf').onchange=e=>{const fs=[...e.target.files].slice(0,4);if(fs.length<2)return mkBad(m,'Pilih minimal 2 foto.');
   if(fs.some(f=>!/^image\/(jpeg|png|webp|gif)$/.test(f.type)))return mkBad(m,'Format harus JPG, PNG, atau WebP.');if(fs.some(f=>f.size>MAXIN))return mkBad(m,'Ukuran foto maksimal 50 MB.');
   Promise.all(fs.map(f=>new Promise(ok=>mkImg(f,ok)))).then(a=>{if(a.some(x=>!x))return mkBad(m,'Ada foto yang tidak bisa dibaca.');ims=a;m.className='msg';m.textContent='';cv.style.display='block';draw()})};
  r.addEventListener('input',draw);
  $(r,'#dl').onclick=()=>{if(!ims.length)return mkBad(m,'Pilih foto dulu.');draw();mkDl(cv,'kolase.png','image/png',m,'Kolase diunduh.')}}},
{id:'kalkulator-ipk',name:'Kalkulator IPK',desc:'Hitung IP semester dan IPK dari nilai huruf dan SKS tiap mata kuliah (skala 4,00). Tambah baris sebanyak yang kamu mau dan lihat hasilnya langsung. Diproses di browser.',
 html:()=>`<div id="ipr"></div>
<div class="row"><button type="button" id="ipa">Tambah mata kuliah</button><button type="button" id="ipx">Kosongkan</button></div>
<div class="out"><code id="ipo">-</code><div class="row"><button class="primary" id="ipc" type="button">Salin hasil</button></div></div><p class="hint">Skala bobot: A 4,00 · A- 3,75 · B+ 3,25 · B 3,00 · B- 2,75 · C+ 2,25 · C 2,00 · D 1,00 · E 0. Kampusmu bisa memakai skala lain.</p><p class="msg" id="m" role="status"></p>`,
 init:r=>{const rows=$(r,'#ipr'),o=$(r,'#ipo'),m=$(r,'#m');let res='';
  const G=[['A',4],['A-',3.75],['B+',3.25],['B',3],['B-',2.75],['C+',2.25],['C',2],['D',1],['E',0]];
  const add=()=>{const d=document.createElement('div');d.className='row';d.style.cssText='gap:8px;align-items:stretch;flex-wrap:wrap;margin:10px 0;padding-bottom:10px;border-bottom:1px dashed rgba(150,150,158,.25)';const c='margin:0;height:48px;box-sizing:border-box;min-width:0';
   d.innerHTML='<input class="ipn" aria-label="Nama mata kuliah" placeholder="Nama mata kuliah (opsional)" style="'+c+';flex:1 1 100%"><input class="ips" aria-label="SKS" inputmode="numeric" placeholder="SKS" style="'+c+';flex:1 1 70px"><select class="ipg" aria-label="Nilai huruf" style="'+c+';flex:2 1 110px"><option value="">Nilai</option>'+G.map(g=>'<option value="'+g[1]+'">'+g[0]+'</option>').join('')+'</select><button type="button" class="ipd" aria-label="Hapus baris" style="'+c+';flex:0 0 48px;padding:0">×</button>';rows.appendChild(d)};
  const calc=()=>{let sks=0,pt=0,n=0;rows.querySelectorAll('.row').forEach(d=>{const s=parseInt(d.querySelector('.ips').value,10),g=d.querySelector('.ipg').value;if(!(s>0)||g==='')return;sks+=s;pt+=s*parseFloat(g);n++});
   m.textContent='';res='';if(!sks){o.textContent='-';return}
   const ip=pt/sks;res='IPK '+ip.toFixed(2).replace('.',',')+' dari '+sks+' SKS ('+n+' mata kuliah)';o.textContent=res};
  rows.oninput=calc;rows.onchange=calc;
  rows.onclick=e=>{const b=e.target.closest('.ipd');if(!b)return;b.closest('.row').remove();if(!rows.children.length)add();calc()};
  $(r,'#ipa').onclick=()=>{add();rows.lastChild.querySelector('input').focus()};
  $(r,'#ipx').onclick=()=>{rows.innerHTML='';for(let i=0;i<4;i++)add();calc()};
  $(r,'#ipc').onclick=e=>{if(!res)return mkBad(m,'Isi minimal satu mata kuliah lengkap dengan SKS dan nilai.');copy(res,e.target)};
  for(let i=0;i<4;i++)add();calc()}},
{id:'zona-waktu',name:'Konversi Zona Waktu',desc:'Ubah jam antara WIB, WITA, WIT, GMT, Arab Saudi, Singapura, dan Jepang. Cocok untuk jadwal rapat online, webinar, dan live streaming lintas daerah. Diproses di browser.',
 html:()=>`<label for="zjm">Jam</label><input id="zjm" type="time" value="09:00" style="width:100%">
<label for="zdr">Zona waktu asal</label><select id="zdr"></select>
<div class="out"><div id="zhs"></div><div class="row"><button class="primary" id="zcp" type="button">Salin semua</button></div></div><p class="hint">Memakai selisih tetap dari UTC (tanpa jam musim panas), jadi aman untuk zona-zona di atas sepanjang tahun.</p>`,
 init:r=>{const Z=[['WIB (Jakarta)',7],['WITA (Makassar)',8],['WIT (Jayapura)',9],['GMT / UTC',0],['Arab Saudi (Makkah)',3],['Singapura / Malaysia',8],['Jepang / Korea',9]];
  const jm=$(r,'#zjm'),dr=$(r,'#zdr'),hs=$(r,'#zhs');let txt='';
  dr.innerHTML=Z.map((z,i)=>'<option value="'+i+'">'+z[0]+'</option>').join('');
  const draw=()=>{const v=jm.value;if(!/^\d\d:\d\d$/.test(v)){hs.innerHTML='<p class="hint">Isi jam dulu.</p>';txt='';return}
   const mn=parseInt(v.slice(0,2),10)*60+parseInt(v.slice(3),10),off=Z[dr.value][1],utc=mn-off*60,L=[];
   Z.forEach((z,i)=>{if(i===+dr.value)return;let t=utc+z[1]*60,dd=0;while(t<0){t+=1440;dd--}while(t>=1440){t-=1440;dd++}
    const s=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),n=dd>0?' (hari berikutnya)':dd<0?' (hari sebelumnya)':'';L.push([z[0],s,n])});
   hs.innerHTML=L.map(x=>'<div class="row" style="justify-content:space-between;margin:6px 0"><span>'+esc(x[0])+'</span><b>'+x[1]+'<span class="hint">'+x[2]+'</span></b></div>').join('');
   txt=Z[dr.value][0]+' '+v+'\n'+L.map(x=>x[0]+' '+x[1]+x[2]).join('\n')};
  jm.oninput=dr.onchange=draw;$(r,'#zcp').onclick=e=>{if(txt)copy(txt,e.target)};draw()}},
{id:'kalkulator-ppn',name:'Kalkulator PPN',desc:'Hitung PPN dari harga sebelum pajak, atau pisahkan PPN dari harga yang sudah termasuk pajak. Tarif bisa kamu ubah sendiri, bawaannya 11 persen. Diproses di browser.',
 html:()=>`<label for="pmd">Jenis hitungan</label><select id="pmd"><option value="a">Tambahkan PPN ke harga</option><option value="b">Pisahkan PPN dari harga total</option></select>
<label for="pnm" id="pln">Harga sebelum PPN (Rp)</label><input id="pnm" inputmode="decimal" autocomplete="off" placeholder="0">
<label for="ptf">Tarif PPN (%)</label><input id="ptf" inputmode="decimal" autocomplete="off" value="11">
<div class="out"><code id="po">-</code><div class="row"><button class="primary" id="pcp" type="button">Salin hasil</button></div></div><p class="hint">Tarif dan aturan PPN bisa berubah. Cek ketentuan terbaru dari DJP atau konsultan pajakmu sebelum dipakai untuk faktur resmi.</p><p class="msg" id="m" role="status"></p>`,
 init:r=>{const o=$(r,'#po'),m=$(r,'#m');let res='';
  const num=v=>parseFloat(String(v).trim().replace(/\./g,'').replace(',','.')),rp=n=>'Rp '+n.toLocaleString('id-ID',{maximumFractionDigits:2});
  const calc=()=>{const k=$(r,'#pmd').value;$(r,'#pln').textContent=k==='a'?'Harga sebelum PPN (Rp)':'Harga total termasuk PPN (Rp)';
   const a=num($(r,'#pnm').value),t=num($(r,'#ptf').value);res='';m.textContent='';
   if(isNaN(a)||isNaN(t)||a<0||t<0){o.textContent='-';return}
   let dpp,ppn,tot;if(k==='a'){dpp=a;ppn=a*t/100;tot=dpp+ppn}else{tot=a;dpp=a/(1+t/100);ppn=tot-dpp}
   res='Harga sebelum PPN: '+rp(dpp)+'\nPPN '+t.toLocaleString('id-ID')+'%: '+rp(ppn)+'\nTotal: '+rp(tot);o.innerHTML=esc(res).replace(/\n/g,'<br>')};
  r.oninput=calc;r.onchange=calc;$(r,'#pcp').onclick=e=>{if(!res)return mkBad(m,'Isi harga dulu.');copy(res,e.target)};calc()}},
{id:'weton-jawa',name:'Cek Weton Jawa',desc:'Cari hari dan pasaran (Legi, Pahing, Pon, Wage, Kliwon) dari tanggal lahir atau tanggal apa pun, lengkap dengan neptu hari, neptu pasaran, dan jumlahnya. Dihitung di browser.',
 html:()=>`<label for="wtg">Tanggal Masehi</label><input id="wtg" type="date" style="width:100%">
<div class="out"><code id="wo">-</code><div class="row"><button class="primary" id="wcp" type="button">Salin hasil</button></div></div><p class="hint">Hitungan weton mengikuti siklus tetap 5 pasaran dan 7 hari. Arti dan ramalan weton adalah tradisi budaya, bukan ilmu pasti.</p>`,
 init:r=>{const o=$(r,'#wo'),g=$(r,'#wtg');let res='';
  const H=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'],NH=[5,4,3,7,8,6,9],P=['Legi','Pahing','Pon','Wage','Kliwon'],NP=[5,9,7,4,8];
  const calc=()=>{res='';const mt=/^(\d{4})-(\d\d)-(\d\d)$/.exec(g.value);if(!mt){o.textContent='-';return}
   const y=+mt[1],mo=+mt[2],d=+mt[3],t=Date.UTC(y,mo-1,d),dt=new Date(t);dt.setUTCFullYear(y);const ut=dt.getTime();
   const days=Math.round((ut-Date.UTC(1945,7,17))/864e5),pi=(((days%5)+5)%5),hi=dt.getUTCDay();
   res=H[hi]+' '+P[pi]+'\nNeptu hari: '+NH[hi]+'\nNeptu pasaran: '+NP[pi]+'\nJumlah neptu: '+(NH[hi]+NP[pi]);o.innerHTML=esc(res).replace(/\n/g,'<br>')};
  g.oninput=g.onchange=calc;$(r,'#wcp').onclick=e=>{if(res)copy(res,e.target)};calc()}},
{id:'lorem-ipsum',name:'Pembuat Lorem Ipsum',desc:'Buat teks dummy lorem ipsum untuk desain dan mockup. Pilih jumlah paragraf, kalimat, atau kata, lalu salin hasilnya. Diproses di browser.',
 html:()=>`<label for="lmk">Satuan</label><select id="lmk"><option value="p">Paragraf</option><option value="s">Kalimat</option><option value="w">Kata</option></select>
<label for="lmn">Jumlah (1 sampai 50)</label><input id="lmn" type="number" inputmode="numeric" min="1" max="50" value="3">
<div class="out"><code id="lmo" style="white-space:pre-wrap;display:block">-</code><div class="row"><button class="primary" id="lmc" type="button">Salin teks</button></div></div>`,
 init:r=>{const o=$(r,'#lmo');let res='';
  const W='lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
  let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
  const words=n=>{const a=[];for(let i=0;i<n;i++)a.push(W[Math.floor(rnd()*W.length)]);return a};
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const sent=()=>cap(words(8+Math.floor(rnd()*8)).join(' '))+'.';
  const calc=()=>{seed=7;const k=$(r,'#lmk').value,n=Math.max(1,Math.min(50,parseInt($(r,'#lmn').value,10)||1));let t;
   if(k==='w'){const a=words(n);if(n>=2){a[0]='lorem';a[1]='ipsum'}t=cap(a.join(' '))+'.'}
   else if(k==='s'){const a=[];for(let i=0;i<n;i++)a.push(sent());a[0]='Lorem ipsum dolor sit amet, consectetur adipiscing elit.';t=a.join(' ')}
   else{const ps=[];for(let i=0;i<n;i++){const a=[];for(let j=0;j<4+Math.floor(rnd()*3);j++)a.push(sent());ps.push(a.join(' '))}ps[0]='Lorem ipsum dolor sit amet, consectetur adipiscing elit. '+ps[0];t=ps.join('\n\n')}
   res=t;o.textContent=t};
  r.oninput=calc;r.onchange=calc;$(r,'#lmc').onclick=e=>{if(res)copy(res,e.target)};calc()}},
];


/* Skin umum gaya TikTok V2 untuk semua tool selain yang sudah memakai .tk2 sendiri: hanya mengubah tampilan elemen bersama (label, kolom isi, tombol, kartu hasil), isi dan logika tool tidak berubah. */
function tk2gCss(){if(document.getElementById('tk2gcss'))return;tk2Css();const s=document.createElement('style');s.id='tk2gcss';
 const HV='html:not(#_):not(#__):not(#___):not(#____):not(#_____):root:root:root:root:root ',g=x=>x.split('|').map(a=>HV+'.tk2g '+a.trim()).join(',');
 const TX='input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=button]):not([type=submit]):not([type=hidden])|select|textarea';
 const R=[
 [g('label:not(.drop):not(.hs):not(.chk):not(:has(input))'),'display:block;margin:16px 0 8px;font-family:inherit;font-size:12.5px;font-weight:600;color:var(--mu);text-transform:none;letter-spacing:.01em'],
 [g('label:not(.drop):not(.hs):not(.chk):not(:has(input)):first-child'),'margin-top:0'],
 [g(TX),'width:100%;max-width:100%;min-width:0;height:52px;margin:0;padding:0 14px;background:var(--bg);color:var(--tx);border:1px solid var(--ln);border-radius:14px;font-family:inherit;font-size:16px;line-height:1.4;outline:0;box-shadow:none;transition:border-color .2s,box-shadow .2s'],
 [g('textarea'),'height:auto;min-height:108px;padding:14px;line-height:1.55;resize:vertical'],
 [g('select'),'appearance:none;-webkit-appearance:none;padding-right:40px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%238b91a3%27 stroke-width=%272.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:18px'],
 [g('input:focus|select:focus|textarea:focus'),'border-color:var(--ac);box-shadow:0 0 0 4px rgba(251,191,36,.18);background:var(--bg)'],
 [g('input::placeholder|textarea::placeholder'),'color:var(--dm)'],
 [g('input[type=range]'),'width:100%;accent-color:var(--ac);background:none;border:0;height:28px;padding:0'],
 [g('input[type=color]'),'width:100%;height:46px;padding:4px;background:var(--bg);border:1px solid var(--ln);border-radius:12px'],
 [g('.drop'),'display:flex;align-items:center;gap:12px;padding:16px;margin:0 0 14px;background:var(--bg);color:var(--tx);border:1.5px dashed var(--ln2);border-radius:16px;transition:.2s'],
 [g('.drop.on|.drop.has|.drop:hover'),'border-color:var(--ac);background:rgba(251,191,36,.07)'],
 [g('.drop svg'),'color:var(--ac2)'],
 [g('.drop span span'),'color:var(--mu)'],
 [g('.row'),'gap:10px;margin-top:14px'],
 [g('label:has(input[type=checkbox])|label:has(input[type=radio])'),'display:flex;align-items:center;gap:10px;margin:10px 0;color:var(--tx);font-size:14px;font-weight:500;text-transform:none;letter-spacing:0'],
 [g('input[type=checkbox]|input[type=radio]'),'accent-color:var(--ac);width:20px;height:20px;min-width:20px;flex:none;margin:0;padding:0'],
 [g('.row button|.row .btn|button.sec|.btn:not(.primary)'),'min-height:46px;padding:0 16px;border-radius:12px;background:var(--s3)!important;color:var(--tx)!important;border:1px solid var(--ln)!important;font-family:inherit;font-weight:600;font-size:14px;box-shadow:none!important;text-transform:none;letter-spacing:0'],
 [g('button.primary|.btn.primary|#go'),'width:100%;min-height:52px;padding:0 18px;border:0!important;border-radius:14px;color:#fff!important;font-family:inherit;font-weight:600;font-size:15px;text-transform:none;letter-spacing:0;background:var(--ac)!important;box-shadow:none!important;transition:filter .15s,transform .15s'],
 [g('button.primary:hover|.btn.primary:hover'),'filter:brightness(1.08)'],
 [g('button.primary:active|.btn.primary:active'),'transform:scale(.99)'],
 [g('button:disabled'),'opacity:.6;cursor:wait'],
 [g('.msg'),'margin:12px 2px 0;font-size:13px;line-height:1.5;color:var(--mu)'],
 [g('.msg:empty'),'display:none'],
 [g('.msg.good'),'color:#34d399'],
 [g('.msg.bad'),'padding:12px 14px;margin:12px 0 0;border-radius:14px;color:#fecaca;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.22)'],
 [g('.out'),'margin-top:16px;padding:14px;background:linear-gradient(180deg,var(--s2),var(--s1));border:1px solid var(--ln);border-radius:18px;color:var(--tx);box-shadow:0 18px 40px -18px rgba(0,0,0,.8),0 2px 6px rgba(0,0,0,.4);animation:tk2up .35s ease both'],
 [g('.out.rescard|.rescard'),'border:1px solid var(--ln)!important;border-left:1px solid var(--ln)!important;border-radius:18px;padding:0!important'],
 [g('.rch'),'display:flex;align-items:center;gap:10px;padding:14px;font-size:15px;color:var(--tx)'],
 [g('.rck'),'display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:rgba(52,211,153,.15);color:#34d399;font-size:13px;flex:none'],
 [g('.rcm'),'padding:4px 14px 14px;display:flex;flex-direction:column;gap:2px'],
 [g('.rcm span'),'font-size:12px;color:var(--dm);text-transform:uppercase;letter-spacing:.08em'],
 [g('.rcm strong'),'font-size:30px;line-height:1.1;background:linear-gradient(135deg,#fbbf24,var(--ac2));-webkit-background-clip:text;background-clip:text;color:transparent'],
 [g('.rcl'),'list-style:none;margin:0;padding:0'],
 [g('.rcl li'),'display:flex;justify-content:space-between;gap:14px;padding:11px 14px;border-top:1px solid var(--ln);font-size:14px'],
 [g('.rcl li span'),'color:var(--mu);flex:none'],
 [g('.rcl li b'),'color:var(--tx);font-weight:600;text-align:right;min-width:0;word-break:break-word'],
 [g('.rcl a'),'color:#fbbf24'],
 [g('.rescard .row'),'padding:12px 14px;border-top:1px solid var(--ln)'],
 [g('.cmp img|.out img:not(.scth)'),'border-radius:12px;border:1px solid var(--ln)'],
 [g('.cmp figcaption'),'color:var(--dm);font-size:12px;text-align:center;margin-top:6px'],
 [g('.out code|.out pre'),'display:block;padding:12px;background:var(--bg);color:var(--tx);border:1px solid var(--ln);border-radius:12px'],
 [g('.out video|.out audio'),'width:100%;border-radius:12px;display:block'],
 [g('.unb|.dlb'),'display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;border-radius:14px;border:0!important;color:#fff!important;font-weight:600;font-size:15px;background:var(--ac)!important;box-shadow:none!important']
 ];
 s.textContent=R.map(x=>x[0]+'{'+x[1]+'}').join('\n');document.head.appendChild(s)}
{const NAT=new Set(['tiktok-dl2','am-preset','am-find','preset-xml','template-viral','am-cari','anime-search','anime-ongoing','anime-completed','anime-episode','anime-batch','komik-search','mangaplus']);
 TOOLS_FULL.forEach(t=>{if(NAT.has(t.id)||typeof t.init!=='function')return;const i0=t.init;t.init=function(r){r.classList.add('tk2','tk2g');tk2gCss();return i0.apply(this,arguments)}})}


/* gabungkan ke daftar ringkas: tool bawaan diganti versi lengkap, tool kustom (bila ada) dipertahankan */
{const ex=tools.filter(t=>!TOOLS_FULL.some(f=>f.id===t.id));tools.splice(0,tools.length,...TOOLS_FULL,...ex)}
