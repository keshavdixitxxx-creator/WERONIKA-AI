import { AI_SERVICES, handoffNotice, copyHandoffPrompt, openHandoff } from "./ai-handoff.js";
// Creative surfaces are deliberately local-first. The existing cloud brain is used
// for prototype code, not advertised as an image, video, audio or 3D model.
export function mountCreativeStudios(panel, onPrompt, onBlueprint) {
  const body = panel.querySelector('.devtools-body');
  const nav = document.createElement('nav');
  nav.className = 'studio-nav';
  nav.setAttribute('aria-label', 'Choose a studio');
  const studios = [ ['model','⬡','3D Model'], ['code','⌘','Code'], ['image','◇','Image'], ['video','▷','Video'], ['song','♫','Song'], ['mix','✦','Create'] ];
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'studio-back'; back.textContent = '← All studios';
  nav.append(back);
  for (const [id, icon, name] of studios) {
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.studio = id;
    button.textContent = `${icon}  ${name}`;
    button.setAttribute('aria-pressed', String(id === 'code'));
    nav.append(button);
  }
  body.before(nav);
  nav.hidden = true;
  const home = document.createElement('section');
  home.className = 'studio-home';
  home.setAttribute('aria-label', 'Choose your studio');
  home.innerHTML = `<div class="studio-home-inner"><div class="studio-home-eyebrow"><span></span> WERONIKA WORKSPACE</div><h1>What will you create today<span>?</span></h1><p>One space for all your ideas. Choose a studio and create with Weronika by your side.</p><div class="studio-home-label">YOUR CREATIVE STUDIOS <span>01 — 06</span></div><div class="studio-cards"></div><div class="studio-home-footer"><span>✦ &nbsp; MADE FOR YOUR IMAGINATION</span><span>YOUR IDEAS, YOUR SPACE</span></div></div>`;
  const cards = home.querySelector('.studio-cards');
  const descriptions = { code: 'Build, edit and bring your ideas to life in code.', image: 'Explore visuals and make an image your own.', video: 'Bring your footage and stories together.', song: 'Explore sound and listen to your tracks.', mix: 'Dream up games, presentations and more.', model: 'Explore 3D models, avatars and photo reliefs.' };
  const tags = { code: 'BUILD & DEVELOP', image: 'IMAGINE & DESIGN', video: 'CREATE & EDIT', song: 'SOUND & MUSIC', mix: 'ALL-IN-ONE', model: '3D & BLUEPRINT' };
  studios.forEach(([id, icon, name], index) => {
    const card = document.createElement('button');
    card.type = 'button'; card.className = `studio-card studio-card-${id}`; card.dataset.studio = id;
    card.innerHTML = `<span class="studio-card-top"><span class="studio-card-icon">${icon}</span><span class="studio-card-number">0${index + 1}</span></span><span class="studio-card-tag">${tags[id]}</span><strong>${name} Studio</strong><span class="studio-card-description">${descriptions[id]}</span><span class="studio-card-link">Open studio <span>↗</span></span>`;
    cards.append(card);
  });
  body.append(home);
  const surface = document.createElement('section');
  surface.className = 'creative-studio';
  surface.hidden = true;
  body.append(surface);
  const style = document.createElement('style');
  style.textContent = `
    .devtools-panel.studio-home-active .devtools-menubar,.devtools-panel.studio-home-active .devtools-command,.devtools-panel.studio-home-active .devtools-layout,.devtools-panel.studio-home-active .workspace-statusbar{display:none}
    .devtools-panel.studio-home-active .devtools-top:after{content:'WERONIKA / WORKSPACE';position:absolute;left:50%;transform:translateX(-50%);font-size:10px;letter-spacing:.15em;color:#86aabc;pointer-events:none}
    .studio-home{flex:1;overflow:auto;background:radial-gradient(ellipse at 50% 0%,#123248 0%,#081724 48%,#06111d 100%);color:#e5f4fa}.studio-home-inner{max-width:1280px;margin:auto;padding:clamp(20px,4vh,40px) clamp(20px,4vw,54px) 24px}.studio-home-eyebrow{color:#7ad8ec;font-size:10px;letter-spacing:.2em;font-weight:700;display:flex;align-items:center;gap:9px}.studio-home-eyebrow span{width:7px;height:7px;background:#72e6dd;border-radius:50%;box-shadow:0 0 12px #72e6dd}.studio-home h1{font-size:clamp(30px,4vw,48px);letter-spacing:-.045em;line-height:1.1;margin:22px 0 12px;font-weight:600}.studio-home h1 span{color:#61d7ee}.studio-home-inner>p{font-size:14px;line-height:1.7;color:#86a5b6;margin:0;max-width:500px}.studio-home-label{display:flex;justify-content:space-between;margin:28px 0 12px;color:#7e9eae;letter-spacing:.15em;font-size:10px;font-weight:700}.studio-home-label span{color:#4b7286}.studio-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.studio-card{position:relative;min-height:190px;text-align:left;display:flex;flex-direction:column;align-items:stretch;padding:20px;border-radius:12px;border:1px solid #254357;background:linear-gradient(145deg,#102a3a,#0c1c2b);color:#e7f7fc;transition:transform .2s,border-color .2s,background .2s;cursor:pointer}.studio-card:hover,.studio-card:focus-visible{transform:translateY(-5px);border-color:#58cbe0;background:linear-gradient(145deg,#163b4c,#102638)}.studio-card-top{display:flex;justify-content:space-between;align-items:start;margin-bottom:15px}.studio-card-icon{width:44px;height:44px;display:grid;place-items:center;border-radius:11px;background:#163b4e;border:1px solid #28546a;color:#7ee5f5;font-size:23px}.studio-card-image .studio-card-icon{color:#d6b4ff;background:#302b49}.studio-card-video .studio-card-icon{color:#ffb6ac;background:#44313b}.studio-card-song .studio-card-icon{color:#b9d9a2;background:#2b3d39}.studio-card-mix .studio-card-icon{color:#f4d28e;background:#423a30}.studio-card-model{border-color:#3d7790;background:linear-gradient(145deg,#143b4d,#0c1c2b)}.studio-card-model .studio-card-icon{color:#92e8fa;background:#19455a}.studio-card-number{font-size:10px;letter-spacing:.08em;color:#5e7f90}.studio-card-tag{font-size:9px;letter-spacing:.13em;font-weight:700;color:#6da0b4;margin-bottom:9px}.studio-card strong{font-size:17px;font-weight:600;letter-spacing:-.02em}.studio-card-description{font-size:12px;line-height:1.45;color:#88a5b4;margin:7px 0 12px}.studio-card-link{font-size:11px;color:#9edbe8;margin-top:auto;display:flex;justify-content:space-between;align-items:center}.studio-card-link span{font-size:16px}.studio-home-footer{display:flex;justify-content:space-between;gap:10px;border-top:1px solid #193a4b;margin-top:18px;padding-top:18px;color:#587b8c;font-size:9px;letter-spacing:.12em}.studio-back{margin-right:8px!important;border-right:1px solid #2b5064!important;border-radius:0!important;color:#b3d7e4!important}
    @media(max-width:1000px){.studio-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:600px){.studio-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.studio-card{min-height:210px;padding:16px}.studio-card-top{margin-bottom:20px}.studio-home-label{margin-top:35px}.studio-home-footer span:last-child{display:none}}@media(max-width:380px){.studio-cards{grid-template-columns:1fr}}
    .studio-nav{display:flex;gap:5px;align-items:center;padding:7px 16px;background:#081828;border-bottom:1px solid #16374d;overflow-x:auto;flex:none}
    .studio-nav:before{content:'STUDIOS';font-size:9px;letter-spacing:.16em;color:#63859b;margin-right:14px;font-weight:700}
    .studio-nav button{border:1px solid transparent;background:transparent;color:#80a4ba;border-radius:6px;padding:7px 14px;white-space:nowrap;font-size:12px}
    .studio-nav button:hover{background:#102b3e;color:#fff}.studio-nav button[aria-pressed=true]{background:#12384e;border-color:#245c78;color:#8ae5ff}
    .creative-studio{flex:1;min-width:0;min-height:0;display:flex;background:#081421;color:#d9eaf2;overflow:hidden}.creative-studio[hidden]{display:none}
    .creative-library{width:210px;flex:none;padding:24px 16px;border-right:1px solid #193347;background:#091a28;overflow:auto}
    .creative-kicker{font-size:10px;letter-spacing:.15em;color:#7195a9;font-weight:700;text-transform:uppercase}.creative-library h3{font-size:14px;margin:20px 0 5px}.creative-library p,.creative-note{color:#7894a5;line-height:1.6;font-size:12px}
    .creative-upload,.creative-button{display:inline-flex;align-items:center;justify-content:center;border:1px solid #28637c;background:#123a50;color:#d9f7ff;border-radius:7px;padding:9px 12px;cursor:pointer;font:inherit}.creative-upload{margin:14px 0;width:100%}.creative-upload:hover,.creative-button:hover{background:#19516a}.creative-button:disabled{opacity:.5;cursor:wait}
    .creative-files{display:flex;flex-direction:column;gap:6px}.creative-files button{border:1px solid #1d3c50;border-radius:6px;background:#0c2232;color:#a8c8d7;text-align:left;padding:9px;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
    .creative-main{flex:1;min-width:0;overflow:auto;padding:32px clamp(20px,4vw,60px)}.creative-main h1{font-size:27px;letter-spacing:-.04em;margin:8px 0}.creative-main>p{color:#8ba9b9;margin:0 0 26px;line-height:1.6}.creative-heading{display:flex;align-items:start;justify-content:space-between;gap:12px}.creative-pill{border:1px solid #24536a;color:#8bd6e7;border-radius:30px;padding:5px 10px;font-size:10px;white-space:nowrap}
    .creative-canvas{min-height:280px;border:1px solid #1d3b4d;border-radius:12px;background:radial-gradient(ellipse at 50% 45%,#163348,#0a1c2a 65%);display:flex;align-items:center;justify-content:center;overflow:hidden;padding:20px}.creative-empty{text-align:center;color:#789aaa;max-width:310px;line-height:1.6}.creative-empty strong{display:block;color:#d8edf5;font-size:15px;margin:10px}.creative-symbol{font-size:36px;color:#59c5dc}.creative-canvas img,.creative-canvas video{display:block;max-width:100%;max-height:420px;object-fit:contain}.creative-canvas audio{width:min(100%,500px)}
    .creative-tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.creative-tools label{color:#9db9c6}.creative-tools select{background:#102a39;color:#d9eaf2;border:1px solid #24516a;padding:8px;border-radius:6px}.creative-tools textarea{width:100%;min-height:130px;resize:vertical;background:#0d2230;border:1px solid #25485b;color:#d9eaf2;padding:12px;border-radius:8px}
    .creative-agent{width:290px;flex:none;border-left:1px solid #19374a;background:#0a1b29;padding:24px 18px;display:flex;flex-direction:column;overflow:auto}.creative-agent h3{margin:0 0 6px;font-size:14px}.creative-agent textarea{min-height:110px;resize:vertical;background:#0d2737;border:1px solid #285269;border-radius:8px;color:#e1f3fa;padding:12px;margin-top:12px}.creative-agent .creative-button{margin-top:10px}.creative-answer{white-space:pre-wrap;color:#a8cbd9;line-height:1.6;margin-top:14px}
    @media(max-width:900px){.creative-library{width:160px}.creative-agent{width:240px}.creative-main{padding:22px}}@media(max-width:650px){.creative-studio{overflow:auto;flex-wrap:wrap}.creative-library{width:100%;border-right:0;border-bottom:1px solid #193347;padding:12px}.creative-library h3,.creative-library p{display:none}.creative-upload{width:auto;margin:8px 0}.creative-files{flex-direction:row;overflow:auto}.creative-main{flex:1 0 100%}.creative-agent{width:100%;border-left:0;border-top:1px solid #193347}.studio-nav:before{display:none}}
  `;
  document.head.append(style);
  const config = {
    image: ['Image studio','Create your visual world','Upload an image to preview it, try a filter and download the result.','image/*','◇'],
    video: ['Video studio','Bring your story to life','Bring in a video to preview your footage. Editing and AI video generation need a connected service.','video/*','▷'],
    song: ['Song studio','Find your sound','Bring in an audio track to listen. Music generation and multitrack editing need a connected service.','audio/*','♫'],
    mix: ['Create studio','Imagine something bigger','Plan a game, presentation, spreadsheet or document with your AI companion.','image/*,video/*,audio/*','✦'],
  };
  const assets = {image:[],video:[],song:[],mix:[]};
  let current = 'code';
  let selected = null;
  function show(id) {
    if (id === 'model') {
      showHome();
      if (typeof onBlueprint === 'function') onBlueprint();
      return;
    }
    current = id;
    home.hidden = true;
    nav.hidden = false;
    panel.classList.remove('studio-home-active');
    nav.querySelectorAll('button[data-studio]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.studio === id)));
    body.querySelector('.workspace-activity').hidden = id !== 'code';
    body.querySelector('.workspace-main').hidden = id !== 'code';
    surface.hidden = id === 'code';
    if (id === 'code') return;
    const [name,title,description,accept,symbol] = config[id];
    selected = null;
    surface.innerHTML = `<aside class="creative-library"><div class="creative-kicker">Your library</div><h3>Media & assets</h3><p>Files stay in this browser session. Upload your own to get started.</p><label class="creative-upload">＋ Upload files<input class="creative-input" type="file" multiple hidden></label><div class="creative-files"></div><p>Uploaded assets are temporary and are not sent to the brain.</p></aside><main class="creative-main"><div class="creative-heading"><div><div class="creative-kicker">WERONIKA / ${name.toUpperCase()}</div><h1>${title}</h1></div><span class="creative-pill">LOCAL STUDIO</span></div><p>${description}</p><div class="creative-canvas"><div class="creative-empty"><div class="creative-symbol">${symbol}</div><strong>${id === 'mix' ? 'Start with an idea' : 'Your canvas is waiting'}</strong>${id === 'mix' ? 'Use the notes below to sketch your next project, or upload an asset to preview.' : 'Upload a file from your library to see it here.'}</div></div><div class="creative-tools"></div></main><aside class="creative-agent"><div class="creative-kicker">Your creative companion</div><h3>✦ Weronika</h3><p class="creative-note">Ask for a code prototype of your idea. The existing cloud brain will return code drafts in Code studio; it cannot generate media here.</p><textarea aria-label="Describe a prototype" placeholder="Describe a prototype you want to build…"></textarea><button type="button" class="creative-button creative-ask">Ask for prototype ↗</button><div class="creative-answer" role="status" aria-live="polite"></div></aside>`;
    const input = surface.querySelector('.creative-input'); input.accept = accept;
    const canvas = surface.querySelector('.creative-canvas');
    const tools = surface.querySelector('.creative-tools');
    const files = surface.querySelector('.creative-files');
    function renderFiles() {
      files.replaceChildren();
      assets[id].forEach(asset => { const b = document.createElement('button'); b.type='button'; b.textContent=asset.file.name; b.title=asset.file.name; b.onclick=()=>display(asset); files.append(b); });
    }
    function display(asset) {
      selected = asset; canvas.replaceChildren(); tools.replaceChildren();
      const type = asset.file.type.split('/')[0];
      if (!['image','video','audio'].includes(type)) { canvas.textContent = 'This file cannot be previewed here.'; return; }
      const media = document.createElement(type === 'image' ? 'img' : type);
      media.src = asset.url; if(type === 'image') media.alt = asset.file.name; else media.controls = true;
      canvas.append(media);
      if (type === 'image') {
        const label = document.createElement('label'); label.textContent = 'Filter ';
        const select = document.createElement('select'); select.setAttribute('aria-label','Image filter');
        for (const [value, text] of [['none','Original'],['grayscale(1)','Black & white'],['sepia(0.8)','Warm'],['contrast(1.3)','High contrast'],['brightness(1.25)','Bright']]) { const option=document.createElement('option'); option.value=value; option.textContent=text; select.append(option); }
        select.onchange=()=>{media.style.filter=select.value}; label.append(select); tools.append(label);
        const download=document.createElement('button'); download.type='button'; download.className='creative-button'; download.textContent='Download image';
        download.onclick=()=>{ const c=document.createElement('canvas'); c.width=media.naturalWidth; c.height=media.naturalHeight; const ctx=c.getContext('2d'); ctx.filter=select.value; ctx.drawImage(media,0,0); c.toBlob(blob=>{if(!blob)return; const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='weronika-image.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png'); }; tools.append(download);
      }
    }
    input.onchange=()=>{ for(const file of input.files) assets[id].push({file,url:URL.createObjectURL(file)}); renderFiles(); if(assets[id].length) display(assets[id][assets[id].length-1]); input.value=''; };
    renderFiles();
    if(id === 'mix') { const notes=document.createElement('textarea'); notes.setAttribute('aria-label','Project notes'); notes.placeholder='Sketch your game, slides, spreadsheet or document idea here…'; try { notes.value=localStorage.getItem('weronika.creative.notes') || ''; } catch {} notes.oninput=()=>{try{localStorage.setItem('weronika.creative.notes',notes.value)}catch{}}; tools.append(notes); }
    const ask=surface.querySelector('.creative-ask'), prompt=surface.querySelector('.creative-agent textarea'), answer=surface.querySelector('.creative-answer');
    if (AI_SERVICES[id] && id !== 'chat') {
      const service = AI_SERVICES[id];
      const note = surface.querySelector('.creative-note');
      note.textContent = `Make media with ${service.name}, then upload your downloaded result to this studio. Nothing is sent automatically; sign-in, limits or charges may apply. Or use the button below for a code prototype.`;
      prompt.setAttribute('aria-label', 'Describe your idea');
      prompt.placeholder = 'Describe the media or prototype you want…';
      const handoff = document.createElement('div');
      handoff.className = 'creative-handoff';
      const status = document.createElement('div');
      status.className = 'creative-answer';
      status.setAttribute('role', 'status');
      const copy = document.createElement('button');
      copy.type = 'button'; copy.className = 'creative-button'; copy.textContent = 'Copy request';
      copy.onclick = async () => {
        const text = prompt.value.trim();
        if (!text) { status.textContent = 'Write your request first.'; return; }
        try { await copyHandoffPrompt(text); status.textContent = 'Copied. Paste it in the service; download the result and upload it here.'; }
        catch (error) { status.textContent = error.message || 'Could not copy. Select your request and copy it manually.'; }
      };
      const open = document.createElement('button');
      open.type = 'button'; open.className = 'creative-button'; open.textContent = `Open ${service.name} ↗`;
      open.onclick = () => { openHandoff(id); status.textContent = handoffNotice(id); };
      handoff.append(copy, open, status);
      ask.before(handoff);
    }
    ask.onclick=async()=>{ const text=prompt.value.trim(); if(!text)return; if(typeof onPrompt !== 'function'){answer.textContent='Cloud brain is not available in this session.';return;} ask.disabled=true; answer.textContent='Sending to the cloud brain…'; try { const reply=await onPrompt(`Create a code prototype for this ${name} idea: ${text}`, [], {}); answer.textContent=String(reply || 'No response received.'); } catch { answer.textContent='Could not reach the cloud brain. Please try again.'; } finally {ask.disabled=false;} };
  }
  function showHome() {
    current = null;
    nav.hidden = true;
    surface.hidden = true;
    body.querySelector('.workspace-activity').hidden = true;
    body.querySelector('.workspace-main').hidden = true;
    home.hidden = false;
    panel.classList.add('studio-home-active');
  }
  home.addEventListener('click', e => { const button = e.target.closest('button[data-studio]'); if (button) show(button.dataset.studio); });
  back.addEventListener('click', showHome);
  nav.addEventListener('click', e => {const button=e.target.closest('button[data-studio]'); if(button) show(button.dataset.studio);});
  showHome();
  return { showHome, showCode: () => show('code') };
}
