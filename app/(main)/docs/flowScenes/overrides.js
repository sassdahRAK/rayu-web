/* Adapted from the RayuCode Field guide scene overrides
   (rayu-docx-img.vercel.app, window.__STORY_SCENE_OVERRIDES).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const overrides = {
  "api": (d,m,u)=>{
  const W=m?360:1080,H=m?700:480;
  const fm=v=>Math.round(v*10)/10;
  const D=Math.PI/180;
  const K={rx:132,ry:86,h:22};
  const SC=m?{x:180,y:224,s:0.92}:{x:540,y:224,s:1.34};
  const MONO='Courier New, Courier, monospace';
  const tx=(x,y,v,size,fill,weight,anchor,mono,ls,op)=>'<text x="'+fm(x)+'" y="'+fm(y)+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+(weight||500)+'"'+(anchor&&anchor!=='start'?' text-anchor="'+anchor+'"':'')+(mono?' font-family="'+MONO+'"':'')+(ls?' letter-spacing="'+ls+'"':'')+(op!=null?' fill-opacity="'+op+'"':'')+' data-state="idle">'+u.esc(v)+'</text>';
  const ep=(rx,ry,t)=>{const a=t*D;return [rx*Math.cos(a),ry*Math.sin(a)];};
  const bp=(h,a0,a1,caps)=>{
    const P=(hh,t)=>{const q=ep(K.rx+hh,K.ry+hh,t);return fm(q[0])+' '+fm(q[1]);};
    const la=Math.abs(a1-a0)>180?1:0;
    let p='M'+P(h,a0)+' A'+fm(K.rx+h)+' '+fm(K.ry+h)+' 0 '+la+' 1 '+P(h,a1);
    p+=caps?' A'+fm(h)+' '+fm(h)+' 0 0 1 '+P(-h,a1):' L'+P(-h,a1);
    p+=' A'+fm(K.rx-h)+' '+fm(K.ry-h)+' 0 '+la+' 0 '+P(-h,a0);
    if(caps) p+=' A'+fm(h)+' '+fm(h)+' 0 0 1 '+P(h,a0);
    return p+' Z';
  };
  const ringD=h=>bp(h,0,180,false)+' '+bp(h,180,360,false);
  const arcD=(rx,ry,a0,a1)=>{const P=t=>{const q=ep(rx,ry,t);return fm(q[0])+' '+fm(q[1]);};return 'M'+P(a0)+' A'+fm(rx)+' '+fm(ry)+' 0 '+(Math.abs(a1-a0)>180?1:0)+' 1 '+P(a1);};
  const star=(x,y,s,o)=>'<path d="M'+fm(x)+' '+fm(y-s)+' Q'+fm(x)+' '+fm(y)+' '+fm(x+s)+' '+fm(y)+' Q'+fm(x)+' '+fm(y)+' '+fm(x)+' '+fm(y+s)+' Q'+fm(x)+' '+fm(y)+' '+fm(x-s)+' '+fm(y)+' Q'+fm(x)+' '+fm(y)+' '+fm(x)+' '+fm(y-s)+' Z" fill="#ffffff" fill-opacity="'+o+'"/>';
  const rnd=v=>Math.round(v);

  const defs='<defs>'
    +'<radialGradient id="ng-bg" cx="50%" cy="42%" r="78%"><stop offset="0" stop-color="#181226"/><stop offset="0.55" stop-color="#0a0714"/><stop offset="1" stop-color="#040308"/></radialGradient>'
    +'<radialGradient id="ng-gv"><stop offset="0" stop-color="#7d55ff" stop-opacity="0.42"/><stop offset="0.55" stop-color="#6a46ff" stop-opacity="0.14"/><stop offset="1" stop-color="#6a46ff" stop-opacity="0"/></radialGradient>'
    +'<radialGradient id="ng-gp"><stop offset="0" stop-color="#ff5fd2" stop-opacity="0.3"/><stop offset="0.6" stop-color="#ff5fd2" stop-opacity="0.08"/><stop offset="1" stop-color="#ff5fd2" stop-opacity="0"/></radialGradient>'
    +'<radialGradient id="ng-gb"><stop offset="0" stop-color="#49a0ff" stop-opacity="0.28"/><stop offset="0.6" stop-color="#49a0ff" stop-opacity="0.07"/><stop offset="1" stop-color="#49a0ff" stop-opacity="0"/></radialGradient>'
    +'<linearGradient id="ng-occ" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#06030d" stop-opacity="0"/><stop offset="0.3" stop-color="#06030d" stop-opacity="1"/><stop offset="0.7" stop-color="#06030d" stop-opacity="1"/><stop offset="1" stop-color="#06030d" stop-opacity="0"/></linearGradient>'
    +'<linearGradient id="ng-veil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="0.42" stop-color="#ffffff" stop-opacity="0.44"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.06"/></linearGradient>'
    +'<radialGradient id="ng-core"><stop offset="0" stop-color="#b58cff" stop-opacity="0.4"/><stop offset="0.5" stop-color="#7a4dff" stop-opacity="0.18"/><stop offset="1" stop-color="#5a2fff" stop-opacity="0"/></radialGradient>'
    +'<linearGradient id="ng-gA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7fd9"/><stop offset="0.3" stop-color="#b06bff"/><stop offset="0.56" stop-color="#5f6bff"/><stop offset="0.8" stop-color="#5cc0ff"/><stop offset="1" stop-color="#c9b2ff"/></linearGradient>'
    +'<linearGradient id="ng-gB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ecbff"/><stop offset="0.28" stop-color="#8f7bff"/><stop offset="0.56" stop-color="#ff6fd6"/><stop offset="0.8" stop-color="#ffa8e6"/><stop offset="1" stop-color="#b58cff"/></linearGradient>'
    +'<linearGradient id="ng-gT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6ff"/><stop offset="0.35" stop-color="#ff92e2"/><stop offset="0.68" stop-color="#b98cff"/><stop offset="1" stop-color="#7fa6ff"/></linearGradient>'
    +'<linearGradient id="ng-spec" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>'
    +'<linearGradient id="ng-rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0.1"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.2"/></linearGradient>'
    +'<linearGradient id="ng-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b041f" stop-opacity="0"/><stop offset="0.45" stop-color="#0b041f" stop-opacity="0.8"/><stop offset="1" stop-color="#0b041f" stop-opacity="0"/></linearGradient>'
    +'<radialGradient id="ng-coin" cx="35%" cy="28%" r="82%"><stop offset="0" stop-color="#3d2c68"/><stop offset="0.55" stop-color="#1a1230"/><stop offset="1" stop-color="#0b0716"/></radialGradient>'
    +'<radialGradient id="ng-lens" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#52408e"/><stop offset="0.5" stop-color="#251b48"/><stop offset="1" stop-color="#0f0920"/></radialGradient>'
    +'<radialGradient id="ng-halo"><stop offset="0" stop-color="#8a63ff" stop-opacity="0.35"/><stop offset="1" stop-color="#8a63ff" stop-opacity="0"/></radialGradient>'
    +'</defs>';

  const bgMark=(specks)=>'<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="url(#ng-bg)"/>'
    +(m
      ?'<ellipse cx="180" cy="228" rx="204" ry="172" fill="url(#ng-gv)"/><ellipse cx="218" cy="276" rx="124" ry="98" fill="url(#ng-gp)"/><ellipse cx="134" cy="186" rx="122" ry="92" fill="url(#ng-gb)"/>'
      :'<ellipse cx="540" cy="222" rx="332" ry="262" fill="url(#ng-gv)"/><ellipse cx="624" cy="274" rx="204" ry="160" fill="url(#ng-gp)"/><ellipse cx="444" cy="168" rx="204" ry="154" fill="url(#ng-gb)"/>')
    +specks.map(q=>'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+q[2]+'" fill="#e3d5ff" fill-opacity="'+q[3]+'" data-state="idle"/>').join('');

  const coin=(cx,cy,r,icon,acR)=>{
    const lens=fm(r*0.72),isz=fm(r*1.0);
    return '<circle cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+fm(r+12)+'" fill="url(#ng-halo)"/>'
      +'<circle cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+fm(r)+'" fill="url(#ng-coin)" stroke="#d9c7ff" stroke-opacity="0.45" stroke-width="1.3"/>'
      +'<circle cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+fm(r-2.4)+'" fill="none" stroke="#ffd7f4" stroke-opacity="0.3" stroke-width="1"/>'
      +'<circle cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+lens+'" fill="url(#ng-lens)" fill-opacity="0.96"/><circle cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+fm(lens+2)+'" fill="url(#ng-halo)"/>'
      +u.art(icon,fm(cx-isz/2),fm(cy-isz/2),isz)
      +'<path d="M'+fm(cx+(r-4)*Math.cos(204*D))+' '+fm(cy+(r-4)*Math.sin(204*D))+' A'+fm(r-4)+' '+fm(r-4)+' 0 0 1 '+fm(cx+(r-4)*Math.cos(262*D))+' '+fm(cy+(r-4)*Math.sin(262*D))+'" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round"/>'
      +'<circle class="story-accent" cx="'+fm(cx)+'" cy="'+fm(cy)+'" r="'+fm(acR)+'" fill="none" stroke="#ffffff" stroke-opacity="0" stroke-width="1.5"/>';
  };

  /* ---------- compact glass index for other records ---------- */
  const hero=d.id==='api'&&d.nodes&&d.nodes.length===6;
  if(!hero){
    const nodes=d.nodes||[],n=nodes.length;
    const H2=m?132+n*62+22:142+n*58+28;
    const X=m?22:48,y0=m?110:126,rh=m?62:58;
    let s=defs+'<rect x="0" y="0" width="'+W+'" height="'+H2+'" fill="url(#ng-bg)"/>'
      +(m?'<ellipse cx="180" cy="200" rx="220" ry="200" fill="url(#ng-gv)"/>':'<ellipse cx="300" cy="200" rx="420" ry="230" fill="url(#ng-gv)"/><ellipse cx="800" cy="260" rx="300" ry="200" fill="url(#ng-gp)"/>');
    s+=tx(X,m?38:44,'RAYU API',12,'#c9b6ff',700,'start',true,2.4);
    s+=tx(X,m?68:78,d.title||'API',m?24:27,'#ffffff',700);
    for(let i=0;i<n;i++){
      const nd=nodes[i]||{},cy=y0+i*rh+(m?24:24),cx=X+(m?19:21),r=m?19:20;
      let g=coin(cx,cy,r,nd.icon||'api',r+6);
      g+=tx(cx+(m?40:46),cy-2,nd.title||'',m?16:17.5,'#ffffff',700);
      if(nd.subtitle) g+=tx(cx+(m?40:46),cy+17,nd.subtitle,m?12:12.5,'#d2c6f4',500,'start',true);
      if(i<n-1) g+='<line x1="'+(cx+(m?40:46))+'" y1="'+fm(cy+rh/2)+'" x2="'+(W-X)+'" y2="'+fm(cy+rh/2)+'" stroke="#bda9ff" stroke-opacity="0.14" stroke-width="1"/>';
      s+='<g data-part="'+i+'">'+g+'</g>';
    }
    return {kind:'rayu noir glass · glass index',svg:s,height:rnd(H2)};
  }

  /* ---------- HERO: woven glass knot + five doors ---------- */
  const S=SC.s,OX=m?12:28;
  const right=m?null:{x:[48,540,840,806],y:[76,108,228,348]};

  /* ribbon */
  const ringWrap=(rotDeg,inner)=>'<g transform="translate(220 170) rotate('+rotDeg+')">'+inner+'</g>';
  const A=[];
  A.push('<path d="'+ringD(K.h)+'" fill="url(#ng-gA)" fill-opacity="0.86"/>');
  A.push('<path d="'+ringD(11)+'" fill="url(#ng-veil)" fill-opacity="0.5"/>');
  A.push('<path d="'+arcD(K.rx-14,K.ry-14,18,162)+'" fill="none" stroke="url(#ng-shade)" stroke-width="12" stroke-opacity="0.55"/>');
  A.push('<path d="'+arcD(K.rx-6,K.ry-6,20,150)+'" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="5"/>');
  A.push('<path d="'+arcD(K.rx-1,K.ry-1,192,288)+'" fill="none" stroke="url(#ng-spec)" stroke-width="9" stroke-opacity="0.62"/>');
  A.push('<path d="'+arcD(K.rx+9,K.ry+9,208,268)+'" fill="none" stroke="url(#ng-spec)" stroke-width="2.6" stroke-opacity="0.7"/>');
  A.push('<path d="'+arcD(K.rx+K.h,K.ry+K.h,190,310)+'" fill="none" stroke="url(#ng-rim)" stroke-width="2.4" stroke-opacity="0.98"/>');
  const gA1=ep(142,96,212),gA2=ep(124,80,250);
  A.push(star(gA1[0],gA1[1],7,0.92),'<circle cx="'+fm(gA1[0])+'" cy="'+fm(gA1[1])+'" r="2.4" fill="#ffffff" fill-opacity="0.9"/>');
  A.push(star(gA2[0],gA2[1],3.6,0.75));

  const B=[];
  B.push('<path d="'+bp(30,44,98,false)+'" fill="url(#ng-occ)" fill-opacity="0.22"/>');
  B.push('<path d="'+bp(25.5,48,94,false)+'" fill="url(#ng-occ)" fill-opacity="0.55"/>');
  B.push('<path d="'+ringD(K.h)+'" fill="url(#ng-gB)" fill-opacity="0.89"/>');
  B.push('<path d="'+ringD(11)+'" fill="url(#ng-veil)" fill-opacity="0.46"/>');
  B.push('<path d="'+arcD(K.rx-14,K.ry-14,14,160)+'" fill="none" stroke="url(#ng-shade)" stroke-width="12" stroke-opacity="0.55"/>');
  B.push('<path d="'+arcD(K.rx-6,K.ry-6,20,150)+'" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="5"/>');
  B.push('<path d="'+arcD(K.rx-1,K.ry-1,194,284)+'" fill="none" stroke="url(#ng-spec)" stroke-width="9" stroke-opacity="0.62"/>');
  B.push('<path d="'+arcD(K.rx+9,K.ry+9,210,272)+'" fill="none" stroke="url(#ng-spec)" stroke-width="2.6" stroke-opacity="0.7"/>');
  B.push('<path d="'+arcD(K.rx+K.h,K.ry+K.h,190,314)+'" fill="none" stroke="url(#ng-rim)" stroke-width="2.4" stroke-opacity="0.98"/>');
  const gB1=ep(142,96,152);
  B.push(star(gB1[0],gB1[1],5.5,0.85),'<circle cx="'+fm(gB1[0])+'" cy="'+fm(gB1[1])+'" r="2" fill="#ffffff" fill-opacity="0.85"/>');

  const T=[];
  T.push('<path d="'+bp(31,-102,-40,false)+'" fill="url(#ng-occ)" fill-opacity="0.22"/>');
  T.push('<path d="'+bp(26,-98,-44,false)+'" fill="url(#ng-occ)" fill-opacity="0.55"/>');
  T.push('<path d="'+bp(K.h,-110,-32,true)+'" fill="url(#ng-gT)" fill-opacity="0.9"/>');
  T.push('<path d="'+bp(10,-105,-37,true)+'" fill="url(#ng-veil)" fill-opacity="0.55"/>');
  T.push('<path d="'+arcD(K.rx-14,K.ry-14,-98,-44)+'" fill="none" stroke="url(#ng-shade)" stroke-width="10" stroke-opacity="0.45"/>');
  T.push('<path d="'+arcD(K.rx-1,K.ry-1,-102,-40)+'" fill="none" stroke="url(#ng-spec)" stroke-width="7" stroke-opacity="0.78"/>');
  T.push('<path d="'+arcD(K.rx+K.h,K.ry+K.h,-108,-34)+'" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="2"/>');
  const gT=ep(140,94,-72);
  T.push(star(gT[0],gT[1],8.5,0.96),'<circle cx="'+fm(gT[0])+'" cy="'+fm(gT[1])+'" r="2.6" fill="#ffffff"/>');

  let knot='<g transform="translate('+SC.x+' '+SC.y+') scale('+S+') translate(-220 -170)">'
    +ringWrap(-28,A.join(''))
    +ringWrap(28,B.join(''))
    +ringWrap(-28,T.join(''))
    +'<ellipse cx="220" cy="174" rx="112" ry="88" fill="url(#ng-core)"/>'
    +'<text x="220" y="186" text-anchor="middle" font-size="46" font-weight="700" letter-spacing="2.5" fill="#ffffff" data-state="idle">API</text>'
    +'<text x="220" y="206" text-anchor="middle" font-family="'+MONO+'" font-size="9.5" font-weight="700" letter-spacing="2.4" fill="#eadfff" fill-opacity="0.9" data-state="idle">ONE KEY</text>'
    +'</g>';

  let out='';
  if(m){
    out+=defs;
    out+=bgMark([[52,118,1.2,0.42],[316,148,1,0.5],[326,272,1.3,0.35],[46,322,1,0.4],[298,90,1,0.32],[84,386,1,0.3],[240,108,1,0.35],[338,398,1,0.25]]);
    out+='<ellipse cx="180" cy="224" rx="164" ry="140" fill="none" stroke="#c9b6ff" stroke-opacity="0.1" stroke-width="1" stroke-dasharray="2 9"/>';
    /* part 0: header + knot + key pill */
    let p0='<ellipse class="story-accent" cx="180" cy="222" rx="156" ry="132" fill="none" stroke="#ffffff" stroke-opacity="0" stroke-width="1.5"/>';
    p0+=tx(22,40,'RAYU API',11,'#c9b6ff',700,'start',true,2.2);
    p0+=tx(22,70,'Five ways to use your key',22.5,'#ffffff',700);
    p0+=knot;
    p0+='<rect x="92" y="350" width="176" height="32" rx="16" fill="#ffffff" fill-opacity="0.06" stroke="#cdbaff" stroke-opacity="0.5" stroke-width="1.2"/>';
    p0+='<circle cx="114" cy="366" r="7" fill="#ff8ade" fill-opacity="0.22"/><circle cx="114" cy="366" r="3.2" fill="#ff8ade"/>';
    p0+=u.text(188,371,'rayu_sk_live_…',13,'#efe9ff',500,'middle',true);
    p0+=tx(180,404,'Send your key with each request.',12,'#a79ad4',500,'middle');
    out+='<g data-part="0">'+p0+'</g>';
    const meths=['','POST','POST','POST','POST','GET'];
    for(let i=1;i<=5;i++){
      const nd=d.nodes[i]||{},sub=String(nd.subtitle||'');
      const mm=/^(GET|POST)\b/.exec(sub),pt=sub.replace(/^(GET|POST)\s+/,'');
      const top=414+(i-1)*52,cy=top+26;
      let g=coin(38,cy,19.5,nd.icon||'api',26);
      g+=u.text(68,top+22,nd.title||'',16.5,'#ffffff',700);
      g+=u.text(68,top+41,mm?mm[1]:meths[i],12.5,'#ff9fe0',700,'start',true);
      g+=u.text(68+((mm?mm[1]:meths[i]).length+1)*7.5,top+41,pt,12.5,'#d6ccf6',500,'start',true);
      if(i<5) g+='<line x1="68" y1="'+(top+52)+'" x2="338" y2="'+(top+52)+'" stroke="#bda9ff" stroke-opacity="0.16" stroke-width="1"/>';
      out+='<g data-part="'+i+'">'+g+'</g>';
    }
    return {kind:'rayu noir glass · woven api knot',svg:out,height:700};
  }

  /* desktop */
  const port=(ringRot,t)=>{
    const off=K.h+1.6,q=ep(K.rx+off,K.ry+off,t),c=Math.cos(ringRot*D),s=Math.sin(ringRot*D);
    return [fm(SC.x+(q[0]*c-q[1]*s)*S),fm(SC.y+(q[0]*s+q[1]*c)*S)];
  };
  const P=[null,port(28,162),port(28,126),port(28,304),port(28,326),port(-28,64)];
  out+=defs;
  out+=bgMark([[318,118,1.2,0.45],[772,332,1.4,0.4],[708,90,1,0.5],[366,338,1.1,0.5],[792,178,1,0.32],[296,244,1.3,0.32],[624,58,1,0.45],[452,394,1.1,0.38],[812,268,0.9,0.45],[540,38,0.9,0.28],[254,336,1,0.32],[882,412,1,0.22],[220,96,1,0.26],[704,446,1,0.2]]);
  out+='<ellipse cx="540" cy="224" rx="238" ry="198" fill="none" stroke="#c9b6ff" stroke-opacity="0.1" stroke-width="1" stroke-dasharray="2 9"/>';
  let p0='<ellipse class="story-accent" cx="540" cy="224" rx="216" ry="176" fill="none" stroke="#ffffff" stroke-opacity="0" stroke-width="1.5"/>';
  p0+=tx(48,44,'RAYU API',12,'#c9b6ff',700,'start',true,2.4);
  p0+=tx(1032,44,'FIVE ENDPOINTS · ONE CREDENTIAL',11.5,'#8f84b8',500,'end',true,1.8);
  p0+=tx(48,79,'Five ways to use your key',27,'#ffffff',700);
  p0+=knot;
  p0+='<rect x="448" y="398" width="184" height="32" rx="16" fill="#ffffff" fill-opacity="0.06" stroke="#cdbaff" stroke-opacity="0.5" stroke-width="1.2"/>';
  p0+='<circle cx="470" cy="414" r="7" fill="#ff8ade" fill-opacity="0.22"/><circle cx="470" cy="414" r="3.2" fill="#ff8ade"/>';
  p0+=u.text(545,419,'rayu_sk_live_…',14,'#efe9ff',500,'middle',true);
  p0+=u.text(540,453,'Send your key with each request.',13,'#a79ad4',500,'middle');
  out+='<g data-part="0">'+p0+'</g>';

  const rows=[
    null,
    {cx:64,tx:98,cy:146,left:true},
    {cx:64,tx:98,cy:302,left:true},
    {cx:806,tx:840,cy:108,left:false},
    {cx:806,tx:840,cy:228,left:false},
    {cx:806,tx:840,cy:348,left:false}
  ];
  const meths=['','POST','POST','POST','POST','GET'];
  for(let i=1;i<=5;i++){
    const nd=d.nodes[i]||{},sub=String(nd.subtitle||''),r=rows[i];
    const mm=/^(GET|POST)\b/.exec(sub),pt=sub.replace(/^(GET|POST)\s+/,''),meth=mm?mm[1]:meths[i];
    const sxp=r.left?302:P[i][0],syp=r.left?r.cy:P[i][1],exp=r.left?P[i][0]:776,eyp=r.left?P[i][1]:r.cy;
    const dx=exp-sxp;
    const conn=r.left
      ?'M'+sxp+' '+syp+' C'+fm(sxp+dx*0.5)+' '+syp+' '+fm(exp-dx*0.42)+' '+eyp+' '+exp+' '+eyp
      :'M'+sxp+' '+syp+' C'+fm(sxp+dx*0.46)+' '+syp+' '+fm(exp-dx*0.5)+' '+eyp+' '+exp+' '+eyp;
    let g='<path d="'+conn+'" fill="none" stroke="#bfa9ff" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round"/>';
    g+='<path class="story-accent" d="'+conn+'" fill="none" stroke="#ffffff" stroke-opacity="0" stroke-width="1.3" stroke-linecap="round"/>';
    g+='<circle cx="'+P[i][0]+'" cy="'+P[i][1]+'" r="6.5" fill="none" stroke="#ff9fe0" stroke-opacity="0.45" stroke-width="1.2" data-state="idle"/>';
    g+='<circle cx="'+P[i][0]+'" cy="'+P[i][1]+'" r="3" fill="#ffe3fb" data-state="idle"/>';
    g+=coin(r.cx,r.cy,27,nd.icon||'api',34);
    g+=u.text(r.tx,r.cy-5,nd.title||'',18.5,'#ffffff',700);
    g+=u.text(r.tx,r.cy+20,meth,13,'#ff9fe0',700,'start',true);
    g+=u.text(r.tx+(meth.length+1)*7.8,r.cy+20,pt,13,'#d6ccf6',500,'start',true);
    out+='<g data-part="'+i+'">'+g+'</g>';
  }
  return {kind:'rayu noir glass · woven api knot',svg:out,height:480};
},
  "services-worked-charge-example": ((d,m,u)=>{
  /* RayuCode field-guide scene — "Work a 30-credit turn" (chapter 20).
     Three glass coins (20 + 8 + 2) and a total panel: 30,000,000 ÷ 1,000,000 = 30 credits.
     Pure SVG inner markup; ids prefixed cc-noir-. */
  const W = m ? 360 : 1080;
  const H = m ? 740 : 460;
  const P = 'cc-noir-';
  const esc = u.esc;
  const r1 = n => Math.round(n * 10) / 10;
  const r2 = n => Math.round(n * 100) / 100;
  const out = [];
  const add = s => { out.push(s); };
  const txt = (x, y, v, size, fill, weight, anchor, mono) => u.text(r1(x), r1(y), v, size, fill, weight || 500, anchor || 'start', !!mono);

  const T = {
    v: { face: [[0, '#190c44'], [0.28, '#4c1d95'], [0.55, '#7c3aed'], [0.78, '#c026d3'], [1, '#f472b6']], deep: '#180a38', edge: '#b266ff', rim: '#f5d0fe', rim2: '#f9a8d4', glow: '#8b5cf6', hi2: '#7dd3fc' },
    p: { face: [[0, '#24104e'], [0.3, '#5b21b6'], [0.56, '#9333ea'], [0.8, '#ec4899'], [1, '#fda4af']], deep: '#1f0c3c', edge: '#f0a6ff', rim: '#fae8ff', rim2: '#f9a8d4', glow: '#d946ef', hi2: '#a5f3fc' },
    r: { face: [[0, '#2b0f4a'], [0.32, '#7e22ce'], [0.58, '#c026d3'], [0.82, '#f472b6'], [1, '#fecdd3']], deep: '#240d3e', edge: '#ffb3c8', rim: '#fff1f2', rim2: '#fbcfe8', glow: '#ec4899', hi2: '#fde68a' }
  };

  const stops = a => a.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>').join('');
  const defs = ['<defs>'];
  ['v', 'p', 'r'].forEach(k => {
    defs.push('<linearGradient id="' + P + 'face-' + k + '" x1="0.1" y1="0.03" x2="0.9" y2="0.97">' + stops(T[k].face) + '</linearGradient>');
    const gl = T[k].glow;
    defs.push('<radialGradient id="' + P + 'glow-' + k + '" cx="0.5" cy="0.5" r="0.5">' + stops([[0, gl, 0.4], [0.42, gl, 0.16], [1, gl, 0]]) + '</radialGradient>');
  });
  defs.push('<radialGradient id="' + P + 'gloss" cx="0.5" cy="0.5" r="0.5">' + stops([[0, '#ffffff', 0.58], [0.42, '#ffffff', 0.2], [1, '#ffffff', 0]]) + '</radialGradient>');
  defs.push('<radialGradient id="' + P + 'shade" cx="0.5" cy="0.5" r="0.5">' + stops([[0, '#030108', 0.9], [0.55, '#030108', 0.48], [1, '#030108', 0]]) + '</radialGradient>');
  defs.push('<linearGradient id="' + P + 'panel" x1="0" y1="0" x2="1" y2="1">' + stops([[0, '#221644'], [0.55, '#150d2c'], [1, '#1d0f33']]) + '</linearGradient>');
  defs.push('<radialGradient id="' + P + 'panelglow" cx="0.5" cy="0.5" r="0.5">' + stops([[0, '#8b5cf6', 0.32], [0.55, '#a855f7', 0.11], [1, '#8b5cf6', 0]]) + '</radialGradient>');
  defs.push('<radialGradient id="' + P + 'amb-v" cx="0.5" cy="0.5" r="0.5">' + stops([[0, '#7c3aed', 0.26], [0.55, '#7c3aed', 0.08], [1, '#7c3aed', 0]]) + '</radialGradient>');
  defs.push('<radialGradient id="' + P + 'amb-p" cx="0.5" cy="0.5" r="0.5">' + stops([[0, '#ec4899', 0.2], [0.55, '#ec4899', 0.06], [1, '#ec4899', 0]]) + '</radialGradient>');
  defs.push('<linearGradient id="' + P + 'line" x1="0" y1="0" x2="1" y2="0">' + stops([[0, '#a78bfa', 0], [0.5, '#e9d5ff', 0.5], [1, '#a78bfa', 0]]) + '</linearGradient>');
  defs.push('</defs>');

  const arc = (cx, cy, rx, ry, a0, a1) => {
    const pt = a => [cx + rx * Math.cos(a * Math.PI / 180), cy + ry * Math.sin(a * Math.PI / 180)];
    const A = pt(a0), B = pt(a1);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return 'M ' + r2(A[0]) + ' ' + r2(A[1]) + ' A ' + r2(rx) + ' ' + r2(ry) + ' 0 ' + large + ' 1 ' + r2(B[0]) + ' ' + r2(B[1]);
  };

  const mix = (a, b, t) => {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return '#' + pa.map((v, i) => {
      const h = Math.round(v + (pb[i] - v) * t).toString(16);
      return h.length < 2 ? '0' + h : h;
    }).join('');
  };

  const star = (x, y, s, fill, op) =>
    '<path d="M ' + x + ' ' + r1(y - s) + ' Q ' + x + ' ' + y + ' ' + r1(x + s) + ' ' + y + ' Q ' + x + ' ' + y + ' ' + x + ' ' + r1(y + s) +
    ' Q ' + x + ' ' + y + ' ' + r1(x - s) + ' ' + y + ' Q ' + x + ' ' + y + ' ' + x + ' ' + r1(y - s) + ' Z" fill="' + fill + '" fill-opacity="' + op + '"/>';

  /* One foreshortened glass coin, centred on (cx,cy) in world coordinates. */
  const coin = (cx, cy, rx, ry, depth, tilt, tone, label, fs) => {
    const t = T[tone];
    const g = [];
    g.push('<g transform="translate(' + cx + ' ' + cy + ') rotate(' + tilt + ')">');
    g.push('<ellipse cx="0" cy="4" rx="' + r1(rx * 1.75) + '" ry="' + r1(ry * 1.85) + '" fill="url(#' + P + 'glow-' + tone + ')"/>');
    g.push('<ellipse cx="0" cy="' + r1(ry + depth + 5) + '" rx="' + r1(rx * 1.16) + '" ry="' + r1(ry * 0.52) + '" fill="url(#' + P + 'shade)"/>');
    for (let k = depth; k >= 1; k--) {
      g.push('<ellipse cx="0" cy="' + k + '" rx="' + rx + '" ry="' + ry + '" fill="' + mix(t.deep, t.edge, Math.pow(k / depth, 2.1)) + '"/>');
    }
    const rc = Math.max(4, Math.round(rx / 8));
    for (let i = 0; i < rc; i++) {
      const a = (26 + (128 * i) / (rc - 1)) * Math.PI / 180;
      const x = r1(rx * Math.cos(a)), y = r1(ry * Math.sin(a));
      g.push('<line x1="' + x + '" y1="' + r1(y + 2) + '" x2="' + x + '" y2="' + r1(y + depth - 2) + '" stroke="#f5d0fe" stroke-opacity="0.2" stroke-width="' + r1(Math.max(1, rx * 0.02)) + '"/>');
    }
    g.push('<path d="' + arc(0, depth, rx * 0.985, ry * 0.985, 22, 158) + '" fill="none" stroke="' + t.rim + '" stroke-opacity="0.6" stroke-width="' + r1(Math.max(1.2, rx * 0.022)) + '" stroke-linecap="round"/>');
    g.push('<ellipse cx="0" cy="0" rx="' + rx + '" ry="' + ry + '" fill="url(#' + P + 'face-' + tone + ')" stroke="' + t.rim + '" stroke-opacity="0.55" stroke-width="1.4" class="story-accent"/>');
    g.push('<ellipse cx="0" cy="' + r1(ry * 0.06) + '" rx="' + r1(rx * 0.74) + '" ry="' + r1(ry * 0.74) + '" fill="#12062c" fill-opacity="0.26"/>');
    g.push('<ellipse cx="0" cy="0" rx="' + r1(rx * 0.74) + '" ry="' + r1(ry * 0.74) + '" fill="none" stroke="#f5e9ff" stroke-opacity="0.34" stroke-width="' + r1(Math.max(1.1, rx * 0.022)) + '"/>');
    g.push('<ellipse cx="' + r1(-rx * 0.24) + '" cy="' + r1(-ry * 0.34) + '" rx="' + r1(rx * 0.6) + '" ry="' + r1(ry * 0.44) + '" fill="url(#' + P + 'gloss)"/>');
    g.push('<path d="' + arc(0, 0, rx * 0.955, ry * 0.955, 192, 288) + '" fill="none" stroke="#ffffff" stroke-opacity="0.86" stroke-width="' + r1(Math.max(1.6, rx * 0.048)) + '" stroke-linecap="round"/>');
    g.push('<path d="' + arc(0, 0, rx * 0.945, ry * 0.945, 300, 338) + '" fill="none" stroke="' + t.hi2 + '" stroke-opacity="0.5" stroke-width="' + r1(Math.max(1.2, rx * 0.03)) + '" stroke-linecap="round"/>');
    g.push('<path d="' + arc(0, 0, rx * 0.945, ry * 0.945, 14, 102) + '" fill="none" stroke="' + t.rim2 + '" stroke-opacity="0.72" stroke-width="' + r1(Math.max(1.4, rx * 0.036)) + '" stroke-linecap="round"/>');
    g.push('<circle cx="' + r1(-rx * 0.5) + '" cy="' + r1(-ry * 0.46) + '" r="' + r1(Math.max(1.6, rx * 0.055)) + '" fill="#ffffff" fill-opacity="0.92"/>');
    const base = r1(fs * 0.355);
    g.push('<text x="0" y="' + r1(base + Math.max(1.5, fs * 0.03)) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="' + fs + '" font-weight="700" fill="#240a48" fill-opacity="0.55">' + esc(label) + '</text>');
    g.push('<text x="0" y="' + base + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="' + fs + '" font-weight="700" fill="#ffffff">' + esc(label) + '</text>');
    g.push('</g>');
    return g.join('');
  };

  add(defs.join(''));
  add('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#0b0b0b"/>');

  if (m) {
    add('<ellipse cx="80" cy="300" rx="240" ry="310" fill="url(#' + P + 'amb-v)"/>');
    add('<ellipse cx="300" cy="610" rx="230" ry="200" fill="url(#' + P + 'amb-p)"/>');

    add(txt(18, 34, 'WORKED CHARGE · DEEPSEEK V4 PRO', 14, '#c4b5fd', 700, 'start', true));
    add(txt(18, 70, 'Why this turn', 28, '#f9f6ff', 700));
    add(txt(18, 103, 'costs 30 credits', 28, '#f9f6ff', 700));
    add(txt(18, 128, 'Rates are credits per 1M tokens', 14.5, '#9d93bd', 500));

    add(star(326, 84, 5, '#f5d0fe', 0.85));
    add(star(322, 180, 4, '#fbcfe8', 0.8));
    add(star(326, 342, 4, '#f0abfc', 0.75));
    add(star(26, 480, 4, '#e9d5ff', 0.75));
    add(star(332, 504, 5, '#ffffff', 0.8));

    add('<g data-part="0">' + coin(72, 206, 52, 38, 12, -5, 'v', '20', 46) +
      txt(142, 190, 'Fresh input', 18, '#ffffff', 700) +
      txt(142, 212, '20k tokens × 1,000', 14.5, '#c6bbe3', 500) +
      txt(142, 237, '20 credits', 16, '#eedcff', 700) + '</g>');

    add(txt(72, 283, '+', 28, '#9a8fc0', 500, 'middle'));

    add('<g data-part="1">' + coin(72, 322, 44, 32, 10, 5, 'p', '8', 42) +
      txt(142, 306, 'Cache read', 18, '#ffffff', 700) +
      txt(142, 328, '80k tokens × 100', 14.5, '#c6bbe3', 500) +
      txt(142, 353, '8 credits', 16, '#f6dcff', 700) + '</g>');

    add(txt(72, 394, '+', 28, '#9a8fc0', 500, 'middle'));

    add('<g data-part="2">' + coin(72, 430, 35, 26, 8, -4, 'r', '2', 36) +
      txt(142, 414, 'Output', 18, '#ffffff', 700) +
      txt(142, 436, '2k tokens × 1,000', 14.5, '#c6bbe3', 500) +
      txt(142, 461, '2 credits', 16, '#ffdde8', 700) + '</g>');

    add(txt(72, 503, '=', 28, '#c0aeff', 600, 'middle'));

    add('<g data-part="3">');
    add('<ellipse cx="180" cy="616" rx="215" ry="140" fill="url(#' + P + 'panelglow)"/>');
    add('<rect x="18" y="522" width="324" height="188" rx="20" fill="url(#' + P + 'panel)" stroke="#a78bfa" stroke-width="1.5" stroke-opacity="0.85" class="story-accent"/>');
    add('<circle cx="50" cy="549" r="16" fill="#1b1038" stroke="#8b7cf6" stroke-opacity="0.6" stroke-width="1.2"/>');
    add(u.art('coins', 38, 537, 24));
    add(txt(74, 555, 'TOTAL CHARGE', 14, '#c9b8ff', 700, 'start', true));
    add(txt(324, 555, 'DeepSeek V4 Pro', 14, '#a79bc9', 600, 'end'));
    add(txt(34, 616, '30', 56, '#ffffff', 700));
    add(txt(108, 614, 'credits', 22, '#f0ddff', 600));
    add('<line x1="34" y1="630" x2="324" y2="630" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1"/>');
    add(txt(34, 654, '20M + 8M + 2M = 30M', 14.5, '#cdbdf2', 500, 'start', true));
    add(txt(34, 678, '30,000,000 ÷ 1,000,000 = 30', 14.5, '#ffffff', 700, 'start', true));
    add('</g>');
  } else {
    add('<ellipse cx="250" cy="252" rx="430" ry="250" fill="url(#' + P + 'amb-v)"/>');
    add('<ellipse cx="860" cy="228" rx="370" ry="262" fill="url(#' + P + 'amb-p)"/>');

    add(txt(48, 38, 'WORKED CHARGE · DEEPSEEK V4 PRO', 15, '#c4b5fd', 700, 'start', true));
    add(txt(48, 74, 'Why this turn costs 30 credits', 26, '#f9f6ff', 700));
    add(txt(1032, 40, 'Rates are credits per 1M tokens', 17, '#b9afd9', 600, 'end'));
    add(txt(1032, 64, '1,000 in · 100 cache read · 1,000 out', 17, '#9188b0', 500, 'end'));

    add(star(72, 150, 7, '#f5d0fe', 0.85));
    add(star(300, 158, 5, '#fbcfe8', 0.8));
    add(star(436, 166, 5, '#f0abfc', 0.75));
    add(star(570, 190, 6, '#ffffff', 0.85));
    add(star(646, 154, 4, '#e9d5ff', 0.8));
    add(star(1004, 88, 5, '#f5d0fe', 0.85));

    add('<rect x="54" y="289" width="580" height="1.5" fill="url(#' + P + 'line)"/>');

    add('<g data-part="0">' + coin(134, 218, 76, 54, 16, -6, 'v', '20', 64) +
      txt(134, 330, 'Fresh input', 20, '#ffffff', 700, 'middle') +
      txt(134, 356, '20k tokens × 1,000', 17, '#c6bbe3', 500, 'middle') + '</g>');

    add(txt(247, 238, '+', 32, '#9a8fc0', 500, 'middle'));

    add('<g data-part="1">' + coin(338, 236, 54, 39, 13, 6, 'p', '8', 50) +
      txt(338, 330, 'Cache read', 20, '#ffffff', 700, 'middle') +
      txt(338, 356, '80k tokens × 100', 17, '#c6bbe3', 500, 'middle') + '</g>');

    add(txt(435, 254, '+', 32, '#9a8fc0', 500, 'middle'));

    add('<g data-part="2">' + coin(516, 250, 38, 28, 10, -5, 'r', '2', 40) +
      txt(516, 330, 'Output', 20, '#ffffff', 700, 'middle') +
      txt(516, 356, '2k tokens × 1,000', 17, '#c6bbe3', 500, 'middle') + '</g>');

    add(txt(612, 246, '=', 32, '#c0aeff', 600, 'middle'));

    add('<g data-part="3">');
    add('<ellipse cx="858" cy="222" rx="230" ry="168" fill="url(#' + P + 'panelglow)"/>');
    add('<rect x="684" y="104" width="348" height="232" rx="22" fill="url(#' + P + 'panel)" stroke="#a78bfa" stroke-width="1.5" stroke-opacity="0.85" class="story-accent"/>');
    add('<circle cx="717" cy="132" r="17" fill="#1b1038" stroke="#8b7cf6" stroke-opacity="0.6" stroke-width="1.2"/>');
    add(u.art('coins', 705, 120, 24));
    add(txt(742, 139, 'TOTAL CHARGE', 15.5, '#c9b8ff', 700, 'start', true));
    add(txt(1012, 139, 'DeepSeek V4 Pro', 14, '#9a8fbd', 700, 'end', true));
    add(txt(704, 216, '30', 68, '#ffffff', 700));
    add(txt(794, 214, 'credits', 24, '#f0ddff', 600));
    add('<line x1="704" y1="234" x2="1012" y2="234" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1"/>');
    add(txt(704, 262, '20,000,000 + 8,000,000', 17, '#cdbdf2', 500, 'start', true));
    add(txt(704, 285, '+ 2,000,000 = 30,000,000', 17, '#cdbdf2', 500, 'start', true));
    add(txt(704, 308, '30,000,000 ÷ 1,000,000 = 30', 17, '#ffffff', 700, 'start', true));
    add('</g>');

    add('<circle cx="55" cy="418" r="4" fill="#c084fc"/>');
    add(txt(70, 424, 'Cache reads cost a tenth of input — 80k cached tokens add just 8 credits.', 18, '#d3c9ec', 500));
  }

  return { kind: 'credit-coins', svg: out.join(''), height: H };
})
};

export default overrides;
