'use strict';
const siteEl=document.getElementById("site"), message=document.getElementById("message"), enable=document.getElementById("enable"), restore=document.getElementById("restore");
let tab,url,pattern,siteId,bundled;
function show(text){message.textContent=text;}
async function send(type){return chrome.tabs.sendMessage(tab.id,{type});}
async function status(){
  try{ const r=await send("enzai-status");show(r.status);restore.disabled=!r.enabled; }
  catch {show(bundled?"刷新 GitHub 网页，或者点击开启。":"尚未授权本站。点击开启后，本网站下次也会自动翻译。");restore.disabled=true;}
  enable.disabled=false;
}
(async()=>{
  try{
    [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    url=new URL(tab.url);
    if(!["http:","https:"].includes(url.protocol))throw new Error();
    siteEl.textContent=url.hostname;
    pattern=url.protocol+"//"+url.hostname+"/*";
    bundled=url.protocol==="https:"&&["github.com","docs.github.com"].includes(url.hostname);
    siteId="site-"+Array.from(new TextEncoder().encode(pattern),x=>x.toString(16).padStart(2,"0")).join("");
    await status();
  }catch{show("Chrome 内部页面或此类网页无法翻译。请打开 GitHub 或普通网页。");}
})();
enable.addEventListener("click",async()=>{
  enable.disabled=true; restore.disabled=true;
  try{
    if(!bundled){
      // Request the exact site directly from user's click.
      const granted=await chrome.permissions.request({origins:[pattern]});
      if(!granted){show("未授权，本网站不会自动翻译。");return;}
      const existing=await chrome.scripting.getRegisteredContentScripts({ids:[siteId]});
      if(!existing.length) await chrome.scripting.registerContentScripts([{id:siteId,matches:[pattern],js:["dictionary.js","content.js"],runAt:"document_idle",persistAcrossSessions:true}]);
    }
    await chrome.storage.local.set({["enabled:"+url.origin]:true});
    try{await send("enzai-enable");}
    catch{
      await chrome.scripting.executeScript({target:{tabId:tab.id},files:["dictionary.js","content.js"]});
      try{await send("enzai-enable");}catch{}
    }
    show("已开启！首次使用语言包时，请点击网页右下角的“启用全文翻译”。");
    restore.disabled=false;
  }catch(e){show("无法开启。请检查网站访问权限，刷新页面后重试。");}
  finally{enable.disabled=false;}
});
restore.addEventListener("click",async()=>{
  try{
    await chrome.storage.local.set({["enabled:"+url.origin]:false});
    await send("enzai-disable");
    show("已恢复英文，本站自动翻译已暂停。");
    restore.disabled=true;
  }catch{show("已保存暂停设置，请刷新网页。");}
});
