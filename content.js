(() => {
  if (globalThis.__enzaiTranslatorLoaded) return;
  globalThis.__enzaiTranslatorLoaded = true;
  const terms = globalThis.ENZAI_TERMS || Object.create(null);
  const options = {sourceLanguage:"en", targetLanguage:"zh"};
  const key = "enabled:" + location.origin;
  const github = location.hostname === "github.com";
  const SKIP = 'script,style,noscript,pre,code,kbd,samp,var,textarea,input,select,option,svg,math,canvas,iframe,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="code"],[translate="no"],.notranslate,[hidden],[aria-hidden="true"],.blob-code,.blob-code-inner,.react-code-text,.react-code-line,.react-code-lines,.highlight,.monaco-editor,.CodeMirror,.cm-editor,.file-info,.js-file-line,.react-blob-header-edit-and-raw-actions,[data-testid="file-name"],[data-testid="file-name-link"],[data-testid="blob-path"],.js-navigation-open,.js-path-segment,.file-name,.author,[itemprop="name"],[itemprop="additionalName"]';
  let enabled = true, model = null, creating = false, timer = 0, running = false, again = false, generation = 0, status = "准备翻译", needsModel = false;
  let observer;
  const changed = new Map(), waiting = new WeakMap(), cache = new Map();
  let failed = new WeakMap();
  const host = document.createElement("div");
  host.setAttribute("translate","no");
  host.id = "enzai-translate-control";
  host.style.cssText = "all:initial;position:fixed!important;right:18px!important;bottom:18px!important;z-index:2147483646!important;";
  const shadow = host.attachShadow({mode:"open"});
  const style = document.createElement("style");
  style.textContent = `:host{font-family:-apple-system,BlinkMacSystemFont,"Microsoft YaHei",sans-serif}section{background:#182f35;color:#fff;border:1px solid #64c8b7;border-radius:15px;box-shadow:0 5px 25px #0004;width:224px;padding:12px;font-size:12px;line-height:1.5;box-sizing:border-box}header{display:flex;align-items:center;justify-content:space-between;color:#b3e5d9;font-weight:700;font-size:13px}p{margin:7px 0 9px;overflow-wrap:anywhere}button{border:0;border-radius:7px;padding:7px 9px;font-size:12px;cursor:pointer;font-family:inherit;font-weight:600;background:#c4f5e6;color:#143e35}button.secondary{background:#39535b;color:white}button:disabled{opacity:.5;cursor:default}.row{display:flex;gap:6px}#collapse{background:transparent;color:#b3e5d9;padding:0;min-width:20px}section.mini{width:auto;padding:8px 10px}section.mini p,section.mini .row{display:none}`;
  const panel = document.createElement("section");
  const header=document.createElement("header");
  const heading=document.createElement("span");heading.textContent="恩仔 · 翻译";
  const collapse=document.createElement("button");collapse.id="collapse";collapse.title="收起或展开";collapse.textContent="−";
  header.append(heading,collapse);
  const statusEl=document.createElement("p");statusEl.id="status";statusEl.setAttribute("role","status");statusEl.setAttribute("aria-live","polite");
  const row=document.createElement("div");row.className="row";
  const primary=document.createElement("button");primary.id="primary";primary.textContent="翻译为中文";
  const restore=document.createElement("button");restore.id="restore";restore.className="secondary";restore.textContent="恢复英文";
  row.append(primary,restore);panel.append(header,statusEl,row);shadow.append(style,panel);
  function render() {
    statusEl.textContent = status;
    primary.textContent = !enabled ? "开启中文" : creating ? "准备中…" : needsModel ? "启用全文翻译" : model ? "重新扫描" : "翻译为中文";
    primary.disabled = creating;
    restore.disabled = !enabled;
  }
  const setStatus = value => {status=value; render();};
  function mount(){ if(!host.isConnected && document.body) document.body.append(host); }
  function isEligible(node, raw) {
    const el = node.parentElement;
    if (!el || !raw || !/[A-Za-z]/.test(raw) || el.closest(SKIP)) return false;
    const t=raw.trim();
    if(!t || t.length>30000 || /^@?[\w.-]+\/[\w./-]+$/.test(t) || /^https?:\/\/\S+$/i.test(t) || /^[a-f0-9]{7,64}$/i.test(t) || /^[@#][\w.-]+$/.test(t) || /^\S+\.(?:md|js|ts|tsx|py|json|yaml|yml|zip|html|css|txt|png|svg|jpg|exe|dmg|gd|go|rs|cpp|java|sh|toml|lock|xml|pdf)$/i.test(t) || /^[\w.-]+@[\w.-]+\.[a-z]{2,}$/i.test(t)) return false;
    if (/\p{Script=Han}/u.test(t) && (t.match(/[A-Za-z]/g)||[]).length < (t.match(/\p{Script=Han}/gu)||[]).length * 2) return false;
    if (github) {
      if (el.closest('[data-testid="repository-name"],[data-testid="branch-name"],[data-testid="commit-hash"],.commit-ref,.user-mention,.team-mention,.gh-header-meta .author,[data-testid="directory-row"]')) return false;
      const a=el.closest("a[href]");
      if(a) {
        try {
          const u=new URL(a.getAttribute("href"),location.href);
          const segments=u.pathname.split("/").filter(Boolean);
          const tail=decodeURIComponent(segments.at(-1)||"");
          if (u.hostname==="github.com" && (t===tail || t===segments.slice(-2).join("/")) && !terms[t.toLowerCase()]) return false;
          if (u.hostname==="github.com" && /\/(?:blob|tree)\//.test(u.pathname) && !terms[t.toLowerCase()]) return false;
        } catch {}
      }
    }
    if(!terms[t.toLowerCase()] && /^(?:[a-z]+[A-Z][\w]*|[\w]+_[\w]+|[A-Z]{2,}|[\w]+\(\))$/.test(t)) return false;
    return true;
  }
  function core(raw){return raw.trim();}
  function pad(raw,translated){return (raw.match(/^\s*/)||[""])[0]+translated+(raw.match(/\s*$/)||[""])[0];}
  function apply(node,raw,tr,gen){
    if(!enabled || generation!==gen || !node.isConnected || node.nodeValue!==raw || !isEligible(node,raw) || !tr || tr===raw) return;
    changed.set(node,{original:raw,translated:tr});
    node.nodeValue=tr;
  }
  function prune(){
    for(const [node,v] of changed) if(!node.isConnected || node.nodeValue!==v.translated) changed.delete(node);
  }
  function restoreText(){
    for(const [node,v] of changed) if(node.isConnected && node.nodeValue===v.translated) node.nodeValue=v.original;
    changed.clear();
  }
  function schedule(delay=180) {
    if(!enabled) return;
    clearTimeout(timer);
    timer=setTimeout(scan,delay);
  }
  function split(s,max=850){
    if(s.length<=max)return [s];
    const out=[];let rest=s;
    while(rest.length>max){
      let cut=rest.lastIndexOf(" ",max);
      if(cut<max/2)cut=max;
      if(/[\uD800-\uDBFF]/.test(rest[cut-1]))cut--;
      out.push(rest.slice(0,cut));rest=rest.slice(cut);
    }
    if(rest)out.push(rest);return out;
  }
  async function translate(s, instance) {
    let result="";
    for(const part of split(s)){
      result+=await instance.translate(part);
    }
    return result.trim();
  }
  async function scan(){
    if(!enabled || !document.body)return;
    if(running){again=true;return;}
    running=true; const gen=generation;
    let fail=0;
    try{
      mount();prune();
      const nodes=[]; const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      let n;
      while(n=walker.nextNode()){
        const raw=n.nodeValue, prior=changed.get(n);
        if(prior && raw===prior.translated)continue;
        if(!isEligible(n,raw))continue;
        const s=core(raw), dict=terms[s.toLowerCase()];
        if(dict && github){ apply(n,raw,pad(raw,dict),gen);continue; }
        const cached=cache.get(s);
        if(cached){apply(n,raw,pad(raw,cached),gen);continue;}
        if(model && waiting.get(n)!==raw && failed.get(n)!==raw) nodes.push({n,raw,s});
      }
      if(model && nodes.length){
        setStatus("正在翻译 "+nodes.length+" 处英文…");
        for(const {n,raw,s} of nodes){
          if(!enabled || gen!==generation)break;
          if(!n.isConnected || n.nodeValue!==raw)continue;
          const existing=cache.get(s);
          if(existing){apply(n,raw,pad(raw,existing),gen);continue;}
          waiting.set(n,raw);
          try{
            const translated=await translate(s,model);
            if(translated){if(cache.size>=3000)cache.delete(cache.keys().next().value);cache.set(s,translated);}
            apply(n,raw,pad(raw,translated),gen);
          }catch(error){
            failed.set(n,raw); fail++;
            if(fail>=5){setStatus("部分内容翻译失败；可点击重新扫描重试");break;}
          }finally{waiting.delete(n);}
        }
      }
      if(enabled && gen===generation && model) setStatus(fail ? "部分英文未翻译，点击重新扫描重试" : "中文模式 · 自动翻译新内容");
    }finally{running=false;if(again){again=false;schedule(80);}}
  }
  async function initModel(fromClick=false){
    if(!enabled || model || creating)return;
    if(!("Translator" in globalThis)){
      needsModel=false;setStatus("当前浏览器不支持本地全文翻译。GitHub 常用菜单可汉化。");return;
    }
    creating=true;needsModel=false;const gen=generation;
    setStatus("正在检查本地翻译引擎…");
    try{
      if(!fromClick){
        const available=await Translator.availability(options);
        if(!enabled || gen!==generation)return;
        if(available==="unavailable"){
          setStatus("本机暂不可用全文翻译；请更新 Chrome，或使用浏览器自带翻译。");return;
        }
        if(available!=="available"){
          needsModel=true;setStatus("首次使用：点击下方按钮下载本地中英语言包");return;
        }
      }
      // Called directly from the on-page button to preserve the required user gesture.
      const local=await Translator.create({...options,monitor(m){
        m.addEventListener("downloadprogress",e=>{
          if(enabled && gen===generation)setStatus("下载语言包 "+Math.round(e.loaded*100)+"%");
        });
      }});
      if(!enabled || gen!==generation){local.destroy?.();return;}
      model=local;setStatus("语言包就绪，正在翻译…");schedule(0);
    }catch(e){
      if(!enabled || gen!==generation)return;
      needsModel=true;
      setStatus(e.name==="NotAllowedError"?"请点击启用全文翻译":"本地翻译暂不可用，点击重试；常用菜单可离线汉化。");
    }finally{
      creating=false;
      render();
      if(enabled && gen!==generation && !model) initModel(false);
    }
  }
  function disable(){
    enabled=false;generation++; clearTimeout(timer);restoreText();setStatus("已恢复英文 · 本站暂停");
    chrome.storage.local.set({[key]:false}).catch(()=>{});
  }
  function enable(fromClick=false){
    if(!enabled){enabled=true;generation++;chrome.storage.local.set({[key]:true}).catch(()=>{});}
    // Clear failed-node records by replacing the map on explicit retry below.
    setStatus(model?"正在重新扫描…":"正在准备中文…");
    schedule(0);
    if(!model)initModel(fromClick);
  }
  primary.addEventListener("click",()=>{failed=new WeakMap();enable(true);});
  restore.addEventListener("click",disable);
  shadow.querySelector("#collapse").addEventListener("click",()=>{
    panel.classList.toggle("mini");shadow.querySelector("#collapse").textContent=panel.classList.contains("mini")?"+":"−";
  });
  chrome.runtime.onMessage.addListener((msg,_sender,sendResponse)=>{
    if(msg?.type==="enzai-status"){sendResponse({enabled,status});return;}
    if(msg?.type==="enzai-enable"){enable(false);sendResponse({enabled,status});return;}
    if(msg?.type==="enzai-disable"){disable();sendResponse({enabled,status});}
  });
  chrome.storage.local.get(key).then(data=>{
    enabled=data[key]!==false;
    mount();
    observer=new MutationObserver(records=>{
      if(!enabled)return;
      // Ignore our own replacements to avoid a self-triggering translation loop.
      let work=false;
      for(const r of records){
        if(r.type==="characterData" && changed.get(r.target)?.translated===r.target.nodeValue)continue;
        if(r.type==="childList" && [...r.addedNodes,...r.removedNodes].every(x=>x===host))continue;
        work=true;break;
      }
      if(work)schedule();
    });
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true});
    if(enabled){schedule(0);initModel(false);}else setStatus("本站已暂停 · 点击开启中文");
  }).catch(()=>{mount();setStatus("无法读取设置，请刷新网页");});
})();
