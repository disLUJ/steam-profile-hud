(() => {
  "use strict";
  const ROOT_ID = "steam-profile-hud-local-root";
  const ID_RE = /(?:^|\D)(7656119\d{10})(?:\D|$)/;
  let lastUrl = location.href;
  let requestToken = 0;

  function validSteamId(value) {
    const match = String(value || "").match(ID_RE);
    return match ? match[1] : null;
  }
  function getSteamId() {
    const pathMatch = location.pathname.match(/^\/profiles\/(7656119\d{10})(?:\/|$)/);
    if (pathMatch) return pathMatch[1];
    for (const script of document.querySelectorAll("script")) {
      const source = script.textContent || "";
      if (!source.includes("g_rgProfileData")) continue;
      const match = source.match(/g_rgProfileData\s*=\s*\{[\s\S]*?"steamid"\s*:\s*"(7656119\d{10})"/);
      if (match) return match[1];
    }
    for (const script of document.querySelectorAll("script")) {
      const match = (script.textContent || "").match(/"steamid"\s*:\s*"(7656119\d{10})"/i);
      if (match) return match[1];
    }
    const mini = document.querySelector(".profile_header[data-miniprofile]");
    if (mini) {
      const accountId = mini.getAttribute("data-miniprofile");
      if (/^\d{1,10}$/.test(accountId || "")) return (76561197960265728n + BigInt(accountId)).toString();
    }
    return null;
  }
  function copyText(value, button) {
    const original = button.textContent;
    navigator.clipboard.writeText(value).then(() => button.textContent="Skopiowano").catch(() => {
      const area=document.createElement("textarea"); area.value=value; area.style.position="fixed"; area.style.opacity="0";
      document.body.appendChild(area); area.select(); const ok=document.execCommand("copy"); area.remove(); button.textContent=ok?"Skopiowano":"Błąd";
    });
    setTimeout(() => button.textContent=original,1300);
  }
  function addHud(steamId) {
    const host=document.querySelector(".profile_rightcol")||document.querySelector(".profile_header");
    if (!host) return;
    const root=document.createElement("div"); root.id=ROOT_ID;
    const shadow=root.attachShadow({mode:"open"});
    shadow.innerHTML=`
      <style>
      :host{all:initial;display:block;margin:0 0 9px;font-family:Arial,sans-serif}
      .panel{box-sizing:border-box;padding:11px 12px;color:#c7d5e0;background:rgba(13,25,36,.96);border:1px solid rgba(102,192,244,.28);border-radius:5px;box-shadow:0 2px 9px rgba(0,0,0,.25)}
      .top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.brand{color:#66c0f4;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.local{color:#8f98a0;font-size:9px}
      .item{display:grid;grid-template-columns:78px minmax(0,1fr) auto;align-items:center;gap:7px;padding:6px 0;border-top:1px solid rgba(255,255,255,.07)}.label{color:#8f98a0;font-size:10px}.value{min-width:0;color:#e5e9ed;font-size:11px;font-family:Consolas,monospace;overflow-wrap:anywhere;user-select:text}
      button{border:1px solid rgba(102,192,244,.32);border-radius:3px;padding:5px 7px;background:rgba(102,192,244,.1);color:#c7d5e0;font-size:10px;cursor:pointer;white-space:nowrap}button:hover{background:rgba(102,192,244,.2);color:#fff}
      .section{margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12)}.section-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px}.section-title strong{color:#66c0f4;font-size:11px;letter-spacing:.06em}.status{font-size:9px;color:#8f98a0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.stat{padding:7px;background:rgba(255,255,255,.045);border-radius:3px;min-width:0}.stat-label{display:block;color:#8f98a0;font-size:9px;margin-bottom:4px}.stat-value{display:block;color:#e5e9ed;font-size:17px;font-weight:700;overflow-wrap:anywhere}.level-badge{display:inline-flex;align-items:center;justify-content:center;min-width:25px;padding:3px 9px;border-radius:4px;font-size:16px;font-weight:800;line-height:1.2;letter-spacing:.02em;border:1px solid currentColor}.level-green{color:#22c55e;background:rgba(34,197,94,.13)}.level-orange{color:#f59e0b;background:rgba(245,158,11,.13)}.level-red{color:#ef4444;background:rgba(239,68,68,.13)}.sub{color:#8f98a0;font-size:9px;margin-top:7px;line-height:1.4}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:7px}.error{color:#e6a23c;font-size:10px;line-height:1.4}.faceit-link{color:#66c0f4;text-decoration:none;font-size:10px}.faceit-link:hover{text-decoration:underline}
      </style>
      <section class="panel" aria-label="Steam Profile HUD Local">
        <div class="top"><span class="brand">Steam Profile HUD</span><span class="local">LOCAL EDITION</span></div>
        <div class="item"><span class="label">SteamID64</span><span class="value" id="steamid"></span><button id="copy-id" type="button">Kopiuj</button></div>
        <div class="section">
          <div class="section-title"><strong>FACEIT STATS · CS2</strong><span class="status" id="status">Ładowanie…</span></div>
          <div id="stats" class="grid">
            <div class="stat"><span class="stat-label">FACEIT Level</span><span class="stat-value">—</span></div>
            <div class="stat"><span class="stat-label">ELO</span><span class="stat-value">—</span></div>
            <div class="stat"><span class="stat-label">Mecze łącznie</span><span class="stat-value">—</span></div>
            <div class="stat"><span class="stat-label">Mecze · 14 dni</span><span class="stat-value">—</span></div>
            <div class="stat"><span class="stat-label">K/D</span><span class="stat-value">—</span></div>
            <div class="stat"><span class="stat-label">Win rate</span><span class="stat-value">—</span></div>
          </div>
          <div class="actions"><a class="faceit-link" id="faceit-link" target="_blank" rel="noopener noreferrer" hidden>Otwórz profil FACEIT ↗</a><button id="refresh" type="button">Odśwież</button></div>
          <div class="sub" id="note">Dane profilu Steam odczytywane lokalnie. Statystyki pobierane bezpośrednio z FACEIT Data API.</div>
        </div>
      </section>`;
    shadow.getElementById("steamid").textContent=steamId;
    shadow.getElementById("copy-id").addEventListener("click",e=>copyText(steamId,e.currentTarget));
    shadow.getElementById("refresh").addEventListener("click",()=>loadFaceit(root,steamId,true));
    if(host.classList.contains("profile_rightcol")) host.insertBefore(root,host.firstChild); else host.appendChild(root);
    loadFaceit(root,steamId,false);
  }
  async function loadFaceit(root,steamId,force) {
    const shadow=root.shadowRoot; if(!shadow) return;
    const token=++requestToken;
    const status=shadow.getElementById("status"), note=shadow.getElementById("note"), stats=shadow.getElementById("stats"), link=shadow.getElementById("faceit-link");
    status.textContent="Ładowanie…"; note.textContent="Pobieranie danych z FACEIT Data API…";
    try {
      const result=await chrome.runtime.sendMessage({type:"GET_FACEIT_STATS",steamId,force});
      if(token!==requestToken || !root.isConnected) return;
      if(!result || !result.ok) {
        status.textContent="Brak danych";
        note.textContent=result?.error || "Nie udało się pobrać danych FACEIT.";
        if(result?.needsKey){ const btn=document.createElement("button"); btn.textContent="Ustaw klucz API"; btn.addEventListener("click",()=>chrome.runtime.sendMessage({type:"OPEN_OPTIONS"})); note.textContent="Wymagany jest osobisty klucz FACEIT Data API. "; note.appendChild(btn); }
        else if(result?.notFound) note.textContent="Nie znaleziono konta FACEIT powiązanego z tym SteamID64.";
        return;
      }
      const d=result.data;
      const cells=[
        ["FACEIT Level",d.level ?? "—"], ["ELO",d.elo ?? "—"], ["Mecze łącznie",d.matches ?? "—"], ["Mecze · 14 dni",d.recentMatches ?? "—"], ["K/D",d.kd ?? "—"], ["Win rate",d.winRate ?? "—"]
      ];
      stats.replaceChildren();
      for(const [label,value] of cells){
        const box=document.createElement("div"); box.className="stat";
        const l=document.createElement("span"); l.className="stat-label"; l.textContent=label;
        const v=document.createElement("span"); v.className="stat-value";
        if(label==="FACEIT Level"){
          const level=Number(value);
          const badge=document.createElement("span");
          badge.className="level-badge";
          if(Number.isInteger(level) && level>=1 && level<=5) badge.classList.add("level-green");
          else if(Number.isInteger(level) && level>=6 && level<=8) badge.classList.add("level-orange");
          else if(Number.isInteger(level) && level>=9 && level<=10) badge.classList.add("level-red");
          badge.textContent=String(value);
          v.appendChild(badge);
        } else {
          v.textContent=String(value);
        }
        box.append(l,v); stats.append(box);
      }
      status.textContent=d.nickname || "Znaleziono"; note.textContent="Statystyki FACEIT CS2. Liczba meczów z ostatnich 14 dni liczona na podstawie historii spotkań.";
      if(d.faceitUrl){link.href=d.faceitUrl;link.hidden=false;}
    } catch(e) { if(token!==requestToken)return; status.textContent="Błąd"; note.textContent="Nie można połączyć się z rozszerzeniem. Odśwież stronę Steam."; }
  }
  function attempt(){
    const id=getSteamId(), existing=document.getElementById(ROOT_ID);
    if(existing){const displayed=existing.shadowRoot?.getElementById("steamid")?.textContent;if(id && displayed!==id)existing.remove();else return;}
    if(id)addHud(id);
  }
  attempt();
  const observer=new MutationObserver(()=>{if(location.href!==lastUrl){lastUrl=location.href;const existing=document.getElementById(ROOT_ID);if(existing)existing.remove();}attempt();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
})();