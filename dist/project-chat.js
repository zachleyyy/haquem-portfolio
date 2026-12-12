(() => {
  const root = 'https://github.com/zachleyyy/';
  const projects = [
    {name:'Measurement quality pipeline', slug:'measurement-quality-pipeline', tags:/measurement|quality|sqlite|outlier|reading|quarantine.{0,10}row/i,
      stack:'Python and SQLite', summary:'It turns a CSV of machine readings into a SQLite dataset and records a decision for each source row.',
      result:'Of five synthetic readings, three survive. One normalized duplicate is removed and one missing reading is quarantined. The reading of 99 stays in the dataset with an out-of-range flag. The project documents 18 automated tests.',demo:true},
    {name:'Workbook category reconciliation', slug:'workbook-category-reconciler', tags:/workbook|excel|reconcil|spreadsheet|categor/i,
      stack:'Python, openpyxl and the XLSX file format', summary:'It reconciles proposed category changes against an Excel workbook and holds conflicting matches for human review.',
      result:'The example updates one approved cell, B2. A conflicting match stays pending. Eight unrelated workbook members are byte-identical after the update. The project documents 14 tests.',demo:true},
    {name:'Structured intake and exception review', slug:'structured-intake-review', tags:/intake|message|decimal|schema|exception review/i,
      stack:'Python, schema validation and Decimal',summary:'It validates incoming message envelopes, preserves decimal amounts and sends conflicting versions to an exception report.',
      result:'The eight-message fixture produces one accepted record and six exceptions. Identical repeated messages collapse. The project documents 17 tests.',demo:true},
    {name:'Workforce reporting models', slug:'powerbi-workforce-demos', tags:/workforce|dax|power\s*bi|attrition|staffing|power query/i,
      stack:'Power BI, DAX and Power Query',summary:'Three synthetic workforce models cover staffing, employee movement and attrition.',
      result:'The model definitions have been checked statically. Desktop rendering and refresh remain unverified. The repository contains the model definitions.'},
    {name:'Workforce analytics and reconciliation', slug:'workforce-analytics', tags:/reconciled headcount|roster|reconciliation demo|five reports|refresh|workforce analytics/i,
      stack:'Power BI, Power Query, DAX and Python',summary:'Five reports use a shared model for workforce metrics. The case study explains how source disagreements were reviewed.',
      result:'The project notes record a Power BI Desktop refresh improvement from about 26 to 4 minutes. Try the synthetic roster example to see how disagreement review works.',caseStudy:true},
    {name:'Jom-Cha inventory manager', slug:'jom-cha-inventory-manager', tags:/jom|stock|inventory|supabase|postgres|typescript|recipe|beverage/i,
      stack:'TypeScript, Supabase and PostgreSQL',summary:'This application tracks beverage-shop stock and recipe-based ingredient movements in a shared inventory ledger.',
      result:'The repository contains the implementation. Local startup was verified. The portfolio links to the source code.'}
  ];
  let current=projects.find(p=>location.pathname.includes(p.slug));
  function sources(p) {
    if(p.caseStudy) return [['Case study',p.slug+'.html'],['Interactive demo',p.slug+'.html#demo']];
    const links=[[p.name+' on GitHub',root+p.slug]];
    if(p.demo) links.unshift(['Case study',p.slug+'.html'],['Sample report','assets/'+p.slug+'-example.html']);
    return links;
  }
  function answer(q) {
    const s=q.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    if(/resume|\bcv\b/.test(s))return ['The public résumé covers Haquem’s roles, education and four selected technical projects.',[['Download résumé (PDF)','assets/Haquem-Amaney-Resume.pdf']]];
    if(/contact|linkedin|reach|hire/.test(s))return ['You can reach Haquem through LinkedIn.',[['LinkedIn profile','https://www.linkedin.com/in/haquemamaney/']]];
    if(/\bmbot\b|technologist|credential/.test(s))return ['Haquem is registered as a Graduate Technologist with the Malaysia Board of Technologists (MBOT), issued in December 2025.',[['Verify in the MBOT register','https://www.mbot.org.my/search/mbot-register-directory?apptype=&fn=Haquem&idn=&regno=&fot=&hash=0a48879228bac2d23044fc7bc39bb91e0c3be2af3da84d4171ceed108b7c2b67']]];
    if(/education|studied|uitm|university|diploma|degree/.test(s))return ['Haquem completed a Bachelor of Information Systems (Hons.) Intelligent Systems Engineering at UiTM Shah Alam (Mar 2022 to Aug 2024) and a Diploma in Computer Science at UiTM Merbok (Jun 2019 to Feb 2022).',[['Education','index.html#education']]];
    const named=projects.filter(p=>p.tags.test(s));
    const tools=/tech|stack|built with|language|tools|framework/.test(s);
    if(named.length>1)return [named.map(p=>p.name+' uses '+p.stack+'. '+p.summary).join('\n\n'),named.map(p=>[p.name,p.caseStudy?p.slug+'.html':root+p.slug])];
    const python=/python/.test(s), sql=/\bsql\b|database/.test(s);
    if(!named.length && (python || sql)){
      const matches=python?projects.slice(0,3):[projects[0],projects.find(p=>p.slug==='jom-cha-inventory-manager')];
      return [matches.map(p=>p.name+' — '+p.stack+'.').join('\n'),matches.map(p=>[p.name,root+p.slug])];
    }
    if(!named.length && /experience|career|background|who is|about haquem/.test(s))return ['Haquem studied Intelligent Systems Engineering at UiTM. He worked as a Data Engineer at Examedia Solutions and now builds workforce data pipelines and automates reporting at Coherent in Ipoh.',[['Experience','index.html#experience']]];
    const follow=/results?|tests?|verified|demo|example|sample|proof|output|how does|how it|code|repo|source|what does it|explain it|tell me more|which tools/.test(s);
    const p=named[0] || ((follow || tools) && current);
    if(p){
      current=p;
      return [p.name+'\n'+(tools?'It uses '+p.stack+'. ':p.summary+' ')+p.result,sources(p)];
    }
    if(/projects?|overview|start|showcase|compare|recommend|list|\bhi\b|hello/.test(s) || tools){
      return ['Three projects have runnable Python examples. The workforce case study includes an interactive reconciliation demo, and Jom-Cha is an inventory application. Ask about a project by name to see its tools, results and source.',projects.map(p=>[p.name,p.demo||p.caseStudy?p.slug+'.html':root+p.slug])];
    }
    if(/github|code|repository/.test(s))return ['The public repositories are on Haquem’s GitHub profile.',[['GitHub profile',root]]];
    return ['I don’t have that detail in the public portfolio. Try “Which projects use SQL?”, “What did the workbook example change?” or ask for the résumé.',[]];
  }

  const launcher=document.createElement('button');
  launcher.type='button';launcher.className='chat-launch';launcher.textContent='Ask about my work';
  launcher.setAttribute('aria-label','Ask about my work');
  launcher.setAttribute('aria-controls','project-chat');launcher.setAttribute('aria-expanded','false');
  const panel=document.createElement('section');panel.id='project-chat';panel.hidden=true;panel.setAttribute('aria-label','Project guide');
  panel.innerHTML='<header><div><strong>Project guide</strong><small>Haquem’s portfolio</small></div><button type="button" class="chat-close" aria-label="Close project guide">×</button></header><div class="chat-scroll"><div class="chat-log" role="log" aria-label="Conversation"></div><div class="prompts"></div></div><form><label class="chat-label" for="project-question">Your question</label><input id="project-question" placeholder="Ask about a project…" maxlength="400" autocomplete="off" required><button type="submit" aria-label="Send question">↑</button></form>';
  document.body.append(launcher,panel);
  const log=panel.querySelector('.chat-log'), input=panel.querySelector('input'), scroll=panel.querySelector('.chat-scroll');
  function message(text,links=[],user=false){
    const msg=document.createElement('div');msg.className=user?'from-user':'from-guide';
    const body=document.createElement('p');body.textContent=text;msg.append(body);
    for(const [title,href] of links){
      const a=document.createElement('a');
      a.href=href;
      if (!href.startsWith('index.html#')) {
        a.target='_blank';
        a.rel='noopener';
      }
      a.textContent=title+' ↗';
      msg.append(a);
    }
    log.append(msg);scroll.scrollTop=scroll.scrollHeight;
  }
  message('What would you like to explore? I can explain a project, show its example output or find the code.');
  function ask(text){if(!text.trim())return;panel.querySelector('.prompts').hidden=true;message(text,[],true);message(...answer(text));input.value='';input.focus();}
  for(const question of ['Which projects use SQL?','Explain the workbook project','Where is the résumé?']){
    const b=document.createElement('button');b.textContent=question;b.onclick=()=>ask(question);panel.querySelector('.prompts').append(b);
  }
  function open(value){panel.hidden=!value;launcher.setAttribute('aria-expanded',String(value));(value?input:launcher).focus();}
  launcher.onclick=()=>open(panel.hidden);
  panel.querySelector('.chat-close').onclick=()=>open(false);
  panel.addEventListener('keydown',e=>{if(e.key==='Escape')open(false);});
  panel.querySelector('form').onsubmit=e=>{e.preventDefault();ask(input.value);};
})();