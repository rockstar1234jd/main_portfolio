(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const prefs = matchMedia('(prefers-reduced-motion: reduce)');
  const { gsap, ScrollTrigger, LocomotiveScroll } = window.Motion || {};
  let paused = prefs.matches, art, smooth, effects;
  const motionAllowed = () => !paused;
  function setTheme(theme){
    root.dataset.theme = theme;
    $('#theme').setAttribute('aria-pressed',theme==='light');
  }
  try { setTheme(localStorage.getItem('aditya.theme')==='light'?'light':'dark') } catch {}
  $('#theme').onclick=()=>{
    setTheme(root.dataset.theme==='light'?'dark':'light');
    try { localStorage.setItem('aditya.theme',root.dataset.theme) } catch {}
  };
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
  const tick=()=> $('time').textContent=clock.format(new Date())+' IST';
  tick();setInterval(tick,15000);
  if(location.protocol==='https:'){
    fetch('https://api.github.com/users/rockstar1234jd')
      .then(response=>response.ok?response.json():null)
      .then(data=>{
        if(Number.isInteger(data?.public_repos))$('#repo-count').textContent=data.public_repos;
      }).catch(()=>{}); // Keep the profile link if GitHub is unavailable.
  }

  // Dialogs use the browser's focus trap, Escape handling and focus restoration.
  function show(dialog){
    dialog.showModal();
    if(!paused && gsap) gsap.fromTo(dialog,{opacity:0,y:12},{opacity:1,y:0,duration:.24,overwrite:true});
  }
  all('dialog').forEach(dialog=>{
    dialog.querySelector('.close-btn').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const box=dialog.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
    });
  });
  $('#menu').onclick=()=>show($('#navigation'));
  const projects=all('.project');
  function showProject(project){
    $('#detail > div').replaceChildren(project.querySelector('template').content.cloneNode(true));
    show($('#detail'));
  }
  projects.forEach(project=>project.querySelector('button').onclick=()=>showProject(project));
  const palette=$('#palette'),search=$('#palette input'),results=$('#results');
  const entries=[
    ...all('#navigation a').map(a=>[a.textContent,()=>a.click()]),
    ...projects.map(p=>[p.querySelector('.project-name').textContent,()=>showProject(p),p.textContent]),
    ...all('#about .profiles a, #contact .profiles a, .email a').map(a=>[a.textContent.trim(),()=>a.click()]),
    ['Ask Aditya',()=>$('.ask').click()],
    ['Toggle theme',()=>$('#theme').click()]
  ];
  let selected=0;
  function filter(){
    selected=0;results.replaceChildren();
    entries.filter(([name,run,terms])=>(name+' '+(terms||'')).toLowerCase().includes(search.value.toLowerCase().trim()))
    .forEach(([name,run],j)=>{
      const b=document.createElement('button');
      b.textContent=name;b.classList.toggle('selected',!j);
      b.onclick=()=>{palette.close();run()};
      results.append(b);
    });
    if(!results.childElementCount)results.textContent='No matches. Try a project name or section.';
    results.scrollTop=0;
  }
  $('#search').onclick=()=>{show(palette);search.value='';filter();search.focus()};
  search.oninput=filter;
  search.onkeydown=e=>{
    const buttons=results.children;
    if(!buttons.length)return;
    if(e.key==='Enter')buttons[selected].click();
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();buttons[selected].classList.remove('selected');
      selected=(selected+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
      buttons[selected].classList.add('selected');buttons[selected].scrollIntoView({block:'nearest'});
    }
  };
  document.addEventListener('keydown',e=>{
    if($('dialog[open]')||e.target.matches('input,textarea'))return;
    if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key==='k')){e.preventDefault();$('#search').click()}
  });
  $('#copy').onclick=async()=>{
    const btn=$('#copy'),link=$('.email a');
    try{
      await navigator.clipboard.writeText(link.textContent.trim());btn.textContent='Copied!';
    }catch{
      const range=document.createRange();range.selectNodeContents(link);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      btn.textContent='Select and copy';
    }
    setTimeout(()=>btn.textContent='Copy email',2200);
  };

  // Small offline FAQ. No conversation or personal details are sent to an API.
  const answers=[
    [/contact|reach|email|phone|hire|available|location|delhi|based/, 'Aditya is based in Delhi, India and is open to software engineering and data analyst roles. Email adityasah7890@gmail.com or call +91 88006 10184.'],
    [/graduate|graduation|college|degree|education|study|university|dcrust/, 'He is completing a B.Tech in Computer Science & Engineering with a Data Science specialization at Hindu College of Engineering, Sonepat. He expects to graduate in May 2027.'],
    [/role|intern|experience|cris|rail|current|where.*work/, 'Aditya is a software engineering intern at CRIS. Since October 2026, he has worked on railway routing with Dijkstra’s algorithm, dual-node graphs and PostGIS.'],
    [/strongest|n100|nifty|finance|financial/, 'N100 covers 92 companies in the Nifty 100. Aditya built the ETL pipeline, financial ratio engine, screener, peer comparisons, dashboard and FastAPI backend.'],
    [/mutual|power bi/, 'He built a Python and SQL pipeline for mutual fund data, interactive Power BI dashboards and a report for stakeholders.'],
    [/depscan|gsoc|summer of code/, 'DepScan is a Python CLI in development. It grew out of his Google Summer of Code proposal and focuses on import graphs and circular dependencies.'],
    [/audience|memory|\bai\b/, 'AudienceIQ is an analytics agent with a memory layer that recalls previous conversations. It uses FastAPI, ChromaDB, SQLite and the Groq API.'],
    [/projects?|built|portfolio/, 'His projects include the N100 financial analytics platform, AudienceIQ and a mutual fund ETL pipeline. He is also developing DepScan. Ask about any one of them.'],
    [/google|certif|cloud/, 'Aditya reached Legend Tier in Google Cloud Arcade and studied Cloud Computing through NPTEL at IIT Kharagpur. He is interested in Google’s engineering culture and developer tools.'],
    [/java|dsa|leet|coding/, 'He practices data structures and algorithms in Java on LeetCode, GeeksforGeeks, CodeChef and HackerRank. He also uses Spring Boot.'],
    [/skills?|tools?|stack|python|sql|backend|languages?/, 'His languages include Python, Java, SQL, JavaScript and PHP. He uses FastAPI, Spring Boot, Node.js, PostgreSQL, Pandas, Streamlit and Power BI.'],
    [/who|about|hello|\bhi\b/, 'Aditya Kumar Sah is a computer science student and software engineering intern at CRIS in India. Ask about his projects, skills or education.']
  ];
  $('.ask').onclick=()=>{show($('#faq'));$('#faq input').focus()};
  const form=$('#faq form'),question=$('#faq input'),historyBox=$('.history');
  form.onsubmit=e=>{
    e.preventDefault();const value=question.value.trim();if(!value)return;
    const answer=answers.find(([re])=>re.test(value.toLowerCase()))?.[1]||'I don’t have that information. Try asking about projects, education or skills, or email adityasah7890@gmail.com.';
    [value,answer].forEach((text,j)=>{
      const p=document.createElement('p');p.textContent=text;if(!j)p.className='question';historyBox.append(p);
    });
    historyBox.scrollTop=historyBox.scrollHeight;question.value='';question.focus();
  };
  all('.quick button').forEach(btn=>btn.onclick=()=>{question.value=btn.textContent;form.requestSubmit()});

  const sections=all('main section'),links=all('header nav a');
  function readScroll(){
    const y=window.scrollY,limit=Math.max(1,root.scrollHeight-innerHeight);
    root.classList.toggle('scrolled',y>90);
    $('#progress').style.transform='scaleX('+Math.min(1,y/limit)+')';
    const current=y>=limit-2?sections.at(-1):sections.filter(s=>s.offsetTop<=y+innerHeight*.34).at(-1);
    links.forEach(a=>{
      const active=a.hash==='#'+current?.id;
      a.classList.toggle('active',active);
      if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    if(art&&!paused)art.scrollTo(Math.min(1,y/innerHeight));
  }
  window.addEventListener('scroll',readScroll,{passive:true});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const dest=$(a.hash);if(!dest)return;
    e.preventDefault();a.closest('dialog')?.close();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    const y=Math.max(0,dest.getBoundingClientRect().top+scrollY-$('header').offsetHeight+1);
    if(smooth)smooth.scrollTo(y,{duration:.95});else window.scrollTo(0,y);
    dest.setAttribute('tabindex','-1');dest.focus({preventScroll:true});
  });
  if(gsap)gsap.registerPlugin(ScrollTrigger);
  try { art=window.createGlobe($('#stage'),motionAllowed) } catch (error) {console.warn('Using static artwork.',error)}
  if(!art){
    $('.controls').classList.add('static');$('#stage').style.cursor='default';
  }else{
    for(const [id,dir] of [['#previous',-1],['#next',1]]){
      $(id).onclick=()=>$('.counter b').textContent=art.change(dir);
    }
  }
  function setupMotion(first=false){
    root.classList.toggle('paused',paused);
    const label=paused?'Resume motion':'Pause motion';
    $('#pause').title=label;$('#pause').setAttribute('aria-label',label);
    art?.update();
    effects?.revert();smooth?.destroy();smooth=null;
    if(paused||!gsap)return;
    if(matchMedia('(pointer:fine)').matches){
      smooth=new LocomotiveScroll({lenisOptions:{lerp:.115,smoothWheel:true},scrollCallback:()=>ScrollTrigger.update()});
    }
    effects=gsap.context(()=>{
      if(first && scrollY<100&&!location.hash){
        gsap.from('.status,h1 span,.role,.intro p,.actions',{y:24,opacity:0,duration:.74,stagger:.065,ease:'power3.out',clearProps:'transform,opacity'});
        gsap.from('.exhibit',{scale:.89,opacity:0,duration:1.15,ease:'power3.out',clearProps:'transform,opacity'});
      }
      all('.reveal').forEach(el=>{
        gsap.from(el,{y:32,opacity:0,duration:.72,ease:'power3.out',clearProps:'opacity,transform',scrollTrigger:{trigger:el,start:'top 96%',once:true}});
      });
      all('[data-count]').forEach(el=>{
        const value=+el.dataset.count;
        gsap.fromTo(el,{textContent:0},{textContent:value,snap:{textContent:1},duration:1.15,
          ease:'power2.out',scrollTrigger:{trigger:el,start:'top 96%',once:true}});
      });
      gsap.utils.toArray('.project').forEach((el,i)=>{
        gsap.fromTo(el.querySelector('img'),{scale:1.16,yPercent:5},{scale:1.16,yPercent:-5,ease:'none',
          scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:.65}});
      });
      gsap.to('.intro',{yPercent:-9,opacity:.22,ease:'none',scrollTrigger:{trigger:'#home',start:'top top',end:'bottom 30%',scrub:true}});

    });
    ScrollTrigger.refresh();
  }
  prefs.onchange=e=>{paused=e.matches;setupMotion()};
  $('#pause').onclick=()=>{paused=!paused;setupMotion()};
  readScroll();setupMotion(true);
})();
