(() => {
  "use strict";
  // SoundCloud backend contract is intentionally preserved:
  // GET /api/search?q=... -> { collection: [...] } or [...]
  // GET /api/stream?url=<encoded SoundCloud URL> -> audio response OR JSON { url }
  // GET /api/cover?u=<encoded artwork URL> -> image response OR image URL
  // Keep your existing API key and SoundCloud OAuth code on the server. Never put secrets here.

  const $ = (id) => document.getElementById(id);
  const audio = $("audio");
  const STORE_KEY = "freecloud_library_v1";
  const SETTINGS_KEY = "freecloud_settings_v1";
  const OFFLINE_KEY = "freecloud_offline_v1";
  const fallbackCover = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g"><stop stop-color="#a78bfa"/><stop offset="1" stop-color="#32165b"/></linearGradient></defs><rect width="120" height="120" rx="16" fill="url(#g)"/><text x="60" y="77" font-size="54" text-anchor="middle" fill="white">♫</text></svg>');
  const state = {
    tracks: [], folders: [], activeFolderId: null, currentQueue: [], queueIndex: -1,
    currentTrack: null, repeat: "off", shuffle: false, currentSearch: [],
    profile: localStorage.getItem("freecloud_profile") || "",
    settings: JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"theme":"dark","accent":"#8b5cf6","language":"ru"}')
  };
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt = n => { if (!Number.isFinite(n)) return "0:00"; const m=Math.floor(n/60), s=Math.floor(n%60); return `${m}:${String(s).padStart(2,"0")}`; };
  const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),2200); };
  const persist = () => localStorage.setItem(STORE_KEY, JSON.stringify({folders:state.folders}));
  const saveSettings = () => { localStorage.setItem(SETTINGS_KEY,JSON.stringify(state.settings)); applySettings(); };
  const trackFromApi = raw => {
    const t = raw.track || raw;
    const streamUrl = t.permalink_url || t.url || t.stream_url || t.streamUrl || "";
    const user = t.user || t.artist || {};
    const art = t.artwork_url || t.artworkUrl || t.thumbnail || t.cover || "";
    return {
      id: String(t.id ?? t.urn ?? t.permalink_url ?? id()),
      title: t.title || t.name || "Без названия",
      artist: user.username || user.name || t.artist_name || t.artist || "Неизвестный исполнитель",
      artwork: art ? art.replace("-large","-t500x500") : "",
      permalink: t.permalink_url || t.url || "",
      streamUrl, duration: Number(t.duration || 0),
      source: "soundcloud"
    };
  };
  const coverUrl = track => track.artwork ? `/api/cover?u=${encodeURIComponent(track.artwork)}` : fallbackCover;
  const streamUrl = track => `/api/stream?url=${encodeURIComponent(track.permalink || track.streamUrl || "")}`;
  const normalizeResults = data => {
    const arr = Array.isArray(data) ? data : (data?.collection || data?.tracks || data?.results || data?.data || []);
    return arr.map(trackFromApi).filter(t=>t.title);
  };
  const allKnown = () => {
    const map = new Map();
    [...state.tracks,...state.currentSearch,...state.folders.flatMap(f=>f.tracks)].forEach(t=>map.set(t.id,t));
    return [...map.values()];
  };
  const addTrackCache = track => {
    const i=state.tracks.findIndex(t=>t.id===track.id);
    if(i<0)state.tracks.push(track); else state.tracks[i]={...state.tracks[i],...track};
  };
  const empty = (el,msg) => { el.innerHTML=`<div class="empty-state">${esc(msg)}</div>`; };
  const renderTrack = (t, opts={}) => {
    const offline=opts.offline===true, folder=opts.folder===true;
    const handle = folder ? `<span class="drag-handle" draggable="true" title="Перетащить" aria-label="Перетащить">⠿</span>` : "";
    return `<div class="track-row" data-track-id="${esc(t.id)}">
      ${handle}<img class="artwork" src="${esc(coverUrl(t))}" onerror="this.src='${fallbackCover}'" alt="">
      <div class="track-info"><span class="track-title">${esc(t.title)}</span><span class="track-artist">${esc(t.artist)}</span></div>
      <div class="row-actions">
        <button class="icon-btn add-track" title="Добавить в папку">＋</button>
        ${offline ? `<button class="icon-btn remove-offline" title="Удалить офлайн">⌫</button>` : `<button class="icon-btn download-track" title="Скачать офлайн">⇩</button>`}
        <button class="icon-btn play-track" title="Слушать">▶</button>
      </div></div>`;
  };
  function renderSearch() {
    const el=$("searchResults");
    if(!state.currentSearch.length){empty(el,"Введите запрос, чтобы найти музыку в SoundCloud.");return;}
    el.innerHTML=state.currentSearch.map(t=>renderTrack(t)).join("");
  }
  function renderFolders() {
    $("folderGrid").innerHTML=state.folders.length ? state.folders.map(f=>`<button class="folder-card" data-open-folder="${esc(f.id)}"><span class="folder-symbol">▰</span><strong>${esc(f.name)}</strong><span>${f.tracks.length} песен</span></button>`).join("") : `<div class="empty-state">Папок пока нет. Нажмите «Новая папка».</div>`;
  }
  function renderFolderTracks() {
    const f=activeFolder(); if(!f)return;
    $("folderName").textContent=f.name; $("folderCount").textContent=`${f.tracks.length} песен`;
    $("folderTracks").innerHTML=f.tracks.length ? f.tracks.map(t=>renderTrack(t,{folder:true})).join("") : `<div class="empty-state">Добавьте песни через поиск. Нажмите ＋ рядом с треком.</div>`;
    renderFolders();
  }
  function activeFolder(){return state.folders.find(f=>f.id===state.activeFolderId)||null;}
  function showFolder(id){state.activeFolderId=id;$("folderView").classList.remove("hidden");$("folderGrid").classList.add("hidden");renderFolderTracks();}
  function closeFolder(){state.activeFolderId=null;$("folderView").classList.add("hidden");$("folderGrid").classList.remove("hidden");renderFolders();}
  function renderOffline(){
    const list=JSON.parse(localStorage.getItem(OFFLINE_KEY)||"[]");
    $("offlineTracks").innerHTML=list.length?list.map(t=>renderTrack(t,{offline:true})).join(""):`<div class="empty-state">Офлайн-песен пока нет.</div>`;
  }
  function applySettings(){
    document.documentElement.dataset.theme=state.settings.theme||"dark";
    document.documentElement.style.setProperty("--accent",state.settings.accent||"#8b5cf6");
    document.querySelectorAll("[data-theme-choice]").forEach(b=>b.classList.toggle("active",b.dataset.themeChoice===state.settings.theme));
    document.querySelectorAll("[data-accent]").forEach(b=>b.classList.toggle("selected",b.dataset.accent===state.settings.accent));
    document.querySelectorAll("[data-language]").forEach(b=>b.classList.toggle("active",b.dataset.language===(state.settings.language||"ru")));
  }
  function switchPage(page){
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    if(page==="offline")renderOffline(); if(page==="library")renderFolders();
  }
  async function search(query){
    if(!query.trim())return;
    $("searchStatus").textContent="Ищем…";
    try{
      const response=await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      if(!response.ok)throw new Error(`Поиск вернул ${response.status}`);
      const data=await response.json();
      state.currentSearch=normalizeResults(data);
      state.currentSearch.forEach(addTrackCache);
      $("searchStatus").textContent=`Найдено: ${state.currentSearch.length}`;
      $("searchHeading").textContent=`Результаты для «${query.trim()}»`;
      renderSearch();
    }catch(err){$("searchStatus").textContent="";empty($("searchResults"),`Не удалось выполнить поиск: ${err.message}. Проверьте сервер /api/search.`);}
  }
  async function resolveStream(track){
    // Backend may return an audio stream directly, or JSON containing {url}.
    const res=await fetch(streamUrl(track));
    if(!res.ok)throw new Error(`Поток недоступен (${res.status})`);
    const type=res.headers.get("content-type")||"";
    if(type.includes("application/json")){
      const data=await res.json(); if(!data.url)throw new Error("Сервер не вернул url потока"); return data.url;
    }
    return streamUrl(track);
  }
  async function playAt(index){
    if(index<0||index>=state.currentQueue.length)return;
    state.queueIndex=index;const t=state.currentQueue[index];state.currentTrack=t;
    $("miniPlayer").classList.remove("hidden");
    $("playerTitle").textContent=t.title;$("playerArtist").textContent=t.artist;
    $("playerArtwork").src=coverUrl(t);$("playerArtwork").onerror=()=>{$("playerArtwork").src=fallbackCover;};
    document.querySelectorAll(".track-row").forEach(r=>r.classList.toggle("is-playing",r.dataset.trackId===t.id));
    try{
      const url=await resolveStream(t);audio.src=url;await audio.play();$("playPauseBtn").textContent="Ⅱ";
      if("mediaSession" in navigator){
        navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,artwork:[{src:coverUrl(t)}]});
        navigator.mediaSession.setActionHandler("play",()=>audio.play());
        navigator.mediaSession.setActionHandler("pause",()=>audio.pause());
        navigator.mediaSession.setActionHandler("previoustrack",previous);
        navigator.mediaSession.setActionHandler("nexttrack",next);
      }
    }catch(err){toast(`Не удалось включить трек: ${err.message}`);}
  }
  function playQueue(queue,index=0){state.currentQueue=queue.slice();playAt(index);}
  function next(){
    if(!state.currentQueue.length)return;
    if(state.repeat==="one"){audio.currentTime=0;audio.play();return;}
    let i=state.queueIndex+1;
    if(state.shuffle&&state.currentQueue.length>1){i=Math.floor(Math.random()*state.currentQueue.length);if(i===state.queueIndex)i=(i+1)%state.currentQueue.length;}
    if(i>=state.currentQueue.length){if(state.repeat==="all")i=0;else return;}
    playAt(i);
  }
  function previous(){if(audio.currentTime>3){audio.currentTime=0;return;}if(state.queueIndex>0)playAt(state.queueIndex-1);else if(state.repeat==="all")playAt(state.currentQueue.length-1);}
  function addToFolder(track){
    if(!state.folders.length){toast("Сначала создайте папку в медиатеке");switchPage("library");return;}
    const options=state.folders.map((f,i)=>`${i+1}. ${f.name}`).join("\n");
    const choice=prompt(`Добавить в папку. Введите номер:\n${options}`,"1");
    const folder=state.folders[Number(choice)-1];if(!folder)return;
    if(!folder.tracks.some(t=>t.id===track.id)){folder.tracks.push(track);persist();if(folder.id===state.activeFolderId)renderFolderTracks();toast(`Добавлено в «${folder.name}»`);}else toast("Песня уже есть в папке");
  }
  async function downloadOffline(track){
    try{
      if(!window.localforage){toast("Хранилище офлайн недоступно");return;}
      const response=await fetch(streamUrl(track));if(!response.ok)throw new Error("Не удалось скачать аудио");
      const blob=await response.blob();if(!blob.size)throw new Error("Пустой аудиофайл");
      await localforage.setItem(`audio:${track.id}`,blob);
      const list=JSON.parse(localStorage.getItem(OFFLINE_KEY)||"[]");
      if(!list.some(t=>t.id===track.id)){list.push(track);localStorage.setItem(OFFLINE_KEY,JSON.stringify(list));}
      toast("Песня сохранена офлайн");renderOffline();
    }catch(err){toast(`${err.message}. Проверьте поддержку скачивания на сервере.`);}
  }
  async function playOffline(track){
    try{const blob=await localforage.getItem(`audio:${track.id}`);if(!blob)throw new Error("Файл не найден");state.currentQueue=[track];state.queueIndex=0;state.currentTrack=track;$("miniPlayer").classList.remove("hidden");$("playerTitle").textContent=track.title;$("playerArtist").textContent=track.artist;$("playerArtwork").src=coverUrl(track);audio.src=URL.createObjectURL(blob);await audio.play();$("playPauseBtn").textContent="Ⅱ";}catch(e){toast(e.message);}
  }
  async function removeOffline(track){await localforage.removeItem(`audio:${track.id}`);const list=JSON.parse(localStorage.getItem(OFFLINE_KEY)||"[]").filter(t=>t.id!==track.id);localStorage.setItem(OFFLINE_KEY,JSON.stringify(list));renderOffline();toast("Удалено из офлайн");}
  function openFolderDialog(folder=null){
    $("folderDialogTitle").textContent=folder?"Переименовать папку":"Новая папка";
    $("folderNameInput").value=folder?.name||"";$("folderDialog").dataset.editId=folder?.id||"";$("folderDialog").showModal();$("folderNameInput").focus();
  }
  $("folderForm").addEventListener("submit",e=>{
    e.preventDefault();const name=$("folderNameInput").value.trim();if(!name)return;
    const edit=$("folderDialog").dataset.editId;
    if(edit){const f=state.folders.find(x=>x.id===edit);if(f)f.name=name;}else state.folders.push({id:id(),name,tracks:[]});
    persist();$("folderDialog").close();renderFolders();if(state.activeFolderId)renderFolderTracks();
  });
  $("createFolder").onclick=()=>openFolderDialog();
  $("backToFolders").onclick=closeFolder;
  $("renameFolder").onclick=()=>{const f=activeFolder();if(f)openFolderDialog(f);};
  $("deleteFolder").onclick=()=>{const f=activeFolder();if(f&&confirm(`Удалить папку «${f.name}»?`)){state.folders=state.folders.filter(x=>x.id!==f.id);persist();closeFolder();}};
  $("playFolder").onclick=()=>{const f=activeFolder();if(f?.tracks.length)playQueue(f.tracks);else toast("В папке пока нет песен");};
  $("shuffleFolder").onclick=()=>{const f=activeFolder();if(f?.tracks.length){const q=f.tracks.slice().sort(()=>Math.random()-.5);playQueue(q);}};
  $("addCurrent").onclick=()=>{const f=activeFolder();state.currentSearch.forEach(t=>{if(f&&!f.tracks.some(x=>x.id===t.id))f.tracks.push(t);});persist();renderFolderTracks();toast("Найденные песни добавлены");};
  $("searchForm").onsubmit=e=>{e.preventDefault();search($("searchInput").value);};
  document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>switchPage(b.dataset.page));
  document.addEventListener("click",e=>{
    const folder=e.target.closest("[data-open-folder]");if(folder){showFolder(folder.dataset.openFolder);return;}
    const row=e.target.closest(".track-row");if(!row)return;
    const track=allKnown().find(t=>t.id===row.dataset.trackId);if(!track)return;
    if(e.target.closest(".play-track")){const list=state.currentSearch.some(t=>t.id===track.id)?state.currentSearch:[track];playQueue(list,list.findIndex(t=>t.id===track.id));}
    else if(e.target.closest(".add-track"))addToFolder(track);
    else if(e.target.closest(".download-track"))downloadOffline(track);
    else if(e.target.closest(".remove-offline"))removeOffline(track);
  });
  // Drag-and-drop sorting is saved immediately to preserve the exact playlist sequence.
  let dragId=null;
  $("folderTracks").addEventListener("dragstart",e=>{const row=e.target.closest(".track-row");if(!row)return;dragId=row.dataset.trackId;row.classList.add("dragging");e.dataTransfer.effectAllowed="move";});
  $("folderTracks").addEventListener("dragover",e=>{e.preventDefault();const row=e.target.closest(".track-row");if(row&&row.dataset.trackId!==dragId){$("folderTracks").querySelectorAll(".drag-over").forEach(x=>x.classList.remove("drag-over"));row.classList.add("drag-over");}});
  $("folderTracks").addEventListener("drop",e=>{
    e.preventDefault();const target=e.target.closest(".track-row");const f=activeFolder();if(!target||!f||!dragId)return;
    const from=f.tracks.findIndex(t=>t.id===dragId),to=f.tracks.findIndex(t=>t.id===target.dataset.trackId);
    if(from>=0&&to>=0){const [item]=f.tracks.splice(from,1);f.tracks.splice(to,0,item);persist();renderFolderTracks();}
    dragId=null;
  });
  $("folderTracks").addEventListener("dragend",()=>{$("folderTracks").querySelectorAll(".dragging,.drag-over").forEach(x=>x.classList.remove("dragging","drag-over"));dragId=null;});
  $("playPauseBtn").onclick=()=>{if(!audio.src)return;if(audio.paused)audio.play();else audio.pause();};
  $("nextBtn").onclick=next;$("prevBtn").onclick=previous;
  $("repeatBtn").onclick=()=>{state.repeat=state.repeat==="off"?"all":state.repeat==="all"?"one":"off";$("repeatBtn").classList.toggle("enabled",state.repeat!=="off");$("repeatBtn").textContent=state.repeat==="one"?"↻¹":"↻";};
  $("shuffleBtn").onclick=()=>{state.shuffle=!state.shuffle;$("shuffleBtn").classList.toggle("enabled",state.shuffle);};
  $("volume").oninput=e=>audio.volume=Number(e.target.value);
  $("progress").oninput=e=>{if(audio.duration)audio.currentTime=audio.duration*Number(e.target.value)/1000;};
  audio.ontimeupdate=()=>{if(audio.duration){$("progress").value=audio.currentTime/audio.duration*1000;$("elapsed").textContent=fmt(audio.currentTime);$("totalTime").textContent=fmt(audio.duration);}};
  audio.onplay=()=>$("playPauseBtn").textContent="Ⅱ";audio.onpause=()=>$("playPauseBtn").textContent="▶";audio.onended=next;
  $("accountOpen").onclick=()=>{$("profileInput").value=state.profile;$("accountDialog").showModal();};
  $("accountForm").onsubmit=e=>{e.preventDefault();state.profile=$("profileInput").value.trim();localStorage.setItem("freecloud_profile",state.profile);$("profileName").textContent=state.profile||"Гость";$("accountDialog").close();};
  document.querySelectorAll("[data-theme-choice]").forEach(b=>b.onclick=()=>{state.settings.theme=b.dataset.themeChoice;saveSettings();});
  document.querySelectorAll("[data-accent]").forEach(b=>b.onclick=()=>{state.settings.accent=b.dataset.accent;saveSettings();});
  document.querySelectorAll("[data-language]").forEach(b=>b.onclick=()=>{state.settings.language=b.dataset.language;saveSettings();toast("Язык сохранён. Переводы интерфейса можно расширить отдельно.");});
  $("likeCurrent").onclick=()=>{if(state.currentTrack)addToFolder(state.currentTrack);};
  function init(){
    try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||"{}");state.folders=Array.isArray(saved.folders)?saved.folders:[];}catch{state.folders=[];}
    applySettings();renderFolders();renderOffline();$("profileName").textContent=state.profile||"Гость";audio.volume=.85;
  }
  init();
})();