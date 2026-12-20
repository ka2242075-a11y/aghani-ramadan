const categories=["الكل","كلاسيكيات رمضان","أغاني رمضان","أغاني حديثة","أغاني الأطفال","فوازير وتترات","أناشيد وتراث","ملفاتي","المفضلة"];
let catalog=[], active="الكل", localSongs=[];
const $=id=>document.getElementById(id), audio=$("audio");
let saved=[];try{saved=JSON.parse(localStorage.getItem("ramadan-favs")||"[]")}catch{}
const favs=new Set(saved);

// حفظ ملفات MP3 محليًا داخل مساحة التطبيق باستخدام IndexedDB.
const DB_NAME="aghani-ramadan-db", STORE_NAME="local-audio", DB_VERSION=1;
function openAudioDB(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window)){reject(Error("التخزين المحلي غير مدعوم"));return;}
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME,{keyPath:"id"});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||Error("تعذر فتح التخزين"));
 });
}
async function saveAudioFile(file){
 const db=await openAudioDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE_NAME,"readwrite");
  const id=(crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(16).slice(2));
  tx.objectStore(STORE_NAME).put({id,name:file.name,type:file.type||"audio/mpeg",blob:file});
  tx.oncomplete=()=>{db.close();resolve(id);};
  tx.onerror=()=>{db.close();reject(tx.error||Error("تعذر حفظ الملف"));};
  tx.onabort=()=>{db.close();reject(tx.error||Error("تم إلغاء الحفظ"));};
 });
}
async function loadAudioFiles(){
 const db=await openAudioDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE_NAME,"readonly"),request=tx.objectStore(STORE_NAME).getAll();
  request.onsuccess=()=>{db.close();resolve(request.result||[]);};
  request.onerror=()=>{db.close();reject(request.error||Error("تعذر قراءة الملفات"));};
 });
}
async function restoreLocalSongs(){
 try{
  const files=await loadAudioFiles();
  localSongs=files.map(item=>({title:item.name.replace(/\.[^.]+$/,""),artist:"ملف من جهازك",category:"ملفاتي",file:URL.createObjectURL(item.blob),localId:item.id}));
  renderSongs();renderFavs();
 }catch(error){console.warn("Local audio restore:",error);}
}
fetch("songs.json?v=5").then(r=>{if(!r.ok)throw Error("catalog");return r.json()}).then(data=>{catalog=data;renderFilters();renderSongs();renderFavs()}).catch(()=>{$("songs").innerHTML='<p class="empty">تعذر تحميل فهرس الأغاني. أعد تحميل الصفحة عند توفر الإنترنت.</p>';renderFilters()});
function renderFilters(){ $("filters").innerHTML=categories.map(c=>`<button class="chip ${c===active?'active':''}" data-cat="${c}">${c}</button>`).join("");$("filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{active=b.dataset.cat;renderFilters();renderSongs();});}
function visible(){let q=$("search").value.trim().toLocaleLowerCase();let all=[...catalog,...localSongs];return all.filter(s=>(active==="الكل"||(active==="المفضلة"?favs.has(s.title):active==="ملفاتي"?!!s.file:s.category===active))&&(`${s.title} ${s.artist}`.toLocaleLowerCase().includes(q)));}
function renderSongs(){let list=visible();$("listTitle").textContent=active==="الكل"?"كل الأغاني":active;$("count").textContent=`${list.length} عنصر`; $("songs").innerHTML=list.length?list.map(s=>`<article class="song"><div class="musicicon">♫</div><div class="songinfo"><b>${esc(s.title)}</b><small>${esc(s.artist)} • ${esc(s.category)}${s.source_note?' • '+esc(s.source_note):''}</small></div><button class="heart ${favs.has(s.title)?'on':''}" data-fav="${esc(s.title)}" title="إضافة للمفضلة">${favs.has(s.title)?"♥":"♡"}</button><button class="play" data-play="${esc(s.title)}">${s.file?'تشغيل':(s.source_type==='licensed_download'?'استماع / تنزيل ↗':(youtubeId(s.url)?'تشغيل داخل التطبيق':'فتح المصدر ↗'))}</button></article>`).join(""):'<p class="empty">لا توجد نتائج. جرّب كلمة بحث أخرى.</p>';
$("songs").querySelectorAll("[data-fav]").forEach(b=>b.onclick=()=>{let t=b.dataset.fav;favs.has(t)?favs.delete(t):favs.add(t);localStorage.setItem("ramadan-favs",JSON.stringify([...favs]));renderSongs();renderFavs();});
$("songs").querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>{let s=list.find(x=>x.title===b.dataset.play);if(s.file){playFile(s)}else{const id=youtubeId(s.url);if(id){playYoutube(s,id)}else{window.open(s.url,"_blank","noopener,noreferrer");$("nowTitle").textContent=s.title;$("nowArtist").textContent=s.source_note||(s.source_type==="licensed_download"?"افتح صفحة المصدر الرسمية للاستماع والتنزيل":"فتح المصدر الخارجي");}}});
}
function renderFavs(){let items=[...catalog,...localSongs].filter(s=>favs.has(s.title));$("favorites").textContent=items.length?items.map(s=>s.title).join(" • "):"لم تضف أغاني للمفضلة بعد.";}
function esc(x){return String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function youtubeId(url){const m=String(url||"").match(/[?&]v=([A-Za-z0-9_-]{11})/);return m?m[1]:null;}
function stopYoutube(){const box=$("youtubePlayer");box.innerHTML="";box.hidden=true;$("closeYoutube").hidden=true;}
function playYoutube(s,id){audio.pause();audio.hidden=true;const box=$("youtubePlayer");box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1" title="${esc(s.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;box.hidden=false;$("closeYoutube").hidden=false;$("nowTitle").textContent=s.title;$("nowArtist").textContent="تشغيل داخل التطبيق";}
$("closeYoutube").onclick=()=>{stopYoutube();audio.hidden=false;};
function playFile(s){stopYoutube();audio.hidden=false;audio.src=s.file;audio.play().catch(()=>{});$("nowTitle").textContent=s.title;$("nowArtist").textContent=s.artist;}
$("search").addEventListener("input",renderSongs);$("clearSearch").onclick=()=>{$("search").value="";renderSongs();};
$("localFiles").addEventListener("change",async e=>{
 const files=[...e.target.files];if(!files.length)return;
 const input=e.target;
 try{
  for(const file of files){
   const id=await saveAudioFile(file);
   localSongs.push({title:file.name.replace(/\.[^.]+$/,""),artist:"ملف من جهازك",category:"ملفاتي",file:URL.createObjectURL(file),localId:id});
  }
  renderFilters();active="ملفاتي";renderFilters();renderSongs();renderFavs();
  $("nowArtist").textContent="تم حفظ الملفات على جهازك ويمكنك تشغيلها من قسم ملفاتي.";
 }catch(error){
  alert("تعذر حفظ الملفات على الجهاز. تأكد من وجود مساحة تخزين كافية ثم حاول مرة أخرى.");
  console.error(error);
 }finally{input.value="";}
});
restoreLocalSongs();
renderFavs();
let deferred;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false;});$("installBtn").onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true;}};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
