const categories=["الكل","كلاسيكيات رمضان","أغاني رمضان","أغاني حديثة","أغاني الأطفال","فوازير وتترات","أناشيد وتراث","ملفاتي","المفضلة"];
let catalog=[], active="الكل", localSongs=[];
const $=id=>document.getElementById(id), audio=$("audio");
let saved=[];try{saved=JSON.parse(localStorage.getItem("ramadan-favs")||"[]")}catch{}
const favs=new Set(saved);
fetch("songs.json").then(r=>{if(!r.ok)throw Error("catalog");return r.json()}).then(data=>{catalog=data;renderFilters();renderSongs();renderFavs()}).catch(()=>{$("songs").innerHTML='<p class="empty">تعذر تحميل فهرس الأغاني. أعد تحميل الصفحة عند توفر الإنترنت.</p>';renderFilters()});
function renderFilters(){ $("filters").innerHTML=categories.map(c=>`<button class="chip ${c===active?'active':''}" data-cat="${c}">${c}</button>`).join("");$("filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{active=b.dataset.cat;renderFilters();renderSongs();});}
function visible(){let q=$("search").value.trim().toLocaleLowerCase();let all=[...catalog,...localSongs];return all.filter(s=>(active==="الكل"||(active==="المفضلة"?favs.has(s.title):active==="ملفاتي"?!!s.file:s.category===active))&&(`${s.title} ${s.artist}`.toLocaleLowerCase().includes(q)));}
function renderSongs(){let list=visible();$("listTitle").textContent=active==="الكل"?"كل الأغاني":active;$("count").textContent=`${list.length} عنصر`; $("songs").innerHTML=list.length?list.map(s=>`<article class="song"><div class="musicicon">♫</div><div class="songinfo"><b>${esc(s.title)}</b><small>${esc(s.artist)} • ${esc(s.category)}${s.source_note?' • '+esc(s.source_note):''}</small></div><button class="heart ${favs.has(s.title)?'on':''}" data-fav="${esc(s.title)}" title="إضافة للمفضلة">${favs.has(s.title)?"♥":"♡"}</button><button class="play" data-play="${esc(s.title)}">${s.file?'تشغيل':'فتح المصدر ↗'}</button></article>`).join(""):'<p class="empty">لا توجد نتائج. جرّب كلمة بحث أخرى.</p>';
$("songs").querySelectorAll("[data-fav]").forEach(b=>b.onclick=()=>{let t=b.dataset.fav;favs.has(t)?favs.delete(t):favs.add(t);localStorage.setItem("ramadan-favs",JSON.stringify([...favs]));renderSongs();renderFavs();});
$("songs").querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>{let s=list.find(x=>x.title===b.dataset.play);if(s.file){playFile(s)}else{window.open(s.url,"_blank","noopener,noreferrer");$("nowTitle").textContent=s.title;$("nowArtist").textContent=s.source_note||"فتح المصدر الخارجي";}});
}
function renderFavs(){let items=[...catalog,...localSongs].filter(s=>favs.has(s.title));$("favorites").textContent=items.length?items.map(s=>s.title).join(" • "):"لم تضف أغاني للمفضلة بعد.";}
function esc(x){return String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function playFile(s){audio.src=s.file;audio.play().catch(()=>{});$("nowTitle").textContent=s.title;$("nowArtist").textContent=s.artist;}
$("search").addEventListener("input",renderSongs);$("clearSearch").onclick=()=>{$("search").value="";renderSongs();};
$("localFiles").addEventListener("change",e=>{for(const file of e.target.files){let s={title:file.name.replace(/\.[^.]+$/,""),artist:"ملف من جهازك",category:"ملفاتي",file:URL.createObjectURL(file)};localSongs.push(s);}renderSongs();});
renderFavs();
let deferred;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;$("installBtn").hidden=false;});$("installBtn").onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$("installBtn").hidden=true;}};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
