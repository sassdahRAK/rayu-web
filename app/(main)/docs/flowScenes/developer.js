/* Adapted from the RayuCode Field guide scene module "developer"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
  /* Developer lane: 06 CLI reference, 26 skills, 27 MCP, 28 subagents, 29 hooks, 30 headless & CI.
     One custom, purpose-built SVG scene per flow record (desktop 1080w, mobile 360w). */
  const W=m?360:1080, text=u.text, box=u.box, art=u.art, esc=u.esc;
  const P=(i,inner)=>`<g data-part="${i}">${inner}</g>`;
  const A=(x,y,w,h,r,fill,stroke,sw)=>`<rect class="story-accent" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw||1.8}"/>`;
  const AR=(x,y,w,h,r,fill)=>`<rect class="story-accent" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const tw=(s,size,mono,weight)=>{const f=mono?0.6:(weight>=700?0.565:0.53);return String(s).length*size*f;};
  const tr=(s,size,maxW,mono,weight)=>{s=String(s);if(tw(s,size,mono,weight)<=maxW)return s;let n=s;while(n.length>1&&tw(n+'…',size,mono,weight)>maxW)n=n.slice(0,-1);return n.replace(/[\s,;:·\/-]+$/,'')+'…';};
  const wrap=(s,size,maxW,mono,maxLines,weight)=>{
    const cw=(mono?0.6:(weight>=700?0.565:0.53))*size, max=Math.max(2,Math.floor(maxW/cw)), ws=String(s).split(/\s+/), out=[]; let cur='';
    for(let w of ws){
      while(w.length>max){ if(cur){out.push(cur);cur='';} out.push(w.slice(0,max)); w=w.slice(max); }
      if(!cur)cur=w; else if((cur+' '+w).length<=max)cur+=' '+w; else {out.push(cur);cur=w;}
    }
    if(cur)out.push(cur);
    if(out.length>maxLines){const kept=out.slice(0,maxLines);kept[maxLines-1]=tr(kept[maxLines-1]+' '+out.slice(maxLines).join(' '),size,maxW,mono,weight);return kept;}
    return out;
  };
  const TL=(x,y,s,size,fill,weight,anchor,mono,maxW,maxLines,lh)=>{
    const arr=wrap(s,size,maxW,mono||false,maxLines||1,weight||500);
    return arr.map((l,i)=>text(x,y+i*(lh||Math.round(size*1.25)),l,size,fill||'#f5f3ef',weight||500,anchor||'start',!!mono)).join('');
  };
  const t=(x,y,v,sz,fl,wt,an,mono)=>text(x,y,v,sz==null?16:sz,fl||'#f5f3ef',wt||500,an||'start',!!mono);
  const ln=(x1,y1,x2,y2,c,sw,dash)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${sw||2}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;
  const cv=(x1,y1,x2,y2,c,sw,dash)=>{const mx=(x1+x2)/2;return `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${sw||2}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;};
  const chv=(x1,y1,x2,y2,c,sw,dash)=>{const my=(y1+y2)/2;return `<path d="M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${sw||2}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;};
  const tri=(x,y,dir,c,s)=>{s=s||7;const p=dir==='r'?`${x},${y} ${x-s},${y-s*0.58} ${x-s},${y+s*0.58}`:dir==='l'?`${x},${y} ${x+s},${y-s*0.58} ${x+s},${y+s*0.58}`:dir==='d'?`${x},${y} ${x-s*0.58},${y-s} ${x+s*0.58},${y-s}`:`${x},${y} ${x-s*0.58},${y+s} ${x+s*0.58},${y+s}`;return `<polygon points="${p}" fill="${c}"/>`;};
  const rt=(x,y,rot,c)=>`<path d="M${x-6} ${y+5} L${x} ${y-4} L${x+6} ${y+5}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${rot||0} ${x} ${y})"/>`;
  const bar=(x,y,w,fill)=>box(x,y,w,38,fill,16)+`<rect x="${x}" y="${y+20}" width="${w}" height="18" fill="${fill}"/>`;
  const wdots=(x,y)=>`<circle cx="${x}" cy="${y}" r="5" fill="#da8282"/><circle cx="${x+17}" cy="${y}" r="5" fill="#cea948"/><circle cx="${x+34}" cy="${y}" r="5" fill="#4eb18d"/>`;
  const pillW=(s,size,pad,mono,weight)=>Math.ceil(tw(s,size,mono,weight)*1.07)+pad*2+2;
  const pill=(x,y,label,fill,txt,size,pad,mono,weight,stroke)=>{
    pad=pad==null?9:pad; size=size||12; const w=pillW(label,size,pad,mono,weight), h=Math.round(size*2.05);
    return box(x,y,w,h,fill,Math.round(h/2),stroke||'none')+text(x+w/2,y+h/2+size*0.36,label,size,txt||'#f5f3ef',weight||700,'middle',!!mono);
  };
  const tick=(x,y,c,s)=>{s=s||10;return `<path d="M${x-s*0.55} ${y} L${x-s*0.1} ${y+s*0.45} L${x+s*0.6} ${y-s*0.45}" fill="none" stroke="${c}" stroke-width="${Math.max(2,s*0.24)}" stroke-linecap="round" stroke-linejoin="round"/>`;};
  const lock=(x,y,c)=>`<rect x="${x-8}" y="${y-2}" width="16" height="12" rx="2.5" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M${x-4.5} ${y-3} v-3.5 a4.5 4.5 0 0 1 9 0 V${y-3}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
  const dots3=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="3.4" fill="${c}"/><circle cx="${x+14}" cy="${y}" r="3.4" fill="${c}"/><circle cx="${x+28}" cy="${y}" r="3.4" fill="${c}"/>`;
  const cross=(x,y,c,s)=>{s=s||8;return `<path d="M${x-s} ${y-s} L${x+s} ${y+s} M${x+s} ${y-s} L${x-s} ${y+s}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;};
  const playT=(x,y,c,s)=>{s=s||8;return `<polygon points="${x-s*0.6},${y-s} ${x+s},${y} ${x-s*0.6},${y+s}" fill="${c}"/>`;};
  const S={};

  /* ======================= 06 · CLI reference ======================= */
  S['cli-commands']=(m)=>{
    const K='06 · CLI REFERENCE', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae';
    if(m){
      let s=t(16,26,K,11,AC,700,'start',true)+t(16,52,'One binary, five families',20,'#f5f3ef',700);
      s+=P(0,A(16,68,328,140,16,PN,AC)+wdots(32,88)+art('terminal',284,110,44)+
        t(30,124,'$ rayu',18,AC,700,'start',true)+t(30,150,'rayu [OPTIONS] [COMMAND]',13.5,'#d5d2cd',500,'start',true)+
        t(30,180,'5 command families',15,'#f5f3ef',700)+t(30,198,'pick a group below',12.5,MUTE,500));
      d.nodes.slice(1).forEach((n,i)=>{const y=222+i*102;
        s+=P(i+1,A(16,y,328,90,14,PN,LN)+AR(16,y+14,5,62,2.5,AC)+art(n.icon,28,y+24,42)+
          t(82,y+36,n.title,17,'#f5f3ef',700)+TL(82,y+62,n.subtitle,12.5,'#a0e0d3',500,'start',true,236,2,17)+
          `<circle cx="326" cy="${y+24}" r="10" fill="#202d36"/>`+t(326,y+28.5,String(i+1),10.5,AC,700,'middle',true));
      });
      return {kind:'cli-command-console',svg:s,height:742};
    }
    let s=t(40,36,K+' · ONE BINARY',12,AC,700,'start',true)+t(40,66,'Five command families live under one rayu binary',26,'#f5f3ef',700);
    const ys=d.nodes.slice(1).map((n,i)=>96+i*70+29);
    ln(392,263,424,263,'#4c7372',2.4); ln(424,ys[0],424,ys[4],'#4c7372',2.4);
    ys.forEach((y,i)=>{ s+=ln(424,y,464,y,'#4c7372',2.4)+`<circle cx="468" cy="${y}" r="4" fill="${AC}"/>`; });
    s+=tri(474,ys[4],'r',AC,7);
    // console
    s+=P(0,A(40,96,352,334,16,PN,AC)+bar(40,96,352,'#1f1e24')+wdots(62,115)+
      t(128,120,'rayu — terminal',12,MUTE,500,'start',true)+
      t(64,182,'$',21,AC,700,'start',true)+t(86,182,'rayu',21,'#f5f3ef',700,'start',true)+
      t(64,216,'Usage:',14,MUTE,500,'start',true)+
      t(64,242,'rayu [OPTIONS] [COMMAND]',16,'#edebe5',700,'start',true)+
      ln(64,264,368,264,'#2e2c35',1.5)+
      t(64,300,'5 command families',21,'#f5f3ef',700)+
      t(64,326,'each group has its own command set',14,MUTE,500)+
      `<rect x="64" y="348" width="12" height="20" rx="2" fill="${AC}"/>`+
      art('terminal',300,336,68)+
      pill(64,384,'rayu --help', '#202d36', AC, 13, 10, true, 700));
    // rows
    d.nodes.slice(1).forEach((n,i)=>{const y=96+i*70;
      s+=P(i+1,A(470,y,570,58,13,'#1c1b20',LN)+`<rect x="470" y="${y+12}" width="5" height="34" rx="2.5" fill="${AC}"/>`+
        t(492,y+35,String(i+1).padStart(2,'0'),12,'#868279',700,'start',true)+
        art(n.icon,512,y+11,36)+
        t(562,y+25,n.title,19,'#f5f3ef',700)+
        t(562,y+47,tr(n.subtitle,15,430,true),14.5,'#a0e0d3',500,'start',true)+
        `<path d="M1016 ${y+21} l6 8 l-6 8" fill="none" stroke="#868279" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
    });
    return {kind:'cli-command-console',svg:s,height:470};
  };

  S['operations-cli-isolated-daemon']=(m)=>{
    const K='ISOLATED DAEMON MODE', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae', GOLD='#cea948';
    if(m){
      let s=t(16,26,'06 · CLI · '+K,11,AC,700,'start',true)+t(16,52,'Own daemon, name and socket',19,'#f5f3ef',700);
      s+=P(0,A(44,72,272,138,18,'#1f1d23',AC,2)+art('server',154,84,50)+t(180,150,'Isolated daemon',17,'#f5f3ef',700,'middle')+t(180,174,'rayu serve',14,AC,700,'middle',true)+pill(140,182,'own socket', '#202d36', AC, 11, 7, true));
      const rows=[
        {y:228,h:62},{y:300,h:78},{y:388,h:60},{y:458,h:60},{y:528,h:74}
      ];
      ln(180,210,180,528,'#3b5b5d',2.2);
      d.nodes.slice(1).forEach((n,i)=>{const r=rows[i];
        s+=`<circle cx="180" cy="${r.y}" r="4.5" fill="${AC}"/>`+ln(180,r.y,20,r.y,'#3b5b5d',2.2, '4 5');
        s+=P(i+1,A(20,r.y+8,320,r.h,14,PN,(i===1?AC:i===4?GOLD:LN))+
          art(n.icon,30,r.y+18,36)+
          t(78,r.y+32,n.title,16,'#f5f3ef',700)+
          TL(78,r.y+54,n.subtitle,13.5,(i===1?GOLD:i===2?'#e0ddd7':'#a0e0d3'),500,'start',true,250,2,17));
      });
      return {kind:'daemon-socket-map',svg:s,height:620};
    }
    let s=t(40,36,'06 · CLI REFERENCE · '+K,12,AC,700,'start',true)+t(40,66,'An isolated daemon: its own name, product and sockets',26,'#f5f3ef',700);
    s+=box(40,90,1000,358,'#1a191e',22,'#302d36');
    s+=`<rect x="56" y="104" width="968" height="330" rx="16" fill="none" stroke="#24232a" stroke-width="1.6" stroke-dasharray="3 9"/>`;
    s+=t(74,124,'ISOLATED INSTANCE BOUNDARY',11,'#868279',700,'start',true);
    // connectors
    s+=cv(340,151,420,196,'#4c7372',2.4)+cv(736,162,660,196,'#4c7372',2.4)+cv(350,364,424,400,'#4c7372',2.4)+cv(730,364,656,400,'#4c7372',2.4)+chv(540,372,540,322,'#4c7372',2.4,'6 7');
    // 0 daemon
    s+=P(0,A(420,166,240,156,18,'#1f1d23',AC,2)+art('server',516,178,48)+
      t(540,252,'Isolated daemon',20,'#f5f3ef',700,'middle')+t(540,276,'rayu serve',15,AC,700,'middle',true)+
      pill(480,288,'private socket', '#202d36', AC, 11.5, 9, true));
    // 1 server name
    s+=P(1,A(70,118,270,66,13,PN,AC)+t(86,141,'SERVER NAME',11,GOLD,700,'start',true)+t(86,168,'--server-name <NAME>',16,'#f5f3ef',700,'start',true)+art('settings',296,132,36));
    // 2 product type
    s+=P(2,A(736,110,280,96,13,PN,LN)+t(752,134,'PRODUCT TYPE',11,AC,700,'start',true)+
      pill(752,146,'cli','#202d36','#e0ddd7',13,14,true)+pill(816,146,'vscode','#202d36','#e0ddd7',13,12,true)+pill(900,146,'desktop','#202d36','#e0ddd7',13,12,true)+
      t(752,192,'labels which surface this daemon serves',12.5,MUTE,500));
    // 3 custom socket
    s+=P(3,A(70,322,280,86,13,PN,LN)+t(86,346,'CUSTOM SOCKET',11,AC,700,'start',true)+t(86,372,'rayu --socket <PATH>',16,'#f5f3ef',700,'start',true)+t(86,393,'where clients find this daemon',12.5,MUTE,500)+art('plug',310,336,36));
    // 4 debug socket
    s+=P(4,A(730,322,280,86,13,PN,LN)+t(746,346,'DEBUG SOCKET',11,GOLD,700,'start',true)+t(746,372,'--debug-socket',16,'#f5f3ef',700,'start',true)+t(746,393,'separate socket for debugging',12.5,MUTE,500)+art('tool',968,336,36));
    // 5 attach client
    s+=P(5,A(424,372,232,54,13,'#1a262b',AC)+art('link',440,381,34)+t(486,396,'Attach client',17,'#f5f3ef',700)+t(486,416,'rayu connect',13.5,AC,700,'start',true));
    return {kind:'daemon-socket-map',svg:s,height:470};
  };

  S['operations-cli-api-bridge-modes']=(m)=>{
    const K='LOCAL API BRIDGE', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae', BLUE='#92c1d8';
    if(m){
      let s=t(16,26,'06 · CLI · '+K,11,AC,700,'start',true)+t(16,52,'One bridge, three ways in',20,'#f5f3ef',700);
      s+=P(0,A(20,68,320,138,16,'#1f1d23',AC)+art('plug',38,84,44)+t(96,106,'Local JSON-RPC bridge',17,'#f5f3ef',700)+t(96,128,'rayu api-bridge',13.5,AC,700,'start',true)+t(96,150,'{ jsonrpc, method, params }',12.5,BLUE,500,'start',true)+pill(38,172,'alias: rayu api', '#202d36', AC, 12, 9, true));
      s+=P(5,A(44,224,276,58,13,'#1a262b',AC)+t(64,248,'Shared endpoint',15,'#f5f3ef',700)+t(64,270,'rayu-api.sock',13.5,AC,700,'start',true)+`<circle cx="294" cy="253" r="14" fill="#202d36"/>`+dots3(281,253,'#72cbbd'));
      ln(180,206,180,224,'#3b5b5d',2.2);
      const items=d.nodes.slice(1,5);
      items.forEach((n,i)=>{const y=300+i*102;
        ln(20,y+46,20,y+100,'#3b5b5d',2.2,'4 5'); ln(20,y+46,44,y+46,'#3b5b5d',2.2,'4 5');
        s+=P(i+1,A(44,y,296,88,14,PN,(i===2?AC:i===0?BLUE:LN))+`<rect x="44" y="${y+14}" width="5" height="60" rx="2.5" fill="${i===2?AC:(i%2?'#92c1d8':'#afb7e2')}"/>`+
          art(n.icon,62,y+24,40)+t(114,y+36,n.title,16,'#f5f3ef',700)+TL(114,y+60,n.subtitle,13.5,'#a0e0d3',500,'start',true,212,2,17));
      });
      return {kind:'jsonrpc-bridge-wiring',svg:s,height:726};
    }
    let s=t(40,36,'06 · CLI REFERENCE · '+K,12,AC,700,'start',true)+t(40,66,'One local JSON-RPC bridge, reachable over socket or stdio',26,'#f5f3ef',700);
    // connectors
    s+=cv(320,151,410,202,'#4c7372',2.4)+cv(320,354,410,270,'#4c7372',2.4)+cv(760,158,660,210,'#4c7372',2.4)+cv(760,360,660,268,'#4c7372',2.4)+chv(535,300,535,356,'#4c7372',2.4,'6 7');
    s+=P(0,A(410,150,250,150,18,'#1f1d23',AC,2)+art('plug',511,160,48)+
      t(535,238,'Local JSON-RPC bridge',19,'#f5f3ef',700,'middle')+t(535,262,'rayu api-bridge',15,AC,700,'middle',true)+
      t(535,286,'{ jsonrpc, method, params }',12.5,BLUE,500,'middle',true));
    // 1 custom socket
    s+=P(1,A(60,118,260,68,13,PN,BLUE)+t(76,142,'CUSTOM SOCKET',11,BLUE,700,'start',true)+t(76,170,'--api-socket <PATH>',16,'#f5f3ef',700,'start',true)+art('server',282,134,36));
    // 2 product tag
    s+=P(2,A(60,320,260,70,13,PN,LN)+t(76,344,'PRODUCT TAG',11,AC,700,'start',true)+t(76,372,'--product <NAME>',16,'#f5f3ef',700,'start',true)+t(76,392,'tags the connected surface',12.5,MUTE,500)+art('layers',282,334,36));
    // 3 stdio
    s+=P(3,A(760,112,260,92,13,PN,LN)+t(776,136,'SINGLE STDIO IPC',11,AC,700,'start',true)+t(776,164,'--stdio (Unix)',16,'#f5f3ef',700,'start',true)+
      ln(776,184,940,184,'#4c7372',2.4)+tri(800,184,'r',AC,6)+tri(916,184,'l',AC,6)+`<text x="860" y="180" text-anchor="middle" font-family="Courier New, monospace" font-size="12" fill="${MUTE}">stdin ⇄ stdout</text>`);
    // 4 SDK consumer
    s+=P(4,A(760,320,260,90,13,PN,LN)+t(776,344,'SDK CONSUMER',11,BLUE,700,'start',true)+t(776,372,'@rayu-dev/rayucode-sdk',15,'#f5f3ef',700,'start',true)+t(776,394,'talks JSON-RPC to the bridge',12.5,MUTE,500)+art('code',968,334,36));
    // 5 shared endpoint
    s+=P(5,A(412,356,246,58,13,'#1a262b',AC)+t(430,382,'Shared endpoint',16,'#f5f3ef',700)+t(430,404,'rayu-api.sock',14,AC,700,'start',true)+`<circle cx="626" cy="385" r="15" fill="#202d36"/>`+dots3(612,385,'#72cbbd'));
    return {kind:'jsonrpc-bridge-wiring',svg:s,height:480};
  };

  S['operations-cli-login-scripted']=(m)=>{
    const K='SCRIPTED BROWSER LOGIN', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae', GOLD='#cea948', BLUE='#92c1d8';
    if(m){
      let s=t(16,26,'06 · CLI · '+K,11,AC,700,'start',true)+t(16,52,'Print, approve, send proof',20,'#f5f3ef',700);
      s+=ln(28,98,28,610,'#3b5b5d',2.4,'5 7');
      const cards=[{y:80,h:128},{y:224,h:132},{y:372,h:112},{y:500,h:112}], cols=[AC,AC,BLUE,GOLD];
      d.nodes.forEach((n,i)=>{const c=cards[i], col=cols[i]; let body='';
        if(i===0)body=t(66,c.y+76,n.subtitle,14,AC,700,'start',true)+t(66,c.y+102,'$ rayu login --print-auth-url',12.5,AC,700,'start',true);
        else if(i===1)body=box(66,c.y+70,104,32,'#202d36',8,AC)+t(118,c.y+91,'Approve',13.5,AC,700,'middle')+t(182,c.y+91,'in your browser',12.5,MUTE,500);
        else if(i===2)body=t(66,c.y+76,n.subtitle,14,BLUE,700,'start',true)+t(66,c.y+100,'script captures the redirect',12.5,MUTE,500);
        else body=t(66,c.y+76,n.subtitle,14,GOLD,700,'start',true)+t(66,c.y+100,'alternative: code from browser',12.5,MUTE,500);
        s+=`<circle cx="28" cy="${c.y+26}" r="15" fill="#1f1d23" stroke="${col}" stroke-width="2.4"/>`+t(28,c.y+31,String(i+1),13,col,700,'middle',true)+
          P(i,A(52,c.y,292,c.h,14,PN,col)+art(n.icon,66,c.y+18,38)+t(116,c.y+34,tr(n.title,16,206,false,700),16,'#f5f3ef',700)+
            (i===0?t(116,c.y+54,'CLI · --print-auth-url',12,MUTE,500,'start',true):'')+
            (i===1?t(116,c.y+54,'browser step',12,MUTE,500):'')+
            (i===2?t(116,c.y+54,'CLI · finish flag',12,MUTE,500,'start',true):'')+
            (i===3?t(116,c.y+54,'CLI · alternative flag',12,MUTE,500,'start',true):'')+body);
      });
      s+=TL(52,644,'Either finish works: callback URL from the redirect, or the code shown in the browser.',12.5,MUTE,500,'start',false,290,2,17);
      return {kind:'login-timeline',svg:s,height:676};
    }
    let s=t(40,36,'06 · CLI REFERENCE · '+K,12,AC,700,'start',true)+t(40,66,'Scripted sign-in: print the URL, approve in a browser, send back proof',26,'#f5f3ef',700);
    const xs=[40,300,560,820], cw=220, cy=106, chh=190, cx=[150,410,670,930], cols=[AC,AC,BLUE,GOLD];
    const labels=['print URL','approve in browser','send callback URL','or use auth code'];
    s+=`<path d="M410 ${cy} L410 88 L930 88 L930 ${cy-4}" fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-dasharray="6 7" stroke-linecap="round"/>`+tri(930,cy,'d',GOLD,7)+
       box(646,76,48,24,'#25221b',12,GOLD)+t(670,93,'or',12.5,GOLD,700,'middle',true);
    s+=ln(262,201,294,201,'#4c7372',2.4)+tri(298,201,'r',AC,7)+ln(522,201,554,201,'#4c7372',2.4)+tri(558,201,'r',AC,7);
    s+=ln(80,360,1000,360,'#3b5b5d',2.4,'2 8');
    d.nodes.forEach((n,i)=>{const col=cols[i]; let body='';
      if(i===0)body=t(xs[i]+18,cy+146,'$',15,AC,700,'start',true)+t(xs[i]+34,cy+146,'rayu login',15,'#f5f3ef',700,'start',true)+t(xs[i]+18,cy+170,'--print-auth-url',14.5,AC,700,'start',true);

      else if(i===1)body=box(xs[i]+18,cy+130,cw-36,34,'#202d36',9,AC)+t(cx[i],cy+152,'Approve the sign-in',15,AC,700,'middle')+t(cx[i],cy+182,'browser holds your session',12.5,MUTE,500,'middle');
      else if(i===2)body=t(xs[i]+18,cy+146,'--callback-url <URL>',15,'#edebe5',700,'start',true)+t(xs[i]+18,cy+172,'script captures the redirect',12.5,MUTE,500);
      else body=t(xs[i]+18,cy+146,'--auth-code <CODE>',15,'#edebe5',700,'start',true)+t(xs[i]+18,cy+172,'code shown in the browser',12.5,MUTE,500);
      s+=P(i,A(xs[i],cy,cw,chh,15,PN,col)+art(n.icon,xs[i]+18,cy+14,40)+
        `<circle cx="${xs[i]+cw-26}" cy="${cy+26}" r="14" fill="#1f1d23" stroke="${col}" stroke-width="2"/>`+t(xs[i]+cw-26,cy+30.5,String(i+1),11,col,700,'middle',true)+
        t(xs[i]+18,cy+82,tr(n.title,17.5,cw-36,false,700),17.5,'#f5f3ef',700)+
        t(xs[i]+18,cy+104,tr(n.subtitle,12.5,cw-36,false,500),12.5,MUTE,500)+
        ln(xs[i]+18,cy+118,xs[i]+cw-18,cy+118,'#2e2c35',1.5)+body)+
        `<circle cx="${cx[i]}" cy="360" r="16" fill="#1f1d23" stroke="${col}" stroke-width="2.6"/>`+t(cx[i],365.5,String(i+1),13,col,700,'middle',true)+t(cx[i],398,labels[i],14,col,700,'middle');
    });
    s+=box(40,430,1000,46,'#1c1b20',12,'#302d36')+t(62,459,'Both finish flags close the same loop:',14,MUTE,500)+t(372,459,'--callback-url <URL>',15,BLUE,700,'start',true)+t(590,459,'or',13,GOLD,700,'middle')+t(620,459,'--auth-code <CODE>',15,GOLD,700,'start',true);
    return {kind:'login-timeline',svg:s,height:490};
  };

  S['operations-cli-pair-devices']=(m)=>{
    const K='PAIR & REVOKE DEVICES', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae', GOLD='#cea948', RED='#e7aaaa';
    if(m){
      let s=t(16,26,'06 · CLI · '+K,11,AC,700,'start',true)+t(16,52,'Issue, list, then revoke',20,'#f5f3ef',700);
      const y0=70;
      s+=P(0,A(16,y0,328,128,16,'#1f1d23',AC)+art('phone',32,y0+16,42)+t(88,y0+34,'Pair a remote client',17,'#f5f3ef',700)+TL(88,y0+56,'Web & mobile pairing — start here, then issue a code',12.5,MUTE,500,'start',false,236,2,16)+
        box(32,y0+74,190,38,'#1b1a1f',10,LN)+t(126,y0+99,'rayu pair',15,AC,700,'middle',true)+
        `<rect class="story-accent" x="238" y="${y0+76}" width="90" height="34" rx="8" fill="#202d36" stroke="${AC}" stroke-width="1.6"/>`+dots3(266,y0+93,AC));
      // 1 generate code
      s+=P(1,A(16,212,328,112,14,PN,AC)+art('key',30,228,38)+t(80,244,'Generate a code',16.5,'#f5f3ef',700)+t(80,268,'$ rayu pair',14,AC,700,'start',true)+
        ['•','•','•','–','•','•'].map((c,j)=>box(80+j*36,280,30,32,'#1b1a1f',7,j===3?'#312f38':LN)+t(95+j*36,302,j===3?'-':'•',16,j===3?MUTE:AC,700,'middle',true)).join('')+
        t(312,302,'code',11,MUTE,500,'end',true));
      // 2 list
      s+=P(2,A(16,336,328,120,14,PN,LN)+art('laptop',30,352,38)+t(80,368,'List paired devices',16.5,'#f5f3ef',700)+t(80,392,'$ rayu pair --list',14,AC,700,'start',true)+
        box(80,404,240,20,'#1b1a1f',6)+`<rect x="86" y="412" width="96" height="4" rx="2" fill="#393742"/>`+`<rect x="86" y="402" width="0" height="0" fill="none"/>`+box(80,430,240,16,'#1b1a1f',6)+`<rect x="86" y="436" width="62" height="4" rx="2" fill="#393742"/>`+t(312,392,'laptop · phone',11.5,MUTE,500,'end'));
      // 3 revoke
      s+=P(3,A(16,468,328,104,14,PN,RED)+art('lock',30,484,38)+t(80,500,'Revoke a device',16.5,'#f5f3ef',700)+t(80,524,'$ rayu pair --revoke <TARGET>',13.5,RED,700,'start',true)+t(80,548,'removes one paired device by name or ID',12.5,MUTE,500));
      return {kind:'pair-ticket',svg:s,height:592};
    }
    let s=t(40,36,'06 · CLI REFERENCE · '+K,12,AC,700,'start',true)+t(40,66,'A pairing code links one remote client — and can be cut later',26,'#f5f3ef',700);
    // 0 pair client
    s+=P(0,A(40,102,300,150,16,'#1f1d23',AC)+art('phone',58,120,46)+t(116,138,'Pair a remote client',20,'#f5f3ef',700)+t(116,162,'Web & mobile pairing',14,MUTE,500)+
      box(58,184,128,44,'#1b1a1f',10,LN)+t(122,212,'$ rayu pair',16,AC,700,'middle',true)+
      box(198,184,124,44,'#202d36',10,AC)+t(222,212,'7 2 9',16,AC,700,'start',true)+dots3(284,206,AC));
    // connectors
    s+=cv(340,177,392,177,'#4c7372',2.4)+ln(388,177,388,258,'#4c7372',2.4);
    // 1 generate code
    s+=P(1,A(400,102,300,150,16,'#1c1b20',AC)+art('key',418,120,42)+t(472,138,'Generate a code',19,'#f5f3ef',700)+t(472,162,'rayu pair',14.5,AC,700,'start',true)+
      ['•','•','•','-','•','•'].map((c,j)=>box(422+j*42,196,36,38,'#1b1a1f',8,j===3?'#312f38':LN)+t(440+j*42,222,j===3?'-':'•',19,j===3?MUTE:AC,700,'middle',true)).join('')+
      t(682,180,'6-slot code',11.5,MUTE,500,'end'));
    // 2 list devices
    s+=P(2,A(400,276,300,168,16,'#1c1b20',LN)+art('laptop',418,294,40)+t(470,312,'List paired devices',19,'#f5f3ef',700)+t(470,336,'rayu pair --list',14,AC,700,'start',true)+
      box(420,352,260,34,'#1b1a1f',8)+art('phone',428,357,24)+t(464,374,'phone',13.5,'#edebe5',500)+`<rect x="606" y="364" width="58" height="10" rx="5" fill="#312f38"/>`+
      box(420,394,260,34,'#1b1a1f',8)+art('laptop',428,399,24)+t(464,416,'laptop',13.5,'#edebe5',500)+`<rect x="606" y="406" width="58" height="10" rx="5" fill="#312f38"/>`);
    // 3 revoke
    s+=P(3,A(740,102,300,150,16,'#1c1b20',RED)+art('lock',758,120,42)+t(812,138,'Revoke a device',19,'#f5f3ef',700)+t(812,162,'--revoke <TARGET>',14.5,RED,700,'start',true)+
      box(760,186,260,48,'#1b1a1f',10,RED)+t(782,216,'laptop',15,'#edebe5',500)+ln(760,210,1020,210,'#613131',2,'5 5')+cross(992,210,RED,8)+t(800,222,'',1,'#131313'));
    // flow arrows from list to revoke
    s+=cv(700,360,740,210,'#4c7372',2.2,'6 6')+tri(736,222,'d',AC,7);
    // bottom audit strip
    s+=box(740,276,300,168,'#1b191e',16,'#302d36')+t(762,304,'PAIRING LIFECYCLE',11,MUTE,700,'start',true)+
      t(762,338,'1  rayu pair  →  show code',14.5,'#edebe5',700,'start',true)+t(762,370,'2  client redeems the code',14.5,'#edebe5',700,'start',true)+t(762,402,'3  --list shows · --revoke cuts',14.5,'#edebe5',700,'start',true);
    return {kind:'pair-ticket',svg:s,height:470};
  };

  S['operations-cli-companion-tools']=(m)=>{
    const K='COMPANION DESKTOP HELPERS', AC='#72cbbd', PN='#1c1b20', LN='#312f38', MUTE='#b9b6ae', GOLD='#cea948', BLUE='#92c1d8';
    if(m){
      let s=t(16,26,'06 · CLI · '+K,11,AC,700,'start',true)+t(16,52,'Desktop helpers in one CLI',19,'#f5f3ef',700);
      s+=P(0,A(16,68,328,122,16,'#1f1d23',AC)+art('laptop',32,84,44)+t(88,102,'Companion suite',17,'#f5f3ef',700)+t(88,126,'rayu companion',14,AC,700,'start',true)+t(88,150,'dictation, transcripts, hotkeys',12.5,MUTE,500)+
        pill(32,158,'desktop helpers', '#202d36', AC, 11.5, 8, true));
      d.nodes.slice(1).forEach((n,i)=>{const y=204+i*102, col=[AC,GOLD,BLUE,'#e0afe8',AC][i];
        s+=ln(30,y-10,30,y+62,'#3b5b5d',2.2,'4 5');
        s+=P(i+1,A(16,y,328,90,14,PN,col)+`<rect x="16" y="${y+14}" width="5" height="62" rx="2.5" fill="${col}"/>`+art(n.icon,28,y+24,42)+t(82,y+36,n.title,16.5,'#f5f3ef',700)+TL(82,y+60,n.subtitle,13.5,col,700,'start',true,246,1));
      });
      return {kind:'desktop-dock',svg:s,height:730};
    }
    let s=t(40,36,'06 · CLI REFERENCE · '+K,12,AC,700,'start',true)+t(40,66,'A small desktop crew: dictate, inject, detect, trigger, report',26,'#f5f3ef',700);
    // 0 companion suite (menubar + laptop)
    s+=P(0,A(40,102,300,342,18,'#1f1d23',AC)+
      box(40,102,300,42,'#212026',16)+`<rect x="40" y="126" width="300" height="18" fill="#212026"/>`+
      t(60,130,'Companion',14,'#f5f3ef',700)+dots3(246,124,'#72cbbd')+`<circle cx="306" cy="124" r="9" fill="#202d36" stroke="${AC}" stroke-width="1.8"/>`+playT(305,124,AC,4)+
      art('laptop',134,160,112)+
      t(190,310,'Companion suite',21,'#f5f3ef',700,'middle')+t(190,336,'rayu companion',15,AC,700,'middle',true)+
      t(190,366,'one helper family for the desktop',13.5,MUTE,500,'middle')+
      box(66,392,248,36,'#1b1a1f',10,LN)+t(190,415,'dictate · transcript · browser',12.5,AC,500,'middle',true));
    // menubar dropdown items 1..5
    const names=['rayu dictate --type','rayu transcript','rayu browser detect','rayu setup-hotkey','rayu menubar --json'];
    const cols=[AC,GOLD,BLUE,'#e0afe8',AC];
    d.nodes.slice(1).forEach((n,i)=>{const y=104+i*69;
      s+=chv(190,444,388,y+29,'#3b5b5d',2.2,'4 5');
      s+=P(i+1,A(388,y,652,60,13,PN,cols[i])+art(n.icon,402,y+10,40)+
        t(456,y+26,n.title,18.5,'#f5f3ef',700)+t(456,y+48,names[i],14.5,cols[i],700,'start',true)+
        `<path d="M1018 ${y+22} l6 8 l-6 8" fill="none" stroke="#868279" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
    });
    return {kind:'desktop-dock',svg:s,height:470};
  };

  /* ======================= 26 · Skills & plugins ======================= */
  S['skill-locations']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67';
    const cols=['#9485c5','#a999de','#b3a1ee','#e4e1db',AC];
    if(m){
      let s=t(16,26,'26 · SKILLS · WHERE SKILLS LIVE',11,AC,700,'start',true)+t(16,52,'Later folder wins',20,'#f5f3ef',700);
      s+=P(0,A(16,66,328,90,15,'#232128',AC,2)+art('layers',30,82,40)+t(84,100,'Skill sources',17,'#f5f3ef',700)+t(84,124,'Later sources win',14,AC,700,'start',true)+t(84,144,'same skill name → later folder is used',12,'#b5adcf',500));
      s+=ln(180,156,180,170,'#7965ba',2.2)+tri(180,174,'d',AC,6);
      ['HIGHEST','','','','lowest'].forEach((lab,i)=>{});
      d.nodes.slice(1).forEach((n,i)=>{const y=176+i*104;
        s+=P(i+1,A(16,y,328,92,14,PN,i===4?AC:LN)+`<rect x="16" y="${y+14}" width="5" height="64" rx="2.5" fill="${cols[i]}"/>`+
          art(n.icon,30,y+22,40)+t(82,y+34,n.title,16.5,'#f5f3ef',700)+
          TL(82,y+58,n.subtitle,13.5,CY,500,'start',true,238,1)+
          t(82,y+80,i===4?'highest priority (wins)':(i===0?'loaded first — lowest priority':'overridden by later folders'),12,MUTE,500)+
          `<circle cx="326" cy="${y+22}" r="12" fill="#242329"/>`+t(326,y+26.5,String(i+1),11.5,AC,700,'middle',true));
      });
      return {kind:'skill-precedence-stack',svg:s,height:690};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · WHERE SKILLS LIVE',12,AC,700,'start',true)+t(40,66,'Skill folders load in order — later folders win',26,'#f5f3ef',700);
    // target card 0
    s+=P(0,A(728,150,312,190,18,'#232128',AC,2)+art('layers',768,170,54)+
      t(766,238,'Skill sources',22,'#f5f3ef',700)+t(766,264,'Later sources win',16,AC,700,'start',true)+
      TL(766,290,'One skill name resolves to the later folder in the merge order.',13.5,'#b5adcf',500,'start',false,238,2,18)+
      t(766,328,'global → shared → project → claude → plugins',11,AC,500,'start',true));
    const ys=[96,164,232,300,368];
    // trunk and fan to result
    ln(636,124,636,396,'#3e3c47',2.2);
    ys.forEach((y,i)=>{ s+=ln(636,y+27,700,y+27,'#3e3c47',2.2)+`<circle cx="704" cy="${y+27}" r="3.6" fill="${AC}"/>`; });
    s+=cv(700,232,728,232,'#8874ca',2.4)+cv(700,260,728,248,'#8874ca',2.4);
    s+=ln(676,132,676,422,'#8874ca',2.6)+tri(676,126,'u',GOLD,8)+
      `<rect x="668" y="140" width="2" height="0" fill="none"/>`+t(664,86,'later wins',12,GOLD,700,'end');
    d.nodes.slice(1).forEach((n,i)=>{const y=ys[i], x=40+i*10, w=584-i*10;
      s+=P(i+1,A(x,y,w,56,13,i===4?'#222127':PN,i===4?AC:LN)+
        `<rect x="${x}" y="${y+10}" width="5" height="36" rx="2.5" fill="${cols[i]}"/>`+art(n.icon,x+18,y+10,36)+
        t(x+66,y+26,n.title,18,'#f5f3ef',700)+t(x+66,y+46,n.subtitle,14.5,CY,500,'start',true)+
        (i===4?t(x+w-18,y+35,'HIGHEST PRIORITY',11,GOLD,700,'end',true):t(x+w-18,y+35,'override '+(i+1),11,'#756a99',700,'end',true)));
    });
    return {kind:'skill-precedence-stack',svg:s,height:480};
  };

  S['install-invoke-skill']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67';
    const titles=['rayu skills install obsidian','skill_manage reload_all','/skills','/ in the TUI'];
    const notes=['fetches the skill from the catalog','reloads the skill registry','lists what is loaded now','pick obsidian from the slash menu'];
    if(m){
      let s=t(16,26,'26 · SKILLS · INSTALL & INVOKE',11,AC,700,'start',true)+t(16,52,'Install, reload, invoke',20,'#f5f3ef',700);
      s+=ln(28,90,28,640,'#7965ba',2.4,'5 7');
      d.nodes.forEach((n,i)=>{const y=74+i*142, col=[CY,GOLD,AC,'#e0afe8'][i];
        s+=`<circle cx="28" cy="${y+26}" r="15" fill="#232128" stroke="${col}" stroke-width="2.4"/>`+t(28,y+31,String(i+1),13,col,700,'middle',true);
        s+=P(i,A(50,y,294,132,14,PN,col)+art(n.icon,64,y+14,36)+t(110,y+30,tr(n.title,16,212,false,700),16,'#f5f3ef',700)+
          box(64,y+58,266,38,'#1b191e',9,LN)+t(78,y+83,tr(titles[i],14,240,true),14,col,700,'start',true)+
          t(66,y+116,notes[i],12.5,MUTE,500));
      });
      return {kind:'command-rail',svg:s,height:652};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · INSTALL & INVOKE',12,AC,700,'start',true)+t(40,66,'Install from the catalog, reload, confirm, then invoke with /',26,'#f5f3ef',700);
    s+=ln(60,100,1020,100,'#36343e',2,'2 8');
    const xs=[40,292,544,796], cw=232, y=118, h=218, cols=[CY,GOLD,AC,'#e0afe8'];
    [0,1,2].forEach(i=>{ const x=xs[i]+cw+4; s+=tri(x+10,y+112,'r',AC,7); });
    const shortNotes=['fetches it from the catalog','reloads the skill registry','lists what is loaded now','pick it from the slash menu'];
    d.nodes.forEach((n,i)=>{const x=xs[i], col=cols[i]; let body='';
      if(i===0)body=box(x+14,y+96,cw-28,58,'#1b191e',9,LN)+t(x+26,y+118,'$',14,col,700,'start',true)+t(x+40,y+118,'rayu skills',14,col,700,'start',true)+t(x+26,y+140,'install obsidian',14,col,700,'start',true);
      else if(i===1)body=box(x+14,y+96,cw-28,58,'#1b191e',9,LN)+t(x+26,y+118,'skill_manage',14,col,700,'start',true)+t(x+26,y+140,'reload_all',14,col,700,'start',true);
      else if(i===2)body=box(x+14,y+96,cw-28,58,'#1b191e',9,LN)+tick(x+30,y+116,AC,6)+t(x+44,y+121,'obsidian',13.5,'#edebe5',500,'start',true)+tick(x+30,y+137,AC,6)+t(x+44,y+142,'… other loaded skills',13.5,MUTE,500);
      else body=box(x+18,y+96,70,56,'#242329',12,AC)+t(x+53,y+134,'/',32,AC,700,'middle',true)+t(x+102,y+120,'opens the',14,'#edebe5',700)+t(x+102,y+140,'slash menu',14,'#edebe5',700);
      s+=`<circle cx="${x+20}" cy="100" r="13" fill="#232128" stroke="${col}" stroke-width="2.4"/>`+t(x+20,104.5,String(i+1),12,col,700,'middle',true)+
        P(i,A(x,y,cw,h,15,PN,col)+art(n.icon,x+16,y+12,38)+
          t(x+66,y+34,'STEP '+(i+1),11,col,700,'start',true)+
          t(x+16,y+74,tr(n.title,17.5,cw-32,false,700),17.5,'#f5f3ef',700)+
          ln(x+16,y+86,x+cw-16,y+86,'#2e2c35',1.4)+body+
          t(x+16,y+188,shortNotes[i],13,MUTE,500));
    });
    s+=box(40,366,1000,74,'#1b1a1f',14,'#302d36')+t(64,398,'WHY THE ORDER MATTERS',11,GOLD,700,'start',true)+
      t(64,424,'install → registry reload → /skills confirms → the slash menu can now run it',15,'#edebe5',500);
    return {kind:'command-rail',svg:s,height:470};
  };

  S['plugin-bundle']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67', PINK='#d782af';
    const cols=[AC,CY,GOLD,PINK];
    if(m){
      let s=t(16,26,'26 · SKILLS · INSIDE A PLUGIN',11,AC,700,'start',true)+t(16,52,'One plugin, four payloads',20,'#f5f3ef',700);
      s+=P(0,A(16,66,328,108,16,'#232128',AC,2)+art('plug',32,82,46)+t(90,104,'Plugin folder',18,'#f5f3ef',700)+t(90,128,'~/.rayu/plugins',14.5,CY,700,'start',true)+t(90,152,'one installable unit',13,MUTE,500));
      s+=ln(34,174,34,626,'#7965ba',2.2,'5 7');
      d.nodes.slice(1).forEach((n,i)=>{const y=196+i*112, col=cols[i];
        s+=ln(34,y+34,54,y+34,'#7965ba',2.2)+`<circle cx="34" cy="${y+34}" r="5" fill="${col}"/>`;
        s+=P(i+1,A(54,y,290,98,14,PN,col)+art(n.icon,68,y+16,40)+t(120,y+34,n.title,16.5,'#f5f3ef',700)+
          TL(120,y+58,n.subtitle,13.5,col,700,'start',true,206,2,18)+
          t(120,y+84,['bundled inside the plugin folder','packaged with the plugin','shipped with the plugin','included in the package'][i],12,MUTE,500));
      });
      return {kind:'file-tree-anatomy',svg:s,height:654};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · INSIDE A PLUGIN',12,AC,700,'start',true)+t(40,66,'A plugin folder bundles skills, commands, agents and MCP servers',26,'#f5f3ef',700);
    const ys=[96,178,260,342];
    // tree connectors
    ln(330,196,424,196,'#7965ba',2.4); ln(424,ys[0]+32,424,ys[3]+32,'#7965ba',2.4);
    ys.forEach(y=>{ s+=ln(424,y+32,458,y+32,'#7965ba',2.4)+`<circle cx="462" cy="${y+32}" r="4" fill="${AC}"/>`; });
    s+=P(0,A(40,132,290,196,18,'#232128',AC,2)+art('plug',62,150,54)+
      t(64,236,'Plugin folder',22,'#f5f3ef',700)+t(64,264,'~/.rayu/plugins',16,CY,700,'start',true)+
      t(64,290,'one installable unit',13.5,'#b5adcf',500)+pill(64,300,'install once → all pieces arrive','#312f38',AC,11,8,true));
    d.nodes.slice(1).forEach((n,i)=>{const y=ys[i], col=cols[i];
      s+=P(i+1,A(470,y,570,66,13,'#1e1c22'===PN?PN:PN,col)+
        `<rect x="470" y="${y+12}" width="5" height="42" rx="2.5" fill="${col}"/>`+art(n.icon,492,y+13,40)+
        t(546,y+27,n.title,19,'#f5f3ef',700)+t(546,y+49,n.subtitle,14.5,col,500,'start',true));
    });
    return {kind:'file-tree-anatomy',svg:s,height:452};
  };

  S['sessions-skill-anatomy']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67';
    if(m){
      let s=t(16,26,'26 · SKILLS · SKILL ANATOMY',11,AC,700,'start',true)+t(16,52,'Frontmatter loads at startup',19,'#f5f3ef',700);
      s+=P(0,A(16,66,328,246,15,'#1b1a1f',AC)+bar(16,66,328,'#222026')+wdots(34,84)+t(92,89,'SKILL.md',12.5,'#edebe5',700,'start',true)+
        box(30,104,300,74,'#212026',10,AC,1.6)+`<rect x="42" y="118" width="42" height="5" rx="2.5" fill="${AC}"/>`+
        t(42,146,'name: …',14.5,'#f5f3ef',700,'start',true)+t(42,166,'description: …',14.5,'#f5f3ef',700,'start',true)+
        pill(226,116,'startup', '#312f38', AC, 11, 8, true)+
        t(32,206,'# body — steps, rules, tools',14,'#9086af',500,'start',true)+
        box(30,218,300,10,'#24232a',5)+box(30,234,220,10,'#24232a',5)+box(30,250,260,10,'#24232a',5)+
        t(30,296,'frontmatter = name + description · body = instructions',11.5,MUTE,500,'start',false));
      const ys=[324,412,500], hh=[76,76,84];
      d.nodes.slice(1).forEach((n,i)=>{const y=ys[i], col=[CY,AC,GOLD][i];
        s+=ln(28,y-8,28,y+30,'#7965ba',2.2,'4 6')+ln(28,y+30,40,y+30,'#7965ba',2.2,'4 6');
        s+=P(i+1,A(40,y,304,hh[i],13,PN,col)+art(n.icon,52,y+12,36)+t(98,y+30,n.title,16,'#f5f3ef',700)+TL(98,y+52,n.subtitle,13,col,700,'start',true,232,2,17));
      });
      s+=ln(72,590,72,606,'#7965ba',2.2)+t(88,604,'header at startup · body on invoke',12,MUTE,500);
      return {kind:'skillmd-inspector',svg:s,height:630};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · SKILL ANATOMY',12,AC,700,'start',true)+t(40,66,'A skill is a file with a cheap header and a heavy body',26,'#f5f3ef',700);
    // doc 0
    s+=P(0,A(40,96,470,360,16,'#1b1a1f',AC)+bar(40,96,470,'#222026')+wdots(62,115)+t(130,120,'SKILL.md',13,'#edebe5',700,'start',true)+t(490,120,'frontmatter + body',12,MUTE,500,'end',true)+
      box(62,152,426,128,'#212026',12,AC,1.8)+
      t(84,176,'---',15,AC,700,'start',true)+t(84,204,'name: <skill-name>',17,'#f5f3ef',700,'start',true)+t(84,232,'description: <when to use it>',17,'#f5f3ef',700,'start',true)+t(84,260,'---',15,AC,700,'start',true)+
      pill(360,166,'read at startup','#312f38',AC,11.5,9,true)+
      t(62,322,'# body',16,'#9086af',700,'start',true)+box(62,336,380,12,'#24232a',6)+box(62,356,300,12,'#24232a',6)+box(62,376,340,12,'#24232a',6)+
      pill(62,408,'loads only when invoked', '#312f38', GOLD, 12, 9, true)+t(280,425,'steps + allowed-tools',13.5,MUTE,500));
    // connectors
    s+=cv(532,210,568,210,'#7965ba',2.4)+cv(532,330,568,372,'#7965ba',2.4)+chv(800,286,800,320,'#7965ba',2.4)+chv(800,410,800,420,'#7965ba',2.4);
    s+=P(1,A(572,106,468,90,14,PN,CY)+art('clock',590,120,42)+t(648,138,'Loaded at startup',19,'#f5f3ef',700)+t(648,162,'frontmatter only — idle skills cost almost nothing',14.5,CY,500));
    s+=P(2,A(572,214,468,86,14,PN,AC)+art('terminal',590,228,42)+t(648,246,'Invoke with /name',19,'#f5f3ef',700)+t(648,270,'or description match in plain language',14.5,AC,500));
    s+=P(3,A(572,322,468,110,14,PN,GOLD)+art('play',590,338,42)+t(648,358,'Body loads and runs',19,'#f5f3ef',700)+t(648,382,'allowed-tools apply while it is active',14.5,GOLD,500)+
      t(648,406,'the expensive instructions enter context on demand',13,MUTE,500));
    s+=ln(806,418,806,432,'#7965ba',2.4)+t(806,448,'startup cost = header only; body arrives on invoke',13.5,MUTE,500,'middle');
    return {kind:'skillmd-inspector',svg:s,height:482};
  };

  S['sessions-skill-vs-instruction']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67', PINK='#d782af';
    if(m){
      let s=t(16,26,'26 · SKILLS · SKILL OR INSTRUCTION FILE?',11,AC,700,'start',true)+t(16,52,'Rule or workflow?',20,'#f5f3ef',700);
      s+=P(0,A(16,68,328,102,15,'#232128',AC,2)+art('search',30,84,42)+t(86,102,'Guidance to add',17,'#f5f3ef',700)+t(86,126,'Is it a rule or a workflow?',13.5,MUTE,500)+
        pill(86,136,'every turn vs. on demand', '#312f38', AC, 11, 8, true));
      s+=ln(180,170,180,192,'#7965ba',2.2)+tri(180,196,'d',CY,6)+t(194,190,'EVERY TURN → INSTRUCTION',11,CY,700,'start',true);
      s+=P(1,A(16,200,328,96,14,PN,CY)+art('document',30,216,40)+t(84,232,'Every-turn rule',16.5,'#f5f3ef',700)+t(84,256,'AGENTS.md or RAYU.md',14,CY,700,'start',true)+t(84,278,'always in context',12.5,MUTE,500));
      s+=P(2,A(16,310,328,88,14,PN,CY)+art('checks',30,328,38)+t(84,346,'Short and stable',16.5,'#f5f3ef',700)+t(84,370,'use an instruction file',14,CY,500)+t(84,390,'keep it brief — it stays loaded',12.5,MUTE,500));
      s+=ln(180,402,180,424,'#7965ba',2.2)+tri(180,428,'d',PINK,6)+t(194,422,'TASK-TRIGGERED → SKILL',11,PINK,700,'start',true);
      s+=P(3,A(16,432,328,96,14,PN,PINK)+art('layers',30,448,40)+t(84,464,'Task-triggered workflow',16.5,'#f5f3ef',700)+t(84,488,'write a skill instead',14,PINK,700,'start',true)+t(84,510,'loads only when the task asks for it',12.5,MUTE,500));
      s+=P(4,A(16,542,328,90,14,PN,PINK)+art('play',30,560,38)+t(84,578,'Multi-step procedure',16.5,'#f5f3ef',700)+t(84,602,'multi-step procedure · steps + tools',13,PINK,500)+t(84,622,'steps, checks and tools travel together',12.5,MUTE,500));
      return {kind:'rule-or-workflow-fork',svg:s,height:650};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · SKILL OR INSTRUCTION FILE?',12,AC,700,'start',true)+t(40,66,'A rule for every turn, or a procedure that loads on demand',26,'#f5f3ef',700);
    // fork connectors
    s+=`<path d="M278 231 L302 231 L302 150 L330 150" fill="none" stroke="${CY}" stroke-width="2.4" stroke-linecap="round"/>`+tri(334,150,'r',CY,7);
    s+=`<path d="M278 231 L302 231 L302 292 L700 292 L700 150 L700 150" fill="none" stroke="${PINK}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="7 6"/>`+tri(700,146,'u',PINK,7);
    s+=P(0,A(40,164,238,132,16,'#232128',AC,2)+art('search',58,182,46)+t(114,200,'Guidance to add',19,'#f5f3ef',700)+
      TL(58,248,'Is it a rule or a workflow?',15,'#e3e0d9',500,'start',false,200,2,20)+t(58,284,'pick by how often it applies',12.5,MUTE,500));
    // column headers
    s+=pill(330,80,'EVERY TURN → INSTRUCTION FILE','#202a33',CY,11.5,10,true)+pill(700,80,'TASK-TRIGGERED → SKILL','#2d212c',PINK,11.5,10,true);
    // 1 & 2 instruction
    s+=P(1,A(330,104,330,120,15,PN,CY)+art('document',348,120,44)+t(406,140,'Every-turn rule',20,'#f5f3ef',700)+
      t(406,166,'AGENTS.md or RAYU.md',15.5,CY,700,'start',true)+TL(348,204,'always in context, every turn',13.5,MUTE,500,'start',false,290,1));
    s+=P(2,A(330,240,330,104,15,PN,CY)+art('checks',348,258,40)+t(404,274,'Short and stable',19,'#f5f3ef',700)+
      t(404,298,'use an instruction file',14.5,CY,500)+t(404,320,'brief rules that never change',13,MUTE,500));
    s+=chv(495,224,495,240,CY,2.2)+tri(495,244,'d',CY,6);
    // 3 & 4 skill
    s+=P(3,A(700,104,340,120,15,PN,PINK)+art('layers',718,120,44)+t(776,140,'Task-triggered workflow',20,'#f5f3ef',700)+
      t(776,166,'write a skill instead',15.5,PINK,700,'start',true)+t(718,204,'waits until the task matches',13.5,MUTE,500));
    s+=P(4,A(700,240,340,104,15,PN,PINK)+art('play',718,258,40)+t(774,274,'Multi-step procedure',19,'#f5f3ef',700)+
      t(774,298,'loads when needed',14.5,PINK,500)+t(774,320,'the steps arrive only when invoked',13,MUTE,500));
    s+=chv(870,224,870,240,PINK,2.2)+tri(870,244,'d',PINK,6);
    s+=box(40,372,1000,88,'#1b1a1f',14,'#302d36')+t(64,400,'RULE OF THUMB',11,AC,700,'start',true)+
      t(64,428,'Always-true, short, stable → AGENTS.md / RAYU.md',15.5,'#edebe5',500)+t(590,428,'Triggered by a task, multi-step → skill',15.5,'#edebe5',500)+
      t(64,448,'Counts against every prompt',12.5,MUTE,500)+t(590,448,'Costs nothing until its description matches',12.5,MUTE,500);
    return {kind:'rule-or-workflow-fork',svg:s,height:480};
  };

  S['sessions-skill-install-options']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67', PINK='#d782af';
    const cmds=['install owner/repo','--skill release-check','--project','disable release-check','enable release-check'];
    const notes=['install from a GitHub repository','pick one skill from that repository','scope the install to this project','stop loading it, keep the files','turn the skill back on'];
    if(m){
      let s=t(16,26,'26 · SKILLS · INSTALL CONTROLS',11,AC,700,'start',true)+t(16,52,'More ways to install and toggle',19,'#f5f3ef',700);
      s+=P(0,A(16,68,328,92,15,'#232128',AC,2)+art('terminal',30,84,42)+t(86,102,'rayu skills',18,AC,700,'start',true)+t(86,126,'more install controls',14,'#f5f3ef',700)+t(86,148,'source · scope · on/off',12.5,MUTE,500));
      s+=ln(180,160,180,178,'#7965ba',2.2);
      d.nodes.slice(1).forEach((n,i)=>{const y=180+i*112, col=[CY,AC,GOLD,PINK,'#91d6aa'][i];
        s+=P(i+1,A(16,y,328,98,14,PN,col)+`<rect x="16" y="${y+14}" width="5" height="70" rx="2.5" fill="${col}"/>`+art(n.icon,30,y+20,38)+
          t(82,y+32,n.title,16,'#f5f3ef',700)+t(82,y+56,cmds[i],14,col,700,'start',true)+t(82,y+80,tr(notes[i],12.5,244,false,500),12.5,MUTE,500));
      });
      return {kind:'skill-install-workbench',svg:s,height:746};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · MORE INSTALL CONTROLS',12,AC,700,'start',true)+t(40,66,'rayu skills goes further than the catalog: source, scope and on/off',26,'#f5f3ef',700);
    // 0 command bar
    s+=P(0,A(40,96,1000,86,16,'#232128',AC,2)+art('terminal',60,116,46)+
      t(126,132,'$',20,AC,700,'start',true)+t(146,132,'rayu skills',20,'#f5f3ef',700,'start',true)+
      t(126,162,'install controls — choose a source, narrow to one skill, scope to a project, or switch a skill off and on',14,MUTE,500)+
      pill(908,116,'controls', '#312f38', AC, 12, 10, true));
    // distribution rail
    s+=ln(500,182,500,194,'#7965ba',2.2); s+=ln(200,194,860,194,'#7965ba',2.2,'3 8');
    [200,540,860].forEach(x=>s+=ln(x,194,x,204,'#7965ba',2.2)+tri(x,207,'d',AC,6));
    const tiles=[
      {x:40,y:212,w:300,h:138,col:CY,fx:200,pill:'source'},
      {x:372,y:212,w:300,h:138,col:AC,fx:522,pill:'filter'},
      {x:704,y:212,w:336,h:138,col:GOLD,fx:872,pill:'scope'}
    ];
    d.nodes.slice(1,4).forEach((n,i)=>{const tl=tiles[i];
      s+=P(i+1,A(tl.x,tl.y,tl.w,tl.h,15,PN,tl.col)+art(n.icon,tl.x+18,tl.y+18,42)+
        t(tl.x+72,tl.y+34,tr(n.title,18.5,tl.w-88,false,700),18.5,'#f5f3ef',700)+
        
        box(tl.x+18,tl.y+74,tl.w-36,44,'#1b191e',10,LN)+t(tl.x+32,tl.y+102,cmds[i],15,tl.col,700,'start',true)+
        t(tl.x+18,tl.y+134,notes[i],12.5,MUTE,500));
    });
    // row 2 toggles
    s+=ln(110,350,110,382,'#7965ba',2.2,'4 6')+ln(110,380,970,380,'#7965ba',2.2,'4 6')+ln(285,380,285,392,'#7965ba',2.2)+tri(285,395,'d',PINK,6)+ln(603,380,603,392,'#7965ba',2.2)+tri(603,395,'d','#91d6aa',6);
    const t2=[{x:40,w:476,col:PINK,off:1},{x:540,w:500,col:'#91d6aa',off:0}];
    d.nodes.slice(4).forEach((n,i)=>{const tl=t2[i], y=398, h=66;
      s+=P(i+4,A(tl.x,y,tl.w,h,14,PN,tl.col)+art(n.icon,tl.x+16,y+13,38)+
        t(tl.x+64,y+27,n.title,18,'#f5f3ef',700)+t(tl.x+64,y+49,cmds[i+3],14.5,tl.col,700,'start',true)+
        box(tl.x+tl.w-92,y+18,72,30,i===0?'#32242e':'#1f3129',15,i===0?PINK:'#91d6aa',1.8)+
        `<circle cx="${tl.x+tl.w-(i===0?76:32)}" cy="${y+33}" r="10" fill="${tl.col}"/>`+
        t(tl.x+tl.w-124,y+38,i===0?'OFF':'ON',11,tl.col,700,'end',true));
    });
    return {kind:'skill-install-workbench',svg:s,height:486};
  };

  S['sessions-skill-invocation']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67', PINK='#d782af';
    const routeCols=[CY,GOLD,'#91d6aa',PINK,'#e8a9b1'];
    if(m){
      let s=t(16,26,'26 · SKILLS · WAYS TO INVOKE',11,AC,700,'start',true)+t(16,52,'Five routes into one skill',20,'#f5f3ef',700);
      s+=P(0,A(16,68,328,104,16,'#232128',AC,2)+art('terminal',34,86,46)+t(92,102,'Invoke a skill',18,'#f5f3ef',700)+t(92,126,'five routes in',14.5,AC,700,'start',true)+t(92,150,'slash · language · listing · tool · reload',11.5,MUTE,500));
      s+=ln(180,172,180,668,'#7965ba',2.2,'5 7'); s+=tri(180,176,'u',AC,7);
      d.nodes.slice(1).forEach((n,i)=>{const y=190+i*104, col=routeCols[i];
        s+=`<circle cx="180" cy="${y}" r="4.5" fill="${col}"/>`+ln(180,y,20,y,'#7965ba',2.2,'4 6');
        s+=P(i+1,A(20,y+8,320,90,14,PN,col)+art(n.icon,32,y+18,38)+t(82,y+34,n.title,16,'#f5f3ef',700)+
          TL(82,y+58,n.subtitle,13.5,col,500,'start',true,244,2,17)+t(326,y+30,'0'+(i+1),11,'#756a99',700,'end',true));
      });
      return {kind:'five-routes-fan-in',svg:s,height:716};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · WAYS TO INVOKE A SKILL',12,AC,700,'start',true)+t(40,66,'Five routes, one destination: the skill runs with its own tools',26,'#f5f3ef',700);
    const ys=[92,168,244,320,396], cols=routeCols, xs=[40], w=430;
    ys.forEach((y,i)=>{ s+=cv(470,y+30,736,266,cols[i],3.2)+`<circle cx="472" cy="${y+30}" r="4.5" fill="${cols[i]}"/>`; });
    d.nodes.slice(1).forEach((n,i)=>{const y=ys[i], col=cols[i];
      s+=P(i+1,A(40,y,w,60,13,PN,col)+`<rect x="40" y="${y+12}" width="5" height="36" rx="2.5" fill="${col}"/>`+art(n.icon,58,y+12,36)+
        t(104,y+27,n.title,18.5,'#f5f3ef',700)+t(104,y+48,n.subtitle,14.5,col,500,'start',true)+
        t(454,y+36,'route '+(i+1),11,'#756a99',700,'end',true));
    });
    s+=P(0,A(742,176,298,180,18,'#232128',AC,2)+
      `<circle cx="786" cy="218" r="26" fill="#312f38" stroke="${AC}" stroke-width="2"/>`+art('terminal',768,200,36)+
      t(824,210,'Invoke a skill',22,'#f5f3ef',700)+t(824,238,'five routes in',16,AC,700,'start',true)+
      t(768,276,'Every route ends in the same place:',13.5,'#e3e0d9',500)+
      t(768,300,'the skill loads and runs.',13.5,'#e3e0d9',500)+
      pill(768,314,'/ name · description · tool', '#312f38', AC, 11.5, 9, true));
    s+=`<circle cx="742" cy="266" r="7" fill="${AC}"/>`+tri(736,266,'r',AC,9);
    return {kind:'five-routes-fan-in',svg:s,height:480};
  };

  S['sessions-endorsed-skills']=(m)=>{
    const AC='#baaaee', PN='#1e1c22', LN='#33313b', MUTE='#b7b4ae', CY='#7aced9', GOLD='#d7bc67', PINK='#d782af';
    const cols=[CY,GOLD,PINK];
    if(m){
      let s=t(16,26,'26 · SKILLS · ENDORSED PICKS',11,AC,700,'start',true)+t(16,52,'Curated picks inside /skills',20,'#f5f3ef',700);
      s+=P(0,A(16,66,328,86,15,'#232128',AC,2)+art('layers',30,82,42)+t(86,100,'/skills panel',17,'#f5f3ef',700)+t(86,124,'curated picks too',14,AC,700,'start',true)+t(86,144,'endorsed skills shown alongside yours',12,MUTE,500));
      d.nodes.slice(1,4).forEach((n,i)=>{const y=166+i*164, col=cols[i];
        let viz='';
        if(i===0)viz=[0,1,2,3].map(j=>`<rect x="${268+j*14}" y="${y+100-j*12}" width="9" height="${16+j*12}" rx="2" fill="${col}" opacity="${0.5+j*0.15}"/>`).join('');
        if(i===1)viz=[0,1,2].map(j=>tick(276,y+74+j*24,col,7)+`<rect x="${294}" y="${y+69+j*24}" width="${58-j*10}" height="8" rx="4" fill="#312e38"/>`).join('');
        if(i===2)viz=box(268,y+92,92,54,'#1b191e',8,col)+`<rect x="268" y="${y+92}" width="92" height="14" rx="7" fill="#242329"/>`+dots3(278,y+99,col)+`<circle cx="330" cy="${y+118}" r="9" fill="none" stroke="${col}" stroke-width="2.2"/>`;
        s+=P(i+1,A(16,y,328,148,14,PN,col)+art(n.icon,30,y+16,44)+t(84,y+36,n.title,16.5,'#f5f3ef',700)+t(84,y+60,n.subtitle,13.5,col,500)+
          viz+t(30,y+134,['finds slow spots to optimize','plans thorough todo lists','drives your logged-in Firefox'][i],12.5,MUTE,500));
      });
      s+=P(4,A(16,664,328,76,14,'#202a33',CY)+art('download',30,680,38)+t(80,698,'Install with npx',16.5,'#f5f3ef',700)+t(80,722,'npx skills add',14.5,CY,700,'start',true)+t(326,700,'other skills',11,MUTE,500,'end'));
      return {kind:'skills-showcase-shelf',svg:s,height:758};
    }
    let s=t(40,36,'26 · SKILLS & PLUGINS · ENDORSED PICKS',12,AC,700,'start',true)+t(40,66,'The /skills panel surfaces a few curated skills worth trying first',26,'#f5f3ef',700);
    s+=P(0,A(40,96,1000,70,16,'#232128',AC,2)+art('layers',58,110,42)+
      t(114,128,'/skills panel',20,'#f5f3ef',700)+t(114,152,'your skills and curated picks in one list',14,MUTE,500)+
      pill(862,114,'curated picks too', '#312f38', AC, 13, 12, true));
    s+=ln(60,166,60,178,'#7965ba',2.2,'4 6')+ln(180,178,900,178,'#7965ba',2.2,'4 6');
    const xs=[40,380,720];
    xs.forEach((x,i)=>{ s+=ln(x+160,178,x+160,184,'#7965ba',2.2)+tri(x+160,187,'d',cols[i],6); });
    d.nodes.slice(1,4).forEach((n,i)=>{const x=xs[i], y=194, w=320, h=180, col=cols[i];
      let viz='';
      if(i===0)viz=[0,1,2,3,4].map(j=>`<rect x="${x+236+j*13}" y="${y+98-j*11}" width="8" height="${16+j*11}" rx="2" fill="${col}" opacity="${0.45+j*0.14}"/>`).join('');
      if(i===1)viz=[0,1,2].map(j=>tick(x+244,y+62+j*22,col,6)+`<rect x="${x+260}" y="${y+57+j*22}" width="${44-j*8}" height="7" rx="3.5" fill="#312e38"/>`).join('');
      if(i===2)viz=box(x+230,y+78,76,46,'#1b191e',8,col)+`<rect x="${x+230}" y="${y+78}" width="76" height="12" rx="6" fill="#242329"/>`+dots3(x+238,y+84,col)+`<circle cx="${x+282}" cy="${y+102}" r="8" fill="none" stroke="${col}" stroke-width="2.2"/>`;
      s+=P(i+1,A(x,y,w,h,16,PN,col)+art(n.icon,x+20,y+18,50)+
        t(x+82,y+38,tr(n.title,19,224,0,700),19,'#f5f3ef',700)+t(x+82,y+64,tr(n.subtitle,14.5,224,false,500),14.5,col,500)+
        viz+
        box(x, y+h-4, w-12, 4, col, 2)+
        t(x+20,y+112,['find slow spots','thorough todo lists','your logged-in Firefox'][i],12.5,MUTE,500)+
        pill(x+20,y+126,['optimization','todo-planning-skill','firefox-browser'][i], '#232128', col, 11, 8, true));
    });
    s+=ln(200,374,200,392,'#7965ba',2.2,'4 6')+ln(540,374,540,392,'#7965ba',2.2,'4 6')+ln(880,374,880,392,'#7965ba',2.2,'4 6')+ln(200,392,880,392,'#7965ba',2.2,'4 6')+ln(540,392,540,398,'#7965ba',2.2);
    s+=P(4,A(40,400,1000,60,14,'#202a33',CY)+art('download',58,412,38)+
      t(112,428,'Install with npx',19,'#f5f3ef',700)+t(112,450,'npx skills add — for skills outside the endorsed list',14,CY,500)+
      t(1016,436,'other skills',12.5,'#87acb6',500,'end'));
    return {kind:'skills-showcase-shelf',svg:s,height:480};
  };


  /* ============ Reusable purpose-driven layouts for chapters 27-30 ============ */
  const PAL={
    '27':{ac:'#7aced9',a2:'#7ca2d0',a3:'#afb7e2',good:'#7ecbad',warn:'#d7bc67',hot:'#e8a9b1',bg:'#1c1b20',bg2:'#1a191e',ln:'#312f38',mu:'#b9b5ad',hd:'27 · MCP',dk:'#898376'},
    '28':{ac:'#e8a9b1',a2:'#dfb385',a3:'#baaaee',good:'#91d6aa',warn:'#d7bc67',hot:'#e7aaaa',bg:'#211822',bg2:'#19121a',ln:'#3f2f3e',mu:'#c3a9bb',hd:'28 · SUBAGENTS',dk:'#67505c'},
    '29':{ac:'#7ecbad',a2:'#92c1d8',a3:'#d7bc67',good:'#91d6aa',warn:'#d7bc67',hot:'#e7aaaa',bg:'#141d1b',bg2:'#0f1716',ln:'#2b3c38',mu:'#9eb7af',hd:'29 · HOOKS',dk:'#48655c'},
    '30':{ac:'#92c1d8',a2:'#b1d377',a3:'#baaaee',good:'#b1d377',warn:'#cea948',hot:'#e7aaaa',bg:'#1c1b20',bg2:'#1a191e',ln:'#312e37',mu:'#b7b4ad',hd:'30 · HEADLESS & CI',dk:'#3f3c47'}
  };
  const palOf=id=>PAL[id.slice(0,2)]||PAL['27'];
  const E={};
  const codeLine=(x,y,line,size,mono,P)=>{
    const raw=String(line), ind=(raw.match(/^\s*/)||[''])[0].length, body=raw.slice(ind);
    const col=/^\s*(\/\/|#)/.test(raw)?P.mu:/^\s*(>|\$)/.test(raw)?P.ac:/^\s*!/.test(raw)?P.warn:'#f5f3ef';
    return t(x,y,'\u00a0'.repeat(ind*1.2)+body,size,col,/^\s*(!|>)/.test(raw)?700:500,'start',mono);
  };

  const hdD=(K,sp,Z)=>{const sz=Math.min(25,Math.max(19,Math.floor(1000/(sp.td.length*0.585))));return t(40,36,K,12,Z.ac,700,'start',true)+t(40,66,tr(sp.td,sz,1000,false,700),sz,'#f5f3ef',700);};
  /* 1 — funnel: many sources merge into one result (later ones win) */
  E.funnel=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.a2,Z.ac,Z.a3,Z.warn,Z.hot], K=Z.hd+' · '+sp.kick;
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      s+=P(0,A(16,66,328,110,16,Z.bg,Z.ac,2)+art('layers',30,80,42)+t(86,98,d.nodes[0].title,18,'#f5f3ef',700)+
        t(86,122,d.nodes[0].subtitle,14.5,Z.ac,700,'start',true)+TL(86,144,sp.lead,12,Z.mu,500,'start',false,242,2,15));
      s+=ln(8,188,8,188+(k.length-1)*100+40,'#3c3944',2,'5 7')+tri(8,182,'u',Z.warn,6);
      k.forEach((n,i)=>{const y=190+i*100, col=cols[i];
        s+=ln(8,y+30,20,y+30,'#3c3944',2)+`<circle cx="8" cy="${y+30}" r="4.5" fill="${col}"/>`;
        s+=P(i+1,A(20,y,324,90,14,Z.bg2,col)+`<rect x="20" y="${y+14}" width="5" height="62" rx="2.5" fill="${col}"/>`+art(n.icon,34,y+24,38)+
          t(82,y+34,n.title,16.5,'#f5f3ef',700)+TL(82,y+58,n.subtitle,13.5,col,700,'start',true,226,1)+t(82,y+80,sp.notes[i],12.5,Z.mu,500)+
          `<circle cx="326" cy="${y+20}" r="11" fill="${Z.bg}"/>`+t(326,y+24.5,String(i+1),11,col,700,'middle',true));
      });
      return {kind:sp.kind,svg:s,height:190+k.length*100-10+22};
    }
    let s=hdD(K,sp,Z);
    const y0=100, rh=60, gap=10;
    k.forEach((n,i)=>{const yc=y0+i*(rh+gap)+rh/2; s+=cv(486,yc,716,214,cols[i],2.6)+`<circle cx="486" cy="${yc}" r="4.5" fill="${cols[i]}"/>`;});
    s+=ln(500,y0+30,500,y0+(k.length-1)*(rh+gap)+30,'#3c3944',2.4,'4 7')+tri(500,y0+20,'u',Z.warn,8);
    s+=t(512,y0+(k.length-1)*(rh+gap)+66,'later sources win',12.5,Z.warn,700,'start',false);
    s+=P(0,A(720,118,320,236,18,Z.bg,Z.ac,2)+art('layers',748,138,46)+
      box(814,144,178,22,'#2f2c35',8)+`<rect class="story-accent" x="814" y="144" width="178" height="22" rx="8" fill="${Z.a3}" stroke="${Z.a3}" stroke-width="1.4"/>`+
      box(814,174,178,22,'#2f2c35',8)+`<rect class="story-accent" x="814" y="174" width="178" height="22" rx="8" fill="${Z.a2}" stroke="${Z.a2}" stroke-width="1.4"/>`+
      box(814,204,178,22,'#2f2c35',8)+`<rect class="story-accent" x="814" y="204" width="178" height="22" rx="8" fill="${Z.ac}" stroke="${Z.ac}" stroke-width="1.4"/>`+
      t(748,262,d.nodes[0].title,22,'#f5f3ef',700)+t(748,288,d.nodes[0].subtitle,16,Z.ac,700,'start',true)+
      TL(748,314,sp.lead,13.5,Z.mu,500,'start',false,268,2,18)+
      pill(748,326,'merged for the session','#1f2e39',Z.ac,12,10,true));
    k.forEach((n,i)=>{const y=y0+i*(rh+gap), col=cols[i];
      s+=P(i+1,A(40,y,446,rh,13,Z.bg2,col)+`<rect x="40" y="${y+12}" width="5" height="36" rx="2.5" fill="${col}"/>`+art(n.icon,58,y+12,36)+
        t(104,y+26,n.title,18.5,'#f5f3ef',700)+t(104,y+48,n.subtitle,14.5,col,500,'start',true)+
        `<circle cx="458" cy="${y+rh/2}" r="12" fill="${Z.bg}"/>`+t(458,y+rh/2+4.5,String(i+1),11.5,col,700,'middle',true));
    });
    return {kind:sp.kind,svg:s,height:480};
  };

  /* 2 — inspector: a code document plus annotated field rows */
  E.inspector=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.a2,Z.ac,Z.a3,Z.warn,Z.hot], K=Z.hd+' · '+sp.kick, doc=sp.doc, n=doc.length;
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      const ch=34+48+n*16.8+12;
      s+=P(0,A(16,66,328,ch,15,Z.bg,Z.ac,2)+bar(16,66,328,Z.bg2)+wdots(34,84)+t(92,89,sp.docTitle,12.5,'#edebe5',700,'start',true)+
        art(d.nodes[0].icon,30,106,32)+t(70,122,tr(d.nodes[0].title,15,250,false,700),15.5,'#f5f3ef',700)+t(70,140,tr(d.nodes[0].subtitle,12,250,true),12,Z.ac,700,'start',true)+
        doc.map((l,i)=>codeLine(30,164+i*16.8,l,11.8,true,Z)).join(''));
      const y0=66+ch+14, rh=76, gap=8;
      s+=ln(8,y0-6,8,y0+(k.length-1)*(rh+gap)+rh/2,'#3c3944',2,'4 6')+tri(8,y0-12,'u',Z.ac,5);
      k.forEach((n2,i)=>{const y=y0+i*(rh+gap), col=cols[i], tag=sp.tags[i], pw=pillW(tag,11,8,true,700);
        s+=ln(8,y+rh/2,18,y+rh/2,'#3c3944',2)+`<circle cx="8" cy="${y+rh/2}" r="4" fill="${col}"/>`;
        s+=P(i+1,A(18,y,322,rh,13,Z.bg2,col)+art(n2.icon,28,y+12,34)+
          t(70,y+28,tr(n2.title,15.5,232,false,700),16,'#f5f3ef',700)+
          box(330-pw-10,y+10,pw,pillW(tag,11,8,true,700)*0+22,Z.bg,11,col,1.4)+t(330-10-pw/2,y+25.5,tag,11,col,700,'middle',true)+
          TL(70,y+50,n2.subtitle,13,col,700,'start',true,246,1)+
          t(70,y+70,sp.notes?sp.notes[i]:'',12,Z.mu,500));
      });
      return {kind:sp.kind,svg:s,height:y0+k.length*(rh+gap)-gap+20};
    }
    let s=hdD(K,sp,Z);
    const ch=38+52+n*22+16;
    s+=P(0,A(40,94,486,ch,16,Z.bg,Z.ac,2)+bar(40,94,486,Z.bg2)+wdots(62,113)+t(128,118,sp.docTitle,13,'#edebe5',700,'start',true)+t(506,118,'read-only view',11.5,Z.mu,500,'end',true)+
      art(d.nodes[0].icon,62,146,38)+t(112,162,d.nodes[0].title,20,'#f5f3ef',700)+t(112,186,d.nodes[0].subtitle,14.5,Z.ac,700,'start',true)+
      doc.map((l,i)=>codeLine(64,222+i*22,l,15,true,Z)).join(''));
    const x=552, w=488, rh=k.length<=4?82:64, gap=10, y0=94, bot=y0+k.length*(rh+gap)-gap;
    s+=ln(534,124,534,bot-20,'#3c3944',2.2,'4 7');
    k.forEach((n2,i)=>{const y=y0+i*(rh+gap), col=cols[i], tag=sp.tags[i], pw=pillW(tag,11.5,9,true,700);
      s+=ln(534,y+rh/2,548,y+rh/2,'#3c3944',2.2)+`<circle cx="548" cy="${y+rh/2}" r="3.6" fill="${col}"/>`;
      const ty=rh>70?y+34:y+26, sy=rh>70?y+60:y+48;
      s+=P(i+1,A(x,y,w,rh,14,Z.bg2,col)+`<rect x="${x}" y="${y+12}" width="5" height="${rh-24}" rx="2.5" fill="${col}"/>`+art(n2.icon,x+18,y+(rh-36)/2,36)+
        t(x+68,ty,tr(n2.title,18.5,w-70-pw-30,false,700),18.5,'#f5f3ef',700)+
        box(x+w-pw-14,y+11,pw,24,Z.bg,12,col,1.4)+t(x+w-14-pw/2,y+27.5,tag,11.5,col,700,'middle',true)+
        t(x+68,sy,tr(n2.subtitle,14.5,w-84,true),14.5,col,700,'start',true));
    });
    return {kind:sp.kind,svg:s,height:Math.max(482,Math.round(94+ch+20))};
  };

  /* 3 — board: a header rule plus toggle / dial tiles */
  E.board=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.a2,Z.ac,Z.a3,Z.warn,Z.hot], K=Z.hd+' · '+sp.kick, sw=sp.sw||[], big=sp.mode==='big';
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      s+=P(0,A(16,66,328,96,15,Z.bg,Z.ac,2)+art(d.nodes[0].icon,30,80,38)+t(82,98,tr(d.nodes[0].title,16.5,246,false,700),16.5,'#f5f3ef',700)+
        t(82,120,tr(d.nodes[0].subtitle,13,246,true),13,Z.ac,700,'start',true));
      s+=ln(180,162,180,172,'#3c3944',2.2);
      k.forEach((n2,i)=>{const y=174+i*106, col=cols[i], on=sw[i], has=on!==undefined, pw=has?50:0;
        s+=P(i+1,A(16,y,328,96,14,Z.bg2,col)+`<rect x="16" y="${y+14}" width="5" height="68" rx="2.5" fill="${col}"/>`+art(n2.icon,28,y+12,34)+
          t(70,y+28,tr(n2.title,16,328-70-68,false,700),16,'#f5f3ef',700)+
          (has?box(328-60,y+12,48,24,on?'#1f302d':'#302e37',12,on?col:'#3b3844')+`<circle cx="${on?328-24:328-48}" cy="${y+24}" r="8.5" fill="${on?col:'#a3a099'}"/>`:'')+
          t(70,y+50,tr(n2.subtitle,12.5,246,false,500),12.5,Z.mu,500)+
          TL(70,y+76,sp.val[i],big?16:14,col,700,'start',true,246,1));
      });
      return {kind:sp.kind,svg:s,height:Math.max(560,174+k.length*106-10+20)};
    }
    let s=hdD(K,sp,Z);
    s+=P(0,A(40,92,1000,76,15,Z.bg,Z.ac,2)+art(d.nodes[0].icon,58,109,42)+
      t(112,126,d.nodes[0].title,20,'#f5f3ef',700)+t(112,150,d.nodes[0].subtitle,14.5,Z.ac,700,'start',true));
    s+=ln(540,168,540,178,'#3c3944',2.2)+ln(60,180,1020,180,'#3c3944',2.2,'3 8');
    const c=sp.cols||2, gap=14, rows=Math.ceil(k.length/c), y0=190, avail=452-y0-(rows-1)*gap, th=Math.min(134,Math.floor(avail/rows)), tw=Math.round((1000-(c-1)*gap)/c);
    for(let i=0;i<k.length;i++){
      const r=Math.floor(i/c), ci=i%c, x=40+ci*(tw+gap), y=y0+r*(th+gap), col=cols[i], on=sw[i], has=on!==undefined;
      s+=(r===0?ln(x+tw/2,180,x+tw/2,y,col,2,'3 6'):ln(x+tw/2,y-10,x+tw/2,y,col,2))+`<circle cx="${x+tw/2}" cy="${y}" r="4" fill="${col}"/>`;
      s+=P(i+1,A(x,y,tw,th,14,Z.bg2,col)+art(k[i].icon,x+16,y+14,40)+
        t(x+66,y+33,tr(k[i].title,18.5,tw-66-76-(has?56:0),false,700),18.5,'#f5f3ef',700)+
        (has?box(x+tw-70,y+15,54,26,on?'#1f302d':'#2f2d36',13,on?col:'#3b3844')+`<circle cx="${on?x+tw-29:x+tw-57}" cy="${y+28}" r="9" fill="${on?col:'#a3a099'}"/>`+t(x+tw-84,y+34,on?'ON':'OFF',10.5,on?col:'#a3a099',700,'end',true):'')+
        t(x+66,y+56,tr(k[i].subtitle,13.5,tw-82,false,500),13.5,Z.mu,500)+
        box(x+16,y+78,tw-32,40,Z.bg,9,Z.ln)+TL(x+28,y+104,sp.val[i],big?21:15.5,col,700,'start',true,tw-56,1));
    }
    return {kind:sp.kind,svg:s,height:484};
  };

  /* 4 — ladder: a terminal hero plus command rows with effects */
  E.ladder=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.ac,Z.a2,Z.warn,Z.a3,Z.hot], K=Z.hd+' · '+sp.kick;
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      s+=P(0,A(16,66,328,136,15,Z.bg,Z.ac,2)+bar(16,66,328,Z.bg2)+wdots(34,84)+t(94,89,d.nodes[0].title,12.5,'#edebe5',700,'start',true)+
        art(d.nodes[0].icon,30,114,36)+t(76,128,tr(d.nodes[0].title,17,250,false,700),17,'#f5f3ef',700)+
        t(76,150,tr(d.nodes[0].subtitle,13,250,true),13,Z.ac,700,'start',true)+
        t(30,180,tr(sp.hero[0],13,Z.ac,700,'start',true),13,Z.ac,700,'start',true)+t(30,190+12,tr(sp.hero[1]||'',13,Z.mu,500,'start',true),13,Z.mu,500,'start',true));
      const y0=216;
      s+=ln(10,y0-4,10,y0+(k.length-1)*102+46,'#3c3944',2,'4 6');
      k.forEach((n2,i)=>{const y=y0+i*102, col=cols[i], pw=pillW(sp.eff[i],11,8,true,700);
        s+=ln(10,y+46,18,y+46,'#3c3944',2)+`<circle cx="10" cy="${y+46}" r="4" fill="${col}"/>`;
        s+=P(i+1,A(18,y,322,92,14,Z.bg2,col)+`<rect x="18" y="${y+14}" width="5" height="64" rx="2.5" fill="${col}"/>`+art(n2.icon,30,y+14,34)+
          t(72,y+30,tr(n2.title,16,322-72-70-(pw>72?20:0),false,700),16,'#f5f3ef',700)+
          box(340-pw-10,y+12,pw,22,Z.bg,11,col,1.4)+t(340-10-pw/2,y+27.5,sp.eff[i],11,col,700,'middle',true)+
          TL(72,y+54,sp.cmd[i],13,col,700,'start',true,244,1)+
          t(72,y+78,tr(sp.notes?sp.notes[i]:n2.subtitle,12.5,246,false,500),12.5,Z.mu,500));
      });
      return {kind:sp.kind,svg:s,height:Math.max(560,y0+k.length*102-10+20)};
    }
    let s=hdD(K,sp,Z);
    s+=P(0,A(40,94,282,364,16,Z.bg,Z.ac,2)+bar(40,94,282,Z.bg2)+wdots(62,113)+t(124,118,d.nodes[0].title,12.5,'#edebe5',700,'start',true)+
      art(d.nodes[0].icon,60,146,56)+t(62,234,d.nodes[0].title,21,'#f5f3ef',700)+
      TL(62,260,d.nodes[0].subtitle,15,Z.ac,700,'start',true,244,2,19)+
      ln(60,292,302,292,'#312e37',1.6)+
      sp.hero.map((h,i)=>t(62,322+i*24,h,15,'#edebe5',700,'start',true)).join('')+
      t(302,452,'terminal',11,Z.mu,500,'end',true));
    const x=346, w=694, rows=k.length, gap=10, rh=Math.floor((364-(rows-1)*gap)/rows);
    s+=ln(326,130,326,94+rows*(rh+gap)-gap-20,'#3c3944',2.2)+tri(326,124,'u',Z.ac,6);
    k.forEach((n2,i)=>{const y=94+i*(rh+gap), col=cols[i], pw=pillW(sp.eff[i],11.5,9,true,700);
      s+=ln(326,y+rh/2,340,y+rh/2,'#3c3944',2.2)+`<circle cx="340" cy="${y+rh/2}" r="3.6" fill="${col}"/>`;
      const ty=y+(rh>70?34:26), cy=y+(rh>70?62:48);
      s+=P(i+1,A(x,y,w,rh,14,Z.bg2,col)+`<rect x="${x}" y="${y+12}" width="5" height="${rh-24}" rx="2.5" fill="${col}"/>`+art(n2.icon,x+18,y+(rh-34)/2,34)+
        t(x+64,ty,tr(n2.title,18.5,w-64-pw-38,false,700),18.5,'#f5f3ef',700)+
        box(x+w-pw-16,y+10,pw,24,Z.bg,12,col,1.4)+t(x+w-16-pw/2,y+26.5,sp.eff[i],11.5,col,700,'middle',true)+
        t(x+64,cy,tr(sp.cmd[i],15,w-84,true),15,col,700,'start',true));
    });
    return {kind:sp.kind,svg:s,height:482};
  };

  /* 5 — timeline: numbered stations, optional loop / gate / stream flavour */
  E.timeline=(d,Z,sp,m)=>{
    const k=d.nodes, n=k.length, cols=[Z.a2,Z.ac,Z.a3,Z.warn,Z.hot,Z.good], K=Z.hd+' · '+sp.kick, gate=sp.fl==='gate';
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      const H=74+n*140-12+18+(sp.foot?44:0);
      s+=ln(28,84,28,74+(n-1)*140+26,'#3c3944',2.4,'5 7');
      k.forEach((nd,i)=>{const y=74+i*140, col=(gate&&i===n-1)?Z.warn:cols[i];
        s+=`<circle cx="28" cy="${y+26}" r="15" fill="${Z.bg}" stroke="${col}" stroke-width="2.4"/>`+t(28,y+31,String(i+1),13,col,700,'middle',true);
        s+=P(i,A(52,y,292,128,14,Z.bg2,col)+art(nd.icon,64,y+11,32)+
          t(102,y+28,tr(nd.title,15.5,222,false,700),15.5,'#f5f3ef',700)+
          `<circle cx="324" cy="${y+24}" r="9" fill="${Z.bg}" stroke="${col}" stroke-width="1.6"/>`+t(324,y+28,'0'+(i+1),9.5,col,700,'middle',true)+
          box(64,y+44,268,32,Z.bg,8,Z.ln)+TL(74,y+65,sp.tok[i],12.5,col,700,'start',true,248,1)+
          TL(64,y+95,sp.note[i],12.5,Z.mu,500,'start',false,266,2,16));
      });
      if(sp.foot)s+=TL(16,H-34,sp.foot,12.5,Z.mu,500,'start',false,326,2,16);
      return {kind:sp.kind,svg:s,height:H};
    }
    let s=hdD(K,sp,Z);
    const gap=n>=5?16:22, cw=Math.floor((1000-(n-1)*gap)/n), xs=i=>40+i*(cw+gap), cx=i=>xs(i)+cw/2, y=110, h=214;
    if(sp.fl==='loop'){
      s+=`<path d="M${cx(n-1)} ${y} L${cx(n-1)} 90 L${cx(0)} 90 L${cx(0)} ${y-4}" fill="none" stroke="${Z.warn}" stroke-width="2.2" stroke-dasharray="7 6" stroke-linecap="round"/>`+tri(cx(0),y,'d',Z.warn,7)+
        box(cx(0)+cw/2-90+(cx(n-1)-cx(0)-cw)/2+56,78,pillW(sp.loop||'loop',11.5,9,true),24,Z.bg,12,Z.warn)+t(cx(0)+cw/2-90+(cx(n-1)-cx(0)-cw)/2+56+pillW(sp.loop||'loop',11.5,9,true)/2,94,sp.loop||'loop',11.5,Z.warn,700,'middle',true);
    }
    s+=ln(76,y+36,1006,y+36,'#3c3944',2,'2 7');
    [0,1,2,3].forEach(i=>{ if(i<n-1){const g0=xs(i)+cw, g1=xs(i+1); s+=tri(g1-4,y+36,'r',(gate&&i===n-2)?Z.warn:Z.ac,7);}});
    k.forEach((nd,i)=>{const x=xs(i), col=(gate&&i===n-1)?Z.warn:cols[i%6];
      s+=P(i,A(x,y,cw,h,15,Z.bg2,col)+art(nd.icon,x+14,y+13,40)+
        `<circle cx="${x+cw-26}" cy="${y+27}" r="14" fill="${Z.bg}" stroke="${col}" stroke-width="2"/>`+t(x+cw-26,y+31.5,'0'+(i+1),11,col,700,'middle',true)+
        TL(x+14,y+82,nd.title,18,'#f5f3ef',700,'start',false,cw-28,2,21)+
        box(x+12,y+120,cw-24,46,Z.bg,9,Z.ln)+TL(x+22,y+143,sp.tok[i],14.5,col,700,'start',true,cw-44,2,17)+
        TL(x+14,y+187,sp.note[i],12.5,Z.mu,500,'start',false,cw-28,2,15));
      s+=`<circle cx="${cx(i)}" cy="354" r="15" fill="${Z.bg}" stroke="${col}" stroke-width="2.4"/>`+t(cx(i),359.5,String(i+1),13,col,700,'middle',true)+
        TL(cx(i),386,sp.lab[i],13.5,col,700,'middle',false,cw-8,1);
    });
    s+=box(40,414,1000,48,Z.bg,12,Z.ln)+`<rect class="story-accent" x="40" y="414" width="5" height="48" rx="2.5" fill="${Z.ac}" stroke="${Z.ac}" stroke-width="1.2"/>`+
      t(62,444,tr(sp.foot,16,950,false,500),15.5,'#edebe5',500);
    return {kind:sp.kind,svg:s,height:480};
  };

  /* 6 — hub grid: one topic header feeding a grid of details */
  E.hubgrid=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.ac,Z.a2,Z.a3,Z.warn,Z.hot,Z.good], K=Z.hd+' · '+sp.kick;
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      s+=P(0,A(16,66,328,92,15,Z.bg,Z.ac,2)+art(d.nodes[0].icon,30,82,38)+t(82,100,tr(d.nodes[0].title,16.5,246,false,700),16.5,'#f5f3ef',700)+
        TL(82,122,d.nodes[0].subtitle,13,Z.ac,700,'start',true,246,1)+t(82,144,d.nodes[0].title===undefined?'':'',12,Z.mu,500));
      const y0=176;
      s+=ln(10,y0-4,10,y0+(k.length-1)*104+44,'#3c3944',2,'4 6');
      k.forEach((n2,i)=>{const y=y0+i*104, col=cols[i];
        s+=ln(10,y+44,18,y+44,'#3c3944',2)+`<circle cx="10" cy="${y+44}" r="4" fill="${col}"/>`;
        s+=P(i+1,A(18,y,322,94,14,Z.bg2,col)+`<rect x="18" y="${y+14}" width="5" height="66" rx="2.5" fill="${col}"/>`+art(n2.icon,30,y+12,34)+
          t(72,y+28,tr(n2.title,16,240,false,700),16,'#f5f3ef',700)+
          TL(72,y+50,n2.subtitle,13,col,500,'start',true,242,1)+
          (sp.tok&&sp.tok[i]?TL(72,y+76,sp.tok[i],13,Z.warn,700,'start',true,242,1):''));
      });
      return {kind:sp.kind,svg:s,height:Math.max(560,y0+k.length*104-10+20)};
    }
    let s=hdD(K,sp,Z);
    s+=P(0,A(40,92,1000,76,16,Z.bg,Z.ac,2)+art(d.nodes[0].icon,58,109,42)+
      t(112,126,tr(d.nodes[0].title,21,720,false,700),21,'#f5f3ef',700)+t(112,150,tr(d.nodes[0].subtitle,14.5,760,true),14.5,Z.ac,700,'start',true));
    const c=sp.cols||3, gap=14, rows=Math.ceil(k.length/c), y0=190, avail=452-y0-(rows-1)*gap, th=Math.min(134,Math.floor(avail/rows)), tw=Math.floor((1000-(c-1)*gap)/c);
    s+=ln(540,168,540,180,'#3c3944',2.2);
    const cxs=[];
    for(let ci=0;ci<c;ci++)cxs.push(40+ci*(tw+gap)+tw/2);
    s+=ln(cxs[0],180,cxs[c-1],180,'#3c3944',2.2,'3 7');
    for(let i=0;i<k.length;i++){
      const r=Math.floor(i/c), ci=i%c, x=40+ci*(tw+gap), y=y0+r*(th+gap), col=cols[i], hasTok=sp.tok&&sp.tok[i];
      s+=(r===0?ln(x+tw/2,180,x+tw/2,y,col,2,'3 6'):ln(x+tw/2,y-10,x+tw/2,y,col,2))+`<circle cx="${x+tw/2}" cy="${y}" r="4" fill="${col}"/>`;
      s+=P(i+1,A(x,y,tw,th,14,Z.bg2,col)+art(k[i].icon,x+16,y+13,40)+
        t(x+66,y+32,tr(k[i].title,18.5,tw-82,false,700),18.5,'#f5f3ef',700)+
        TL(x+66,y+54,k[i].subtitle,13.5,col,500,'start',true,tw-82,2,17)+
        (hasTok?box(x+14,y+80,tw-28,34,Z.bg,8,Z.ln)+TL(x+26,y+102,sp.tok[i],13.5,Z.warn,700,'start',true,tw-52,1):''));
    }
    return {kind:sp.kind,svg:s,height:482};
  };

  /* 7 — payload: an event packet plus its field rows */
  E.payload=(d,Z,sp,m)=>{
    const k=d.nodes.slice(1), cols=[Z.ac,Z.a2,Z.a3,Z.warn,Z.hot], K=Z.hd+' · '+sp.kick;
    if(m){
      let s=t(16,26,K,10.5,Z.ac,700,'start',true)+t(16,52,sp.tm,19.5,'#f5f3ef',700);
      s+=P(0,A(16,66,328,192,15,Z.bg,Z.ac,2)+bar(16,66,328,Z.bg2)+wdots(34,84)+t(94,89,'event packet',12,'#edebe5',500,'start',true)+
        t(30,126,sp.tag,22,Z.ac,700,'start',true)+art(d.nodes[0].icon,280,78,40)+
        t(30,154,tr(d.nodes[0].title,16.5,296,false,700),16.5,'#f5f3ef',700)+
        t(30,176,tr(d.nodes[0].subtitle,13,296,true),13,Z.ac,700,'start',true)+
        ln(30,190,330,190,'#293a36',1.5)+
        sp.pre.slice(0,3).map((l,i)=>t(30,212+i*17,tr(l,12.5,296,true),12.5,Z.mu,500,'start',true)).join(''));
      const y0=272;
      k.forEach((n2,i)=>{const y=y0+i*98, col=cols[i];
        s+=ln(8,y-6,8,y+50,'#3c3944',2,'4 6')+ln(8,y+50,16,y+50,'#3c3944',2);
        s+=P(i+1,A(16,y,328,88,13,Z.bg2,col)+`<rect x="16" y="${y+12}" width="5" height="64" rx="2.5" fill="${col}"/>`+art(n2.icon,28,y+12,34)+
          t(70,y+28,tr(n2.title,16,250,false,700),16,'#f5f3ef',700)+
          TL(70,y+50,sp.env[i],13,col,700,'start',true,246,1)+
          t(70,y+73,tr(n2.subtitle,12.5,246,false,500),12.5,Z.mu,500));
      });
      return {kind:sp.kind,svg:s,height:y0+k.length*98-10+20};
    }
    let s=hdD(K,sp,Z);
    s+=P(0,A(40,94,306,364,16,Z.bg,Z.ac,2)+bar(40,94,306,Z.bg2)+wdots(62,113)+t(130,118,'event packet',12,'#edebe5',500,'start',true)+
      t(62,176,sp.tag,27,Z.ac,700,'start',true)+
      TL(62,208,d.nodes[0].title,20,'#f5f3ef',700,'start',false,258,2,24)+
      TL(62,256,d.nodes[0].subtitle,14.5,Z.ac,700,'start',false,258,2,18)+
      ln(62,286,324,286,'#293a36',1.5)+
      sp.pre.map((l,i)=>t(62,312+i*21,tr(l,13.5,262,true),13.5,Z.mu,500,'start',true)).join('')+
      pill(62,408,sp.hpill||'hook payload','#192925',Z.ac,12,10,true));
    const x=372, w=668, rows=k.length, gap=10, rh=Math.floor((364-(rows-1)*gap)/rows);
    s+=ln(360,120,360,94+rows*(rh+gap)-gap-16,'#3c3944',2.2);
    k.forEach((n2,i)=>{const y=94+i*(rh+gap), col=cols[i];
      s+=ln(360,y+rh/2,376,y+rh/2,'#3c3944',2.2)+`<circle cx="376" cy="${y+rh/2}" r="3.6" fill="${col}"/>`;
      s+=P(i+1,A(x,y,w,rh,13,Z.bg2,col)+`<rect x="${x}" y="${y+12}" width="5" height="${rh-24}" rx="2.5" fill="${col}"/>`+art(n2.icon,x+16,y+(rh-34)/2,34)+
        t(x+62,y+26,tr(n2.title,18.5,w-62-90,false,700),18.5,'#f5f3ef',700)+
        t(x+62,y+48,tr(sp.env[i],15,w-84,true),15,col,700,'start',true)+
        t(x+w-18,y+rh/2+4,String(i+1),11.5,Z.mu,700,'end',true));
    });
    return {kind:sp.kind,svg:s,height:482};
  };

  /* ============ Per-topic scene specs for chapters 27-30 ============ */
  const SPEC={
    'mcp-config-sources':{e:'funnel',kind:'config-merge-funnel',kick:'MCP CONFIG SOURCES',tm:'Later config wins',td:'Six JSON sources merge in order — later sources win',lead:'later sources win for the same name',notes:['global defaults','Claude Code servers','older Claude Code path','shared with the project','project Rayu overrides']},
    'connect-remote-mcp':{e:'inspector',kind:'mcp-json-doc-inspector',kick:'CONNECT A REMOTE MCP SERVER',tm:'Declare, test, then call',td:'Declare an HTTP server, add credentials, test it, then call its tools',docTitle:'~/.rayu/mcp.json',doc:['// ~/.rayu/mcp.json','{','  "mcpServers": {','    "github": {','      "type": "http",','      "url": "https://…",','      "headers": {','        "Authorization":','          "Bearer ${GITHUB_TOKEN}"','      }','    }','  }','}'],tags:['declare','transport','secret','test','namespace']},
    'sessions-mcp-server-fields':{e:'board',kind:'mcp-flag-switchboard',kick:'MCP SERVER JSON FLAGS',tm:'Tune without removing it',td:'Share instances, disable without deleting, or raise the reply timeout',cols:2,mode:'switch',hpill:'behavior, not transport',val:['shared: true','enabled: false','disabled wins','timeout_secs: 30'],sw:[true,false,false,undefined]},
    'sessions-mcp-transports':{e:'hubgrid',kind:'mcp-transport-bus-grid',kick:'MCP SERVER TYPES',tm:'Stdio, HTTP, SSE, auth',td:'Stdio commands, HTTP or SSE URLs — then headers or OAuth',cols:3,tok:['"command": "…", "args": […]','"type": "http", "url": "…"','"type": "sse", "url": "…"','"headers": { … }','rayu mcp login github']},
    'sessions-mcp-cli':{e:'ladder',kind:'mcp-command-ladder',kick:'MANAGE MCP SERVERS',tm:'List, test, login, logout',td:'list reads config, test connects once, login stores OAuth, logout forgets',cmd:['rayu mcp list','rayu mcp test github','rayu mcp login github','rayu mcp logout github'],eff:['no connect','no OAuth','stores OAuth','forgets'],hero:['$ rayu mcp','list · test','login · logout'],notes:['reads configured servers only','connects once to check it','stores an OAuth token','forgets the stored token']},
    'sessions-mcp-tool-exposure':{e:'board',kind:'tool-exposure-switchboard',kick:'EXPOSE MCP TOOLS',tm:'Auto, eager, or deferred',td:'mcp_tools picks the exposure: cached and stable, eager, or an alias',cols:2,mode:'switch',hpill:'exposure mode',val:['auto = cached','eager = all tools','deferred = auto'],sw:[true,false,true]},
    'sessions-mcp-tool-names':{e:'timeline',kind:'tool-namespace-timeline',kick:'MCP TOOLS IN A SESSION',tm:'Namespaced at session start',td:'Tools become mcp__<server>__<tool>; schemas snapshot at session start',fl:'steps',tok:['./.rayu/mcp.json','mcp__server__tool','session-start snapshot','new session'],lab:['declare','namespace','snapshot','restart'],note:['add the server to project Rayu config','tools are prefixed with server and tool','schemas are captured once at session start','needed before a newly added server appears'],foot:'Tool names stay stable for the session because the schema list was captured at start.'},
    'sessions-mcp-security':{e:'hubgrid',kind:'mcp-security-grid',kick:'MCP SECURITY DEFAULTS',tm:'Treat servers as code',td:'A third-party server inherits only what you pass — treat it as code you run',cols:2,tok:['no inherited environment','only configured headers','no cross-session state','pin the exact version']},
    'sessions-mcp-headless':{e:'timeline',kind:'headless-connect-timeline',kick:'MCP IN HEADLESS RUNS',tm:'Advertise now, connect later',td:'Cached schemas advertise at once; connect happens on first tool call',fl:'steps',tok:['~/.rayu/mcp.json','advertised at once','non-blocking at start','waits briefly'],lab:['start run','cached schemas','first call','first use'],note:['loads the same MCP config as the TUI','schemas from cache are good to go','the connection opens only at first use','brief wait so the model still sees tools'],foot:'Startup stays fast: nothing connects until a tool is actually needed.'},
    'sessions-mcp-publishes':{e:'hubgrid',kind:'mcp-server-output-grid',kick:'WHAT AN MCP SERVER EXPOSES',tm:'Four kinds of output',td:'Servers publish tools, readable resources, prompt commands and skills',cols:2,tok:['callable by the model','resources the model reads','prompt templates','published skills']},

    'sessions-subagent-commands':{e:'hubgrid',kind:'subagent-command-grid',kick:'SUBAGENT & REVIEW COMMANDS',tm:'Workers, reviewers, judges',td:'Direct commands launch in-process helpers for focused work, review and judging',cols:2,tok:['launch an in-process worker','headed code review pass','test-evidence judge','toggle end-of-turn checks']},
    'sessions-swarm-limits':{e:'board',kind:'swarm-sizing-board',kick:'SWARM SIZE LIMITS',tm:'1000 members, 32 live',td:'Defaults: 1000 members, 32 live agents, 0 = unbounded, one-level fan-out',cols:2,mode:'big',hpill:'capacity defaults',val:['MAX_SWARM_MEMBERS = 1000','32 concurrent agents','set 0 = unbounded','one level only'],sw:[undefined,undefined,false,undefined]},
    'sessions-swarm-control':{e:'hubgrid',kind:'orchestration-desk-grid',kick:'SWARM TOOL ACTIONS',tm:'Spawn, check, message, act',td:'Spawn lanes, check status, message workers, recover stalls, set routing',cols:3,tok:['create a lane worker','check progress','talk and wait','recover stalled tasks','routing instructions']},
    'sessions-swarm-monitor':{e:'hubgrid',kind:'monitor-wall-grid',kick:'WATCH LIVE WORKERS',tm:'Watch without interrupting',td:'Watch orchestrator work live: activity, background tasks, tabs, replay',cols:2,tok:['open the live dashboard','watch background tasks','follow from your editor','replay after it ends']},
    'sessions-swarm-spawn-modes':{e:'hubgrid',kind:'spawn-mode-grid',kick:'SWARM WORKER SPAWN MODES',tm:'Four spawn modes',td:'Workers start inline by default; visible, headless and auto also exist',cols:3,tok:['runs in the current process','opens its own view','runs without a window','chooses automatically','isolated worktree']},

    'sessions-hook-feedback':{e:'timeline',kind:'feedback-loop-timeline',kick:'LINT FEEDBACK TO THE MODEL',tm:'Lint returns to the model',td:'post_tool_feedback appends its stdout to the model after a tool call',fl:'loop',loop:'stdout → model',tok:['write / edit','synchronously','[post_tool_feedback]','non-zero is normal','capped at 8 KB'],lab:['tool succeeds','hook runs','stdout appended','exit ignored','model reads lint'],note:['a write or edit has just finished','the feedback hook runs synchronously','stdout lands under a marker','exit codes do not undo the call','the model sees the lint text'],foot:'The hook is feedback, not a gate: its exit code never blocks the tool call.'},
    'sessions-hook-transform':{e:'timeline',kind:'input-transform-timeline',kick:'REWRITE TOOL INPUT FIRST',tm:'Rewrite input before checks',td:'pre_tool_transform rewrites the JSON input before validation',fl:'steps',tok:['stdin JSON','prints new JSON','before execution','policies run after'],lab:['input arrives','transform','validate','pre_tool'],note:['the tool input JSON arrives on stdin','the transformer prints replacement JSON','the rewritten input is validated','pre_tool checks the final input'],foot:'Order matters: transform → validate → pre_tool, so policies judge what will actually run.'},
    'sessions-hook-context':{e:'timeline',kind:'context-injection-timeline',kick:'INJECT FRESH REPO CONTEXT',tm:'Fresh context, never blocks',td:'Context hooks append stdout at session start or before each user turn',fl:'steps',tok:['session / turn start','context_timeout_ms 2000','into session context','empty or non-zero'],lab:['starts','hook runs','stdout appended','failure ignored'],note:['the session or the next turn begins','the hook gets a short 2-second budget','stdout becomes part of the context','failures never block the session'],foot:'A slow or failing context hook can only lose its context — never the turn.'},
    'sessions-hook-contract':{e:'ladder',kind:'hook-contract-ladder',kick:'HOOK EXECUTION CONTRACT',tm:'How Rayu runs hook scripts',td:'Hooks parse shell-style but run directly — no shell in between',cmd:['parse, then execute directly','~/ expands in program path','cwd = session working dir','feedback + JSON gates','exit 2 → block reason'],eff:['no shell','tilde expanded','cwd when known','stdout','stderr'],hero:['hook ↦ process','no shell in between','stdout / stderr','have fixed meanings'],notes:['parsed shell-style but run without a shell','a leading tilde in the program path expands','start in the session working directory when known','stdout is read only for feedback and JSON gates']},
    'sessions-hook-env-contract':{e:'payload',kind:'env-packet-manifest',kick:'HOOK ENVIRONMENT CONTRACT',tm:'Env every hook receives',td:'Every hook gets event, session, cwd and a JSON payload in its env',tag:'hook env',env:['RAYU_HOOK_EVENT','RAYU_HOOK_SESSION_ID','RAYU_HOOK_CWD','RAYU_HOOK_PAYLOAD','RAYU_HOOKS_DISABLED=1'],pre:['event + session id','cwd + JSON payload','16 KB payload','nested rayu: hooks off'],hpill:'present in every hook'},
    'sessions-hook-overrides':{e:'board',kind:'override-switchboard',kick:'PER-RUN HOOK OVERRIDES',tm:'Env overrides win per run',td:'Env overrides beat config.toml; an empty value disables that hook',cols:2,mode:'switch',hpill:'env beats config.toml',val:['empty value → disabled','RAYU_HOOK_PRE_TOOL','RAYU_HOOK_TURN_END','timeout env vars'],sw:[false,true,true,undefined]},
    'sessions-hook-debug':{e:'ladder',kind:'hook-debug-ladder',kick:'DEBUG A SILENT HOOK',tm:'Replay the payload by hand',td:'Run it by hand, replay the payload, check the basics, reload config',cmd:['RAYU_HOOK_PAYLOAD','shebang · chmod · timeout','hooks re-read live'],eff:['replay','verify','reload'],hero:['run it by hand','same env and stdin','replay the payload','shebang · chmod · timeout'],notes:['replay the exact payload with RAYU_HOOK_PAYLOAD','check shebang, chmod and timeout','hooks are re-read live after reload']},
    'sessions-hook-multi-scripts':{e:'hubgrid',kind:'script-array-grid',kick:'SEVERAL SCRIPTS PER EVENT',tm:'Arrays fan out, gates block',td:'An array per hook key: observers fan out, gates run in order, blanks skip',cols:3,tok:['spawned in order','first block wins','whitespace ignored']},
    'sessions-hook-post-tool':{e:'payload',kind:'post-tool-packet-manifest',kick:'POST_TOOL EVENT FIELDS',tm:'What post_tool reports',td:'post_tool reports identity, input, touched paths, timing and size',tag:'post_tool',env:['RAYU_HOOK_TOOL_NAME','RAYU_HOOK_TOOL_INPUT','paths named in input','ok/error · duration_ms','RAYU_HOOK_OUTPUT_BYTES'],pre:['after every tool call','name + id + input JSON','touched paths from input','status, timing, bytes'],hpill:'after every tool call'},
    'sessions-turn-end-payload':{e:'payload',kind:'turn-end-packet-manifest',kick:'TURN_END PAYLOAD FIELDS',tm:'What turn_end delivers',td:'turn_end delivers status, duration, last text, tokens and error',tag:'turn_end',env:['RAYU_HOOK_STATUS','RAYU_HOOK_DURATION_MS','first 4000 chars','RAYU_HOOK_PROMPT_TOKENS','RAYU_HOOK_ERROR'],pre:['fires when a turn ends','status + duration','last text · 4000 chars','prompt tokens + error'],hpill:'fires when a turn ends'},

    'headless-run-ci':{e:'timeline',kind:'ci-lane-timeline',kick:'RUN RAYU IN CI',tm:'Comment-triggered CI job',td:'A GitHub Actions job installs RayuCode, runs one prompt, extracts .text',fl:'steps',tok:['on: issue_comment','rayucode.com/install','rayu --quiet run --json','jq -r .text result.json','0 done · 1 otherwise'],lab:['trigger','install','run prompt','extract answer','exit code'],note:['a comment starts the workflow job','install the RayuCode binary','one prompt, JSON result file','pull the answer into the log','the only two outcomes'],foot:'Exit 0 means the run finished; exit 1 means anything else — read .text for the answer.'},
    'integrations-headless-log-prompt':{e:'timeline',kind:'shell-argument-timeline',kick:'EXPLAIN A LOG HEADLESSLY',tm:'Splice log into the prompt',td:'No stdin prompt mode — splice the log file into the message argument',fl:'steps',tok:['message is an argument','$(cat error.log)','explain this failure','--quiet'],lab:['no stdin mode','splice file','ask','quiet stderr'],note:['rayu run has no stdin prompt mode','read the log into the message text','wrap it in a question about the failure','keep output clean for scripts'],foot:'Everything the model needs must live inside the argument string — quoting matters.'},
    'integrations-headless-json-fields':{e:'inspector',kind:'run-result-inspector',kick:'READ RUN JSON FIELDS',tm:'Read the one result object',td:'One result object: provider, model, usage, credits and session id',docTitle:'result.json',doc:['// rayu run --json','{','  "provider": "…",','  "model": "…",','  "session_id": "…",','  "usage": { "…": 0 },','  "rayu_credits": 0,','  "text": "…"','}'],tags:['run flag','model','tokens','credits','--resume']},
    'integrations-headless-session-resume':{e:'timeline',kind:'session-handoff-timeline',kick:'RESUME SESSIONS IN SCRIPTS',tm:'Carry session_id forward',td:'Capture session_id, then continue context with --resume in the next call',fl:'loop',loop:'same session →',tok:['run --json "audit routes"','jq -r .session_id','--resume "$session"','-C <dir> or one cwd'],lab:['first run','capture id','resume','stay in cwd'],note:['the audit prompt runs and returns JSON','save the session id in a variable','the next call continues the same context','or pass -C <dir> to match the directory'],foot:'Two separate rayu processes, one continuous conversation.'},
    'integrations-headless-ndjson-stream':{e:'timeline',kind:'ndjson-stream-timeline',kick:'STREAM NDJSON PROGRESS EVENTS',tm:'Follow events line by line',td:'Stream one JSON event per line; filter with jq and read the final done',fl:'stream',tok:['--ndjson on rayu run','select tool_start, done','tokens events','last line has .text'],lab:['enable stream','filter events','token counts','final done'],note:['turn on the event stream for the run','keep tool_start and done events','watch token counts as they arrive','the final line carries the answer'],foot:'NDJSON: one JSON event per line, arriving while the turn is still running.'},
    'integrations-precommit-review-hook':{e:'timeline',kind:'precommit-gate-timeline',kick:'PRE-COMMIT DIFF REVIEW HOOK',tm:'PASS, or the commit stops',td:'Review staged Rust diffs; block the commit unless the answer starts PASS',fl:'gate',tok:["git diff --cached -- '*.rs'",'rayu --quiet run --json','.text starts with PASS','exit 1 with hint'],lab:['staged diff','ask Rayu','require PASS','block commit'],note:['only staged Rust changes enter the review','ask Rayu to review the diff quietly','a PASS prefix is mandatory','otherwise exit 1 and explain why'],foot:'The gate fails closed: anything other than a PASS prefix stops the commit.'},
    'integrations-headless-mcp-tuning':{e:'board',kind:'mcp-startup-knobs-board',kick:'TUNE HEADLESS MCP STARTUP',tm:'Skip MCP or tune the wait',td:'Skip MCP or tune the cold-cache wait; cached schemas are instant',cols:2,mode:'switch',hpill:'headless MCP loading',val:['RAYU_RUN_MCP=0','RAYU_RUN_MCP_WAIT_MS','RAYU_RUN_MCP_WAIT_MS=0','cached schemas instant'],sw:[false,true,false,true]},
    'integrations-headless-cost-levers':{e:'board',kind:'cost-levers-board',kick:'TRIM HEADLESS RUN COST',tm:'Five levers bound a run',td:'Five levers: auto-poke, minimal tools, smaller model, no MCP, timeout',cols:2,mode:'lever',hpill:'scripted run budget',val:['RAYU_RUN_AUTO_POKE=0','--tool-profile minimal','-m <smaller-model>','RAYU_RUN_MCP=0','timeout(1) wrapper'],sw:[false,true,false,false,false]},
    'integrations-headless-verdicts':{e:'timeline',kind:'verdict-gate-timeline',kick:'CHECK VERDICTS IN SCRIPTS',tm:'Exit codes are coarse',td:'Exit codes say 0 or 1 — add a JSON verdict in .text or a turn_end hook',fl:'gate',tok:['0 done · 1 anything else','verdict inside .text','jq -e checks .text','turn_end + RAYU_HOOK_STATUS'],lab:['coarse exit code','ask for JSON','parse with jq','or use a hook'],note:['the exit code cannot carry nuance','ask for a JSON verdict in the text','jq -e turns checks into an exit status','a turn_end hook sees the real status'],foot:'Exit code tells you done or not; the JSON verdict tells you whether it passed.'}
  };
  Object.keys(SPEC).forEach(id=>{const sp=SPEC[id];S[id]=(m)=>E[sp.e](d,PAL[(d.source||'').slice(0,2)]||PAL['27'],sp,m);});


  
  const build=S[d.id];
  if(build) return build(m);
  // safety net: an unassigned record still gets a readable vertical field guide, never an empty plate
  let s=t(16,28,d.title||"RayuCode",m?19:25,"#f5f3ef",700);
  d.nodes.forEach((n,i)=>{const y=(m?54:58)+i*(m?104:74), x=16, w=m?328:1048, h=m?92:62;
    s+=P(i,A(x,y,w,h,13,"#1c1b20","#37343f")+art(n.icon,x+10,y+10,m?34:38)+t(x+56,y+28,tr(n.title,m?15.5:18,w-70,false,700),m?15.5:18,"#f5f3ef",700)+t(x+56,y+52,tr(n.subtitle,m?12.5:14.5,w-70,true),m?12.5:14.5,"#b9b5ad",500,"start",true));
  });
  return {kind:"developer-generic-field-guide",svg:s,height:(m?54:58)+d.nodes.length*(m?104:74)+12};
};

export default scene;
