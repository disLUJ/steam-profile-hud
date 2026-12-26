const API="https://open.faceit.com/data/v4";
const cache=new Map();
const CACHE_MS=5*60*1000;
function pick(obj,names){
  if(!obj)return null;
  const entries=Object.entries(obj);
  for(const name of names){const found=entries.find(([k])=>k.toLowerCase()===name.toLowerCase());if(found && found[1]!==undefined && found[1]!==null && found[1]!=="")return found[1];}
  return null;
}
async function api(path,key){
  const response=await fetch(API+path,{headers:{Authorization:`Bearer ${key}`,Accept:"application/json"}});
  if(response.status===404)return null;
  if(response.status===401||response.status===403)throw new Error("FACEIT odrzucił klucz API. Sprawdź jego poprawność i uprawnienia.");
  if(response.status===429)throw new Error("FACEIT API: przekroczono limit zapytań. Spróbuj ponownie później.");
  if(!response.ok)throw new Error(`FACEIT API zwrócił błąd HTTP ${response.status}.`);
  return response.json();
}
async function getStats(steamId,force=false){
  const cached=cache.get(steamId);if(!force&&cached&&Date.now()-cached.time<CACHE_MS)return {...cached.result,cached:true};
  const {faceitApiKey}=await chrome.storage.local.get("faceitApiKey");
  if(!faceitApiKey)return {ok:false,needsKey:true,error:"Dodaj osobisty klucz FACEIT Data API w ustawieniach rozszerzenia."};
  try{
    const player=await api(`/players?game=cs2&game_player_id=${encodeURIComponent(steamId)}`,faceitApiKey);
    if(!player?.player_id)return {ok:false,notFound:true,error:"Nie znaleziono gracza FACEIT powiązanego z tym SteamID64."};
    const game=player.games?.cs2||{};
    const [statsResponse,historyResponse]=await Promise.all([
      api(`/players/${encodeURIComponent(player.player_id)}/stats/cs2`,faceitApiKey),
      api(`/players/${encodeURIComponent(player.player_id)}/history?game=cs2&from=${Math.floor(Date.now()/1000)-14*24*60*60}&to=${Math.floor(Date.now()/1000)}&offset=0&limit=100`,faceitApiKey)
    ]);
    const lifetime=statsResponse?.lifetime||{};
    const matches=pick(lifetime,["Matches","Total Matches","Matches Played","Total matches"]);
    const kd=pick(lifetime,["Average K/D Ratio","K/D Ratio","Average K/D"]);
    const winRate=pick(lifetime,["Win Rate %","Win Rate","Winrate"]);
    const result={ok:true,data:{
      nickname:player.nickname||"FACEIT",
      level:game.skill_level??"—",
      elo:game.faceit_elo??"—",
      matches:matches!==null?matches:"—",
      recentMatches:Array.isArray(historyResponse?.items)?historyResponse.items.length:0,
      kd:kd!==null?(typeof kd==="number"?kd.toFixed(2):kd):"—",
      winRate:winRate!==null?(String(winRate).includes("%")?winRate:`${winRate}%`):"—",
      faceitUrl:player.faceit_url||""
    }};
    cache.set(steamId,{time:Date.now(),result});return result;
  }catch(error){return {ok:false,error:error.message||"Błąd komunikacji z FACEIT API."};}
}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(message?.type==="GET_FACEIT_STATS"){
    getStats(message.steamId,message.force).then(sendResponse);return true;
  }
  if(message?.type==="OPEN_OPTIONS") {chrome.runtime.openOptionsPage();sendResponse({ok:true});}
});