// A small, fictional network. Costs are illustrative travel times in minutes.
(() => {
  const stops={A:[34,139],B:[155,40],C:[155,139],D:[155,238],E:[308,40],F:[308,180],G:[442,235],H:[504,85]};
  const edges=[['A','B',7],['A','C',3],['A','D',9],['B','C',3],['B','E',5],['C','F',4],['C','D',4],['D','F',6],['E','F',2],['E','H',7],['F','G',4],['G','H',3]];
  const svg=document.querySelector('.network svg'),closed=document.querySelector('#detour');
  const buttons=document.querySelectorAll('.stops button');
  function solve(dest){
    const dist={A:0},prior={},queue=new Set(Object.keys(stops));
    while(queue.size){
      const u=[...queue].sort((a,b)=>(dist[a]??Infinity)-(dist[b]??Infinity))[0];
      queue.delete(u);
      for(const [a,b,w] of edges){
        if(closed.checked&&a==='C'&&b==='F')continue;
        const v=a===u?b:b===u?a:null;
        if(!queue.has(v))continue;
        if(dist[u]+w<(dist[v]??Infinity)){dist[v]=dist[u]+w;prior[v]=u}
      }
    }
    const path=[];
    for(let u=dest;u;u=prior[u])path.unshift(u);
    return {path,cost:dist[dest]};
  }
  let destination='H';
  function plot(dest){
    destination=dest;
    const {path,cost}=solve(dest);
    const d=path.map(k=>stops[k].join(',')).join(' L');
    let tracks='',labels='';
    for(const [a,b,t] of edges){
      const [x,y]=stops[a],[u,v]=stops[b],X=(x+u)/2,Y=(y+v)/2;
      const blocked=closed.checked&&a==='C'&&b==='F';
      tracks+='<path d="M'+x+' '+y+'L'+u+' '+v+'" class="'+(blocked?'off':'')+'"/>';
      labels+='<g transform="translate('+X+' '+Y+')"><circle r="12"/><text y="1">'+(blocked?'×':t)+'</text></g>';
    }
    const nodes=Object.entries(stops).map(([key,[x,y]])=>'<g class="node '+(path.includes(key)?'on':'')+'" transform="translate('+x+' '+y+')"><circle r="18"/><text y="1">'+key+'</text></g>').join('');
    svg.innerHTML=tracks+'<path pathLength="1" class="chosen" d="M'+d+'"/>'+labels+nodes;
    document.querySelector('.network output span').textContent=path.join(' → ');
    document.querySelector('.network output b').textContent=cost+' min';
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',btn.textContent===dest));
  }
  buttons.forEach(button=>button.onclick=()=>plot(button.textContent));
  closed.onchange=()=>plot(destination);
  plot(destination);
})();
