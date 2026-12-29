/* Adapted from the RayuCode Field guide scene module "help"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
  const A=u.art, Tx=u.text;
  const K='#f5f3ef', SUB='#c5c1bb', MUT='#a29d94', LN='#35333d', PANEL='#201f25', DEEP='#1b191e';
  const MINT='#72c5a5', CYAN='#88c0d7', AMBER='#dbb86f', RED='#df7e7e', VIO='#b19eee', ORG='#df9f7f', PNK='#e69ab2';
  const R=(x,y,w,h,f,r,st,sw,ex)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r==null?12:r}" fill="${f}" stroke="${st||'none'}" stroke-width="${sw==null?1.5:sw}"${ex?' '+ex:''}/>`;
  const O=(x,y,w,h,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r==null?16:r}" fill="none" stroke="#383640" stroke-width="1.6" class="story-accent"/>`;
  const T=(x,y,v,s,f,w,a,mo)=>Tx(x,y,v,s==null?18:s,f||K,w==null?500:w,a||'start',!!mo);
  const L=(x1,y1,x2,y2,c,sw,ds)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c||LN}" stroke-width="${sw==null?2.5:sw}" stroke-linecap="round"${ds?' stroke-dasharray="'+ds+'"':''}/>`;
  const CIR=(cx,cy,r,f,st,sw,ds)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f||'none'}" stroke="${st||'none'}" stroke-width="${sw==null?2:sw}"${ds?' stroke-dasharray="'+ds+'"':''}/>`;
  const AH=(x,y,dir,c,sz)=>{const t=sz||6,o={r:[0,0,-t*1.7,-t,-t*1.7,t],l:[0,0,t*1.7,-t,t*1.7,t],d:[0,0,-t,-t*1.7,t,-t*1.7],u:[0,0,-t,t*1.7,t,t*1.7]}[dir];return `<polygon points="${x+o[0]},${y+o[1]} ${x+o[2]},${y+o[3]} ${x+o[4]},${y+o[5]}" fill="${c||'#403d49'}"/>`;};
  const tog=(x,y,on,oc,offc,kc,ks)=>{const trc=on?(oc||'#305e4d'):(offc||'#302e37');const stc=on?(oc||MINT):(ks||'#898376');return R(x,y,84,42,trc,21,stc,2)+CIR(on?x+61:x+23,y+21,14.5,on?K:(kc||'#b4afa6'));};
  const bug=(cx,cy,r,col)=>`<g stroke="${col}" stroke-width="${(r*0.16).toFixed(1)}" stroke-linecap="round" fill="none"><line x1="${cx-r*0.75}" y1="${cy-r*0.15}" x2="${cx-r*1.5}" y2="${cy-r*0.5}"/><line x1="${cx+r*0.75}" y1="${cy-r*0.15}" x2="${cx+r*1.5}" y2="${cy-r*0.5}"/><line x1="${cx-r*0.8}" y1="${cy+r*0.45}" x2="${cx-r*1.55}" y2="${cy+r*0.8}"/><line x1="${cx+r*0.8}" y1="${cy+r*0.45}" x2="${cx+r*1.55}" y2="${cy+r*0.8}"/><line x1="${cx-r*0.35}" y1="${cy-r*1.1}" x2="${cx-r*0.75}" y2="${cy-r*1.8}"/><line x1="${cx+r*0.35}" y1="${cy-r*1.1}" x2="${cx+r*0.75}" y2="${cy-r*1.8}"/><ellipse cx="${cx}" cy="${cy+r*0.2}" rx="${r*0.74}" ry="${r*0.94}" fill="${col}" stroke="none"/><circle cx="${cx}" cy="${cy-r*1.02}" r="${r*0.44}" fill="${col}" stroke="none"/><circle cx="${cx-r*0.28}" cy="${cy-r*0.05}" r="${r*0.19}" fill="#5c2a32" stroke="none"/><circle cx="${cx+r*0.3}" cy="${cy+r*0.52}" r="${r*0.19}" fill="#5c2a32" stroke="none"/></g>`;
  const badge=(cx,cy,num,fill,stroke,txt)=>CIR(cx,cy,16,fill||'#312f38',stroke||'#3e3b47',1.8)+T(cx,cy+5.5,num,16,txt||K,700,'middle');
  const id=d.id;

  /* ============================ 10 · Report a bug ============================ */
  if(id==='bug'){
    if(!m){
      let s='';
      s+=T(26,34,'A BUG REPORT THAT ACTUALLY HELPS',15,'#98a3c0',700);
      s+=L(263,216,279,216,'#3e3b47',3)+AH(286,216,'r','#3e3b47',6);
      s+=L(571,216,587,216,'#3e3b47',3)+AH(594,216,'r','#3e3b47',6);
      s+=L(807,216,825,216,'#3e3b47',3)+AH(832,216,'r','#3e3b47',6);
      /* part 0 — sighting + /support */
      s+=`<g data-part="0">`+R(24,52,238,352,PANEL,16,'#34323c')+O(24,52,238,352,16)
        +CIR(88,116,38,'#251922',RED,2.5,'6 6')+bug(88,118,17,RED)
        +T(136,104,'BUG',27,'#e69a9a',700)+T(136,128,'in RayuCode',15.2,SUB)+T(136,150,'spotted!',15.2,'#f4d1d1',600)
        +R(40,176,206,118,'#1b191e',10,'#36333e')
        +CIR(54,190,3,'#3e3b47')+CIR(64,190,3,'#3e3b47')+CIR(74,190,3,'#3e3b47')
        +T(54,224,'>',17,MINT,700,'start',true)+T(72,224,'/support',18,MINT,700,'start',true)
        +T(54,252,'prefills a diagnostics',15.2,'#e3e0da')+T(54,274,'payload for you',15.2,'#e3e0da')
        +T(40,338,'1 · Prefill diagnostics',18.5,K,700)+T(40,368,'/support in the TUI',16,MINT,600,'start',true)
        +`</g>`;
      /* part 1 — export JSON bundle */
      s+=`<g data-part="1">`+R(286,52,284,352,'#1e1c22',16,'#34323c')+O(286,52,284,352,16)
        +R(302,76,252,238,'#1b191e',12,'#36333e')
        +CIR(316,92,3,'#3e3b47')+CIR(326,92,3,'#3e3b47')+CIR(336,92,3,'#3e3b47')+T(346,96,'terminal',14.4,MUT)
        +L(314,110,542,110,'#302e37',1.4)
        +T(314,140,'$',17,MINT,700,'start',true)+T(330,140,'rayu auth doctor',17,'#f5f3ef',700,'start',true)
        +T(330,166,'--json',17,CYAN,700,'start',true)
        +L(314,180,542,180,'#302e37',1.4)
        +R(316,194,84,92,'#201f25',8,'#3e3b47')+T(358,250,'{ }',31,CYAN,700,'middle',true)
        +T(314,306,'Diagnostics ready',15.5,CYAN,600,'start',true)
        +T(414,216,'JSON diagnostics',16.4,K,600)+T(414,240,'bundle',16.4,K,600)
        +T(414,268,'exported, ready',15.2,SUB)+T(414,290,'to attach',15.2,SUB)
        +T(302,338,'2 · Export JSON bundle',18.5,K,700)+T(302,368,'rayu auth doctor --json',16,MINT,600,'start',true)
        +`</g>`;
      /* part 2 — /feedback */
      s+=`<g data-part="2">`+R(594,52,212,352,PANEL,16,'#34323c')+O(594,52,212,352,16)
        +R(608,72,184,246,'#1d1c21',10,'#3b3843')
        +R(618,84,132,30,'#1b191e',8,'#36333e')+T(628,105,'/feedback',16,MINT,700,'start',true)
        +T(618,142,'Steps I took',15,SUB)+L(618,152,782,152,'#3b3843',1.4)
        +T(618,186,'What I expected',15,SUB)+L(618,196,782,196,'#3b3843',1.4)
        +T(618,230,'What happened',15,SUB)+L(618,240,782,240,'#3b3843',1.4)
        +R(618,258,164,30,'#182421',8,'#4c7365')+T(630,278,'+ attach bundle',15,MINT,600)
        +T(608,330,'3 · Submit bug',18.5,K,700)+T(608,354,'details',18.5,K,700)
        +T(608,382,'/feedback in the TUI',15,MINT,600,'start',true)
        +`</g>`;
      /* part 3 — reach support */
      s+=`<g data-part="3">`+R(832,52,224,352,PANEL,16,'#34323c')+O(832,52,224,352,16)
        +A('mail',920,70,48)
        +R(876,128,136,84,'#232128',10,'#9fa7df',2)+`<polyline points="878,134 944,180 1010,134" fill="none" stroke="#9fa7df" stroke-width="2" stroke-linejoin="round"/>`
        +T(944,238,'attach diagnostic bundle',15,SUB,500,'middle')
        +R(842,258,204,36,'#1b191e',8,'#36333e')+T(850,282,'rayucode@gmail.com',17,CYAN,600,'start',true)
        +T(848,338,'4 · Reach support',18.5,K,700)+T(848,368,'send details + bundle',15.2,SUB)
        +`</g>`;
      s+=T(24,438,'A helpful report: what you did, what you expected, what happened — plus the diagnostics bundle.',15.4,SUB);
      return {kind:'help-bug-report',svg:s,height:462};
    }
    let s='';
    s+=T(16,28,'REPORT A BUG THAT HELPS',13.5,'#98a3c0',700);
    /* mobile part 0 */
    s+=`<g data-part="0">`+R(14,42,332,166,PANEL,16,'#34323c')+O(14,42,332,166,16)
      +badge(40,72,'1')+T(62,78,'Prefill diagnostics',17.5,K,700)+T(26,106,'/support in the TUI',14.5,MINT,600,'start',true)
      +CIR(56,160,26,'#251922',RED,2.2,'5 5')+bug(56,162,12,RED)
      +R(96,124,236,70,'#1b191e',9,'#36333e')
      +T(108,150,'>',14.5,MINT,700,'start',true)+T(124,150,'/support',15,MINT,700,'start',true)
      +T(108,174,'prefills a diagnostics payload',13.6,'#e3e0da')
      +`</g>`;
    /* mobile part 1 */
    s+=`<g data-part="1">`+R(14,218,332,166,PANEL,16,'#34323c')+O(14,218,332,166,16)
      +badge(40,248,'2')+T(62,254,'Export JSON bundle',17.5,K,700)+T(26,282,'rayu auth doctor --json',14.5,MINT,600,'start',true)
      +R(26,294,308,76,'#1b191e',10,'#36333e')
      +T(38,322,'$ rayu auth doctor --json',14.5,'#f5f3ef',600,'start',true)
      +T(38,348,'JSON bundle exported to attach',14.2,SUB)
      +`</g>`;
    /* mobile part 2 */
    s+=`<g data-part="2">`+R(14,394,332,176,PANEL,16,'#34323c')+O(14,394,332,176,16)
      +badge(40,424,'3')+T(62,430,'Submit bug details',17.5,K,700)+T(26,458,'/feedback in the TUI',14.5,MINT,600,'start',true)
      +R(26,470,308,88,'#1d1c21',10,'#3b3843')
      +T(38,492,'Steps I took',14,SUB)+L(38,500,196,500,'#3b3843',1.3)
      +T(38,516,'What I expected',14,SUB)+L(38,524,196,524,'#3b3843',1.3)
      +T(38,540,'What happened',14,SUB)+L(38,548,196,548,'#3b3843',1.3)
      +R(212,482,112,58,'#182421',10,'#4c7365')+T(268,508,'+ attach',14,MINT,700,'middle')+T(268,528,'bundle',14,MINT,700,'middle')
      +`</g>`;
    /* mobile part 3 */
    s+=`<g data-part="3">`+R(14,580,332,186,PANEL,16,'#34323c')+O(14,580,332,186,16)
      +badge(40,610,'4')+T(62,616,'Reach support',17.5,K,700)+T(26,644,'send report + bundle',14.5,SUB)
      +R(28,660,110,62,'#232128',9,'#9fa7df',1.8)+`<polyline points="30,666 83,702 136,666" fill="none" stroke="#9fa7df" stroke-width="1.8" stroke-linejoin="round"/>`
      +R(150,660,190,34,'#1b191e',8,'#36333e')+T(158,683,'rayucode@gmail.com',14.5,CYAN,600,'start',true)
      +T(26,742,'Attach your diagnostics bundle.',14.2,SUB)
      +`</g>`;
    return {kind:'help-bug-report',svg:s,height:786};
  }

  /* ======================== 10 · Fast diagnostics ======================== */
  if(id==='troubleshooting'){
    if(!m){
      let s='';
      const rows=[
        ['rayu version','Your installed CLI version',CYAN,'version'],
        ['rayu auth status','Who is signed in right now',VIO,'user'],
        ['rayu auth doctor --validate','Tokens valid + hosts reachable',MINT,'shield'],
        ['rayu api-bridge --help','Usage and flags for the bridge',ORG,'plug']
      ];
      s+=T(32,42,'SOMETHING BROKEN? RUN THESE FOUR CHECKS FIRST',15,'#98a3c0',700);
      s+=T(1044,42,'~1 MINUTE',15,AMBER,700,'end');
      s+=T(160,58,'RUN THIS',14.2,MUT,700)+T(1026,58,'WHAT IT TELLS YOU',14.2,MUT,700,'end');
      for(let i=0;i<4;i++){
        const y=66+i*98;
        if(i<3) s+=L(66,y+43,66,y+98+0,'#3b3843',2.5,'4 8');
        const j=i===3?' data-jump="bug"':'';
        s+=`<g data-part="${i}"${j}>`+R(32,y,1016,86,'#201f25',16,'#33313b')+O(32,y,1016,86,16)
          +R(34,y+10,6,66,rows[i][2],3)
          +CIR(66,y+43,22,'#232228',rows[i][2],2)+T(66,y+50,String(i+1),20,rows[i][2],700,'middle')
          +A(rows[i][3],104,y+21,44)
          +T(160,y+38,rows[i][0],19,'#f5f3ef',700,'start',true)
          +T(160,y+64,'quick check '+(i+1)+' of 4',15,SUB)
          +T(1026,y+50,rows[i][1],18.5,rows[i][2],600,'end')
          +AH(1004,y+44,'r',rows[i][2],4)
          +`</g>`;
      }
      s+=T(32,462,'Still stuck after all four? Open the bug-report flow — it collects diagnostics for you.',15,SUB);
      return {kind:'help-fast-diagnostics',svg:s,height:484};
    }
    let s='';
    const rows=[
      ['rayu version','Your installed CLI version',CYAN,'version'],
      ['rayu auth status','Who is signed in right now',VIO,'user'],
      ['rayu auth doctor --validate','Tokens valid + hosts reachable',MINT,'shield'],
      ['rayu api-bridge --help','Usage and flags for the bridge',ORG,'plug']
    ];
    s+=T(16,28,'FAST DIAGNOSTICS · 4 CHECKS',14,'#98a3c0',700);
    for(let i=0;i<4;i++){
      const y=46+i*154;
      const j=i===3?' data-jump="bug"':'';
      s+=`<g data-part="${i}"${j}>`+R(14,y,332,146,'#201f25',16,'#33313b')+O(14,y,332,146,16)
        +R(16,y+10,5,126,rows[i][2],2.5)
        +CIR(42,y+30,15,'#232228',rows[i][2],1.8)+T(42,y+36,String(i+1),15,rows[i][2],700,'middle')
        +A(rows[i][3],64,y+12,34)
        +T(332,y+36,rows[i][1],14.6,rows[i][2],600,'end')
        +T(26,y+76,rows[i][0],15.5,'#f5f3ef',700,'start',true)
        +(i===3
          ? T(26,y+112,'Still stuck? Tap to report a bug →',15,ORG,600)
          : T(26,y+112,'Check '+(i+1)+' of 4 — takes seconds',15,SUB))
        +`</g>`;
    }
    return {kind:'help-fast-diagnostics',svg:s,height:686};
  }

  /* ======================== 10 · Fix 403 API key ======================== */
  if(id==='operations-fix-403-api-key'){
    if(!m){
      let s='';
      s+=T(294,42,'TRIAGE THE 403 IN ORDER',15,'#98a3c0',700);
      /* part 0 */
      s+=`<g data-part="0">`+R(28,62,232,396,'#251922',16,RED,2.2)+O(28,62,232,396,16)
        +T(48,146,'403',62,'#e69a9a',700)+A('lock',186,84,46)
        +T(48,190,'API key rejected',20.5,K,700)+T(48,214,'HTTP 403',15.2,'#e8a2a2',600,'start',true)
        +L(48,232,240,232,'#4a333b',1.6)
        +T(48,262,'Usually one of three:',16.4,'#f4d1d1',600)
        +CIR(56,290,4,ORG)+T(70,296,'plan tier',16.4,K)
        +CIR(56,320,4,CYAN)+T(70,326,'allowedModels',16.4,K,'500','start',true)
        +CIR(56,350,4,AMBER)+T(70,356,'stored rayu.env',16.4,K)
        +L(48,376,240,376,'#4a333b',1.6)
        +T(48,408,'Work through 1 → 4.',16.4,'#f4d1d1',600)
        +`</g>`;
      /* rows */
      const rw=762;
      let y=62;
      const rows4=[
        {n:'1',icon:'credit',ac:ORG,title:'Check plan tier',lines:['API keys need Pro, Plus, Max or an eligible team plan'],h:88},
        {n:'2',icon:'key',ac:CYAN,title:'Inspect allowedModels',lines:['Dashboard → API Keys — is a model allowlist in the way?'],h:88},
        {n:'3',icon:'files',ac:AMBER,title:'Check stored env',lines:['rayu.env — typos or trailing quotes? permissions must be 0600'],h:88},
        {n:'4',icon:'globe',ac:MINT,title:'Verify live access',mono:['curl https://gateway.rayucode.com/v1/models','-H "Authorization: Bearer $RAYU_API_KEY"'],h:108}
      ];
      const ys=[62,158,254,350];
      for(let i=0;i<4;i++){
        const r=rows4[i],ry=ys[i];
        s+=`<g data-part="${i+1}">`+R(294,ry,rw,r.h,'#201f25',16,'#33313b')+O(294,ry,rw,r.h,16)
          +R(296,ry+10,6,r.h-20,r.ac,3)
          +CIR(326,ry+44,19,'#232228',r.ac,2)+T(326,ry+50,r.n,17,r.ac,700,'middle')
          +A(r.icon,354,ry+22,44)
          +T(412,ry+36,r.title,19.5,K,700);
        if(r.mono){
          s+=T(412,ry+64,r.mono[0],17,'#f5f3ef',600,'start',true)
            +T(412,ry+88,r.mono[1],17,'#f5f3ef',600,'start',true);
        }else{
          s+=T(412,ry+64,r.lines[0],16.6,SUB);
        }
        s+=`</g>`;
      }
      return {kind:'help-403-triage',svg:s,height:486};
    }
    let s='';
    s+=`<g data-part="0">`+R(14,14,332,132,'#251922',16,RED,2)+O(14,14,332,132,16)
      +T(30,84,'403',46,'#e69a9a',700)+T(132,54,'API key rejected',18,K,700)
      +T(132,82,'HTTP 403 · work in order',14.4,'#f4d1d1',600)+A('lock',292,26,40)
      +T(30,122,'Usually plan, allowedModels or rayu.env.',14.2,SUB)
      +`</g>`;
    const rows4=[
      {n:'1',icon:'credit',ac:ORG,title:'Check plan tier',a:'API keys need Pro, Plus, Max',b:'or an eligible team plan'},
      {n:'2',icon:'key',ac:CYAN,title:'Inspect allowedModels',a:'Dashboard → API Keys — check',b:'for a model allowlist'},
      {n:'3',icon:'files',ac:AMBER,title:'Check stored env',a:'rayu.env: typos or trailing',b:'quotes; permissions 0600'},
      {n:'4',icon:'globe',ac:MINT,title:'Verify live access',mono:['curl https://gateway.rayucode.com','/v1/models \\','-H "Authorization: Bearer','$RAYU_API_KEY"']}
    ];
    const ys=[158,316,474,632];
    for(let i=0;i<4;i++){
      const r=rows4[i],y=ys[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,150,'#201f25',16,'#33313b')+O(14,y,332,150,16)
        +R(16,y+10,5,130,r.ac,2.5)
        +CIR(44,y+31,15,'#232228',r.ac,1.8)+T(44,y+37,r.n,15,r.ac,700,'middle')
        +A(r.icon,70,y+12,34)+T(112,y+37,r.title,18,K,700);
      if(r.mono){
        s+=T(26,y+74,r.mono[0],14,'#f5f3ef',600,'start',true)
          +T(26,y+95,r.mono[1],14,'#f5f3ef',600,'start',true)
          +T(26,y+116,r.mono[2],14,'#f5f3ef',600,'start',true)
          +T(26,y+137,r.mono[3],14,'#f5f3ef',600,'start',true);
      }else{
        s+=T(26,y+82,r.a,15.6,SUB)+T(26,y+106,r.b,15.6,SUB);
      }
      s+=`</g>`;
    }
    return {kind:'help-403-triage',svg:s,height:800};
  }

  /* ======================== 10 · Expired sign-in ======================== */
  if(id==='operations-fix-auth-required'){
    if(!m){
      let s='';
      /* chrome connectors */
      s+=`<path d="M274 242 C286 242 282 108 294 108" fill="none" stroke="#3b3843" stroke-width="2.4"/>`+AH(294,108,'r','#403d49',5.5);
      s+=`<path d="M274 250 C286 250 282 240 294 240" fill="none" stroke="#3b3843" stroke-width="2.4"/>`+AH(294,240,'r','#403d49',5.5);
      s+=`<path d="M274 258 C286 258 282 372 294 372" fill="none" stroke="#3b3843" stroke-width="2.4"/>`+AH(294,372,'r','#403d49',5.5);
      s+=L(562,108,578,108,'#3b3843',2.4)+AH(586,108,'r','#403d49',5.5);
      s+=L(562,240,578,240,'#3b3843',2.4)+AH(586,240,'r','#403d49',5.5);
      s+=L(562,372,578,372,'#3b3843',2.4)+AH(586,372,'r','#403d49',5.5);
      /* part 0 */
      s+=`<g data-part="0">`+R(24,150,250,218,'#251b23',16,RED,2.2)+O(24,150,250,218,16)
        +A('lock',42,164,44)
        +T(42,230,'Expired sign-in',21,K,700)
        +T(42,258,'Authentication',17,'#e8a2a2',700)+T(42,280,'required',17,'#e8a2a2',700)
        +L(42,296,256,296,'#4a333b',1.5)
        +T(42,322,'Sign in again on the',15.4,'#f4d1d1')+T(42,344,'surface that asked.',15.4,'#f4d1d1')
        +`</g>`;
      /* surfaces */
      const surf=[
        ['CLI','terminal',MINT,'rayu login',true,'~/.rayu/rayu-auth.json',17.5],
        ['Desktop app','laptop',CYAN,'Settings → Account',false,'~/.rayu/auth/desktop.json',17.5],
        ['VS Code','code',VIO,'Command Palette sign-in',false,'~/.rayu/auth/vscode.json',16.5]
      ];
      const ys=[48,180,312];
      for(let i=0;i<3;i++){
        const y=ys[i],q=surf[i];
        s+=`<g data-part="${i+1}">`+R(294,y,268,120,'#201f25',16,'#33313b')+O(294,y,268,120,16)
          +R(296,y+10,6,100,q[2],3)
          +A(q[1],310,y+12,38)+T(368,y+38,q[0],20,K,700)
          +T(310,y+78,q[3],q[6],q[2],600,'start',q[4])
          +T(310,y+104,q[5],14.5,SUB,500,'start',true)
          +`</g>`;
      }
      /* part 4 validation */
      s+=`<g data-part="4">`+R(586,48,470,384,'#161e24',16,'#3e6557',2)+O(586,48,470,384,16)
        +A('checks',604,64,48)
        +T(664,92,'Validate tokens',22,K,700)
        +T(664,120,'rayu auth doctor --validate',16.5,MINT,600,'start',true)
        +R(604,144,434,148,'#1b191e',12,'#36333e')
        +T(620,172,'$ rayu auth doctor --validate',16,'#f5f3ef',600,'start',true)
        +T(620,200,'Verifies refresh tokens + reachability to:',16.2,K)
        +R(620,212,168,28,'#201f25',8,'#3f3c47')+T(630,232,'api.rayucode.com',15,CYAN,600,'start',true)
        +R(798,212,224,28,'#201f25',8,'#3f3c47')+T(808,232,'gateway.rayucode.com',15,CYAN,600,'start',true)
        +T(620,270,'Run it after signing in again.',16,SUB)
        +T(604,324,'Each surface keeps its own sign-in file.',18,K,600)
        +T(604,350,'Signing out of one does not sign out the others.',16.4,SUB)
        +T(604,382,'3 surfaces · 3 separate sign-in files',15.2,MUT)
        +`</g>`;
      s+=T(24,462,'Pick the sign-in route for the surface that showed the error — then validate.',15.4,SUB);
      return {kind:'help-signin-surfaces',svg:s,height:482};
    }
    let s='';
    /* mobile part 0 */
    s+=`<g data-part="0">`+R(14,14,332,142,'#251b23',16,RED,2)+O(14,14,332,142,16)
      +A('lock',28,30,42)+T(82,52,'Expired sign-in',19,K,700)
      +T(82,78,'Authentication required',15.5,'#e8a2a2',700)
      +T(28,108,'Sign in again on the surface',14.8,'#f4d1d1')
      +T(28,130,'that shows the error.',14.8,'#f4d1d1')
      +`</g>`;
    const surf=[
      ['CLI','terminal',MINT,'rayu login',true,'~/.rayu/rayu-auth.json',15.5],
      ['Desktop app','laptop',CYAN,'Settings → Account',false,'~/.rayu/auth/desktop.json',15.5],
      ['VS Code','code',VIO,'Command Palette sign-in',false,'~/.rayu/auth/vscode.json',15]
    ];
    const ys=[168,282,396];
    for(let i=0;i<3;i++){
      const y=ys[i],q=surf[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,106,'#201f25',16,'#33313b')+O(14,y,332,106,16)
        +R(16,y+10,6,86,q[2],3)
        +A(q[1],26,y+10,32)+T(68,y+32,q[0],18,K,700)
        +T(26,y+62,q[3],q[6],q[2],600,'start',q[4])
        +T(26,y+88,q[5],14,SUB,500,'start',true)
        +`</g>`;
    }
    /* mobile part 4 */
    s+=`<g data-part="4">`+R(14,514,332,270,'#161e24',16,'#3e6557',2)+O(14,514,332,270,16)
      +A('checks',26,528,36)+T(72,552,'Validate tokens',18,K,700)
      +T(26,586,'rayu auth doctor --validate',14,MINT,600,'start',true)
      +R(26,598,308,86,'#1b191e',10,'#36333e')
      +T(38,622,'$ rayu auth doctor --validate',14,'#f5f3ef',600,'start',true)
      +T(38,644,'Checks refresh tokens +',14.5,'#e3e0da')
      +T(38,664,'reachability to both API hosts',14.5,'#e3e0da')
      +T(26,712,'Each keeps its own sign-in file.',15.5,K,600)
      +T(26,736,'Signing out of one leaves the',14.6,SUB)
      +T(26,758,'others signed in.',14.6,SUB)
      +`</g>`;
    return {kind:'help-signin-surfaces',svg:s,height:800};
  }

  /* ======================== 10 · Fix daemon connection ======================== */
  if(id==='operations-fix-daemon-connect'){
    if(!m){
      let s='';
      /* part 0 : broken connection scene */
      s+=`<g data-part="0">`+O(100,24,832,174,20)
        +R(120,48,180,108,'#201f25',12,'#403d49')+R(120,48,180,26,'#2f2d35',12)
        +CIR(134,61,3,'#df7e7e')+CIR(144,61,3,'#dbb86f')+CIR(154,61,3,'#72c5a5')
        +T(134,98,'Desktop',15.5,K,600)+T(134,124,'VS Code',15.5,K,600)
        +T(210,186,'Desktop or VS Code',17,SUB,600,'middle')
        +R(760,42,150,116,'#201f25',14,'#403d49')
        +R(772,54,126,26,'#312e37',7,'#403d49')+CIR(784,67,4,MINT)+T(796,72,'rayu daemon',13.5,K,600,'start',true)
        +R(772,86,126,26,'#312e37',7,'#403d49')+CIR(784,99,4,MINT)+L(796,99,884,99,'#3e3b47',3)
        +R(772,118,126,26,'#312e37',7,'#403d49')+CIR(784,131,4,MINT)+L(796,131,884,131,'#3e3b47',3)
        +T(835,186,'shared daemon',17,SUB,600,'middle')
        +L(300,100,484,100,RED,5,'10 10')+CIR(300,100,6,RED)
        +L(596,100,760,100,RED,5,'10 10')+CIR(760,100,6,RED)
        +CIR(540,100,27,'#251b21',RED,2.5)+L(528,88,552,112,RED,4.5)+L(552,88,528,112,RED,4.5)
        +T(540,50,"App can't connect",23,'#e8a2a2',700,'middle')
        +T(540,154,'lost the daemon link',15.5,SUB,500,'middle')
        +`</g>`;
      /* repair track */
      s+=R(28,210,1024,248,'#1e1c22',18,'#34323c');
      s+=L(288,336,296,336,'#403d49',2.4)+AH(302,336,'r','#403d49',5.5)
        +L(540,336,548,336,'#403d49',2.4)+AH(554,336,'r','#403d49',5.5)
        +L(792,336,800,336,'#403d49',2.4)+AH(806,336,'r','#403d49',5.5);
      const xs=[44,296,548,800], cards=[
        {n:'1',icon:'server',ac:CYAN,title:'Check shared socket',code:'rayu-api.sock',d1:'Shared socket or named',d2:'pipe between surfaces.',tag:'macOS · Linux · Windows'},
        {n:'2',icon:'checks',ac:MINT,title:'Runtime Doctor',code:'Shared',d1:'In VS Code it reports',d2:'Shared ownership.',tag:'VS Code command palette'},
        {n:'3',icon:'settings',ac:VIO,title:'Desktop Connections',code:'Settings → Daemon',d1:'Check ping latency,',d2:'restart the bridge.',tag:'Desktop app'},
        {n:'4',icon:'tool',ac:AMBER,title:'Pin custom binary',code:'RAYU_BINARY',d1:'Only for a custom',d2:'binary path or setting.',tag:'rayucode.binaryPath'}
      ];
      for(let i=0;i<4;i++){
        const x=xs[i],c=cards[i];
        s+=`<g data-part="${i+1}">`+R(x,228,232,214,PANEL,14,'#34323c')+O(x,228,232,214,14)
          +badge(x+28,254,c.n,'#232228',c.ac,c.ac)
          +A(c.icon,x+176,240,40)
          +T(x+16,296,c.title,18.5,K,700)
          +T(x+16,336,c.code,17,c.ac,600,'start',c.code.indexOf('.')>=0||c.code.indexOf('_')>=0)
          +T(x+16,372,c.d1,15.6,SUB)+T(x+16,396,c.d2,15.6,SUB)
          +T(x+16,426,c.tag,c.tag.indexOf('rayucode')>=0||c.tag.indexOf('Linux')>=0?14:14.6,MUT,500,'start',c.tag.indexOf('rayucode')>=0||c.tag.indexOf('Linux')>=0)
          +`</g>`;
      }
      return {kind:'help-daemon-repair',svg:s,height:486};
    }
    let s='';
    /* mobile part 0 */
    s+=`<g data-part="0">`+O(6,6,348,130,18)
      +R(16,34,118,70,'#201f25',10,'#403d49')+R(16,34,118,18,'#2f2d35',9)
      +CIR(28,43,2.5,'#df7e7e')+CIR(36,43,2.5,'#dbb86f')+CIR(44,43,2.5,'#72c5a5')
      +T(28,68,'Desktop',13.4,K,600)+T(28,88,'VS Code',13.4,K,600)
      +T(75,122,'Desktop or VS Code',14.6,SUB,600,'middle')
      +R(238,34,104,70,'#201f25',11,'#403d49')
      +R(248,44,84,16,'#312e37',5,'#403d49')+CIR(257,52,3,MINT)+L(266,52,322,52,'#3e3b47',2.4)
      +R(248,64,84,16,'#312e37',5,'#403d49')+CIR(257,72,3,MINT)+L(266,72,322,72,'#3e3b47',2.4)
      +R(248,84,84,14,'#312e37',5,'#403d49')+CIR(257,91,3,MINT)+L(266,91,322,91,'#3e3b47',2.4)
      +T(290,122,'shared daemon',14.6,SUB,600,'middle')
      +L(134,68,164,68,RED,4.2,'7 7')+L(210,68,238,68,RED,4.2,'7 7')
      +CIR(187,68,20,'#251b21',RED,2.2)+L(179,60,195,76,RED,3.8)+L(195,60,179,76,RED,3.8)
      +T(187,22,"can't connect",15.2,'#e8a2a2',700,'middle')
      +`</g>`;
    const rows=[
      {n:'1',icon:'server',ac:CYAN,title:'Check shared socket',code:'rayu-api.sock',l1:'Shared socket or named pipe',l2:'macOS · Linux · Windows',mono:true},
      {n:'2',icon:'checks',ac:MINT,title:'Runtime Doctor',l1:'Runtime Doctor shows',l2:'Shared ownership when it',l3:'joins a running daemon.'},
      {n:'3',icon:'settings',ac:VIO,title:'Desktop Connections',l1:'Settings → Connections & Daemon',l2:'Check ping + restart the bridge.'},
      {n:'4',icon:'tool',ac:AMBER,title:'Pin custom binary',code:'RAYU_BINARY',l1:'Pin a custom binary path',l2:'rayucode.binaryPath',mono:true}
    ];
    const ys=[154,306,458,610];
    for(let i=0;i<4;i++){
      const y=ys[i],c=rows[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,144,PANEL,16,'#34323c')+O(14,y,332,144,16)
        +badge(42,y+28,c.n,'#232228',c.ac,c.ac)+A(c.icon,298,y+12,34)
        +T(68,y+34,c.title,18,K,700);
      if(i===0){
        s+=T(26,y+72,'rayu-api.sock',15.5,c.ac,600,'start',true)+T(26,y+100,'Shared socket or named pipe',15,SUB)+T(26,y+126,'macOS · Linux · Windows',14.2,MUT);
      }else if(i===1){
        s+=T(26,y+72,'Runtime Doctor shows',15.4,K)+T(26,y+98,'Shared ownership',16.5,c.ac,700)+T(26,y+124,'when it joins a running daemon.',14.6,SUB);
      }else if(i===2){
        s+=T(26,y+72,'Settings → Connections',15.2,K)+T(26,y+94,'& Daemon',15.2,K)+T(26,y+122,'Check ping + restart the bridge.',14.8,SUB);
      }else{
        s+=T(26,y+72,'RAYU_BINARY',15.5,c.ac,700,'start',true)+T(26,y+100,'Only to pin a custom binary path.',15,SUB)+T(26,y+126,'or rayucode.binaryPath',14.2,MUT,500,'start',true);
      }
      s+=`</g>`;
    }
    return {kind:'help-daemon-repair',svg:s,height:794};
  }

  /* ======================== 09 · Telemetry & privacy (panel) ======================== */
  if(id==='telemetry-data'){
    if(!m){
      let s='';
      s+=R(24,40,1032,396,'#1d1c21',20,'#34323c');
      s+=`<g data-part="0">`+O(34,50,260,376,14)+A('shield',48,62,60)
        +T(48,152,'PRIVACY BY DEFAULT',14,MINT,700)
        +T(48,190,'Telemetry &',27,K,700)+T(48,222,'privacy',27,K,700)
        +L(48,240,272,240,LN,1.6)
        +T(48,270,'No code or prompts',19.5,MINT,600)+T(48,296,'sent by default.',17,SUB)
        +T(48,328,'Usage metrics are opt-out.',15.4,SUB)
        +T(48,350,'Transcripts are strict opt-in.',15.4,SUB)
        +T(48,372,'Files and secrets: never.',15.4,SUB)
        +`</g>`;
      const rws=[
        {name:'Usage metrics',ac:MINT,tag:'usage_metrics',sub:'On by default — records command health, latency & errors',on:true,oc:'#305e4d',state:'ON · OPT-OUT',stc:MINT},
        {name:'Code & prompts',ac:RED,tag:'',sub:'Never sent by default — no files, prompts, replies or secrets',on:false,offc:'#271b21',kc:RED,ks:RED,state:'NEVER SENT',stc:RED},
        {name:'Full transcripts',ac:AMBER,tag:'30 days',sub:'Off by default — strict opt-in; keys become [REDACTED_SECRET]',on:false,offc:'#302e37',kc:'#b4afa6',ks:'#898376',state:'OFF · OPT-IN',stc:AMBER},
        {name:'User feedback',ac:VIO,tag:'',sub:'Only submitted when you run /feedback',on:false,offc:'#242329',kc:VIO,ks:VIO,state:'BY YOU ONLY',stc:VIO}
      ];
      const ys=[58,151,244,337];
      for(let i=0;i<4;i++){
        const y=ys[i],r=rws[i],x=322,w=714;
        s+=`<g data-part="${i+1}">`+R(x,y,w,82,PANEL,14,'#34323c')+O(x,y,w,82,14)
          +R(x+14,y+19,5,44,r.ac,2.5)
          +T(x+34,y+34,r.name,19.5,K,700);
        if(r.tag) s+=T(x+34+r.name.length*10.2+18,y+33,r.tag,14.5,MUT,500,'start',true);
        s+=T(x+34,y+61,r.sub,15.8,SUB)
          +tog(x+600,y+10,r.on,r.oc,r.offc,r.kc,r.ks)
          +T(x+w-12,y+74,r.state,15,r.stc,700,'end')
          +`</g>`;
      }
      return {kind:'help-telemetry-panel',svg:s,height:470};
    }
    let s='';
    s+=`<g data-part="0">`+O(20,20,320,128,14)+A('shield',26,28,48)
      +T(84,46,'Telemetry & privacy',20.5,K,700)
      +T(84,72,'No code or prompts sent',16.5,MINT,600)
      +T(84,94,'by default — ever.',15,SUB)
      +T(26,136,'Metrics opt-out · transcripts opt-in.',14.6,SUB)
      +`</g>`;
    const rws=[
      {name:'Usage metrics',tag:'usage_metrics',ac:MINT,sub:'On by default — turn it off anytime.',on:true,oc:'#305e4d',state:'ON default · opt-out',stc:MINT},
      {name:'Code & prompts',tag:'',ac:RED,sub:'Never sent by default — not in',sub2:'files, prompts or secrets.',on:false,offc:'#271b21',kc:RED,ks:RED,state:'NEVER SENT',stc:RED},
      {name:'Full transcripts',tag:'',ac:AMBER,sub:'Off — strict opt-in only.',sub2:'Secrets get redacted first.',on:false,offc:'#302e37',kc:'#b4afa6',ks:'#898376',state:'OFF · OPT-IN',stc:AMBER},
      {name:'User feedback',tag:'',ac:VIO,sub:'Sent only when you run /feedback.',on:false,offc:'#242329',kc:VIO,ks:VIO,state:'BY YOU ONLY',stc:VIO}
    ];
    const ys=[166,310,454,598];
    for(let i=0;i<4;i++){
      const y=ys[i],r=rws[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,132,PANEL,16,'#34323c')+O(14,y,332,132,16)
        +R(16,y+10,5,112,r.ac,2.5)
        +T(30,y+32,r.name,18.5,K,700);
      if(r.tag) s+=T(172,y+31,r.tag,14,MUT,500,'start',true);
      s+=T(30,y+58,r.sub,15,SUB);
      if(r.sub2) s+=T(30,y+80,r.sub2,15,SUB);
      s+=tog(246,y+78,r.on,r.oc,r.offc,r.kc,r.ks)
        +T(30,y+106,r.state,14.6,r.stc,700)
        +`</g>`;
    }
    return {kind:'help-telemetry-panel',svg:s,height:748};
  }

  /* ======================== 09 · Check or toggle telemetry ======================== */
  if(id==='operations-telemetry-status'){
    if(!m){
      let s='';
      s+=L(284,132,322,132,'#3b3843',2.4)+AH(328,132,'r','#403d49',5.5);
      s+=L(284,262,322,262,'#3b3843',2.4)+AH(328,262,'r','#403d49',5.5);
      s+=L(284,356,322,356,'#3b3843',2.4)+AH(328,356,'r','#403d49',5.5);
      s+=L(666,132,698,132,'#3b3843',2.4)+AH(704,132,'r','#403d49',5.5);
      s+=L(666,306,698,306,'#3b3843',2.4)+AH(704,306,'r','#403d49',5.5);
      /* part 0 hub */
      s+=`<g data-part="0">`+R(28,54,256,362,PANEL,16,'#3b3843')+O(28,54,256,362,16)
        +A('settings',48,72,54)
        +T(48,156,'TELEMETRY',14,CYAN,700)
        +T(48,186,'Telemetry controls',21,K,700)
        +T(48,212,'Inspect or toggle it',16.4,SUB)
        +L(48,230,264,230,LN,1.5)
        +CIR(55,258,4,CYAN)+T(68,264,'check current state',16,K)
        +CIR(55,292,4,MINT)+T(68,298,'opt in or out',16,K)
        +CIR(55,326,4,VIO)+T(68,332,'also in-session',16,K)
        +T(48,364,'Checking state never',14.8,SUB)+T(48,386,'creates an id.',14.8,SUB)
        +`</g>`;
      /* part 1 in-session */
      s+=`<g data-part="1">`+R(326,54,340,150,'#201f25',16,'#34323c')+O(326,54,340,150,16)
        +A('chat',342,66,36)+T(388,92,'In-session switch',19.5,K,700)
        +R(342,106,132,36,'#1b191e',8,'#3b3843')+T(354,131,'/telemetry',18,MINT,700,'start',true)
        +tog(562,104,false,'', '#242329',VIO,VIO)
        +T(342,170,'Toggle metrics or transcript',15.4,SUB)
        +T(342,190,'sharing without leaving chat.',15,SUB)
        +`</g>`;
      /* part 2 inspect */
      s+=`<g data-part="2">`+R(326,218,340,84,'#201f25',16,'#34323c')+O(326,218,340,84,16)
        +A('search',338,238,34)
        +T(386,252,'Inspect state',17.5,K,700)
        +T(386,278,'rayu telemetry status',16,CYAN,600,'start',true)
        +`</g>`;
      /* part 3 json */
      s+=`<g data-part="3">`+R(326,312,340,80,'#201f25',16,'#34323c')+O(326,312,340,80,16)
        +A('document',338,334,32)
        +T(382,344,'JSON check',17.5,K,700)
        +T(382,370,'status --json',16,CYAN,600,'start',true)
        +T(654,370,'machine-readable',14.4,SUB,500,'end')
        +`</g>`;
      /* part 4 opt in */
      s+=`<g data-part="4">`+R(702,54,352,158,'#16211d',16,'#3e6557',2)+O(702,54,352,158,16)
        +A('checks',716,68,38)+T(764,94,'Opt in',20,K,700)
        +tog(950,68,true,'#305e4d')
        +T(716,140,'rayu telemetry enable',17,MINT,600,'start',true)
        +T(716,172,'Turns usage metrics back on.',15.2,SUB)
        +`</g>`;
      /* part 5 opt out */
      s+=`<g data-part="5">`+R(702,228,352,160,'#1e1d23',16,'#756381',2)+O(702,228,352,160,16)
        +A('lock',716,242,38)+T(764,268,'Opt out',20,K,700)
        +tog(950,242,false,'', '#342937',RED,RED)
        +T(716,314,'rayu telemetry disable',17,AMBER,600,'start',true)
        +T(716,346,'Persistently disables all telemetry.',15.2,SUB)
        +`</g>`;
      s+=CIR(336,432,5,CYAN)+T(350,438,'rayu telemetry status checks without changing anything.',15.8,SUB);
      return {kind:'help-telemetry-deck',svg:s,height:464};
    }
    let s='';
    s+=`<g data-part="0">`+R(14,14,332,104,PANEL,16,'#3b3843')+O(14,14,332,104,16)
      +A('settings',26,22,40)+T(74,42,'Telemetry controls',18.5,K,700)
      +T(74,64,'Inspect or toggle it',15,SUB)
      +T(26,96,'check state · opt in/out · in-session',14,CYAN,600)
      +`</g>`;
    s+=`<g data-part="1">`+R(14,128,332,128,'#201f25',16,'#34323c')+O(14,128,332,128,16)
      +A('chat',26,140,28)+T(70,160,'In-session switch',17.5,K,700)
      +T(26,200,'/telemetry',17,MINT,700,'start',true)
      +tog(246,174,false,'', '#242329',VIO,VIO)
      +T(26,238,'Toggles metrics or transcript sharing.',14.6,SUB)
      +`</g>`;
    s+=`<g data-part="2">`+R(14,266,332,100,'#201f25',16,'#34323c')+O(14,266,332,100,16)
      +A('search',26,282,26)+T(66,300,'Inspect state',17.5,K,700)
      +T(26,334,'rayu telemetry status',15.5,CYAN,600,'start',true)
      +T(26,356,'checks only — never creates an id',14.4,SUB)
      +`</g>`;
    s+=`<g data-part="3">`+R(14,376,332,96,'#201f25',16,'#34323c')+O(14,376,332,96,16)
      +A('document',26,390,24)+T(60,406,'JSON check',17.5,K,700)
      +T(26,438,'status --json',15.5,CYAN,600,'start',true)
      +T(26,460,'machine-readable output for scripts',14.4,SUB)
      +`</g>`;
    s+=`<g data-part="4">`+R(14,482,332,138,'#16211d',16,'#3e6557',2)+O(14,482,332,138,16)
      +A('checks',26,494,28)+T(70,514,'Opt in',17.5,K,700)
      +tog(246,498,true,'#305e4d')
      +T(26,570,'rayu telemetry enable',15.5,MINT,600,'start',true)
      +T(26,598,'Turns usage metrics back on.',14.8,SUB)
      +`</g>`;
    s+=`<g data-part="5">`+R(14,632,332,154,'#1e1d23',16,'#756381',2)+O(14,632,332,154,16)
      +A('lock',26,644,28)+T(70,664,'Opt out',17.5,K,700)
      +tog(246,648,false,'', '#342937',RED,RED)
      +T(26,720,'rayu telemetry disable',15.5,AMBER,600,'start',true)
      +T(26,746,'Persistently disables all telemetry.',14.8,SUB)
      +T(26,770,'Use it to stay off for good.',14.4,MUT)
      +`</g>`;
    return {kind:'help-telemetry-deck',svg:s,height:800};
  }

  /* ======================== 09 · Telemetry hard opt-outs ======================== */
  if(id==='operations-telemetry-hard-opt-out'){
    if(!m){
      let s='';
      s+=T(32,38,'ANY ONE OF THESE OVERRIDES SAVED PREFERENCES',15,'#98a3c0',700);
      /* cables */
      s+=L(396,108,438,108,AMBER,3.5)+AH(446,108,'r',AMBER,7);
      s+=L(396,232,438,232,AMBER,3.5)+AH(446,232,'r',AMBER,7);
      s+=L(396,356,438,356,AMBER,3.5)+AH(446,356,'r',AMBER,7);
      s+=L(716,256,758,256,AMBER,3.5)+AH(766,256,'r',AMBER,7);
      const ins=[
        {n:'1',icon:'settings',t:'Rayu env switch',code:'RAYU_NO_TELEMETRY=1',d:'Set it in your shell profile or CI.'},
        {n:'2',icon:'globe',t:'Do Not Track',code:'DO_NOT_TRACK=1',d:'The standard Do Not Track convention.'},
        {n:'3',icon:'files',t:'Marker file',code:'~/.rayu/no_telemetry',d:'Create it once with touch.'}
      ];
      const ys=[52,176,300];
      let gIn='';
      for(let i=0;i<3;i++){
        const y=ys[i],q=ins[i];
        gIn+=`<g data-part="${i+1}">`+R(28,y,368,110,PANEL,14,'#3b3843')+O(28,y,368,110,14)
          +A(q.icon,44,y+16,38)+T(96,y+34,q.t,19,K,700)
          +R(88,y+42,292,34,'#1b191e',8,'#36333e')+T(100,y+65,q.code,17,AMBER,600,'start',true)
          +T(96,y+96,q.d,15.2,SUB)
          +`</g>`;
      }
      /* breaker */
      let g0=`<g data-part="0">`+R(452,52,264,400,'#222027',18,AMBER,2.2)+O(452,52,264,400,18)
        +T(584,86,'HARD OPT-OUT',16,AMBER,700,'middle')
        +R(544,106,80,170,'#1a191e',20,'#3b3843',2)
        +T(584,136,'ON',15,'#403d4a',700,'middle')
        +L(584,150,584,186,'#918c82',3)+AH(584,194,'d','#918c82',6)
        +R(552,206,64,56,'#312127',14,RED,2)+T(584,241,'OFF',17,'#e8a2a2',700,'middle')
        +T(584,320,'Beats saved',24,K,700,'middle')+T(584,350,'preferences',24,K,700,'middle')
        +T(584,384,'across every command & surface',15,SUB,500,'middle')
        +`</g>`;
      /* persistent */
      let g4=`<g data-part="4">`+R(770,150,286,228,'#16211d',16,'#3e6557',2)+O(770,150,286,228,16)
        +A('lock',788,166,42)+T(844,194,'Persistent off',20,K,700)
        +R(788,214,250,36,'#1b191e',8,'#36333e')+T(798,238,'rayu telemetry disable',16.5,MINT,600,'start',true)
        +T(788,284,'Writes the opt-out cleanly',16,SUB)
        +T(788,308,'so nothing is sent after.',16,SUB)
        +T(788,340,'Use it to stay off for good.',16,SUB)
        +`</g>`;
      s+=g0+gIn+g4;
      return {kind:'help-hard-optout-breaker',svg:s,height:486};
    }
    let s='';
    /* mobile breaker */
    s+=`<g data-part="0">`+R(14,14,332,176,'#222027',16,AMBER,2.2)+O(14,14,332,176,16)
      +T(28,40,'HARD OPT-OUT',14,AMBER,700)
      +R(36,54,44,96,'#1a191e',14,'#3b3843',2)
      +T(58,74,'ON',14,'#888277',700,'middle')
      +L(58,80,58,96,'#918c82',2.4)+AH(58,102,'d','#918c82',5)
      +R(42,104,32,40,'#312127',9,RED,1.8)
      +T(96,78,'Beats saved prefs',20,K,700)
      +T(96,104,'Overrides saved preferences',15.2,SUB)
      +T(96,126,'across every command & surface.',15.2,SUB)
      +T(96,154,'OFF → telemetry stays off',15.4,RED,700)
      +`</g>`;
    const ins=[
      {n:'1',icon:'settings',t:'Rayu env switch',code:'RAYU_NO_TELEMETRY=1',d:'Set it in your shell profile or CI.'},
      {n:'2',icon:'globe',t:'Do Not Track',code:'DO_NOT_TRACK=1',d:'The standard Do Not Track convention.'},
      {n:'3',icon:'files',t:'Marker file',code:'~/.rayu/no_telemetry',d:'Create it once with touch.'}
    ];
    const ys=[202,318,434];
    for(let i=0;i<3;i++){
      const y=ys[i],q=ins[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,108,PANEL,16,'#3b3843')+O(14,y,332,108,16)
        +A(q.icon,26,y+10,26)+T(62,y+29,q.t,17.5,K,700)
        +R(24,y+40,312,30,'#1b191e',8,'#36333e')+T(36,y+61,q.code,15.5,AMBER,600,'start',true)
        +T(26,y+94,q.d,14.6,SUB)
        +`</g>`;
    }
    s+=`<g data-part="4">`+R(14,554,332,196,'#16211d',16,'#3e6557',2)+O(14,554,332,196,16)
      +A('lock',26,566,30)+T(70,588,'Persistent off',18,K,700)
      +R(26,604,260,34,'#1b191e',8,'#36333e')+T(36,627,'rayu telemetry disable',15,MINT,600,'start',true)
      +T(26,664,'Writes the opt-out cleanly so',15.2,SUB)
      +T(26,686,'no telemetry events are sent after.',15.2,SUB)
      +T(26,714,'Use it to stay off for good.',14.8,SUB)
      +`</g>`;
    return {kind:'help-hard-optout-breaker',svg:s,height:770};
  }

  /* ======================== 09 · Transcript sharing pipeline ======================== */
  if(id==='operations-telemetry-transcript-share'){
    if(!m){
      let s='';
      s+=R(24,32,1032,420,'#1d1c21',20,'#34323c');
      s+=T(44,56,'TRANSCRIPT SHARING — STRICT OPT-IN PIPELINE',14,SUB,700);
      s+=R(44,316,974,36,'#201f25',18,'#34323c',1.8);
      s+=AH(283,334,'r','#403d49',6)+AH(531,334,'r','#403d49',6)+AH(779,334,'r','#403d49',6);
      /* part 0 */
      s+=`<g data-part="0">`
        +tog(117,66,true,'#305e4d')
        +R(125,132,68,84,PANEL,8,CYAN,2)
        +L(137,152,181,152,'#3e3b47',2)+L(137,166,173,166,'#3e3b47',2)+L(137,180,181,180,'#3e3b47',2)+L(137,194,165,194,'#3e3b47',2)
        +R(66,240,186,32,'#1b191e',8,'#36333e',1.5,'class="story-accent"')+T(76,262,'/telemetry opt-in',17,MINT,600,'start',true)
        +CIR(159,334,19,'#172723',MINT,2)+T(159,340,'1',18,MINT,700,'middle')
        +T(159,392,'Opt in explicitly',20,K,700,'middle')
        +T(159,416,'Strict opt-in · off by default',15,SUB,500,'middle')
        +T(159,438,'via onboarding or /telemetry',14.6,SUB,500,'middle')
        +`</g>`;
      /* part 1 */
      s+=`<g data-part="1">`
        +A('shield',387,58,40)
        +R(307,104,200,116,'#1f1e24',14,'#3f3c47',2,'class="story-accent"')
        +T(407,128,'CLIENT-SIDE',14.2,CYAN,700,'middle')
        +T(407,160,'[REDACTED_SECRET]',16,'#f5f3ef',700,'middle',true)
        +T(407,186,'keys & tokens replaced',14.6,SUB,500,'middle')
        +T(407,246,'before anything is uploaded',14.6,SUB,500,'middle')
        +CIR(407,334,19,'#18272f',CYAN,2)+T(407,340,'2',18,CYAN,700,'middle')
        +T(407,392,'Secret scrubbing',20,K,700,'middle')
        +T(407,416,'Secrets never leave raw —',15,SUB,500,'middle')
        +T(407,438,'scrubbed client-side',15,SUB,500,'middle')
        +`</g>`;
      /* part 2 */
      s+=`<g data-part="2">`
        +A('upload',635,54,40)
        +R(563,100,184,124,'#1f1e24',14,'#3f3c47',2,'class="story-accent"')
        +T(655,148,'8 MiB',34,CYAN,700,'middle')
        +T(655,172,'max compressed upload',14.6,SUB,500,'middle')
        +R(585,184,140,12,'#1b191e',6,'#36333e')+R(585,184,96,12,CYAN,6)
        +T(655,246,'oversized uploads are capped',14.4,SUB,500,'middle')
        +CIR(655,334,19,'#18272f',CYAN,2)+T(655,340,'3',18,CYAN,700,'middle')
        +T(655,392,'Size cap 8 MiB',20,K,700,'middle')
        +T(655,416,'Compressed uploads are',15,SUB,500,'middle')
        +T(655,438,'capped at 8 MiB',15,SUB,500,'middle')
        +`</g>`;
      /* part 3 */
      s+=`<g data-part="3">`
        +`<circle cx="903" cy="158" r="52" fill="#1f1e24" stroke="#e69ab2" stroke-width="3" class="story-accent"/>`
        +T(903,156,'30',32,PNK,700,'middle')+T(903,180,'days',15,PNK,700,'middle')
        +T(903,246,'stored objects deleted',14.6,SUB,500,'middle')
        +CIR(903,334,19,'#211f26',PNK,2)+T(903,340,'4',18,PNK,700,'middle')
        +T(903,392,'30-day expiry',20,K,700,'middle')
        +T(903,416,'Stored objects are deleted',15,SUB,500,'middle')
        +T(903,438,'after 30 days',15,PNK,500,'middle')
        +`</g>`;
      return {kind:'help-transcript-pipeline',svg:s,height:480};
    }
    let s='';
    s+=L(30,30,30,742,'#3b3843',3,'6 8');
    /* mobile part 0 */
    s+=`<g data-part="0">`+R(54,22,292,172,PANEL,16,'#34323c')+O(54,22,292,172,16)
      +CIR(30,56,17,'#172723',MINT,2)+T(30,62,'1',16,MINT,700,'middle')
      +T(66,54,'Opt in explicitly',18,K,700)
      +tog(254,36,true,'#305e4d')
      +T(66,80,'Strict opt-in · off by default',14.6,SUB)
      +R(60,96,186,30,'#1b191e',8,'#36333e',1.5,'class="story-accent"')+T(70,117,'/telemetry opt-in',15,MINT,600,'start',true)
      +R(258,98,64,62,PANEL,8,CYAN,2)
      +L(268,112,310,112,'#3e3b47',2)+L(268,126,302,126,'#3e3b47',2)+L(268,140,310,140,'#3e3b47',2)
      +T(66,160,'Off by default — nothing uploads.',14,SUB)
      +`</g>`;
    /* mobile part 1 */
    s+=`<g data-part="1">`+R(54,204,292,172,PANEL,16,'#34323c')+O(54,204,292,172,16)
      +CIR(30,238,17,'#18272f',CYAN,2)+T(30,244,'2',16,CYAN,700,'middle')
      +T(66,236,'Secret scrubbing',18,K,700)
      +T(66,262,'Client-side before upload',14.6,SUB)
      +R(66,278,264,84,'#1f1e24',12,'#3f3c47',2,'class="story-accent"')
      +T(80,300,'CLIENT-SIDE',13.8,CYAN,700)
      +T(80,326,'[REDACTED_SECRET]',15,'#f5f3ef',700,'start',true)
      +T(80,350,'keys & tokens replaced',14,SUB)
      +`</g>`;
    /* mobile part 2 */
    s+=`<g data-part="2">`+R(54,386,292,172,PANEL,16,'#34323c')+O(54,386,292,172,16)
      +CIR(30,420,17,'#18272f',CYAN,2)+T(30,426,'3',16,CYAN,700,'middle')
      +T(66,418,'Size cap 8 MiB',18,K,700)
      +T(66,444,'Compressed uploads are capped',14.6,SUB)
      +R(66,460,264,84,'#1f1e24',12,'#3f3c47',2,'class="story-accent"')
      +T(82,514,'8 MiB',26,CYAN,700)
      +R(174,486,138,12,'#1b191e',6,'#36333e')+R(174,486,92,12,CYAN,6)
      +T(174,522,'compressed upload cap',14,SUB)
      +`</g>`;
    /* mobile part 3 */
    s+=`<g data-part="3">`+R(54,568,292,172,PANEL,16,'#34323c')+O(54,568,292,172,16)
      +CIR(30,602,17,'#211f26',PNK,2)+T(30,608,'4',16,PNK,700,'middle')
      +T(66,600,'30-day expiry',18,K,700)
      +T(66,626,'Stored objects deleted automatically',14,SUB)
      +R(66,642,264,84,'#1f1e24',12,'#3f3c47',2,'class="story-accent"')
      +CIR(102,684,30,PANEL,PNK,3)+T(102,691,'30',22,PNK,700,'middle')
      +T(146,676,'Stored objects are',15,K,600)+T(146,698,'deleted after 30 days',15,K,600)
      +`</g>`;
    return {kind:'help-transcript-pipeline',svg:s,height:760};
  }

  /* ======================== 23 · Five permission modes (matrix) ======================== */
  if(id==='permission-modes'){
    if(!m){
      let s='';
      s+=`<g data-part="0">`+R(28,24,1024,72,PANEL,16,'#3b3843')+O(28,24,1024,72,16)
        +A('keyboard',44,42,36)+T(92,56,'Mode switcher',20.5,K,700)
        +T(92,82,'Cycles the five modes · Desktop and VS Code have a mode selector too',15,SUB)
        +R(790,42,78,36,'#1b191e',9,'#3e3b47')+T(829,66,'Shift',16,K,700,'middle')
        +T(881,67,'+',16,SUB,600,'middle')
        +R(894,42,64,36,'#1b191e',9,'#3e3b47')+T(926,66,'Tab',16,K,700,'middle')
        +T(1036,67,'5 modes',15,VIO,700,'end')
        +`</g>`;
      s+=T(52,122,'MODE',14.2,MUT,700)+T(354,122,'WHAT IT DOES',14.2,MUT,700)+T(1036,122,'RAIL',14.2,MUT,700,'end');
      const rows=[
        {name:'Ask',icon:'shield',ac:AMBER,tint:'#2f2818',desc:'Prompts before risky or state-changing actions',badge:'ASKS FIRST'},
        {name:'Auto-edit',icon:'edit',ac:MINT,tint:'#172723',desc:'Edits files automatically · checks shell commands',badge:'AUTO-EDIT'},
        {name:'Plan',icon:'search',ac:CYAN,tint:'#18272f',desc:'Read-only research and a structured plan',badge:'READ-ONLY'},
        {name:'Full Manage',icon:'rocket',ac:ORG,tint:'#30251c',desc:'Fast autonomous local work — gate + hooks still apply',badge:'AUTONOMOUS'},
        {name:'Orchestrator',icon:'layers',ac:VIO,tint:'#232128',desc:'Plans, then spawns workers for parallel edits',badge:'DELEGATES'}
      ];
      for(let i=0;i<5;i++){
        const y=132+i*70,r=rows[i];
        s+=`<g data-part="${i+1}">`+R(28,y,1024,60,'#201f25',14,'#33313b')+O(28,y,1024,60,14)
          +R(30,y+9,6,42,r.ac,3)+A(r.icon,52,y+12,36)
          +T(104,y+38,r.name,19.5,K,700)
          +T(354,y+37,r.desc,17.6,'#f2f0ec')
          +R(860,y+14,176,32,r.tint,16,r.ac,1.6)+T(948,y+36,r.badge,14.5,r.ac,700,'middle')
          +`</g>`;
      }
      return {kind:'help-permission-matrix',svg:s,height:496};
    }
    let s='';
    s+=`<g data-part="0">`+R(14,14,332,92,PANEL,16,'#3b3843')+O(14,14,332,92,16)
      +T(26,38,'Mode switcher',18,K,700)+A('keyboard',300,22,32)
      +R(26,52,64,28,'#1b191e',8,'#3e3b47')+T(58,71,'Shift',14,K,700,'middle')
      +T(98,72,'+',14,SUB,600,'middle')
      +R(106,52,50,28,'#1b191e',8,'#3e3b47')+T(131,71,'Tab',14,K,700,'middle')
      +T(334,72,'Cycles all five modes',14.2,SUB,500,'end')
      +`</g>`;
    const rows=[
      {name:'Ask',icon:'shield',ac:AMBER,tint:'#2f2818',l1:'Prompts before risky or',l2:'state-changing actions.',badge:'ASKS FIRST'},
      {name:'Auto-edit',icon:'edit',ac:MINT,tint:'#172723',l1:'Edits files automatically,',l2:'checks shell commands.',badge:'AUTO-EDIT'},
      {name:'Plan',icon:'search',ac:CYAN,tint:'#18272f',l1:'Read-only research and a',l2:'structured plan.',badge:'READ-ONLY'},
      {name:'Full Manage',icon:'rocket',ac:ORG,tint:'#30251c',l1:'Fast autonomous local work;',l2:'gate + hooks still apply.',badge:'AUTONOMOUS'},
      {name:'Orchestrator',icon:'layers',ac:VIO,tint:'#232128',l1:'Plans, then spawns workers',l2:'for parallel edits.',badge:'DELEGATES'}
    ];
    for(let i=0;i<5;i++){
      const y=116+i*132,r=rows[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,124,'#201f25',16,'#33313b')+O(14,y,332,124,16)
        +R(16,y+10,6,104,r.ac,3)+A(r.icon,30,y+12,34)
        +T(74,y+36,r.name,18,K,700)
        +R(222,y+16,112,28,r.tint,14,r.ac,1.5)+T(278,y+35,r.badge,14,r.ac,700,'middle')
        +T(30,y+70,r.l1,15.2,'#f2f0ec')+T(30,y+94,r.l2,15.2,'#f2f0ec')
        +`</g>`;
    }
    return {kind:'help-permission-matrix',svg:s,height:790};
  }

  /* ======================== 23 · Destructive command gate ======================== */
  if(id==='sessions-destructive-gate'){
    if(!m){
      let s='';
      const ys=[70,162,254,346];
      for(let i=0;i<4;i++){
        const yc=ys[i]+40;
        s+=L(632,yc,664,yc,'#975c63',3.2,'7 7')+CIR(678,yc,5,RED)+AH(672,yc,'r',RED,7);
      }
      /* part 0 gate */
      s+=`<g data-part="0">`+R(676,48,380,400,PANEL,18,AMBER,2.2)+O(676,48,380,400,18)
        +A('shield',698,66,58)+T(770,92,'BUILT-IN SAFETY GATE',15,AMBER,700)
        +T(698,152,'Runs before',26,K,700)+T(698,184,'execution',26,K,700)
        +L(698,202,1034,202,LN,1.5)
        +T(698,232,'Destructive shell patterns',17,K)+T(698,258,'go through this check —',17,K)
        +T(698,284,'even in Full Manage.',17,MINT,600)
        +T(706,312,'CHECKPOINT',14,AMBER,700)+R(706,322,328,14,AMBER,7)
        +T(706,362,'pre_tool hooks can add more rules.',15.2,SUB)
        +T(698,404,'Hard patterns are caught first.',16.4,'#f2f0ec',600)
        +`</g>`;
      const cards=[
        {icon:'folder',code:'rm -rf /',sub:'Root directory wipe'},
        {icon:'git',code:'git reset --hard',sub:'Hard git reset'},
        {icon:'upload',code:'git push --force',sub:'Protected branch push'},
        {icon:'database',code:'Drop a database',sub:'dropping databases'}
      ];
      for(let i=0;i<4;i++){
        const y=ys[i],c=cards[i];
        s+=`<g data-part="${i+1}">`+R(28,y,604,80,PANEL,14,'#34323c')+O(28,y,604,80,14)
          +R(30,y+12,6,56,'#975c63',3)
          +CIR(66,y+40,19,'#251b21','#975c63',1.8)+T(66,y+46,String(i+1),17,'#e8a2a2',700,'middle')
          +A(c.icon,96,y+20,40)
          +T(150,y+35,c.code,i===3?19.5:20,i===3?K:'#e69a9a',700,'start',i!==3)
          +T(150,y+60,c.sub,15.6,SUB)
          +`</g>`;
      }
      return {kind:'help-destructive-gate',svg:s,height:480};
    }
    let s='';
    s+=`<g data-part="0">`+R(14,14,332,152,PANEL,16,AMBER,2.2)+O(14,14,332,152,16)
      +A('shield',26,26,38)+T(76,46,'Built-in safety gate',18.5,K,700)
      +T(76,70,'Runs before execution',15,SUB)
      +T(26,98,'Destructive patterns are checked',15,SUB)
      +T(26,120,'even in Full Manage.',15.5,MINT,600)
      +R(26,134,308,10,AMBER,5)
      +`</g>`;
    const cards=[
      {icon:'folder',code:'rm -rf /',sub:'Root directory wipe'},
      {icon:'git',code:'git reset --hard',sub:'Hard git reset'},
      {icon:'upload',code:'git push --force',sub:'Protected branch push'},
      {icon:'database',code:'Drop a database',sub:'dropping databases'}
    ];
    for(let i=0;i<4;i++){
      const y=180+i*150,c=cards[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,142,PANEL,16,'#34323c')+O(14,y,332,142,16)
        +R(16,y+10,5,122,'#975c63',2.5)
        +CIR(44,y+32,17,'#251b21','#975c63',1.8)+T(44,y+38,String(i+1),16,'#e8a2a2',700,'middle')
        +A(c.icon,70,y+14,34)
        +T(26,y+88,c.code,i===3?18.5:18.5,i===3?K:'#e69a9a',700,'start',i!==3)
        +T(26,y+114,c.sub,15.2,SUB)
        +`</g>`;
    }
    return {kind:'help-destructive-gate',svg:s,height:794};
  }

  /* ======================== 23 · Plan inside a chat turn ======================== */
  if(id==='sessions-plan-goal'){
    if(!m){
      let s='';
      s+=R(28,28,1024,436,'#1e1c22',18,'#34323c');
      s+=CIR(52,54,5,RED)+CIR(68,54,5,AMBER)+CIR(84,54,5,MINT);
      s+=T(104,59,'rayu · chat turn',15.5,SUB,600,'start',true);
      s+=T(1032,59,'plan first, then build',14.5,MUT,500,'end');
      s+=L(298,300,322,300,'#3b3843',2.4)+AH(328,300,'r','#403d49',5.5);
      s+=L(622,258,640,258,'#3b3843',2.4)+AH(646,258,'r','#403d49',5.5);
      s+=L(830,258,844,258,'#3b3843',2.4)+AH(850,258,'r','#403d49',5.5);
      /* part 0 composer */
      s+=`<g data-part="0">`+R(52,226,246,164,'#1b1a1f',14,'#3b3843')+O(52,226,246,164,14)
        +T(68,252,'YOUR TURN',13.5,MINT,700)
        +R(68,264,214,44,'#201f25',10,'#3e3b47')
        +T(82,293,'/plan <goal>',18.5,K,700,'start',true)+L(224,274,224,298,MINT,2.6)
        +T(68,342,'Type /plan goal',18.5,K,700)
        +T(68,366,'Inside a chat turn',15.2,SUB)
        +`</g>`;
      /* part 1 plan card */
      s+=`<g data-part="1">`+R(330,92,292,322,PANEL,16,'#3b3843')+O(330,92,292,322,16)
        +T(350,128,'PLAN',14,VIO,700)+A('document',556,106,34)
        +T(350,166,'Structured plan card',18.5,K,700)
        +L(350,180,602,180,LN,1.5);
      const ws=[176,128,196,112];
      for(let k=0;k<4;k++){
        const yy=208+k*36;
        s+=CIR(362,yy,11,'#232128','#6f619e',1.6)+T(362,yy+5,String(k+1),14,VIO,700,'middle')
          +R(384,yy-7,ws[k],11,'#36343e',5.5);
      }
      s+=T(350,392,'Appears in the chat · review next',15,SUB)
        +`</g>`;
      /* part 2 review */
      s+=`<g data-part="2">`+R(650,146,180,222,'#1f1e24',16,'#605339',1.8)+O(650,146,180,222,16)
        +T(668,172,'BEFORE BUILD',14,AMBER,700)+A('search',668,182,38)
        +T(668,248,'Review',20,K,700)
        +T(668,278,'Read the plan',15.6,'#f2f0ec')+T(668,302,'before anything',15.6,'#f2f0ec')+T(668,326,'is implemented.',15.6,'#f2f0ec')
        +`</g>`;
      /* part 3 switch */
      s+=`<g data-part="3">`+R(852,146,182,222,'#17211e',16,'#3e6557',2)+O(852,146,182,222,16)
        +T(870,172,'NEXT STEP',14,MINT,700)+A('play',870,182,38)
        +T(870,248,'Switch to build',17.5,K,700)
        +R(870,262,54,30,'#232228',8,'#3e3b47')+T(897,282,'Plan',14.5,K,600,'middle')
        +T(933,282,'→',16,SUB,500,'middle')
        +R(950,262,58,30,'#2d5345',8,MINT,1.6)+T(979,282,'Build',14.5,K,700,'middle')
        +T(870,320,'Back to',15.2,SUB)+T(870,342,'implementation',15.2,SUB)
        +`</g>`;
      return {kind:'help-plan-chat',svg:s,height:488};
    }
    let s='';
    s+=R(12,12,336,726,'#1e1c22',18,'#34323c');
    s+=CIR(28,34,4,RED)+CIR(40,34,4,AMBER)+CIR(52,34,4,MINT);
    s+=T(66,38,'rayu · chat turn',13.5,SUB,600,'start',true);
    /* part 0 */
    s+=`<g data-part="0">`+R(26,56,308,98,'#1b1a1f',14,'#3b3843')+O(26,56,308,98,14)
      +T(40,78,'YOUR TURN',13.8,MINT,700)
      +R(40,86,208,38,'#201f25',9,'#3e3b47')
      +T(52,112,'/plan <goal>',16.5,K,700,'start',true)+L(236,94,236,116,MINT,2.4)
      +T(40,144,'Type /plan goal',15.8,K,700)+T(320,144,'in a chat turn',14,SUB,500,'end')
      +`</g>`;
    /* part 1 */
    s+=`<g data-part="1">`+R(26,166,308,190,PANEL,16,'#3b3843')+O(26,166,308,190,16)
      +R(40,178,64,24,'#232128',7,VIO,1.5)+T(72,195,'PLAN',13.8,VIO,700,'middle')
      +T(40,230,'Structured plan card',17.5,K,700);
    const ws=[150,108,168,96];
    for(let k=0;k<4;k++){
      const yy=254+k*28;
      s+=CIR(50,yy,10,'#232128','#6f619e',1.5)+T(50,yy+4.5,String(k+1),13.6,VIO,700,'middle')
        +R(70,yy-6,ws[k],10,'#36343e',5);
    }
    s+=`</g>`;
    /* part 2 */
    s+=`<g data-part="2">`+R(26,368,308,170,'#1f1e24',16,'#605339',1.8)+O(26,368,308,170,16)
      +A('search',40,380,32)+T(86,402,'Review the plan',18,K,700)
      +T(40,440,'Read the plan before',15.3,'#f2f0ec')+T(40,464,'anything is implemented.',15.3,'#f2f0ec')
      +`</g>`;
    /* part 3 */
    s+=`<g data-part="3">`+R(26,550,308,176,'#17211e',16,'#3e6557',2)+O(26,550,308,176,16)
      +A('play',40,562,32)+T(86,584,'Switch to build',18,K,700)
      +R(40,604,64,32,'#232228',9,'#3e3b47')+T(72,625,'Plan',15,K,600,'middle')
      +T(119,625,'→',16,SUB,500,'middle')
      +R(140,604,70,32,'#2d5345',9,MINT,1.6)+T(175,625,'Build',15,K,700,'middle')
      +T(40,666,'Back to implementation',16,'#f2f0ec')+T(40,690,'when the plan looks right.',15,SUB)
      +`</g>`;
    return {kind:'help-plan-chat',svg:s,height:750};
  }

  /* ======================== 23 · Repo guardrails with hooks ======================== */
  if(id==='sessions-repo-guardrails'){
    if(!m){
      let s='';
      /* spine chrome */
      s+=L(280,240,304,240,'#3b3843',2.4)+L(304,135,304,399,'#3b3843',2.4);
      for(let k=0;k<4;k++){
        const yc=135+k*88;
        s+=L(304,yc,324,yc,'#3b3843',2.2)+AH(332,yc,'r','#403d49',5.5);
      }
      /* part 0 hook */
      s+=`<g data-part="0">`+R(28,56,252,368,'#19231f',16,'#3e6557',2)+O(28,56,252,368,16)
        +T(48,88,'PRE_TOOL HOOK',14,MINT,700)+A('shield',48,100,58)
        +T(48,204,'Custom repo',23,K,700)+T(48,232,'guardrails',23,K,700)
        +R(48,248,156,34,'#1b191e',8,'#36333e')+T(60,271,'pre_tool',17,MINT,600,'start',true)
        +T(48,310,'Runs before each tool call.',15.4,SUB)
        +T(48,334,'Exit 2 blocks it and explains',15.4,SUB)
        +T(48,358,'why, so the model adjusts.',15.4,SUB)
        +T(48,388,'Set it in config.toml',15,MUT)
        +`</g>`;
      /* rules panel chrome */
      s+=R(320,56,736,394,'#1d1c21',18,'#34323c');
      s+=T(340,82,'REPO POLICY · ENFORCED BY THE HOOK',14.2,MUT,700);
      const rules=[
        {icon:'lock',ac:RED,tint:'#301e23',t:'Protect secret files',sub:'Block edits to .env files',b:'BLOCK'},
        {icon:'folder',ac:RED,tint:'#301e23',t:'Guard prod folder',sub:'Block edits to prod/',b:'BLOCK'},
        {icon:'tool',ac:ORG,tint:'#30251c',t:'Dependency allowlist',sub:'Forbid unapproved dependencies',b:'FORBID'},
        {icon:'checks',ac:AMBER,tint:'#2f2818',t:'Lint before commits',sub:'Require clean lint before commits',b:'REQUIRE'}
      ];
      for(let i=0;i<4;i++){
        const y=96+i*88,r=rules[i];
        s+=`<g data-part="${i+1}">`+R(336,y,704,78,PANEL,14,'#34323c')+O(336,y,704,78,14)
          +R(338,y+12,6,54,r.ac,3)+A(r.icon,354,y+21,36)
          +T(404,y+33,r.t,18.8,K,700)+T(404,y+58,r.sub,15.8,SUB)
          +R(846,y+23,180,32,r.tint,16,r.ac,1.6)+T(936,y+45,r.b,14.5,r.ac,700,'middle')
          +`</g>`;
      }
      return {kind:'help-repo-rules',svg:s,height:478};
    }
    let s='';
    s+=`<g data-part="0">`+R(14,14,332,140,'#19231f',16,'#3e6557',2)+O(14,14,332,140,16)
      +A('shield',26,24,36)+T(72,42,'Custom repo guardrails',17.5,K,700)
      +T(72,66,'pre_tool hook',15,MINT,600,'start',true)
      +T(26,98,'Runs before each tool. Exit 2 blocks',15,SUB)
      +T(26,120,'it and explains why to the model.',15,SUB)
      +`</g>`;
    const rules=[
      {icon:'lock',ac:RED,tint:'#301e23',t:'Protect secret files',sub:'Block edits to .env files',b:'BLOCK'},
      {icon:'folder',ac:RED,tint:'#301e23',t:'Guard prod folder',sub:'Block edits to prod/',b:'BLOCK'},
      {icon:'tool',ac:ORG,tint:'#30251c',t:'Dependency allowlist',sub:'Forbid unapproved dependencies',b:'FORBID'},
      {icon:'checks',ac:AMBER,tint:'#2f2818',t:'Lint before commits',sub:'Require clean lint before commits',b:'REQUIRE'}
    ];
    for(let i=0;i<4;i++){
      const y=168+i*140,r=rules[i];
      s+=`<g data-part="${i+1}">`+R(14,y,332,132,PANEL,16,'#34323c')+O(14,y,332,132,16)
        +R(16,y+10,5,112,r.ac,2.5)+A(r.icon,30,y+14,34)
        +T(76,y+38,r.t,18,K,700)+T(76,y+64,r.sub,15.2,SUB)
        +R(30,y+86,150,30,r.tint,15,r.ac,1.5)+T(105,y+106,r.b,14.5,r.ac,700,'middle')
        +`</g>`;
    }
    return {kind:'help-repo-rules',svg:s,height:740};
  }

  /* ======================== 23 · Review Ambient permissions ======================== */
  if(id==='sessions-ambient-permissions'){
    if(!m){
      let s='';
      s+=L(258,236,284,236,'#3b3843',2.6)+AH(292,236,'r','#403d49',6);
      s+=L(526,240,548,240,'#3b3843',2.6)+AH(556,240,'r','#403d49',6);
      s+=L(766,240,790,240,'#3b3843',2.6)+AH(798,240,'r','#403d49',6);
      /* part 0 */
      s+=`<g data-part="0">`+R(28,128,230,214,'#1e1d23',16,'#3b3843')+O(28,128,230,214,16)
        +T(46,152,'BACKGROUND',14,CYAN,700)+A('clock',46,160,44)
        +T(46,242,'Ambient run',22,K,700)
        +T(46,268,'works on its own in the',15.2,SUB)+T(46,290,'background session.',15.2,SUB)
        +R(46,306,150,28,'#201f25',14,'#3e3b47')+T(121,325,'background',13.5,CYAN,600,'middle')
        +`</g>`;
      /* part 1 */
      s+=`<g data-part="1">`+R(296,152,230,166,'#252119',16,'#6a5a37',1.8)+O(296,152,230,166,16)
        +A('shield',312,166,40)+T(362,186,'RAISED',14,AMBER,700)
        +T(312,232,'Permission request',18.5,K,700)
        +T(312,258,'a tool needs approval',15.2,SUB)+T(312,282,'before it continues.',15.2,SUB)
        +T(312,304,'queued for a person →',14.6,AMBER,600)
        +`</g>`;
      /* part 2 queue */
      s+=`<g data-part="2">`+R(562,60,204,360,PANEL,16,'#3b3843')+O(562,60,204,360,16)
        +T(582,86,'PERMISSION QUEUE',14,MUT,700)
        +R(578,100,172,100,'#252119',12,AMBER,1.8)
        +A('shield',590,112,28)+T(626,132,'Your request',16.5,K,700)
        +T(592,160,'queued for review',14.8,AMBER,600)+T(592,184,'waits for a person',14.4,SUB)
        +R(578,212,172,66,'#1d1c21',12,'#393742',1.6,'stroke-dasharray="6 6"')+T(664,250,'open slot',14.5,MUT,500,'middle')
        +R(578,290,172,50,'#1d1c21',12,'#393742',1.6,'stroke-dasharray="6 6"')+T(664,320,'· · ·',15,MUT,600,'middle')
        +T(664,390,'held for review',14.8,SUB,500,'middle')
        +`</g>`;
      /* part 3 review */
      s+=`<g data-part="3">`+R(806,118,246,236,'#1c1a1f',16,'#3e6557',2)+O(806,118,246,236,16)
        +CIR(822,138,3.5,'#3e3b47')+CIR(834,138,3.5,'#3e3b47')+CIR(846,138,3.5,'#3e3b47')+T(858,143,'terminal',14,MUT)
        +T(822,180,'$ rayu permissions',17,MINT,700,'start',true)
        +T(822,210,'Review the queue',17.5,K,700)
        +R(822,222,214,38,'#201f25',10,'#3e3b47')+CIR(838,241,5,AMBER)+T(850,246,'1 permission waiting',15.2,K)
        +R(822,272,120,34,'#2d5345',10,MINT,1.6)+T(882,294,'Review →',16,K,700,'middle')
        +T(822,330,'approve · deny · move on',14.8,SUB)
        +`</g>`;
      return {kind:'help-ambient-queue',svg:s,height:470};
    }
    let s='';
    /* part 0 */
    s+=`<g data-part="0">`+R(14,14,332,126,'#1e1d23',16,'#3b3843')+O(14,14,332,126,16)
      +A('clock',26,22,38)+T(74,42,'Ambient run works',17.5,K,700)
      +T(74,66,'background session',14.8,CYAN,600)
      +T(26,102,'Keeps working in the background',15,SUB)
      +T(26,124,'while you are away.',15,SUB)
      +`</g>`;
    /* part 1 */
    s+=`<g data-part="1">`+R(14,150,332,116,'#252119',16,'#6a5a37',1.8)+O(14,150,332,116,16)
      +A('shield',26,162,30)+T(70,182,'Permission request raised',17,K,700)
      +T(70,206,'a tool needs approval',15,SUB)
      +T(26,242,'The request goes into the queue.',14.4,AMBER,600)
      +`</g>`;
    /* part 2 */
    s+=`<g data-part="2">`+R(14,278,332,170,PANEL,16,'#3b3843')+O(14,278,332,170,16)
      +T(26,304,'PERMISSION QUEUE',14,MUT,700)
      +R(26,316,308,68,'#252119',12,AMBER,1.8)
      +A('shield',38,330,26)+T(76,342,'Your request',16,K,700)+T(76,364,'queued for review',14.6,AMBER,600)
      +R(26,392,150,34,'#1d1c21',9,'#393742',1.5,'stroke-dasharray="5 6"')+T(101,414,'open slot',14,MUT,500,'middle')
      +R(184,392,150,34,'#1d1c21',9,'#393742',1.5,'stroke-dasharray="5 6"')+T(259,414,'· · ·',14.5,MUT,500,'middle')
      +`</g>`;
    /* part 3 */
    s+=`<g data-part="3">`+R(14,460,332,250,'#1c1a1f',16,'#3e6557',2)+O(14,460,332,250,16)
      +CIR(30,480,4,'#3e3b47')+CIR(42,480,4,'#3e3b47')+CIR(54,480,4,'#3e3b47')+T(66,485,'terminal',14,MUT)
      +T(30,524,'$ rayu permissions',16,MINT,700,'start',true)
      +T(30,558,'Review the queue',17.5,K,700)
      +R(30,572,300,44,'#201f25',10,'#3e3b47')+CIR(46,594,5,AMBER)+T(60,599,'1 permission waiting',15.2,K)
      +R(30,630,150,38,'#2d5345',11,MINT,1.6)+T(105,655,'Review →',17,K,700,'middle')
      +T(30,700,'approve · deny · move on',14.8,SUB)
      +`</g>`;
    return {kind:'help-ambient-queue',svg:s,height:730};
  }

  return {kind:'help-story',svg:'',height:m?700:460};
};

export default scene;
