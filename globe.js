// Delhi's data links. These are illustrative connections, not railway timetables.
window.createGlobe = function(stage, motionAllowed) {
  const {Scene, OrthographicCamera, WebGLRenderer, Vector3, SphereGeometry, Points, Group,
    BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial} = window.Motion;
  const {sin,cos,PI,abs,min,max} = Math, rad=PI/180;
  const canvas=document.createElement('canvas'), overlay=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context || !window.landData)return;
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.1,20), globe=new Group();
  const ctx=overlay.getContext('2d');
  scene.add(globe);camera.position.z=5;
  const dir=(lng,lat)=>new Vector3(sin(lng*rad)*cos(lat*rad),sin(lat*rad),cos(lng*rad)*cos(lat*rad));
  const positions=[],dots=[];
  const data=new Int16Array(Uint8Array.from(atob(window.landData),c=>c.charCodeAt(0)).buffer);
  for(let i=0;i<data.length;i+=2){
    const lon=data[i]*.01,lat=data[i+1]*.01,point=dir(lon,lat);
    positions.push(point.x,point.y,point.z);
    const noise=sin(i*123.23)*111.7;
    dots.push(.35+.65*(noise-Math.floor(noise)));
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('seed',new Float32BufferAttribute(dots,1));
  const size={value:1};
  const land=new Points(geo,new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{size},
    vertexShader:`
      attribute float seed; varying float light;varying vec3 v;uniform float size;
      void main(){
        v=normalMatrix*position;
        light=seed;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position*1.002,1.);
        gl_PointSize=max(1.,size*(.66+.45*seed)*(.7+.3*v.z));
      }`,
    fragmentShader:`
      varying float light;varying vec3 v;
      void main(){
        float d=length(gl_PointCoord-.5);
        float a=1.-smoothstep(.31,.5,d);
        float u=clamp(.48+v.y*.55-v.x*.32,0.,1.);
        vec3 col=mix(vec3(.32,.34,.39),vec3(1.,.84,.68),u);
        col=mix(col,vec3(1.,.36,.11),pow(1.-max(0.,v.z),2.));
        gl_FragColor=vec4(col,light*a*(.58+.42*u)*smoothstep(.01,.23,v.z));
      }`
  }));
  const body=new Mesh(new SphereGeometry(1,112,88),new ShaderMaterial({
    vertexShader:`
      varying vec3 v,p;
      void main(){v=normalMatrix*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 v,p;
      void main(){
        vec3 n=normalize(v);
        float rim=1.-max(0.,n.z);
        float l=clamp(.42+.52*n.y-.43*n.x,0.,1.);
        vec3 c=mix(vec3(.018,.021,.030),vec3(.096,.086,.089),l);
        c+=vec3(.72,.20,.042)*l*pow(rim,3.);
        c+=vec3(.97,.59,.23)*pow(rim,9.)*(.22+l);
        vec2 ll=vec2(atan(p.x,p.z),asin(clamp(p.y,-1.,1.)))*3.8197186;
        vec2 dist=abs(fract(ll+.5)-.5)/max(fwidth(ll),vec2(.0001));
        c+=.062*(1.-smoothstep(.0,.85,min(dist.x,dist.y)))*n.z;
        gl_FragColor=vec4(c,1.);
      }`
  }));
  globe.add(body,land);
  const cities=[
    ['Delhi',77.2,28.6],['Singapore',103.82,1.35],['London',-.12,51.5],['Tokyo',139.69,35.68],
    ['Dubai',55.27,25.2],['Sydney',151.2,-33.9],['Cape Town',18.4,-33.9],['Berlin',13.4,52.5],
    ['Nairobi',36.82,-1.29],['Seoul',127,37.56],['Bengaluru',77.6,12.97],['Hong Kong',114.17,22.3],
    ['Mumbai',72.87,19.08],['Istanbul',28.97,41],['São Paulo',-46.6,-23.5],['San Francisco',-122.4,37.8],['Paris',2.35,48.86]
  ].map(([name,x,y])=>({name,x,y,p:dir(x,y)}));
  const routes=[[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[0,9],[0,10],[0,11],[0,12],[0,13],[1,5],[2,8],[4,1],[11,5],[6,14],[15,3],[2,15],[14,16],[15,14]];
  const links=routes.map(([s,e])=>{
    const a=cities[s].p,b=cities[e].p,angle=a.angleTo(b);
    const segments=Array.from({length:81},(_,i)=>{
      const t=i/80,k=1+sin(t*PI)*(.07+.145*angle);
      return a.clone().multiplyScalar(sin((1-t)*angle)).addScaledVector(b,sin(t*angle)).multiplyScalar(k/sin(angle))
    });
    return {segments,points:segments.map(()=>new Vector3())}
  });
  const destinations=[1,2,3,4,5,6];
  let active=0, longitude=71, latitude=18,tx=71,ty=18,spin=0,tilt=0,scroll=0;
  let w,h,r,dpr,time=0,last=0,frame=0,drag=null,visible=true;
  const isFront=p=>p.z>=0||p.x*p.x+p.y*p.y>1.001;
  function dot(x,y,s,color,blur=0){
    ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=blur*dpr;
    ctx.beginPath();ctx.arc(x,y,s,0,2*PI);ctx.fill();ctx.shadowBlur=0;
  }
  function draw(){
    const sway=drag?0:sin(time*.34)*2.7;
    globe.rotation.set((latitude+tilt)*rad,-(longitude+spin+sway+scroll*32)*rad,-.105,'ZXY');
    renderer.render(scene,camera);
    ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
    const rot=globe.quaternion;
    ctx.lineCap='round';
    links.forEach(({segments,points},j)=>{
      const hot=j===active;
      ctx.beginPath();
      let pen=false;
      for(let i=0;i<segments.length;i++){
        const p=points[i].copy(segments[i]).applyQuaternion(rot);
        if(!isFront(p)){pen=false;continue}
        if(pen)ctx.lineTo(r*p.x,-r*p.y);else ctx.moveTo(r*p.x,-r*p.y);
        pen=true;
      }
      ctx.lineWidth=hot?1.85:j<13?1.15:.75;
      ctx.strokeStyle=hot?'#ffac5d':j<13?'rgba(255,103,36,.79)':'rgba(255,169,110,.35)';
      ctx.shadowColor='#ff4d00';ctx.shadowBlur=hot?10*dpr:0;ctx.stroke();ctx.shadowBlur=0;
      const t=((time*(.19+(j%4)*.037)+.263*j+.42)%1)*80,i=Math.floor(t);
      const head=points[i].clone().lerp(points[i+1],t-i);
      if(!isFront(head))return;
      for(let n=0;n<7&&i>n;n++){
        const p=points[i-n];if(!isFront(p))break;
        dot(p.x*r,-p.y*r,(7-n)*.26,'rgba(255,124,42,'+(.72-.1*n)+')')
      }
      dot(head.x*r,-head.y*r,hot?2.8:1.5,'#ffedc6',8);
    });
    cities.forEach(({p,name},i)=>{
      const u=p.clone().applyQuaternion(rot);
      if(u.z<.035)return;
      const x=u.x*r,y=-u.y*r,selected=i===0||i===destinations[active];
      dot(x,y,selected?6:2.9,'#ff6019',selected?18:10);
      dot(x,y,selected?3.4:1.4,'#fff7df');
      if(!selected)return;
      ctx.beginPath();ctx.arc(x,y,9+3*sin(time*3),0,2*PI);ctx.strokeStyle='#ff934e';ctx.lineWidth=1;ctx.stroke();
      const small=w<520;
      ctx.font='500 '+(small?10:12)+'px Plex,monospace';
      ctx.textBaseline='middle';const label=name.toUpperCase(),width=ctx.measureText(label).width+18;
      const left=max(-w/2+3,min(w/2-width-3,x+(x>r*.55?-width-10:12)));
      const top=y+(i===0?-32:9);
      ctx.fillStyle='#111115eb';ctx.strokeStyle='#f3ba8d66';
      ctx.beginPath();ctx.roundRect(left,top,width,23,5);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff2de';ctx.fillText(label,left+9,top+12);
    });
    ctx.restore();
  }
  function loop(now){
    frame=0;if(!visible||!motionAllowed()||document.hidden)return;
    const dt=min(.06,(now-last)/1000);
    if(dt>=.027){
      last=now;if(!drag)time+=dt;
      longitude+=(tx-longitude)*min(1,dt*5);latitude+=(ty-latitude)*min(1,dt*5);
      draw();
    }
    frame=requestAnimationFrame(loop);
  }
  function update(){
    if(!frame&&visible&&motionAllowed()&&!document.hidden)frame=requestAnimationFrame(loop);
    if(w&&visible)draw();
  }
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return;
    r=min(w*.419,h*.437);dpr=min(2,devicePixelRatio);
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    overlay.width=w*dpr;overlay.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    size.value=r*.0089*dpr;camera.left=-w/2/r;camera.right=-camera.left;
    camera.top=h/2/r;camera.bottom=-camera.top;camera.updateProjectionMatrix();update()
  }
  canvas.setAttribute('aria-hidden','true');overlay.setAttribute('aria-hidden','true');
  stage.append(canvas,overlay);resize();
  stage.querySelector('img').hidden=true;
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(stage);
  document.addEventListener('visibilitychange',update);
  stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];tx=longitude;ty=latitude};
  stage.onpointermove=e=>{
    if(!drag)return;
    longitude-=(e.clientX-drag[0])*70/r;latitude=max(-70,min(70,latitude+(e.clientY-drag[1])*62/r));
    tx=longitude;ty=latitude;drag=[e.clientX,e.clientY];draw()
  };
  stage.onlostpointercapture=()=>drag=null;
  stage.ondblclick=()=>focus(0);
  function focus(dir){
    active=(active+dir+destinations.length)%destinations.length;
    const place=cities[destinations[active]];
    tx=(77.2+place.x)*.5;ty=(28.6+place.y)*.5;
    longitude=tx+((longitude-tx)%360+540)%360-180;
    if(!motionAllowed()){longitude=tx;latitude=ty}
    update();return place.name;
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;overlay.hidden=true;stage.querySelector('img').hidden=false});
  canvas.addEventListener('webglcontextrestored',()=>{visible=true;overlay.hidden=false;stage.querySelector('img').hidden=true;update()});
  return {update,scrollTo(progress){scroll=progress},change:focus};
};
