/* Adapted from the RayuCode Field guide scene module "workspace"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
  const {esc,art,text,box}=u;
  const t=(x,y,s,z=16,c='#f5f3ef',w=500,a='start',mono=false)=>text(x,y,s,z,c,w,a,mono);
  const tc=(x,y,s,z=15,c='#f5f3ef',w=500,mono=true)=>text(x,y,s,z,c,w,'middle',mono);
  const rc=(x,y,w,h,fill,r=12,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const cir=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const ln=(x1,y1,x2,y2,c='#3e3b47',sw=1.5,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${sw}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;
  const pth=(p,c='#938c80',sw=2,fill='none',dash='')=>`<path d="${p}" fill="${fill}" stroke="${c}" stroke-width="${sw}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round" stroke-linejoin="round"/>`;
  const part=(i,inner,x,y,w,h,r=12,jump='')=>`<g data-part="${i}"${jump?` data-jump="${jump}"`:''}>${inner}<rect class="story-accent" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#8a8376" stroke-width="1.5"/></g>`;
  const key=(x,y,label,w=66,h=36,fs=14)=>{
    const r=8;
    return rc(x,y+3,w,h,'#1a191d',r+1)+rc(x,y,w,h,'#232128',r,'#888277',1.3)+tc(x+w/2,y+h/2+fs*0.35,label,fs,'#f5f3ef',600,true);
  };
  const pill=(x,y,w,h,label,bg='#232128',fg='#eae8e2',fs=13,stroke='none',mono=true)=>rc(x,y,w,h,bg,h/2,stroke,1)+text(x+w/2,y+h/2+fs*0.35,label,fs,fg,600,'middle',mono);
  const arrow=(x1,y1,x2,y2,c='#948d81',sw=2,dash='')=>{
    const a=Math.atan2(y2-y1,x2-x1), L=9;
    const bx=x2-L*Math.cos(a), by=y2-L*Math.sin(a), ox=L*0.45*Math.sin(a), oy=-L*0.45*Math.cos(a);
    return ln(x1,y1,bx,by,c,sw,dash)+`<path d="M${x2} ${y2}L${bx+ox} ${by+oy}L${bx-ox} ${by-oy}Z" fill="${c}"/>`;
  };
  const chrome=(x,y,w,h,title,dot='#967fe0')=>{
    let s=rc(x,y,w,h,'#1c1b20',16,'#34323c',1.5);
    s+=rc(x,y,w,34,'#211f26',15,'#34323c',1.5)+rc(x,y+17,w,17,'#211f26',0);
    s+=cir(x+18,y+17,4,'#df7e88')+cir(x+31,y+17,4,'#dfb87e')+cir(x+44,y+17,4,'#65ba8d');
    s+=text(x+62,y+22,title,13,'#bcc4db',600,'start',true);
    s+=cir(x+w-24,y+17,4,dot);
    return s;
  };
  const head=(title,sub)=>t(34,35,title,24,'#f5f3ef',700)+(sub?t(34,59,sub,15,'#bab6ae',400):'');
  const mhead=(title,sub)=>t(16,30,title,20,'#f5f3ef',700)+(sub?t(16,50,sub,13.5,'#bab6ae',400):'');
  const sec=(x,y,n,c='#967fe0')=>cir(x,y,12,c)+tc(x,y+4.5,String(n).padStart(2,'0'),11.5,'#1a191e',700,true);
  const SC={};

  SC['slash-palette']=()=>{
    if(m){
      let s=mhead('Slash command palette','Type / at an empty prompt. Search one menu.');
      s+=chrome(12,68,336,676,'rayu');
      s+=part(0,rc(24,92,312,48,'#1b1a1f',12,'#938d80',1.5)+pill(34,102,34,28,'/','#967fe0','#f7f6f3',18,false)+t(80,122,'Filter commands, skills, MCP prompts',14,'#eeece6',500),24,92,312,48,12);
      const r=[['Models & accounts','/model · /effort · /usage','model','#6485cb'],['Modes & swarm','/plan · /agents · /activity','layers','#967fe0'],['Sessions & memory','/compact · /context','memory','#c18e38'],['Review & git','/changes · /keep · /commit','git','#4eb18d'],['View & system','/theme · /config · /keys','settings','#5fa6c5']];
      r.forEach((r,k)=>{const y=156+k*74;
        s+=part(k+1,rc(24,y,312,66,'#211f25',12,'#34313b',1)+art(r[2],32,y+14,38)+t(82,y+27,r[0],16,'#f5f3ef',600)+t(82,y+48,r[1],13.5,'#afb9d7',500,'start',true)+cir(316,y+33,4,r[3]),24,y,312,66,12);
      });
      s+=t(26,566,'SAME MENU, THREE SURFACES',11.5,'#a29d94',600,'start',true);
      s+=rc(24,578,312,142,'#1c1b20',12,'#33303a',1);
      ['CLI / TUI','RayuCode Desktop','VS Code'].forEach((n,k)=>{const y=598+k*38;s+=cir(44,y+5,4,'#967fe0')+t(62,y+10,n,14.5,'#f1eee9',500)+rc(236,y-6,78,22,'#212026',11)+tc(275,y+9,'/',12,'#abb7e3',600,true);s+=ln(40,y+20,320,y+20,'#302e37',1);});
      return {kind:'workspace/command-palette',svg:s,height:760};
    }
    let s=head('Slash command palette','Type / at an empty prompt — built-ins, skills and MCP prompts share one menu.');
    s+=chrome(70,82,940,398,'rayu  ·  command menu');
    s+=part(0,rc(92,102,560,52,'#1b1a1f',12,'#938d80',1.5)+pill(104,113,34,30,'/','#967fe0','#f7f6f3',19,false)+t(154,135,'Search commands, skills, MCP prompts',16,'#eeece6',500)+key(576,111,'esc',58,32,13),92,102,560,52,12);
    const r=[['Models & accounts','/model  ·  /effort  ·  /usage','model','#6485cb'],['Modes & swarm','/plan  ·  /agents  ·  /activity','layers','#967fe0'],['Sessions & memory','/compact  ·  /context','memory','#c18e38'],['Review & git','/changes  ·  /keep  ·  /commit','git','#4eb18d'],['View & system','/theme  ·  /config  ·  /keys','settings','#5fa6c5']];
    r.forEach((r,k)=>{const y=170+k*55;
      s+=part(k+1,rc(92,y,560,48,'#211f25',12,'#34313b',1)+art(r[2],102,y+7,34)+t(148,y+21,r[0],17.5,'#f5f3ef',600)+t(148,y+40,r[1],14,'#afb9d7',500,'start',true)+cir(628,y+24,4,r[3]),92,y,560,48,12);
    });
    s+=rc(684,102,304,356,'#1b1a1f',14,'#34313b',1);
    s+=t(706,130,'ONE PALETTE',12,'#a29d94',700,'start',true)+t(706,160,'Built-ins, loaded skills and',15,'#efede7',500)+t(706,182,'MCP prompt templates appear',15,'#efede7',500)+t(706,204,'together as you type.',15,'#efede7',500);
    s+=ln(706,224,966,224,'#33303a',1);
    s+=t(706,250,'REACHABLE FROM',12,'#a29d94',700,'start',true);
    ['CLI / TUI prompt','RayuCode Desktop','VS Code chat'].forEach((n,k)=>{const y=274+k*34;s+=cir(716,y-4,4,'#967fe0')+t(732,y,n,15,'#e9e7e1',500);});
    s+=ln(706,360,966,360,'#33303a',1);
    s+=t(706,386,'TRY THE FILTER',12,'#a29d94',700,'start',true);
    s+=pill(706,400,74,28,'/model','#232228','#eae8e2',13,'#3b3843')+pill(788,400,70,28,'/plan','#232228','#eae8e2',13,'#3b3843')+pill(866,400,94,28,'/compact','#232228','#eae8e2',13,'#3b3843');
    s+=t(706,446,'Built-ins + skills + MCP prompts',12.5,'#a6a197',400,'start',true);
    return {kind:'workspace/command-palette',svg:s,height:500};
  };

  SC['review-commit']=()=>{
    if(m){
      let s=mhead('Review, keep, then commit','Inspect agent edits, keep or undo, commit in groups.');
      s+=part(0,rc(16,70,328,94,'#1d1c22',14,'#34323c',1.3)+t(30,94,'Review pending changes',16,'#f5f3ef',600)+pill(238,80,94,24,'/changes','#2f2d36','#eceae4',12,'#6d5da2')+t(30,116,'Alt+R opens the changes overlay',13,'#a5afc8',400)+rc(30,126,140,26,'#222026',8)+t(40,144,'src/auth/session.ts',12.5,'#e9e7e1',500,'start',true)+rc(180,126,150,26,'#222026',8)+t(190,144,'src/ui/login.tsx',12.5,'#e9e7e1',500,'start',true),16,70,328,94,14);
      s+=part(1,rc(16,174,328,50,'#1d1c22',12,'#34313b',1)+t(28,204,'/diff',14,'#e1ded7',600,'start',true)+pill(86,185,76,28,'inline','#2f2d36','#f2f0eb',13,'#7361ae')+pill(168,185,58,28,'full','#212026','#a5afc8',13)+pill(232,185,58,28,'file','#212026','#a5afc8',13)+t(300,204,'mode',12,'#a29d94',500,'start',true),16,174,328,50,12);
      s+=rc(16,234,328,244,'#1b1a1f',12,'#33303a',1);
      const lines=[['1','export async function restore(id: string) {',''],['2','  return loadRawSession(id)','-'],['3','  const file = await findSession(id)','+'],['4','  return parseSession(file)','+'],['5','}',''],['6','// keep accepted edits before commit',''],['7','// undo rejects unwanted edits','']];
      lines.forEach((q,k)=>{const y=252+k*27;s+=(q[2]==='-'?rc(24,y-16,312,24,'#251b24',5):q[2]==='+'?rc(24,y-16,312,24,'#16231e',5):'')+t(28,y,q[0],11.5,'#8b867c',500,'start',true)+t(48,y,(q[2]==='-'?'- ':q[2]==='+'?'+ ':'  ')+q[1],11.5,q[2]==='-'?'#e8a3ac':q[2]==='+'?'#93d0b0':'#bbc3db',500,'start',true);});
      s+=t(28,458,'targeted file context stays visible',12,'#9b968d',500);
      s+=part(2,rc(16,490,156,70,'#162422',14,'#395d55',1.4)+art('checks',24,500,28)+t(58,514,'Keep edits',14.5,'#d1f4eb',600)+t(24,542,'/keep [path|all]',12.5,'#95ccbe',500,'start',true),16,490,156,70,14);
      s+=part(3,rc(188,490,156,70,'#251c22',14,'#654951',1.4)+art('edit',196,500,28)+t(230,514,'Undo edits',14.5,'#f6d7de',600)+t(196,542,'/undo [path|all]',12.5,'#ddacb7',500,'start',true),188,490,156,70,14);
      s+=part(4,rc(16,572,328,78,'#222127',14,'#7260ae',1.4)+art('git',28,586,34)+t(72,600,'Commit in logical groups',16,'#f5f3ef',700)+t(72,624,'/commit  or  /commit-push',13.5,'#b9a8f0',500,'start',true),16,572,328,78,14);
      return {kind:'workspace/review-commit-diff',svg:s,height:720};
    }
    let s=head('Review, keep, then commit changes','Inspect edits with /changes and /diff, keep or undo, then commit and push in logical groups.');
    s+=chrome(36,76,1008,404,'Changes  ·  src/auth/session.ts');
    let p0=rc(52,124,216,338,'#1f1e23',14,'#35323c',1)+t(66,154,'Review pending changes',16.5,'#f5f3ef',700)+pill(68,168,176,30,'/changes  ·  Alt+R','#2f2d36','#eeece6',13.5,'#6f5fa5')+t(68,222,'CHANGED FILES',11.5,'#a29d94',700,'start',true);
    [['src/auth/session.ts','M','#967fe0'],['src/ui/login.tsx','M','#5fa6c5'],['tests/auth.test.ts','A','#4eb18d'],['docs/session.md','M','#c18e38']].forEach((f,k)=>{const y=244+k*48;p0+=rc(64,y,192,38,k===0?'#2e2c35':'#212026',9,k===0?'#6e5ea1':'#33303a',1)+t(74,y+24,f[0],13.5,'#efede7',500,'start',true)+tc(244,y+24,f[1],12,f[2],700,true);});
    p0+=t(68,452,'Select a file to review its diff.',12.5,'#a29d94',500);
    s+=part(0,p0,52,124,216,338,14);
    s+=part(1,t(300,148,'Set the diff view',15,'#f5f3ef',600)+t(438,148,'/diff',14,'#e1ded7',600,'start',true)+pill(500,128,86,28,'inline','#2f2d36','#f2f0eb',13.5,'#7361ae')+pill(594,128,66,28,'full','#212026','#a5afc8',13.5)+pill(668,128,66,28,'file','#212026','#a5afc8',13.5)+pill(744,128,54,28,'off','#212026','#a5afc8',13.5),284,124,744,48,12);
    s+=rc(284,184,744,196,'#1b1a1f',12,'#33303a',1)+t(302,208,'src/auth/session.ts',13.5,'#a5afc8',600,'start',true)+t(990,208,'review view',12.5,'#938f85',500,'end',true);
    const lines=[['1','export async function restore(id: string) {',''],['2','  return loadRawSession(id)','-'],['3','  const file = await findSession(id)','+'],['4','  return parseSession(file)','+'],['5','}',''],['6','',''],['7','export function clearSession() {',''],['8','  return dropSessionState()','+'],['9','}','']];
    lines.forEach((q,k)=>{const y=236+k*16.5;s+=(q[2]==='-'?rc(294,y-13,724,17,'#241a24',4):q[2]==='+'?rc(294,y-13,724,17,'#16231e',4):'')+t(302,y,q[0],11.5,'#8b867c',500,'start',true)+(q[1]?t(324,y,(q[2]==='-'?'- ':q[2]==='+'?'+ ':'  ')+q[1],12.5,q[2]==='-'?'#e8a3ac':q[2]==='+'?'#93d0b0':'#bcc3dc',500,'start',true):'');});
    s+=part(2,rc(296,400,206,52,'#162422',12,'#395d55',1.4)+art('checks',306,410,30)+t(344,422,'Keep accepted edits',14.5,'#d1f4eb',600)+t(344,441,'/keep [path|all]',12.5,'#95ccbe',500,'start',true),296,400,206,52,12);
    s+=part(3,rc(516,400,206,52,'#251c22',12,'#654951',1.4)+art('edit',526,410,30)+t(564,422,'Undo unwanted edits',14.5,'#f6d7de',600)+t(564,441,'/undo [path|all]',12.5,'#ddacb7',500,'start',true),516,400,206,52,12);
    s+=part(4,rc(736,400,292,52,'#222127',12,'#7260ae',1.4)+art('git',746,410,30)+t(784,422,'Commit in logical groups',14.5,'#f5f3ef',600)+t(784,441,'/commit  or  /commit-push',12.5,'#b9a8f0',500,'start',true),736,400,292,52,12);
    return {kind:'workspace/review-commit-diff',svg:s,height:500};
  };

  SC['desktop-views']=()=>{
    if(m){
      let s=mhead('Desktop views','The left navigation rail switches the workspace.');
      s+=part(0,rc(16,68,328,64,'#1f1e23',14,'#35323c',1.3)+art('laptop',26,80,40)+t(78,98,'Desktop views',17,'#f5f3ef',700)+t(78,118,'Left navigation rail',13,'#a5afc8',500,'start',true),16,68,328,64,14);
      const c=[['Home view','Sessions & worktrees','chat','#6485cb','home'],['Swarm view','Live worker lanes','layers','#967fe0','lanes'],['Automations view','Scheduled agent runs','clock','#c18e38','schedule'],['Changes view','Git status & diffs','git','#4eb18d','diff']];
      c.forEach((r,k)=>{const y=144+k*142; let b=rc(16,y,328,132,'#1d1c22',14,'#34323c',1.3)+rc(16,y,8,132,r[3],4)+art(r[2],30,y+18,40)+t(82,y+36,r[0],17,'#f5f3ef',700)+t(82,y+58,r[1],13.5,'#a5afc8',500)+pill(252,y+20,78,24,k===0?'active':'view',k===0?'#34323b':'#222026',k===0?'#f1eee9':'#b5b1a9',12,k===0?'#948e81':'#34323c');
        if(k===0){b+=rc(32,y+76,296,42,'#212026',9)+t(44,y+94,'project / worktree',12.5,'#e9e7e1',500,'start',true)+pill(232,y+83,80,28,'new session','#2f2d36','#f1efea',12,'#6e5ea1');}
        if(k===1){b+=t(32,y+96,'worker lane 1',12,'#e9e7e1',500,'start',true)+rc(136,y+86,130,8,'#312f38',4)+rc(136,y+86,96,8,'#967fe0',4)+t(32,y+116,'worker lane 2',12,'#e9e7e1',500,'start',true)+rc(136,y+106,130,8,'#312f38',4)+rc(136,y+106,68,8,'#5fa6c5',4);}
        if(k===2){b+=rc(32,y+78,90,36,'#212026',8)+t(46,y+101,'scheduled',12.5,'#e9e7e1',500,'start',true)+rc(132,y+78,90,36,'#212026',8)+t(146,y+101,'agent run',12.5,'#e9e7e1',500,'start',true)+rc(232,y+78,96,36,'#212026',8)+rc(268,y+88,44,16,'#393641',8)+cir(300,y+96,6,'#c18e38');}
        if(k===3){b+=rc(32,y+76,296,16,'#162421',5)+t(42,y+89,'+ added lines',11.5,'#93d0b0',500,'start',true)+rc(32,y+98,296,16,'#251c22',5)+t(42,y+111,'- removed lines',11.5,'#e8a3ac',500,'start',true);}
        s+=part(k+1,b,16,y,328,132,14);
      });
      return {kind:'workspace/desktop-nav',svg:s,height:760};
    }
    let s=head('Desktop views','RayuCode Desktop\'s left navigation rail switches between Home, Swarm, Automations and Changes.');
    s+=chrome(32,76,1016,408,'RayuCode Desktop');
    s+=rc(44,124,156,346,'#1b1a1f',12,'#312f38',1)+rc(214,124,820,346,'#1b1a1f',12,'#312f38',1);
    s+=part(0,art('laptop',50,130,44)+t(102,150,'RayuCode',17,'#f5f3ef',700)+t(102,170,'Desktop',17,'#f5f3ef',700)+t(56,196,'Left navigation rail',12.5,'#a5afc8',500,'start',true),46,126,152,80,12);
    const c=[['Home view','Sessions & worktrees','chat','#6485cb','Home'],['Swarm view','Live worker lanes','layers','#967fe0','Swarm'],['Automations view','Scheduled agent runs','clock','#c18e38','Automations'],['Changes view','Git status & diffs','git','#4eb18d','Changes']];
    c.forEach((r,k)=>{const ry=214+k*58; const cx=k%2===0?230:636; const cy=k<2?134:304; let b='';
      b+=rc(50,ry,144,46,k===0?'#2e2c35':'#1f1e23',10,k===0?'#6e5ea1':'#312f38',1)+art(r[2],58,ry+10,26)+t(92,ry+29,r[4],15.5,k===0?'#f7f6f3':'#e9e7e1',600);
      b+=rc(cx,cy,396,154,'#1e1d23',13,'#34313b',1.2)+art(r[2],cx+16,cy+16,42)+t(cx+68,cy+38,r[0],18.5,'#f5f3ef',700)+t(cx+68,cy+59,r[1],13.5,'#a5afc8',500);
      if(k===0){b+=pill(cx+310,cy+18,70,24,'rail', '#232128','#a5afc8',12,'#36333d')+rc(cx+18,cy+78,360,28,'#222026',8)+t(cx+30,cy+97,'session  ·  project / worktree',13,'#e9e7e1',500,'start',true)+rc(cx+18,cy+112,360,28,'#222026',8)+t(cx+30,cy+131,'recent thread',13,'#b8b3ab',500)+pill(cx+284,cy+113,82,26,'+  new','#2f2d36','#f1efea',12.5,'#6e5ea1');}
      if(k===1){b+=t(cx+18,cy+93,'worker 1',12.5,'#b3bcda',500,'start',true)+rc(cx+98,cy+82,270,9,'#312f38',4)+rc(cx+98,cy+82,200,9,'#967fe0',4)+t(cx+18,cy+123,'worker 2',12.5,'#b3bcda',500,'start',true)+rc(cx+98,cy+112,270,9,'#312f38',4)+rc(cx+98,cy+112,128,9,'#5fa6c5',4);}
      if(k===2){b+=rc(cx+18,cy+78,172,54,'#222026',9)+t(cx+32,cy+100,'scheduled run',14,'#efede7',600)+t(cx+32,cy+120,'agent + permissions',12.5,'#b5b1a9',500)+rc(cx+202,cy+78,176,54,'#222026',9)+t(cx+216,cy+100,'agent run',14,'#efede7',600)+rc(cx+324,cy+96,38,18,'#393641',9)+cir(cx+353,cy+105,6,'#c18e38');}
      if(k===3){b+=rc(cx+18,cy+78,360,26,'#162421',6)+t(cx+30,cy+96,'+  added lines',13,'#93d0b0',500,'start',true)+rc(cx+18,cy+110,360,26,'#251c22',6)+t(cx+30,cy+128,'-  removed lines',13,'#e8a3ac',500,'start',true);}
      s+=part(k+1,b,cx,cy,396,154,13);
    });
    return {kind:'workspace/desktop-nav',svg:s,height:500};
  };

  SC['vscode-workbench']=()=>{
    if(m){
      let s=mhead('VS Code workbench','One workspace: chat, Mission Control, swarm and SCM.');
      s+=part(0,rc(16,68,328,68,'#1e1d23',14,'#34323c',1.3)+art('code',26,81,40)+t(78,98,'VS Code workbench',17,'#f5f3ef',700)+t(78,118,'Shared rayu daemon',13,'#9fc7df',500,'start',true)+cir(314,98,5,'#4eb18d'),16,68,328,68,14);
      s+=part(1,rc(16,148,328,126,'#1d1c22',14,'#34323c',1.3)+t(30,172,'Workspace view',16,'#f5f3ef',700)+pill(242,156,88,24,'Secondary','#232128','#e1ded7',12,'#3a3742')+rc(30,186,278,34,'#212026',9)+t(42,207,'chat docked beside the editor',13,'#e9e7e1',500)+t(42,243,'sessions + skills synced',12.5,'#b5b1a9',500,'start',true)+rc(248,232,74,20,'#2f2d36',10)+tc(285,246,'sidebar',11,'#eeece6',600,true),16,148,328,126,14);
      s+=part(2,rc(16,286,328,126,'#1d1c22',14,'#6e5ea1',1.4)+t(30,310,'Mission Control',16,'#f5f3ef',700)+pill(206,294,124,24,'Ctrl/Cmd+Shift+R','#232128','#eae7e1',11,'#6e5ea1')+rc(30,324,92,30,'#212026',8)+t(42,344,'plan lane',12.5,'#e9e7e1',500)+rc(132,324,92,30,'#212026',8)+t(144,344,'edit lane',12.5,'#e9e7e1',500)+rc(234,324,92,30,'#212026',8)+t(246,344,'verify lane',12.5,'#e9e7e1',500)+rc(30,368,296,26,'#222127',6)+t(42,385,'SessionHub  ·  full-width workspace tab',12,'#abb7e3',500,'start',true),16,286,328,126,14);
      s+=part(3,rc(16,424,328,124,'#1d1c22',14,'#34323c',1.3)+t(30,448,'Virtual Swarm tab',16,'#f5f3ef',700)+t(30,468,'2D Virtual Agent Floor',13,'#a5afc8',500)+ln(54,508,306,508,'#3b3843',1.5)+cir(78,508,11,'#967fe0')+cir(160,490,9,'#5fa6c5')+cir(160,526,9,'#c18e38')+cir(250,508,10,'#4eb18d')+ln(89,508,149,492,'#898376',1.5)+ln(89,508,149,524,'#898376',1.5)+ln(170,490,239,506,'#898376',1.5)+ln(170,526,239,510,'#898376',1.5)+t(278,512,'workers',11.5,'#b5b1a9',500,'start',true),16,424,328,124,14);
      s+=part(4,rc(16,560,328,144,'#1d1c22',14,'#37564f',1.3)+t(30,584,'Changes & diff review',16,'#f5f3ef',700)+t(30,604,'VS Code Source Control',13,'#a5afc8',500)+rc(30,616,296,24,'#162421',6)+t(42,633,'+  src/app.ts',12.5,'#93d0b0',500,'start',true)+rc(30,644,296,24,'#251c22',6)+t(42,661,'-  old-route.ts',12.5,'#e8a3ac',500,'start',true)+t(30,688,'SCM view  ·  inline diff preview',12.5,'#b5b1a9',500),16,560,328,144,14);
      return {kind:'workspace/vscode-workbench',svg:s,height:730};
    }
    let s=head('VS Code workbench','Workspace chat docked in the Secondary Sidebar, plus Mission Control, Virtual Swarm and SCM review.');
    s+=chrome(20,72,1040,420,'Visual Studio Code  ·  trusted workspace');
    s+=rc(20,106,44,380,'#1b191e',8)+rc(68,106,136,380,'#1b1a1f',8)+rc(448,106,598,380,'#1b1a1f',8);
    ['files','search','branch','git','settings'].forEach((ic,k)=>{s+=art(ic,28,118+k*58,28);});
    s+=t(80,134,'EXPLORER',11.5,'#a29d94',700,'start',true); ['src/','app.ts','session.ts','tests/'].forEach((f,k)=>{s+=t(82,160+k*26,f,13,'#a5afc8',500,'start',true);});
    s+=part(0,rc(698,456,318,32,'#1f1e24',16,'#393641',1.3)+art('server',708,461,22)+t(738,477,'Shared rayu daemon',14,'#e4e1da',600)+tc(956,477,'sessions synced',12,'#8dacbd',500,true),698,456,318,32,16);
    s+=part(1,rc(204,114,236,362,'#1e1d23',13,'#34323c',1.2)+t(220,142,'Workspace view',17,'#f5f3ef',700)+t(220,164,'Secondary Sidebar',13,'#a5afc8',500,'start',true)+rc(218,184,208,62,'#232128',10)+t(232,208,'Send a prompt',14,'#efede7',600)+t(232,229,'chat stays beside the editor',12.5,'#b8b3ab',500)+rc(260,262,166,46,'#2e2c35',10,'#6e5ea1',1.2)+t(274,290,'agent reply',13.5,'#f1efea',500)+rc(218,330,208,52,'#1c1b21',10,'#35323c',1)+t(232,352,'Composer',13,'#a5afc8',500)+pill(232,360,92,16,'slash  /', '#232128','#e1ded7',10.5,'#3b3843')+rc(218,406,208,50,'#1c1b21',10,'#35323c',1)+t(232,428,'same sessions',13,'#a5afc8',500)+t(232,446,'same skills + MCP',12.5,'#a29d94',500),204,114,236,362,13);
    const tab2=rc(454,108,148,30,'#2e2c35',9,'#6e5ea1',1.2)+t(468,128,'Mission Control',13.5,'#f5f3ef',600);
    let p2=tab2+rc(454,146,332,300,'#1e1d23',12,'#6e5ea1',1.3)+art('layers',468,160,36)+t(516,183,'Mission Control',18,'#f5f3ef',700)+t(468,220,'Ctrl/Cmd+Shift+R',13.5,'#b9a8f0',500,'start',true)+t(468,242,'Full-width workspace synchronized',13,'#a5afc8',500)+t(468,262,'over the same SessionHub.',13,'#a5afc8',500);
    [['plan lane',0.78,'#967fe0'],['edit lane',0.56,'#5fa6c5'],['verify lane',0.34,'#4eb18d']].forEach((lane,k)=>{const y=298+k*46;p2+=t(470,y,lane[0],13.5,'#efede7',500)+rc(550,y-12,196,9,'#312f38',4)+rc(550,y-12,196*lane[1],9,lane[2],4)+cir(762,y-8,4,lane[2]);});
    p2+=t(470,430,'shared plan and session state',12.5,'#a7a298',500);
    s+=part(2,p2,454,146,332,300,12);
    const tab3=rc(610,108,146,30,'#201f25',9,'#37353f',1)+t(624,128,'Virtual Swarm',13.5,'#e9e7e1',600);
    let p3=tab3+rc(794,146,244,148,'#1e1d23',12,'#34323c',1.3)+t(808,172,'Virtual Swarm tab',15.5,'#f5f3ef',700)+t(808,192,'2D Virtual Agent Floor',12.5,'#a5afc8',500);
    [[824,240,'#967fe0'],[880,222,'#5fa6c5'],[886,258,'#c18e38'],[944,232,'#4eb18d'],[998,254,'#d782af']].forEach((n,k)=>{p3+=cir(n[0],n[1],10,n[2]);if(k>0)p3+=ln(824,240,n[0],n[1],'#3e3b47',1.4);});
    p3+=t(808,286,'worker telemetry · DMs · plans',12,'#a7a298',500);
    s+=part(3,p3,794,146,244,148,12);
    const tab4=rc(762,108,154,30,'#201f25',9,'#37353f',1)+t(776,128,'Source Control',13.5,'#e9e7e1',600);
    let p4=tab4+rc(794,304,244,142,'#1e1d23',12,'#37564f',1.3)+t(808,328,'Changes & diff review',16,'#f5f3ef',700)+t(808,348,'VS Code Source Control',12.5,'#a5afc8',500)+rc(808,358,216,22,'#162421',6)+t(818,374,'+  src/session.ts',12.5,'#93d0b0',500,'start',true)+rc(808,384,216,22,'#251c22',6)+t(818,400,'-  old-route.ts',12.5,'#e8a3ac',500,'start',true)+t(808,424,'Open Changes & Diff Review',12,'#a5afc8',500)+t(808,440,'and inline previews in chat',11.5,'#a7a298',500);
    s+=part(4,p4,794,304,244,142,12);
    return {kind:'workspace/vscode-workbench',svg:s,height:510};
  };

  SC['vscode-engine']=()=>{
    if(m){
      let s=mhead('Automatic engine setup','VS Code fetches a verified engine.');
      const c=[['Check for binary','~/.rayu/builds/ or PATH','search','#5fa6c5','Checks builds, PATH, setting.'],['Download release','Choeng-Rayu/rayucode-v2','download','#967fe0','Matching GitHub release.'],['Verify checksum','SHA256SUMS verified','shield','#4eb18d','SHA256SUMS is verified.'],['Auto-update hourly','rayucode.autoUpdateEngine','clock','#c18e38','Verified upgrades when idle.']];
      c.forEach((r,k)=>{const y=76+k*154; let b=rc(16,y,328,118,'#1e1d22',14,'#34323c',1.3)+sec(38,y+26,k+1,r[3])+art(r[2],58,y+31,54)+t(128,y+34,r[0],17,'#f5f3ef',700)+t(128,y+56,r[1],13,'#bbc3dc',500,'start',true)+t(128,y+82,r[4],13,'#b4b0a7',400);
        if(k===3)b+=rc(288,y+24,42,18,'#393641',9)+cir(320,y+33,6,'#c18e38');
        s+=part(k,b,16,y,328,118,14); if(k<3)s+=arrow(180,y+118,180,y+140,'#8c8578',2);
      });
      return {kind:'workspace/vscode-engine-pipeline',svg:s,height:700};
    }
    let s=head('Automatic engine setup','If no compatible rayu binary is found, VS Code downloads a SHA256SUMS-verified engine and updates hourly.');
    const c=[['Check for binary','~/.rayu/builds/','or PATH · binaryPath','search','#5fa6c5','Shared binary store first.'],['Download release','Choeng-Rayu/','rayucode-v2','download','#967fe0','Matching release fetched.'],['Verify checksum','SHA256SUMS','verified before use','shield','#4eb18d','Checksum gate protects it.'],['Auto-update hourly','rayucode.autoUpdateEngine','startup · updates · hourly','clock','#c18e38','Verified upgrades when idle.']];
    c.forEach((r,k)=>{const x=[36,294,552,814][k], w=[228,228,232,230][k]; let b=rc(x,102,w,312,'#1e1d22',14,'#34323c',1.3)+sec(x+28,134,k+1,r[4])+art(r[3],x+24,170,64);
      if(k===0)b+=cir(x+w/2,202,52,'none','#37343f',1.4)+cir(x+w/2,202,42,'none','#37343f',1.2);
      if(k===1)b+=pth(`M${x+128} 188v34m-12-10l12 12 12-12`,'#ad99ed',2.6);
      if(k===2)b+=pill(x+24,238,112,26,'SHA256SUMS','#162421','#a1dbc4',12.5,'#385950')+pth(`M${x+150} 248l8 8 17-19`,'#61be83',3.2);
      if(k===3)b+=cir(x+w/2,202,52,'none','#554b33',1.4)+ln(x+w/2,202,x+w/2,168,'#cea948',2.4)+ln(x+w/2,202,x+w/2+25,214,'#cea948',2.4);
      b+=t(x+24,288,r[0],18,'#f5f3ef',700)+t(x+24,314,r[1],k===3?12.5:13.5,'#e5e2db',500,'start',true)+t(x+24,336,r[2],k===3?12:13.5,'#a5aeca',500,'start',true)+t(x+24,366,r[5],12.5,'#a7a298',400)+t(x+24,388,k===3?'hourly background check':'automatic setup step',12,'#969186',500,'start',true);
      s+=part(k,b,x,102,w,312,14); if(k<3)s+=arrow(x+w+3,258,x+w+27,258,'#928b7f',2.2);
    });
    s+=t(36,446,'The matching binary lands in the shared store:  ~/.rayu/builds/versions/<ver>/',14,'#b5b1a9',500,'start',true);
    return {kind:'workspace/vscode-engine-pipeline',svg:s,height:480};
  };

  SC['operations-desktop-document-viewers']=()=>{
    if(m){
      let s=mhead('Built-in document viewers','Studios and viewers open files inside the app.');
      s+=part(0,rc(16,68,328,62,'#1f1e23',14,'#35323c',1.3)+art('layers',26,82,38)+t(76,96,'Built-in studios',17,'#f5f3ef',700)+t(76,116,'Preview files in-app',13,'#a5afc8',500),16,68,328,62,14);
      const r=[['Docs & diagrams','Markdown, Mermaid, PDF','document','#5fa6c5'],['Office files','Slides, Excel, Word','files','#c18e38'],['Data & notebooks','JSON/YAML, Jupyter','database','#967fe0'],['Media previews','Images, audio, video','image','#4eb18d']];
      r.forEach((q,k)=>{const y=142+k*114; let b=rc(16,y,328,104,'#1d1c22',14,'#34323c',1.3)+art(q[2],28,y+24,44)+t(88,y+38,q[0],17,'#f5f3ef',700)+t(88,y+60,q[1],14,'#a5afc8',500);
        if(k===0)b+=rc(250,y+22,78,58,'#212026',8,'#383540',1)+t(262,y+40,'# md',11,'#93d0b0',500,'start',true)+pth(`M286 ${y+44}l10 8-10 8`,'#967fe0',1.8)+cir(306,y+52,4,'#967fe0');
        if(k===1)b+=rc(250,y+22,78,58,'#212026',8,'#383540',1)+rc(258,y+30,28,20,'#c18e38',3)+rc(292,y+30,28,8,'#c18e38',2)+rc(258,y+56,12,5,'#878278',2)+rc(274,y+56,12,5,'#878278',2)+rc(290,y+56,12,5,'#878278',2);
        if(k===2)b+=rc(250,y+22,78,58,'#212026',8,'#383540',1)+t(260,y+42,'{ }',15,'#ad99ed',700,'start',true)+t(260,y+62,'[ ]',15,'#5fa6c5',700,'start',true);
        if(k===3)b+=rc(250,y+22,78,58,'#212026',8,'#383540',1)+rc(258,y+30,26,22,'#5fa6c5',4)+ln(294,y+38,316,y+38,'#c18e38',3)+ln(294,y+47,312,y+47,'#c18e38',3)+pth(`M296 ${y+62}l8 8 8-8`,'#93d0b0',2.2);
        b+=t(220,y+88,'open in preview',12,'#a29d94',500,'start',true);
        s+=part(k+1,b,16,y,328,104,14);
      });
      s+=part(5,rc(16,600,328,118,'#1e1d23',14,'#6e5ea1',1.4)+t(30,626,'Restore chat pane',16,'#f5f3ef',700)+t(30,648,'Drag divider left, or press',13,'#a5afc8',500)+key(218,632,'Cmd/Ctrl+1',110,30,12)+rc(30,672,300,30,'#1b1a1f',7,'#34323c',1)+rc(30,672,176,30,'#222026',7)+t(42,692,'chat',12.5,'#efede7',500)+t(220,692,'inspector',12.5,'#b5b1a9',500)+rc(30,672,3,30,'#967fe0',1.5),16,600,328,118,14);
      return {kind:'workspace/desktop-studio-viewers',svg:s,height:740};
    }
    let s=head('Built-in document viewers','Inspector studios preview Markdown, diagrams, slides, sheets, docs, data, notebooks and media.');
    s+=chrome(34,72,1012,408,'Preview  ·  inspector studios');
    s+=part(0,art('layers',54,116,26)+t(90,134,'Built-in studios  ·  preview files in-app',16.5,'#f5f3ef',700)+pill(840,116,172,26,'Inspect, no app switch','#232228','#e1ded7',12,'#3b3843',false),52,110,966,34,10);
    let b1=rc(52,152,304,150,'#1d1c22',13,'#34323c',1.3)+art('document',66,166,36)+t(112,190,'Docs & diagrams',18,'#f5f3ef',700)+t(112,211,'Markdown · Mermaid · PDF',13.5,'#a5afc8',500)+rc(68,228,128,56,'#212026',8,'#383540',1)+t(80,247,'# heading',13,'#93d0b0',500,'start',true)+ln(80,258,180,258,'#888277',2)+ln(80,268,158,268,'#888277',2)+pth('M214 246l16 12-16 12','#967fe0',2)+cir(252,258,12,'#967fe0')+pth('M268 258h22','#967fe0',2)+pill(280,236,58,24,'PDF','#251c22','#f1c5cf',12,'#654951');
    s+=part(1,b1,52,152,304,150,13);
    let b2=rc(372,152,304,150,'#1d1c22',13,'#34323c',1.3)+art('files',386,166,36)+t(432,190,'Office files',18,'#f5f3ef',700)+t(432,211,'Slides · Excel · Word',13.5,'#a5afc8',500)+rc(388,228,84,56,'#212026',8,'#383540',1)+rc(396,236,32,22,'#c18e38',3)+ln(396,266,464,266,'#888277',2)+ln(396,274,444,274,'#888277',2)+rc(484,228,80,56,'#212026',8,'#383540',1)+rc(492,236,64,28,'#162421',3)+t(500,255,'12.5',12,'#93d0b0',500,'start',true)+rc(568,228,92,56,'#212026',8,'#383540',1)+t(578,246,'DOC',12,'#a2bede',600,'start',true)+ln(578,258,646,258,'#888277',2)+ln(578,268,630,268,'#888277',2);
    s+=part(2,b2,372,152,304,150,13);
    let b3=rc(692,152,340,150,'#1d1c22',13,'#34323c',1.3)+art('database',706,166,36)+t(752,190,'Data & notebooks',18,'#f5f3ef',700)+t(752,211,'JSON/YAML · Jupyter',13.5,'#a5afc8',500)+rc(708,228,96,58,'#212026',8,'#383540',1)+t(720,248,'{ json }',14,'#ad99ed',600,'start',true)+ln(720,260,788,260,'#888277',2)+ln(720,270,774,270,'#888277',2)+rc(814,228,202,58,'#212026',8,'#383540',1)+t(826,247,'In [1]: run cell',13,'#93d0b0',500,'start',true)+t(826,270,'Out  ·  notebook tree',12.5,'#a5afc8',500,'start',true);
    s+=part(3,b3,692,152,340,150,13);
    let b4=rc(52,318,626,142,'#1d1c22',13,'#34323c',1.3)+art('image',66,332,36)+t(112,356,'Media previews',18,'#f5f3ef',700)+t(112,377,'Images · audio · video',13.5,'#a5afc8',500)+rc(70,392,150,48,'#2e2c35',8)+cir(104,414,16,'#5fa6c5')+pth('M100 414l12 8v-16z','#1d1b21',1,'#1d1b21')+rc(236,398,200,34,'#212026',8)+[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map((k)=>ln(250+k*11,415-Math.abs(7-k)%4*3,250+k*11,415+Math.abs(7-k)%4*3,'#c18e38',2.2)).join('')+rc(452,392,108,48,'#212026',8)+t(462,413,'video frame',12.5,'#e9e7e1',500,'start',true)+t(462,430,'audio / image',11.5,'#b5b1a9',500);
    s+=part(4,b4,52,318,626,142,13);
    let b5=rc(692,318,340,142,'#1e1d23',13,'#6e5ea1',1.4)+t(708,348,'Restore clipped chat pane',18,'#f5f3ef',700)+t(708,371,'Drag divider left until it snaps, or:',13,'#a5afc8',500)+key(708,386,'Cmd/Ctrl+1',126,32,13)+rc(708,428,308,18,'#1b1a1f',6,'#34323c',1)+rc(708,428,112,18,'#222026',6)+rc(816,424,4,26,'#967fe0',2)+t(722,442,'chat',11.5,'#efede7',500)+t(848,442,'inspector',11.5,'#b5b1a9',500); 
    s+=part(5,b5,692,318,340,142,13);
    return {kind:'workspace/desktop-studio-viewers',svg:s,height:500};
  };

  SC['operations-desktop-settings-sections']=()=>{
    if(m){
      let s=mhead('Desktop Settings','Six sections, opened with Cmd/Ctrl+,.');
      s+=part(0,rc(16,68,328,64,'#1f1e23',14,'#35323c',1.3)+art('settings',26,80,40)+t(78,98,'Desktop Settings',17,'#f5f3ef',700)+t(78,118,'Cmd/Ctrl+, opens it',13,'#a5afc8',500),16,68,328,64,14);
      const r=[['Account & Usage','Sign in and usage','user','#5fa6c5','account'],['Voice input','Dictation settings','mic','#d782af','voice'],['Models & Inference','Model preferences','model','#967fe0','models'],['Connections & Daemon','Bridge health & ping','plug','#4eb18d','bridge'],['Keyboard Shortcuts','Shortcut reference','keyboard','#c18e38','keys']];
      r.forEach((q,k)=>{const y=144+k*122; const b=rc(16,y,328,112,'#1d1c22',14,'#34323c',1.3)+art(q[2],28,y+34,40)+t(82,y+38,q[0],k===3?15.5:17,'#f5f3ef',700)+t(82,y+60,q[1],14,'#a5afc8',500)+pill(248,y+18,80,23,q[4],k===0?'#34323b':'#222026',k===0?'#f1eee9':'#a5afc8',11.5,k===0?'#948e81':'#34323c')+rc(82,y+76,244,24,'#212026',7)+t(92,y+93,k===2?'provider + reasoning':k===3?'daemon bridge status':k===4?'shortcut reference rows':'section controls',12.5,'#a7b3cf',500,'start',true); s+=part(k+1,b,16,y,328,112,14);});
      return {kind:'workspace/desktop-settings',svg:s,height:770};
    }
    let s=head('Desktop Settings sections','Settings (Cmd/Ctrl+,) groups six areas of the desktop app.');
    s+=chrome(72,72,936,404,'Settings');
    s+=part(0,art('settings',98,110,26)+t(132,132,'Desktop Settings',17.5,'#f5f3ef',700)+t(300,131,'Cmd/Ctrl+, opens or closes this window',12.5,'#a5afc8',500)+pill(842,111,146,26,'6 sections','#232228','#e1ded7',12,'#3b3843'),92,108,908,34,10);
    s+=rc(86,144,216,316,'#1b1a1f',12,'#312f38',1)+t(102,168,'SETTINGS',11.5,'#a29d94',700,'start',true);
    const r=[['Account & Usage','Sign in and usage','user','#5fa6c5','account'],['Voice input','Dictation settings','mic','#d782af','voice'],['Models & Inference','Model preferences','model','#967fe0','models'],['Connections & Daemon','Bridge health & ping','plug','#4eb18d','daemon'],['Keyboard Shortcuts','Shortcut reference','keyboard','#c18e38','keys']];
    r.forEach((q,k)=>{const sy=182+(k+(k>0?1:0))*45, my=150+k*62; let b='';
      if(k===1){s+=rc(98,227,190,42,'#1f1e23',9,'#312f38',1)+t(140,254,'Appearance',13.5,'#a5afc8',600);}
      b+=rc(98,sy,190,42,k===0?'#2e2c35':'#1f1e23',9,k===0?'#6e5ea1':'#312f38',1)+art(q[2],106,sy+9,24)+t(140,sy+27,q[0],13.5,k===0?'#f7f6f3':'#bbc3dc',600);
      b+=rc(318,my,670,54,'#1e1d22',11,'#34323c',1.1)+art(q[2],330,my+11,32)+t(374,my+25,q[0],16,'#f5f3ef',700)+t(374,my+43,q[1],13,'#a5afc8',500);
      if(k===0)b+=pill(660,my+14,118,26,'signed in','#162422','#93d0b0',12.5,'#385950')+pill(792,my+14,178,26,'plan + credits','#212026','#a7b3cf',12.5,'#383540');
      if(k===1)b+=pill(756,my+14,214,26,'microphone · dictation','#201e24','#e5bcd6',12.5,'#654a5d');
      if(k===2)b+=pill(760,my+14,210,26,'provider + effort','#222127','#ece9e3',12.5,'#6e5ea1');
      if(k===3)b+=cir(966,my+27,7,'#4eb18d')+t(860,my+32,'bridge reachable',13,'#a1dbc4',500);
      if(k===4)b+=pill(794,my+14,176,26,'open shortcut list','#26221c','#e5c896',12.5,'#61523b');
      s+=part(k+1,b,318,my,670,54,11);
    });
    s+=t(318,456,'All six sections live in one Settings window; Appearance sits between Account and Voice.',12.5,'#a29d94',500,'start',true);
    return {kind:'workspace/desktop-settings',svg:s,height:510};
  };

  SC['operations-desktop-sign-in-flow']=()=>{
    if(m){
      let s=mhead('Desktop sign-in flow','Browser OAuth with a loopback exchange, or an API key.');
      const rows=[['Start sign-in','Welcome or Settings','user','#5fa6c5','Click sign in, or use Settings.','browser'],['Browser OAuth','client=desktop login','browser','#967fe0','Opens rayucode.com/cli-login with client=desktop.','oauth'],['Loopback token','desktop/token exchange','key','#c18e38','Loopback token goes to the desktop token endpoint.','key'],['Own credentials','auth/desktop.json','lock','#4eb18d','Stored separately from CLI and VS Code.','vault'],['API key option','RAYU_API_KEY in rayu.env','settings','#d782af','Alternative: ~/.config/rayucode/rayu.env.','key']];
      rows.forEach((r,k)=>{const y=72+k*136; let b=rc(16,y,328,122,'#1e1d22',14,k===3?'#395d55':'#34323c',1.3)+sec(36,y+26,k+1,r[3])+art(r[2],58,y+32,50)+t(124,y+32,r[0],17,'#f5f3ef',700)+t(124,y+54,r[1],13,'#bbc3dc',500,'start',true)+t(28,y+94,r[4],13,'#b4b0a7',400); s+=part(k,b,16,y,328,122,14); if(k<4)s+=arrow(180,y+122,180,y+133,'#8c8578',2);});
      return {kind:'workspace/desktop-signin',svg:s,height:760};
    }
    let s=head('Desktop sign-in flow','Browser OAuth (client=desktop) with a loopback token exchange — or provide RAYU_API_KEY.');
    let p0=rc(44,112,202,196,'#1e1d22',14,'#34323c',1.3)+art('user',58,128,50)+t(58,206,'Start sign-in',19,'#f5f3ef',700)+t(58,231,'Welcome screen or',14,'#a5afc8',500)+t(58,250,'Settings → Account & Usage',14,'#a5afc8',500)+pill(58,270,150,26,'sign in','#2f2d36','#f1efea',13,'#6e5ea1');
    s+=part(0,p0,44,112,202,196,14);
    let p1=rc(280,112,250,196,'#1e1d22',14,'#6e5ea1',1.3)+rc(294,126,222,30,'#1b1a1f',8,'#34323c',1)+cir(308,141,3,'#df7e88')+cir(319,141,3,'#dfb87e')+cir(330,141,3,'#65ba8d')+t(342,146,'browser OAuth',11.5,'#a5afc8',500,'start',true)+art('browser',304,170,46)+t(304,244,'client=desktop',15,'#ece9e3',600,'start',true)+t(304,267,'rayucode.com/cli-login',12.5,'#a5afc8',500,'start',true)+t(304,288,'browser returns a loopback token',12,'#a29d94',400);
    s+=part(1,p1,280,112,250,196,14);
    let p2=rc(564,112,242,196,'#1e1d22',14,'#61523b',1.3)+art('key',578,126,48)+t(578,200,'Loopback token',18.5,'#f5f3ef',700)+t(578,225,'exchange via',13.5,'#a5afc8',500)+t(578,247,'desktop/token',14,'#e5c896',600,'start',true)+pth('M594 284h170','#c18e38',2.2)+pth('M764 284l-14-8v16z','#c18e38',1,'#c18e38')+pth('M620 308c54 20 116-20 154 0','#928b7f',1.8,'none','5 6');
    s+=part(2,p2,564,112,242,196,14);
    let p3=rc(840,112,200,196,'#1e1c22',14,'#395d55',1.3)+art('lock',854,126,48)+t(854,200,'Own credentials',17.5,'#f5f3ef',700)+t(854,224,'~/.rayu/auth/',13,'#a5afc8',500,'start',true)+t(854,244,'desktop.json',13.5,'#93d0b0',600,'start',true)+t(854,276,'Independent sign-in:',12.5,'#a5afc8',500)+t(854,294,'CLI + VS Code untouched.',12.5,'#a5afc8',500);
    s+=part(3,p3,840,112,200,196,14);
    s+=arrow(248,210,274,210,'#928b7f',2.2)+arrow(534,210,558,210,'#928b7f',2.2)+arrow(810,210,834,210,'#928b7f',2.2);
    let p4=rc(280,352,760,86,'#1f1e23',14,'#6e5ea1',1.3)+art('settings',296,370,42)+t(352,382,'API key option',17.5,'#f5f3ef',700)+t(352,406,'Set RAYU_API_KEY in ~/.config/rayucode/rayu.env',14.5,'#e5e2db',500,'start',true)+pill(834,374,188,28,'no browser needed','#2f2d36','#ece9e3',12.5,'#6e5ea1');
    s+=part(4,p4,280,352,760,86,14)+arrow(145,312,145,344,'#928b7f',2,'5 6')+arrow(145,344,274,378,'#928b7f',2,'5 6');
    return {kind:'workspace/desktop-signin',svg:s,height:500};
  };

  SC['operations-desktop-inspector-tabs']=()=>{
    if(m){
      let s=mhead('Right Inspector tabs','An adaptive panel sits beside every session.');
      s+=part(0,rc(16,68,328,66,'#1f1e23',14,'#35323c',1.3)+art('layers',26,80,40)+t(78,98,'Right Inspector',17,'#f5f3ef',700)+t(78,118,'Beside every session',13,'#a5afc8',500),16,68,328,66,14);
      const r=[['Environment & Context','Session environment','memory','#5fa6c5','context'],['Terminal tab','Toggle Cmd/Ctrl+J','terminal','#967fe0','terminal'],['Changes & Diff','Review file edits','git','#4eb18d','changes'],['Preview tab','Live localhost browser','browser','#c18e38','preview'],['Files tab','Browse workspace','folder','#d782af','files']];
      r.forEach((q,k)=>{const y=146+k*116; let b=rc(16,y,328,106,'#1d1c22',14,'#34323c',1.3)+art(q[2],28,y+30,42)+t(84,y+36,q[0],16.5,'#f5f3ef',700)+t(84,y+58,q[1],14,'#a5afc8',500);
        if(k===0)b+=pill(212,y+78,120,18,'env + context','#212026','#a7b3cf',11.5,'#383540');
        if(k===1)b+=key(210,y+72,'Cmd/Ctrl+J',108,28,12);
        if(k===2)b+=rc(214,y+76,116,20,'#162421',5)+t(224,y+91,'+ / - diff review',11.5,'#93d0b0',500,'start',true);
        if(k===3)b+=pill(214,y+78,116,18,'localhost','#26221c','#e5c896',11.5,'#61523b');
        if(k===4)b+=pill(214,y+78,116,18,'workspace tree','#201e24','#e5bcd6',11.5,'#654a5d');
        s+=part(k+1,b,16,y,328,106,14);
      });
      return {kind:'workspace/desktop-inspector',svg:s,height:740};
    }
    let s=head('Right Inspector tabs','An adaptive inspector opens beside every session — environment, terminal, changes, preview and files.');
    s+=chrome(20,72,1040,408,'RayuCode Desktop  ·  session');
    s+=rc(32,112,296,352,'#1b1a1f',13,'#312f38',1)+t(48,140,'chat',16,'#f5f3ef',700)+rc(48,158,164,54,'#222026',11)+t(60,180,'review my diff',14,'#efede7',500)+rc(152,224,160,56,'#2e2c35',11,'#6e5ea1',1.2)+t(164,247,'inspector is open',13.5,'#f1efea',500)+t(164,267,'beside the chat',12.5,'#ad99ed',500)+rc(48,330,264,54,'#1d1c22',11,'#34323c',1)+t(60,352,'Composer',13,'#a5afc8',500)+pill(60,362,94,16,'slash  /', '#232128','#e1ded7',10.5,'#3b3843');
    s+=part(0,art('layers',340,86,36)+t(386,106,'Right Inspector',19,'#f5f3ef',700)+t(386,127,'Beside every session  ·  adaptive width',13.5,'#a5afc8',500),338,84,706,50,12);
    const r=[['Environment & Context','Session environment','memory','#5fa6c5','context'],['Terminal tab','Toggle Cmd/Ctrl+J','terminal','#967fe0','terminal'],['Changes & Diff','Review file edits','git','#4eb18d','changes'],['Preview tab','Live localhost browser','browser','#c18e38','preview'],['Files tab','Browse workspace','folder','#d782af','files']];
    r.forEach((q,k)=>{const x=338+k*142, y=148, w=134; let b=rc(x,y,w,310,'#1d1c22',12,'#34323c',1.2)+rc(x,y,w,34,k===0?'#2e2c35':'#212026',10,k===0?'#6e5ea1':'#34323c',1)+t(x+10,y+22,k===0?'Environment':k===1?'Terminal':k===2?'Changes':k===3?'Preview':'Files',13,'#f4f3ef',600)+ln(x,y+34,x+w,y+34,'#34323c',1)+art(q[2],x+14,y+48,36)+t(x+10,y+106,k===0?'Env & Context':q[0],13.5,'#f5f3ef',700)+t(x+10,y+126,k===3?'localhost preview':q[1],11.5,'#a5afc8',500);
      if(k===0){b+=rc(x+12,y+144,w-24,18,'#212026',5)+ln(x+18,y+153,x+w-20,y+153,'#8c8679',2)+rc(x+12,y+168,w-24,18,'#212026',5)+ln(x+18,y+177,x+w-30,y+177,'#898376',2)+pill(x+12,y+196,w-24,22,'env ready','#162422','#93d0b0',11.5,'#385950');}
      if(k===1){b+=rc(x+12,y+146,w-24,46,'#1b1a1f',6)+t(x+18,y+162,'$',12,'#93d0b0',600,'start',true)+ln(x+28,y+158,x+w-22,y+158,'#888277',2)+key(x+14,y+204,'Cmd/Ctrl+J',w-28,26,11.5);}
      if(k===2){b+=rc(x+12,y+144,w-24,18,'#162421',4)+t(x+18,y+157,'+ edits',11,'#93d0b0',500,'start',true)+rc(x+12,y+166,w-24,18,'#251c22',4)+t(x+18,y+179,'- edits',11,'#e8a3ac',500,'start',true)+ln(x+14,y+202,x+w-14,y+202,'#3e3b47',1.5);}
      if(k===3){b+=rc(x+12,y+146,w-24,54,'#1b1a1f',6,'#61523b',1)+rc(x+18,y+152,w-36,8,'#383540',3)+t(x+20,y+180,'localhost',11.5,'#e5c896',500,'start',true)+pill(x+12,y+208,w-24,20,'live preview','#26221c','#e5c896',11,'#61523b');}
      if(k===4){b+=t(x+14,y+154,'src/',11.5,'#e9e7e1',500,'start',true)+t(x+22,y+172,'app.ts',11.5,'#a5afc8',500,'start',true)+t(x+22,y+190,'session.ts',11.5,'#a5afc8',500,'start',true)+t(x+14,y+208,'tests/',11.5,'#e9e7e1',500,'start',true);}
      b+=t(x+10,y+278,q[4]+' tab',11.5,'#969186',500,'start',true)+rc(x+12,y+286,w-24,3,k===0?'#967fe0':'#34323c',1.5);
      s+=part(k+1,b,x,y,w,310,12);
    });
    return {kind:'workspace/desktop-inspector',svg:s,height:510};
  };

  SC['operations-desktop-shortcuts']=()=>{
    if(m){
      let s=mhead('Desktop shortcuts','Five Cmd/Ctrl combos that change how the app feels.');
      s+=part(0,rc(16,68,328,66,'#1f1e23',14,'#35323c',1.3)+art('keyboard',26,80,40)+t(78,96,'Desktop shortcuts',17,'#f5f3ef',700)+t(78,118,'Cmd/Ctrl key combos',13,'#a5afc8',500,'start',true),16,68,328,66,14);
      const cards=[
        [0,'Cycle permissions','Shift+Tab','Ask → Auto-edit → Plan → Full Manage → Orchestrator'],
        [1,'Terminal tab','Cmd/Ctrl','J','Toggle the Terminal tab in Right Inspector.'],
        [2,'Side Chat Drawer','Cmd/Ctrl',';','Toggle quick side chat from anywhere.'],
        [3,'Open Settings','Cmd/Ctrl',',','Open or close Desktop Settings.'],
        [4,'Restore clipped chat','Cmd/Ctrl','1','Restore a collapsed chat pane.']
      ];
      cards.forEach((q,k)=>{const y=144+k*126; let b=rc(16,y,328,114,'#1d1c22',14,(k===0||k===3)?'#6e5ea1':'#34323c',1.3)+sec(36,y+26,k+1,k===0?'#967fe0':'#5fa6c5')+t(58,y+32,q[1],17,'#f5f3ef',700);
        if(k===0){b+=key(36,y+48,'Shift',84,34,14)+key(128,y+48,'Tab',72,34,14)+t(58,y+101,q[3],11.5,'#a5afc8',500);}
        else if(k===1||k===2||k===3){b+=key(36,y+48,q[2],96,34,13)+key(140,y+48,q[3],64,34,16)+t(58,y+100,q[4],13,'#a5afc8',500);}
        else{b+=key(36,y+48,q[2],96,34,13)+key(140,y+48,q[3],48,34,16)+t(58,y+100,q[4],13,'#a5afc8',500);}
        s+=part(k+1,b,16,y,328,114,14);
      });
      return {kind:'workspace/desktop-shortcuts',svg:s,height:780};
    }
    let s=head('Desktop keyboard shortcuts','Jump to permission modes, the Inspector terminal, Side Chat, Settings or a restored chat pane.');
    let p0=art('keyboard',40,84,44)+t(94,104,'Desktop shortcuts',20,'#f5f3ef',700)+t(94,127,'Cmd/Ctrl combos  ·  Shift+Tab cycles five permission modes',13.5,'#a5afc8',500)+pill(840,94,194,28,'mac: Cmd  /  win+linux: Ctrl','#232228','#e1ded7',12,'#3b3843');
    s+=part(0,p0,38,82,1002,56,12);
    let b1=sec(72,192,1,'#967fe0')+t(96,198,'Cycle permissions',18,'#f5f3ef',700)+key(62,214,'Shift',92,38,15)+key(162,214,'Tab',90,38,15)+t(62,279,'Ask → Auto-edit → Plan → Full Manage → Orchestrator',10.5,'#a5afc8',500)+pill(282,166,48,22,'1/5','#232128','#eae7e1',11,'#6e5ea1');
    s+=part(1,b1,52,160,300,140,13);
    let b2=sec(394,192,2,'#5fa6c5')+t(418,198,'Terminal tab',18,'#f5f3ef',700)+key(384,214,'Cmd/Ctrl',108,38,14)+key(500,214,'J',62,38,17)+t(384,279,'Toggle Terminal in Right Inspector',12.5,'#a5afc8',500)+rc(384,288,92,5,'#967fe0',2);
    s+=part(2,b2,374,160,300,140,13);
    let b3=sec(716,192,3,'#967fe0')+t(740,198,'Side Chat Drawer',18,'#f5f3ef',700)+key(706,214,'Cmd/Ctrl',108,38,14)+key(822,214,';',62,38,18)+t(706,276,'Quick side chat, anywhere',12.5,'#a5afc8',500)+rc(860,256,158,30,'#222127',9,'#6e5ea1',1)+t(874,276,'quick question',12.5,'#ece9e3',500);
    s+=part(3,b3,696,160,340,140,13);
    let b4=sec(72,354,4,'#5fa6c5')+t(96,360,'Open Settings',18,'#f5f3ef',700)+key(62,376,'Cmd/Ctrl',108,38,14)+key(180,376,',',62,38,18)+t(62,439,'Open or close Desktop Settings',12.5,'#a5afc8',500)+t(300,410,'Six sections in one window',13,'#e9e7e1',500)+t(300,431,'Account · Appearance · Voice · Models',12,'#a7a298',500)+t(300,449,'Connections · Keyboard Shortcuts',12,'#a7a298',500);
    s+=part(4,b4,52,342,474,122,13);
    let b5=sec(562,354,5,'#967fe0')+t(586,360,'Restore clipped chat',18,'#f5f3ef',700)+key(552,376,'Cmd/Ctrl',108,38,14)+key(670,376,'1',62,38,18)+t(552,439,'Restore a collapsed chat pane',12.5,'#a5afc8',500)+rc(760,374,270,68,'#1b1a1f',9,'#34323c',1)+rc(760,374,140,68,'#222026',9)+rc(898,370,4,76,'#967fe0',2)+t(776,414,'chat',13.5,'#efede7',600)+t(920,414,'inspector',13.5,'#b5b1a9',500);
    s+=part(5,b5,540,342,500,122,13);
    return {kind:'workspace/desktop-shortcuts',svg:s,height:490};
  };

  SC['operations-vscode-shortcuts']=()=>{
    if(m){
      let s=mhead('VS Code shortcuts','Open RayuCode, Mission Control and context.');
      s+=part(0,rc(16,68,328,70,'#1f1e23',14,'#35323c',1.3)+art('keyboard',26,82,42)+t(78,98,'VS Code keymap',17,'#f5f3ef',700)+t(78,119,'Default keybindings  ·  Cmd/Ctrl = primary',12.5,'#a5afc8',500),16,68,328,70,14);
      const cards=[
        [1,'Open RayuCode',[['Cmd/Ctrl',92],['Alt',56],['R',44]],'Docks the workspace view in the Secondary Sidebar.'],
        [2,'Open beside editor',[['Cmd/Ctrl',92],['Alt',56],['Shift',66],['R',44]],'Splits RayuCode beside the current editor.'],
        [3,'Mission Control tab',[['Cmd/Ctrl',92],['Shift',66],['R',44]],'Opens the full-width workspace panel.'],
        [4,'Add selection to context',[['Cmd/Ctrl',92],['Shift',66],['L',44]],'Sends the current editor selection to RayuCode.'],
        [5,'Background processes',[['Alt',56],['Shift',66],['B',44]],'Opens the background processes panel.']
      ];
      cards.forEach((q,k)=>{const y=150+k*122, h=k===1?116:112; let b=rc(16,y,328,h,'#1d1c22',14,'#34323c',1.3)+sec(36,y+26,q[0],'#967fe0')+t(58,y+32,q[1],16.5,'#f5f3ef',700); let kx=30; q[2].forEach((p,j)=>{b+=key(kx,y+44,p[0],p[1],32,12.5);kx+=p[1]+6;}); b+=t(30,y+100,q[3],12.5,'#a5afc8',500); s+=part(q[0],b,16,y,328,h,14);});
      return {kind:'workspace/vscode-shortcuts',svg:s,height:790};
    }
    let s=head('VS Code shortcuts','Open RayuCode, Mission Control, and Background Processes — or send the current selection to context.');
    s+=part(0,art('keyboard',40,84,42)+t(98,103,'VS Code keymap',20,'#f5f3ef',700)+t(98,126,'Default keybindings  ·  macOS uses Cmd, Windows/Linux uses Ctrl',13.5,'#a5afc8',500)+pill(806,92,224,28,'primary modifier = Cmd/Ctrl','#232228','#e1ded7',12,'#3b3843'),38,82,1002,56,12);
    let b1=sec(70,184,1,'#967fe0')+t(94,190,'Open RayuCode',18,'#f5f3ef',700)+key(62,206,'Cmd/Ctrl',100,36,13.5)+key(170,206,'Alt',64,36,14)+key(242,206,'R',52,36,16)+t(62,264,'Secondary Sidebar workspace view',12.5,'#a5afc8',500)+t(322,230,'rayucode.openFromEditorTitle',11.5,'#999489',500,'start',true);
    s+=part(1,b1,50,158,470,110,13);
    let b2=sec(574,184,2,'#5fa6c5')+t(598,190,'Open beside editor',18,'#f5f3ef',700)+key(566,206,'Cmd/Ctrl',100,36,13.5)+key(674,206,'Alt',60,36,14)+key(742,206,'Shift',66,36,14)+key(816,206,'R',48,36,16)+t(566,264,'Split beside the current editor',12.5,'#a5afc8',500)+t(872,230,'rayucode.openBeside',11.5,'#999489',500,'start',true);
    s+=part(2,b2,554,158,484,110,13);
    let b3=sec(70,332,3,'#967fe0')+t(94,338,'Mission Control tab',18,'#f5f3ef',700)+key(62,354,'Cmd/Ctrl',96,36,13)+key(166,354,'Shift',64,36,14)+key(238,354,'R',48,36,16)+t(62,414,'Open Mission Control Panel',13,'#e9e7e1',500)+t(62,433,'Ctrl/Cmd+Shift+R',12,'#a29d94',500,'start',true);
    s+=part(3,b3,50,306,314,142,13);
    let b4=sec(406,332,4,'#5fa6c5')+t(430,338,'Add selection to context',18,'#f5f3ef',700)+key(398,354,'Cmd/Ctrl',96,36,13)+key(502,354,'Shift',64,36,14)+key(574,354,'L',46,36,16)+t(398,414,'Send the editor selection',13,'#e9e7e1',500)+t(398,433,'rayucode.sendSelection',12,'#a29d94',500,'start',true);
    s+=part(4,b4,386,306,314,142,13);
    let b5=sec(740,332,5,'#967fe0')+t(764,338,'Background processes',18,'#f5f3ef',700)+key(732,354,'Alt',64,36,14)+key(804,354,'Shift',66,36,14)+key(878,354,'B',46,36,16)+t(732,414,'Open the background process panel',13,'#e9e7e1',500)+t(732,433,'Alt+Shift+B',12,'#a29d94',500,'start',true);
    s+=part(5,b5,720,306,310,142,13);
    return {kind:'workspace/vscode-shortcuts',svg:s,height:490};
  };

  SC['operations-vscode-settings']=()=>{
    if(m){
      let s=mhead('VS Code extension settings','Launch, context, theme, accent and permissions.');
      s+=part(0,rc(16,68,328,70,'#1f1e23',14,'#35323c',1.3)+art('settings',26,82,42)+t(78,98,'RayuCode settings',17,'#f5f3ef',700)+t(78,119,'Settings → RayuCode',13,'#a5afc8',500),16,68,328,70,14);
      const r=[['rayucode.openLocation','Launch location','secondarySidebar  ·  beside  ·  editorTab'],['rayucode.contextActionsAutoSubmit','Context auto-submit','false = prefill for review'],['rayucode.theme','Theme polarity','auto  ·  dark  ·  light  ·  vscode'],['rayucode.accent','Accent color','green (default)  ·  blue'],['rayucode.defaultPermissionMode','Permission default','default  ·  acceptEdits  ·  plan  ·  fullManage  ·  orchestrator']];
      r.forEach((q,k)=>{const y=150+k*124; let b=rc(16,y,328,114,'#1d1c22',14,'#34323c',1.3)+t(30,y+27,q[0],12.5,'#9faedf',600,'start',true)+t(30,y+50,q[1],16,'#f5f3ef',700)+t(30,y+72,q[2],12.5,'#a5afc8',500);
        if(k===0)b+=pill(30,y+82,118,22,'secondarySidebar','#34323b','#f1eee9',10.5,'#948e81')+pill(156,y+82,76,22,'beside','#212026','#a5afc8',11.5)+pill(240,y+82,72,22,'editorTab','#212026','#a5afc8',11.5);
        if(k===1)b+=rc(30,y+82,48,22,'#302e37',11)+cir(42,y+93,7,'#aba79d')+t(88,y+96,'off',12,'#a5afc8',600,'start',true);
        if(k===2)b+=[['auto','#2e2c35',30,58],['dark','#1c1b20',94,58],['light','#eae8e2',158,58],['vscode','#212026',222,72]].map((p,j)=>pill(p[2],y+82,p[3],22,p[0],p[1],j===2?'#1a191e':'#e9e7e1',11.5,j===0?'#6e5ea1':'#383540')).join('');
        if(k===3)b+=cir(42,y+93,11,'#41a064')+t(60,y+97,'green',12,'#d1f4eb',600)+cir(140,y+93,11,'#6186c4')+t(158,y+97,'blue',12,'#f0eee9',600);
        if(k===4)b+=pill(30,y+82,92,22,'fullManage','#232128','#eae7e1',11,'#6e5ea1')+pill(130,y+82,74,22,'plan','#212026','#a5afc8',11.5)+pill(212,y+82,78,22,'orchestrator','#212026','#a5afc8',11.5);
        s+=part(k+1,b,16,y,328,114,14);
      });
      return {kind:'workspace/vscode-settings',svg:s,height:780};
    }
    let s=head('VS Code extension settings','RayuCode settings cover launch location, contextual auto-submit, theme, accent and the default permission mode.');
    s+=chrome(40,72,1000,400,'Settings  ·  RayuCode');
    s+=part(0,art('settings',58,112,26)+t(92,132,'RayuCode settings',17.5,'#f5f3ef',700)+t(290,131,'Settings → RayuCode  ·  Cmd/Ctrl+,',12.5,'#a5afc8',500)+rc(760,112,256,28,'#1b1a1f',9,'#34323c',1)+t(774,131,'Search RayuCode settings',12.5,'#989389',500,'start',true),56,108,966,34,10);
    const r=[['rayucode.openLocation','Launch location'],['rayucode.contextActionsAutoSubmit','Context auto-submit'],['rayucode.theme','Theme polarity'],['rayucode.accent','Accent color'],['rayucode.defaultPermissionMode','Permission default']];
    r.forEach((q,k)=>{const y=164+k*56; let b=rc(56,y,968,48,'#1e1d22',10,'#34323c',1)+t(72,y+29,q[0],14,'#abbae3',600,'start',true)+t(396,y+29,q[1],12.5,'#989389',500);
      if(k===0)b+=pill(566,y+10,158,28,'secondarySidebar','#34323b','#f3f1ed',12.5,'#948e81')+pill(732,y+10,74,28,'beside','#212026','#a5afc8',12.5)+pill(814,y+10,88,28,'editorTab','#212026','#a5afc8',12.5);
      if(k===1)b+=rc(566,y+13,52,22,'#302e37',11)+cir(578,y+24,7,'#aba79d')+t(632,y+29,'false  →  prefill for review',13,'#e9e7e1',500);
      if(k===2)b+=pill(566,y+10,74,28,'auto','#2e2c35','#f3f1ed',12.5,'#6e5ea1')+pill(648,y+10,74,28,'dark','#1c1a1f','#a5afc8',12.5)+pill(730,y+10,74,28,'light','#eae8e2','#1a191e',12.5)+pill(812,y+10,82,28,'vscode','#212026','#a5afc8',12.5);
      if(k===3)b+=cir(582,y+24,11,'#41a064')+t(602,y+29,'green  default',13,'#d1f4eb',600)+cir(728,y+24,11,'#6186c4')+t(748,y+29,'blue',13,'#f0eee9',600);
      if(k===4)b+=pill(566,y+10,78,28,'default','#2e2c35','#f3f1ed',12.5,'#6e5ea1')+pill(652,y+10,96,28,'acceptEdits','#212026','#a5afc8',12.5)+pill(756,y+10,66,28,'plan','#212026','#a5afc8',12.5)+pill(830,y+10,86,28,'fullManage','#212026','#a5afc8',12.5)+pill(924,y+10,90,28,'orchestrator','#212026','#a5afc8',12.5);
      s+=part(k+1,b,56,y,968,48,10);
    });
    return {kind:'workspace/vscode-settings',svg:s,height:500};
  };

  SC['operations-vscode-context-actions']=()=>{
    if(m){
      let s=mhead('VS Code context actions','Send a selection, error or terminal output to RayuCode.');
      s+=part(0,rc(16,68,328,70,'#1f1e23',14,'#35323c',1.3)+art('tool',26,82,42)+t(78,98,'Editor & terminal actions',17,'#f5f3ef',700)+t(78,119,'right-click or Command Palette',13,'#a5afc8',500),16,68,328,70,14);
      const r=[['Explain selection','Selection → RayuCode','Explain Selection with RayuCode'],['Refactor selection','Fix Selection command','Refactor / Fix Selection with RayuCode'],['Generate tests','Tests for selection','Generate Tests with RayuCode'],['Explain an error','From diagnostics','Fix with RayuCode  ·  Explain Error'],['Fix terminal error','From terminal output','Ask about or Fix Terminal Error']];
      r.forEach((q,k)=>{const y=150+k*116; const b=rc(16,y,328,106,'#1d1c22',14,'#34323c',1.3)+sec(36,y+26,k+1,'#5fa6c5')+t(58,y+32,q[0],16.5,'#f5f3ef',700)+t(30,y+60,q[1],14,'#a5afc8',500)+rc(30,y+72,300,24,'#212026',7)+t(40,y+89,q[2],12.5,'#e1ded7',500,'start',true); s+=part(k+1,b,16,y,328,106,14);});
      return {kind:'workspace/vscode-context-actions',svg:s,height:740};
    }
    let s=head('VS Code context actions','Right-click or use the Command Palette to explain, refactor, test or fix code and terminal output.');
    s+=chrome(34,72,1012,400,'session.ts  ·  Visual Studio Code');
    s+=rc(54,112,468,324,'#1b1a1f',10,'#33303a',1)+t(70,136,'session.ts',13.5,'#a5afc8',600,'start',true)+t(70,160,'12  export function auth(req) {',13,'#bbc3db',500,'start',true)+t(70,181,'13    const token = read(req);',13,'#bbc3db',500,'start',true);
    s+=rc(62,190,452,56,'#2e2c35',8,'#7564ac',1.2)+t(74,211,'14    if (!token) throw new AuthError()',13,'#f1efea',500,'start',true)+t(74,232,'15    return verify(token)',13,'#f1efea',500,'start',true)+cir(496,202,9,'#967fe0')+tc(496,206,'1',10.5,'#1a191e',700,true);
    s+=t(70,274,'16  }',13,'#bbc3db',500,'start',true);
    s+=rc(62,294,452,30,'#251c22',6,'#654951',1)+t(74,315,'17    return session.expiresAt;',13,'#ecb3bc',500,'start',true)+pth('M170 325l5-5 5 5 5-5 5 5 5-5 5 5 5-5','#e69aa4',1.6)+cir(496,310,9,'#da8282')+tc(496,314,'4',10.5,'#201216',700,true);
    s+=rc(54,364,468,72,'#1a191d',9,'#34323c',1)+t(68,386,'TERMINAL',11.5,'#a29d94',700,'start',true)+rc(64,394,446,28,'#251c22',5)+t(74,413,'Error: AuthError: missing token',12.5,'#ecb3bc',500,'start',true)+cir(496,408,9,'#c18e38')+tc(496,412,'5',10.5,'#221a0d',700,true);
    let p0=rc(552,80,476,48,'#1f1e23',12,'#35323c',1.2)+art('tool',564,89,30)+t(602,101,'Editor & terminal actions',17,'#f5f3ef',700)+t(602,118,'right-click or Command Palette → RayuCode',11.5,'#a5afc8',500);
    s+=part(0,p0,552,80,476,48,12);
    s+=rc(552,140,272,292,'#1c1b21',12,'#36333d',1.2)+t(566,164,'RayuCode actions',12,'#a29d94',700,'start',true);
    const menu=[['Explain selection','Explain Selection with RayuCode'],['Refactor selection','Refactor / Fix Selection'],['Generate tests','Generate Tests with RayuCode'],['Explain an error','Explain Error  ·  Fix with RayuCode'],['Fix terminal error','Ask / Fix Terminal Error']];
    menu.forEach((q,k)=>{const y=174+k*50; const b=rc(560,y,256,44,k===0?'#2e2c35':'#201e24',9,k===0?'#6e5ea1':'#34323c',1)+sec(580,y+22,k+1,k===0?'#967fe0':'#5fa6c5')+t(600,y+19,q[0],14.5,'#f5f3ef',600)+t(600,y+35,q[1],10.5,'#b5b1a9',500); s+=part(k+1,b,560,y,256,44,9);});
    s+=rc(846,140,182,292,'#1c1b21',12,'#34323c',1)+t(860,164,'ALSO IN',11.5,'#a29d94',700,'start',true)+t(860,194,'Command Palette',13.5,'#f5f3ef',600)+t(860,214,'RayuCode category',12,'#a5afc8',500)+ln(860,230,1014,230,'#33303a',1)+t(860,254,'Explorer right-click',13.5,'#f5f3ef',600)+t(860,274,'Add to RayuCode Context',12,'#a5afc8',500)+t(860,292,'hold Shift while dropping',11,'#a29d94',500)+ln(860,308,1014,308,'#33303a',1)+t(860,332,'Diagnostics',13.5,'#f5f3ef',600)+t(860,352,'Explain Error with RayuCode',12,'#a5afc8',500)+t(860,372,'Terminal output',13.5,'#f5f3ef',600)+t(860,392,'Ask / Fix Terminal Error',12,'#a5afc8',500);
    return {kind:'workspace/vscode-context-actions',svg:s,height:500};
  };

  SC['operations-vscode-review-commands']=()=>{
    if(m){
      let s=mhead('VS Code review commands','Diff review, SCM, working tree, commit drafts, terminal.');
      s+=part(0,rc(16,68,328,78,'#1f1e23',14,'#35323c',1.3)+art('git',26,82,42)+t(78,98,'Diff review commands',17,'#f5f3ef',700)+t(78,119,'Command Palette → RayuCode',13,'#a5afc8',500)+t(30,136,'type "RayuCode" to filter',12,'#9faedf',500,'start',true),16,68,328,78,14);
      const r=[['Open changes & diff','rayucode.openChanges','Open the Changes & Diff Review view'],['Review in RayuCode','rayucode.scmOpenChanges','Focus VS Code Source Control review'],['Working tree diff','Review Working Tree Diff','Review working tree changes with RayuCode'],['Commit message draft','Draft Commit Message','Draft a commit message with RayuCode'],['Terminal & browser','Open Terminal / Browser','Open terminal or browser inside VS Code']];
      r.forEach((q,k)=>{const y=158+k*104; const b=rc(16,y,328,94,'#1d1c22',14,'#34323c',1.3)+sec(36,y+26,k+1,'#4eb18d')+t(58,y+31,q[0],15.5,'#f5f3ef',700)+t(30,y+58,q[1],12.5,'#abbae3',600,'start',true)+t(30,y+79,q[2],12.5,'#b5b1a9',500); s+=part(k+1,b,16,y,328,94,14);});
      return {kind:'workspace/vscode-review-commands',svg:s,height:730};
    }
    let s=head('VS Code review commands','Diff review, Source Control, working tree, commit message drafts, and terminal or browser commands.');
    s+=chrome(32,72,1016,400,'Visual Studio Code  ·  Command Palette');
    s+=rc(48,114,190,338,'#1b1a1f',10,'#33303a',1)+t(64,140,'SOURCE CONTROL',11.5,'#a29d94',700,'start',true)+['src/app.ts','session.ts','tests/auth.test.ts'].map((f,k)=>{const y=156+k*34;return rc(58,y,170,28,k===0?'#2e2c35':'#1f1e23',7,k===0?'#8a8376':'#312f38',1)+t(68,y+19,f,12.5,'#e9e7e1',500,'start',true);}).join('')+t(64,286,'Review Changes in RayuCode',12,'#a5afc8',500)+t(64,308,'openChanges  ·  scmOpenChanges',11,'#a29d94',500,'start',true)+rc(58,332,170,22,'#162421',5)+t(68,348,'+  added code',11.5,'#93d0b0',500,'start',true)+rc(58,360,170,22,'#251c22',5)+t(68,376,'-  removed code',11.5,'#e8a3ac',500,'start',true);
    s+=rc(330,110,532,342,'#1b1a1f',14,'#6e5ea1',1.5)+rc(346,124,500,38,'#1f1e23',10,'#34323c',1)+art('search',356,130,26)+t(392,149,'RayuCode',15,'#f5f3ef',600,'start',true);
    let p0=art('git',350,176,32)+t(386,194,'Diff review commands',18,'#f5f3ef',700)+t(386,215,'Palette → RayuCode  ·  five review paths',12.5,'#a5afc8',500);
    s+=part(0,p0,342,168,508,54,11);
    const items=[['Open changes & diff','rayucode.openChanges','Open Changes & Diff Review'],['Review in RayuCode','rayucode.scmOpenChanges','Review Changes in RayuCode'],['Working tree diff','Review Working Tree Diff with RayuCode','working tree'],['Commit message draft','Draft Commit Message with RayuCode','Draft a commit message'],['Terminal & browser','Open Terminal / Browser in VS Code','Open terminal or browser']];
    items.forEach((q,k)=>{const y=228+k*44; const b=rc(348,y,496,38,k===0?'#2e2c35':'#1f1e23',9,k===0?'#6e5ea1':'#34323c',1)+sec(366,y+19,k+1,k===0?'#967fe0':'#4eb18d')+t(386,y+17,q[0],14,'#f5f3ef',600)+t(386,y+32,q[1],12,'#abbae3',500,'start',true)+t(832,y+24,q[2],10.5,'#a29d94',500,'end',true); s+=part(k+1,b,348,y,496,38,9);});
    s+=t(884,134,'palette over diff view',12,'#9a958a',500,'start',true)+rc(884,160,146,270,'#1b1a1f',10,'#33303a',1)+[0,1,2,3,4,5,6,7,8].map((k)=>{const y=184+k*26;return ln(898,y,1014,y,k%3===0?'#4eb18d':k%3===1?'#e598a4':'#898376',2.5);}).join('');
    return {kind:'workspace/vscode-review-commands',svg:s,height:500};
  };

  SC['send-and-steer-prompts']=()=>{
    if(m){
      let s=mhead('Send and steer prompts','Sending, newlines, queueing, recall and quick input.');
      s+=part(0,rc(16,68,328,104,'#1d1c22',14,'#938d80',1.4)+t(30,92,'PROMPT INPUT',11.5,'#a29d94',700,'start',true)+rc(28,102,304,56,'#1a191e',9,'#34313b',1)+t(42,126,'> refactor the auth guard',15,'#f5f3ef',500,'start',true)+ln(248,110,248,142,'#b5a3ef',2.2)+t(42,149,'TUI prompt box  ·  cursor ready',11.5,'#989389',500),16,68,328,104,14);
      s+=part(1,rc(16,186,328,78,'#1d1c22',14,'#34323c',1.3)+key(30,204,'Enter',96,36,14)+t(144,218,'Send the prompt',17,'#f5f3ef',700)+t(144,241,'Enter sends the turn',13,'#a5afc8',500),16,186,328,78,14);
      s+=part(2,rc(16,276,328,78,'#1d1c22',14,'#34323c',1.3)+key(30,294,'Shift+Enter',112,34,12.5)+key(150,294,'Alt+Enter',92,34,13)+t(30,344,'Insert a newline without sending',13,'#a5afc8',500),16,276,328,78,14);
      s+=part(3,rc(16,366,328,108,'#1d1c22',14,'#6e5ea1',1.4)+t(30,390,'Queue or steer',17,'#f5f3ef',700)+pill(30,402,100,32,'Queue','#212026','#a5afc8',13.5)+pill(138,402,100,32,'Steer','#2f2d36','#f2efea',13.5,'#7664ae')+key(250,402,'Ctrl+Tab',84,30,11.5)+t(30,458,'Queue waits for the turn; Steer joins now.',12.5,'#a5afc8',500),16,366,328,108,14);
      s+=part(4,rc(16,486,328,84,'#1d1c22',14,'#61523b',1.3)+rc(30,504,142,32,'#222127',8)+t(42,524,'queued message',12.5,'#e9e7e1',500,'start',true)+key(182,504,'Ctrl+Up',104,32,12.5)+t(30,558,'Pull the last queued message back to edit.',13,'#a5afc8',500),16,486,328,84,14);
      s+=part(5,rc(16,582,328,122,'#1d1c22',14,'#37564f',1.3)+t(30,606,'Quick input',17,'#f5f3ef',700)+key(30,616,'@',44,30,16)+key(126,616,'!',44,30,16)+key(222,616,'/',44,30,16)+t(30,666,'workspace files',11.5,'#e9e7e1',500)+t(126,666,'shell command',11.5,'#e9e7e1',500)+t(222,666,'commands',11.5,'#e9e7e1',500)+t(30,692,'No agent turn needed for ! or /',12,'#b5b1a9',500),16,582,328,122,14);
      return {kind:'workspace/send-steer-composer',svg:s,height:720};
    }
    let s=head('Send and steer prompts','Keyboard controls for sending, newlines, queue versus steer, recall and quick input.');
    s+=rc(64,296,952,166,'#1c1b20',16,'#35333d',1.5)+t(84,318,'TUI COMPOSER',11.5,'#a29d94',700,'start',true);
    let p0=rc(84,326,640,54,'#1a191e',10,'#938d80',1.5)+t(100,360,'> refactor the auth guard',17.5,'#f5f3ef',500,'start',true)+ln(338,336,338,370,'#b5a3ef',2.2)+pill(640,340,70,26,'input','#212026','#a5afc8',11.5);
    s+=part(0,p0,84,326,640,54,10);
    let p5=rc(84,394,640,52,'#1c1b20',10,'#34323c',1)+t(100,426,'QUICK INPUT',11,'#a29d94',700,'start',true)+pill(212,404,118,32,'@  files','#212026','#e9e7e1',13,'#383540')+pill(340,404,128,32,'!  shell','#212026','#e9e7e1',13,'#383540')+pill(478,404,142,32,'/  commands','#212026','#e9e7e1',13,'#383540');
    s+=part(5,p5,84,394,640,52,10);
    s+=rc(752,326,238,54,'#1c1b20',10,'#33303a',1)+pill(766,338,94,30,'Queue','#212026','#a5afc8',13.5)+pill(868,338,104,30,'Steer','#2f2d36','#f2efea',13.5,'#7664ae')+t(766,405,'composer mode selector',12,'#a29d94',500)+t(766,427,'Alt/Option+Enter uses',12,'#a29d94',500)+t(766,445,'the opposite mode once',12,'#a29d94',500);
    let b1=rc(50,84,466,92,'#1e1d22',13,'#34323c',1.3)+art('play',66,100,38)+t(114,112,'Send the prompt',18,'#f5f3ef',700)+t(114,135,'Enter sends the turn',13.5,'#a5afc8',500)+key(360,104,'Enter',116,40,15);
    s+=part(1,b1,50,84,466,92,13);
    let b2=rc(540,84,490,92,'#1e1d22',13,'#34323c',1.3)+key(556,102,'Shift+Enter',142,38,13.5)+key(708,102,'Alt+Enter',126,38,14)+t(850,112,'Insert a newline',17,'#f5f3ef',700)+t(850,135,'without sending',13,'#a5afc8',500)+t(556,159,'Shift+Enter or Alt+Enter',12,'#a29d94',500,'start',true);
    s+=part(2,b2,540,84,490,92,13);
    let b4=rc(50,194,464,90,'#1e1d22',13,'#61523b',1.3)+t(68,220,'Recall queued text',17.5,'#f5f3ef',700)+rc(68,232,168,32,'#222127',8)+t(80,252,'queued message',13,'#e9e7e1',500,'start',true)+key(250,232,'Ctrl+Up',104,32,13)+t(366,244,'pull back',13,'#a5afc8',500)+t(366,262,'to edit',13,'#a5afc8',500);
    s+=part(4,b4,50,194,464,90,13);
    let b3=rc(534,194,496,90,'#1e1d22',13,'#6e5ea1',1.3)+t(552,220,'Queue or steer',17.5,'#f5f3ef',700)+pill(552,234,104,32,'Queue','#212026','#a5afc8',13.5)+pill(664,234,104,32,'Steer','#2f2d36','#f2efea',13.5,'#7664ae')+key(782,234,'Ctrl+Tab',108,32,12.5)+t(902,246,'toggle',13,'#a5afc8',500)+t(902,264,'while busy',13,'#a5afc8',500)+t(552,279,'Queue waits until the turn ends; Steer joins the running turn.',12,'#b5b1a9',500);
    s+=part(3,b3,534,194,496,90,13);
    return {kind:'workspace/send-steer-composer',svg:s,height:490};
  };

  SC['sessions-viewport-keys']=()=>{
    if(m){
      let s=mhead('Chat viewport keys','Scroll, lock, select and copy without losing your place.');
      s+=part(0,rc(16,68,328,66,'#1f1e23',14,'#35323c',1.3)+art('chat',26,82,40)+t(78,98,'Chat viewport',17,'#f5f3ef',700)+t(78,119,'navigation keys for the TUI',13,'#a5afc8',500),16,68,328,66,14);
      const cards=[
        [1,'Scroll by page',[['PageUp',76],['PageDown',92]],'Move the chat viewport one page at a time.'],
        [2,'Cycle prompt history',[['Up',64],['Down',74]],'Works when the cursor sits at the input edge.'],
        [3,'Lock scroll position',[['Alt+S',78]],'Holds your place while the model streams.'],
        [4,'Toggle copy mode',[['Alt+Y',78]],'Turns on selection / copy mode in chat.'],
        [5,'Quick-copy viewport',[['Ctrl+A',78],['Alt+A',76]],'Copies visible viewport plus nearby context.']
      ];
      cards.forEach((q,k)=>{const y=146+k*116; let b=rc(16,y,328,106,'#1d1c22',14,'#34323c',1.3)+sec(36,y+26,q[0],'#5fa6c5')+t(58,y+32,q[1],16.5,'#f5f3ef',700); let kx=30; q[2].forEach((p)=>{b+=key(kx,y+44,p[0],p[1],32,13);kx+=p[1]+6;}); b+=t(30,y+94,q[3],12.5,'#a5afc8',500); s+=part(q[0],b,16,y,328,106,14);});
      return {kind:'workspace/chat-viewport-keys',svg:s,height:750};
    }
    let s=head('Chat viewport keys','Navigate, lock, select and copy chat without losing your place.');
    s+=rc(50,78,660,386,'#1b1a1f',14,'#33303a',1.3);
    s+=part(0,art('chat',62,86,36)+t(108,104,'Chat viewport',18,'#f5f3ef',700)+t(108,124,'navigation keys  ·  PageUp / PageDown',12.5,'#a5afc8',500)+pill(500,92,190,26,'Alt+S lock  ·  Alt+Y select','#232228','#e1ded7',11.5,'#3b3843'),62,86,636,44,10);
    s+=rc(76,150,344,42,'#232128',10)+t(90,176,'show me the auth flow',14,'#efede7',500)+rc(260,204,404,86,'#201e24',12,'#34323c',1)+t(278,230,'The session file stores the transcript,',14,'#e9e7e1',500)+t(278,252,'working directory, provider and model.',14,'#e9e7e1',500)+t(278,274,'Press /context to inspect the prompt.',13,'#a5afc8',500)+rc(76,306,284,40,'#232128',10)+t(90,331,'add a regression test',14,'#efede7',500)+rc(230,362,434,72,'#201e24',12,'#34323c',1)+t(248,388,'I will add one beside the auth tests and',14,'#e9e7e1',500)+t(248,410,'keep the edit small.',14,'#e9e7e1',500)+rc(674,154,10,284,'#242329',5)+rc(674,210,10,92,'#828bbf',5)+t(696,188,'Alt+S',12,'#a5afc8',600,'start',true)+t(696,204,'lock',11.5,'#989389',500,'start',true)+t(696,328,'Alt+Y',12,'#a5afc8',600,'start',true)+t(696,344,'select',11.5,'#989389',500,'start',true);
    let b1=key(750,86,'PageUp',72,30,12.5)+key(828,86,'PageDown',86,30,12.5)+t(750,136,'Scroll by page',15.5,'#f5f3ef',600)+t(750,152,'move the chat viewport',11.5,'#b5b1a9',500);
    s+=part(1,b1,738,72,302,86,11);
    let b2=key(750,176,'Up',62,30,13)+key(818,176,'Down',72,30,13)+t(750,226,'Cycle prompt history',15.5,'#f5f3ef',600)+t(750,242,'when cursor is at an input edge',11.5,'#b5b1a9',500);
    s+=part(2,b2,738,162,302,86,11);
    let b3=key(750,266,'Alt+S',78,30,13)+t(842,286,'Lock scroll',15.5,'#f5f3ef',600)+t(750,314,'hold position while the model streams',11.5,'#b5b1a9',500);
    s+=part(3,b3,738,252,302,70,11);
    let b4=key(750,334,'Alt+Y',78,30,13)+t(842,354,'Copy mode',15.5,'#f5f3ef',600)+t(750,378,'toggle selection / copy mode in chat',11.5,'#b5b1a9',500);
    s+=part(4,b4,738,326,302,60,11);
    let b5=key(750,396,'Ctrl+A',78,30,13)+key(836,396,'Alt+A',78,30,13)+t(750,447,'Quick-copy viewport',15.5,'#f5f3ef',600)+t(750,462,'copy viewport + nearby context',11.5,'#b5b1a9',500);
    s+=part(5,b5,738,390,302,76,11);
    return {kind:'workspace/chat-viewport-keys',svg:s,height:500};
  };

  SC['sessions-draft-editing']=()=>{
    if(m){
      let s=mhead('Prompt editing keys','Stash, search, cut or clear the draft line.');
      s+=part(0,rc(16,68,328,112,'#1d1c22',14,'#938d80',1.4)+t(30,92,'PROMPT DRAFT',11.5,'#a29d94',700,'start',true)+t(30,124,'> fix the auth bug',16,'#f5f3ef',500,'start',true)+t(30,150,'  in src/session.ts',16,'#e1ded7',500,'start',true)+ln(172,110,172,130,'#b5a3ef',2)+t(30,168,'editing shortcuts act on the buffer',11.5,'#989389',500),16,68,328,112,14);
      const r=[['Stash the draft','Ctrl+S','stash / pop the draft','layers','#967fe0'],['Search prompt history','Ctrl+R','search across sessions','search','#5fa6c5'],['Cut the whole line','Ctrl+X','cut line to clipboard','edit','#c18e38'],['Clear the input line','Ctrl+U','clear the input line','document','#4eb18d']];
      r.forEach((q,k)=>{const y=194+k*116; let b=rc(16,y,328,106,'#1d1c22',14,'#34323c',1.3)+art(q[3],28,y+26,42)+t(84,y+34,q[0],16.5,'#f5f3ef',700)+key(84,y+48,q[1],96,34,13.5)+t(190,y+70,q[2],12.5,'#a5afc8',500)+pill(84,y+84,142,18,k===0?'stash / pop':k===1?'across sessions':k===2?'clipboard':'erase',k===0?'#232128':'#212026',k===0?'#ece9e3':'#a5afc8',11,k===0?'#6e5ea1':'#34323c'); s+=part(k+1,b,16,y,328,106,14);});
      return {kind:'workspace/draft-editing',svg:s,height:700};
    }
    let s=head('Prompt editing keys','Stash or pop a draft, search history, cut the line or clear it — all without leaving the prompt.');
    s+=rc(50,116,980,120,'#1d1c22',16,'#938d80',1.4)+t(78,142,'PROMPT DRAFT  ·  buffer',12,'#a29d94',700,'start',true)+pill(884,128,128,26,'editing keys','#232228','#e1ded7',12,'#3b3843');
    let p0=t(78,198,'> fix the auth bug in src/session.ts',22,'#f5f3ef',500,'start',true)+ln(336,170,336,206,'#b5a3ef',2.4);
    s+=part(0,p0,70,158,940,62,10);
    let b1=rc(50,256,300,92,'#1e1d22',13,'#6e5ea1',1.3)+key(64,276,'Ctrl+S',106,38,14)+t(182,292,'Stash the draft',17,'#f5f3ef',700)+t(182,314,'Ctrl+S stash / pop',12.5,'#a5afc8',500)+pill(64,320,110,20,'stash / pop','#232128','#ece9e3',11,'#6e5ea1')+t(186,336,'pop the draft back',12,'#a29d94',500);
    s+=part(1,b1,50,256,300,92,13);
    let b2=rc(368,256,300,92,'#1e1d22',13,'#34323c',1.3)+key(382,274,'Ctrl+R',106,36,14)+art('search',570,270,28)+t(382,325,'Search prompt history',15,'#f5f3ef',700)+t(382,343,'across sessions',11.5,'#a5afc8',500);
    s+=part(2,b2,368,256,300,92,13);
    let b3=rc(686,256,344,92,'#1e1d22',13,'#61523b',1.3)+key(700,276,'Ctrl+X',106,38,14)+t(818,292,'Cut the whole line',17,'#f5f3ef',700)+t(818,314,'to clipboard',12.5,'#a5afc8',500)+t(700,338,'Ctrl+X  ·  entire input line',12,'#e5c896',500,'start',true);
    s+=part(3,b3,686,256,344,92,13);
    let b4=rc(50,364,980,94,'#1e1d22',13,'#37564f',1.3)+key(66,386,'Ctrl+U',106,38,14)+t(186,402,'Clear the input line',18,'#f5f3ef',700)+t(186,424,'erase the draft and start clean',13,'#a5afc8',500)+rc(566,392,430,34,'#1b1a1f',8,'#34323c',1)+t(580,414,'> fix the auth bug in src/session.ts',14,'#969186',500,'start',true)+ln(580,408,980,408,'#e598a4',2)+tc(1006,384,'cleared',11,'#b5b1a9',500,true);
    s+=part(4,b4,50,364,980,94,13);
    return {kind:'workspace/draft-editing',svg:s,height:500};
  };

  SC['sessions-esc-rewind-quit']=()=>{
    if(m){
      let s=mhead('Esc, rewind, and quit','Interrupt, rewind, leave safely, and come back.');
      s+=part(0,rc(16,68,328,116,'#1e1d22',14,'#654951',1.3)+rc(30,84,190,44,'#1b1a1f',8,'#34323c',1)+t(42,104,'streaming reply',13,'#e9e7e1',500,'start',true)+t(42,120,'still arriving...',12,'#a5afc8',500)+key(238,92,'Esc',76,34,14)+t(30,154,'Turn streaming  ·  Esc interrupts the active turn',13.5,'#a5afc8',500),16,68,328,116,14);
      s+=part(1,rc(16,198,328,116,'#1e1d22',14,'#6e5ea1',1.3)+rc(30,216,190,40,'#1b1a1f',8,'#938d80',1.2)+t(42,232,'>',14,'#967fe0',600,'start',true)+ln(56,224,56,244,'#f5f3ef',2)+t(42,250,'empty prompt',12,'#a5afc8',500)+key(238,220,'Esc',76,34,14)+t(30,286,'Empty prompt  ·  Esc opens /rewind',13.5,'#a5afc8',500)+pill(238,266,88,20,'/rewind','#232128','#ece9e3',11,'#6e5ea1'),16,198,328,116,14);
      s+=part(2,rc(16,328,328,116,'#1e1d22',14,'#34323c',1.3)+t(30,352,'Quit the TUI',17,'#f5f3ef',700)+key(30,364,'Ctrl+C',102,34,13.5)+key(142,364,'Ctrl+D',102,34,13.5)+t(30,424,'Press Ctrl+C twice when text is in the box.',12.5,'#a5afc8',500),16,328,328,116,14);
      s+=part(3,rc(16,458,328,116,'#1e1d22',14,'#395d55',1.3)+art('server',28,478,44)+t(86,488,'Daemon keeps working',17,'#f5f3ef',700)+t(86,511,'Background tasks + Orchestrator survive',13,'#a5afc8',500)+rc(30,528,296,20,'#212026',6)+rc(30,528,204,20,'#4eb18d',6)+t(30,562,'active work continues after the client exits',12.5,'#b5b1a9',500),16,458,328,116,14);
      s+=part(4,rc(16,588,328,120,'#1e1d22',14,'#6e5ea1',1.3)+art('layers',28,608,44)+t(86,620,'Reopen later',17,'#f5f3ef',700)+key(86,634,'rayu --resume',180,34,13.5)+t(30,686,'Reattach and pick up the running session.',13,'#a5afc8',500),16,588,328,120,14);
      [184,314,444,574].forEach((y)=>s+=arrow(180,y,180,y+10,'#8c8578',2));
      return {kind:'workspace/esc-rewind-quit',svg:s,height:740};
    }
    let s=head('Esc, rewind, and quit','Esc interrupts a streaming turn or opens rewind on an empty prompt; quitting leaves daemon tasks running.');
    let b0=rc(40,94,220,186,'#1e1d22',13,'#654951',1.3)+art('chat',54,106,36)+t(54,162,'Turn streaming',17.5,'#f5f3ef',700)+rc(54,174,192,38,'#1b1a1f',8,'#34323c',1)+t(66,198,'reply arriving...',13,'#e9e7e1',500,'start',true)+key(54,226,'Esc',80,34,14)+t(144,248,'interrupt',13,'#ecb3bc',600)+t(54,274,'Esc stops the active turn',12,'#a5afc8',500);
    s+=part(0,b0,40,94,220,186,13);
    let b1=rc(282,94,220,186,'#1e1d22',13,'#6e5ea1',1.3)+art('clock',296,106,36)+t(296,162,'Empty prompt',17.5,'#f5f3ef',700)+rc(296,174,192,38,'#1b1a1f',8,'#938d80',1.2)+t(308,198,'>',14,'#967fe0',600,'start',true)+ln(320,186,320,204,'#f5f3ef',2)+key(296,226,'Esc',80,34,14)+t(386,246,'opens /rewind',13,'#eae7e1',600)+t(296,274,'message selector',12,'#a5afc8',500);
    s+=part(1,b1,282,94,220,186,13);
    s+=arrow(263,186,278,186,'#928b7f',2.2);
    let b2=rc(524,94,200,186,'#1e1d22',13,'#34323c',1.3)+art('terminal',538,106,36)+t(538,162,'Quit the TUI',17.5,'#f5f3ef',700)+key(538,176,'Ctrl+C',88,34,13.5)+key(632,176,'Ctrl+D',76,34,13.5)+t(538,232,'Ctrl+C twice',12.5,'#e5c896',600)+t(538,252,'when text is in the box',12,'#a5afc8',500)+t(538,272,'background work continues',12,'#b5b1a9',500);
    s+=part(2,b2,524,94,200,186,13);
    let b3=rc(746,94,294,186,'#1e1c22',13,'#395d55',1.3)+art('server',762,108,42)+t(762,168,'Daemon keeps working',18,'#f5f3ef',700)+t(762,192,'Background tasks and',13.5,'#a5afc8',500)+t(762,212,'Orchestrator sessions survive',13.5,'#a5afc8',500)+t(762,238,'inside the daemon.',13.5,'#a5afc8',500)+rc(762,252,236,12,'#212026',5)+rc(762,252,172,12,'#4eb18d',5)+cir(998,258,4,'#4eb18d');
    s+=part(3,b3,746,94,294,186,13);
    let b4=rc(524,326,516,116,'#1e1d22',13,'#6e5ea1',1.3)+art('layers',542,344,42)+t(596,364,'Reopen later',18,'#f5f3ef',700)+t(596,386,'Reattach to the same session with:',13,'#a5afc8',500)+key(596,398,'rayu --resume',176,34,14)+t(786,420,'pick up running tasks',13,'#e9e7e1',500);
    s+=part(4,b4,524,326,516,116,13)+arrow(920,282,920,318,'#928b7f',2.2)+pth('M524 384H164V286','#928b7f',2,'none','6 7')+pth('M164 286l-7 13h14z','#928b7f',1,'#928b7f')+t(182,374,'reattach session',12,'#a7a298',500,'start',true);
    return {kind:'workspace/esc-rewind-quit',svg:s,height:500};
  };

  SC['operations-slash-model-tuning']=()=>{
    if(m){
      let s=mhead('Model tiers and checks','Tune the active model without leaving the prompt.');
      s+=part(0,rc(16,68,328,84,'#1f1e23',14,'#6e5ea1',1.4)+art('model',28,86,44)+t(82,98,'Model controls',17,'#f5f3ef',700)+t(82,120,'mid-session tuning',13,'#a5afc8',500)+pill(234,88,92,24,'/model','#232128','#ece9e3',12,'#6e5ea1'),16,68,328,84,14);
      s+=part(1,rc(16,164,328,96,'#1d1c22',14,'#34323c',1.3)+art('cloud',28,180,40)+t(82,194,'Refresh catalog',16.5,'#f5f3ef',700)+t(82,216,'/refresh-model-list',13,'#abbae3',600,'start',true)+t(82,244,'Bypass the model catalog cache.',13,'#a5afc8',500),16,164,328,96,14);
      s+=part(2,rc(16,272,328,122,'#1d1c22',14,'#34323c',1.3)+art('brain',28,290,40)+t(82,302,'Reasoning effort',16.5,'#f5f3ef',700)+pill(82,312,142,24,'/effort low..max','#212026','#e1ded7',11.5,'#383540')+['low','medium','high','max'].map((l,k)=>{const x=30+k*78;return t(x,374,l,11.5,'#b5b1a9',500,'start',true)+rc(x,380,62,7,'#312f38',3.5)+rc(x,380,22+k*12,7,k===3?'#967fe0':'#948d81',3.5);}).join(''),16,272,328,122,14);
      s+=part(3,rc(16,406,328,92,'#1d1c22',14,'#34323c',1.3)+art('rocket',28,424,40)+t(82,436,'Fast service tier',16.5,'#f5f3ef',700)+pill(82,446,112,24,'/fast toggle','#212026','#e1ded7',11.5,'#383540')+t(82,488,'Toggle fast tier when available.',13,'#a5afc8',500),16,406,328,92,14);
      s+=part(4,rc(16,510,328,100,'#1d1c22',14,'#34323c',1.3)+art('checks',28,530,40)+t(82,542,'Verify active model',16.5,'#f5f3ef',700)+pill(82,552,112,24,'/model-status','#212026','#e1ded7',11.5,'#383540')+t(82,592,'Live verification evidence.',13,'#a5afc8',500),16,510,328,100,14);
      s+=part(5,rc(16,622,328,116,'#1d1c22',14,'#37564f',1.3)+art('credit',28,642,40)+t(82,654,'Credits & pacing',16.5,'#f5f3ef',700)+pill(82,664,90,24,'/usage','#162422','#a1dbc4',12,'#385950')+t(82,704,'Plan allowance, credits and window use.',12.5,'#a5afc8',500)+rc(30,716,300,8,'#222127',4)+rc(30,716,190,8,'#5fa6c5',4),16,622,328,116,14);
      return {kind:'workspace/slash-model-tuning',svg:s,height:760};
    }
    let s=head('Model tiers and checks','Mid-session controls: refresh the catalog, set reasoning effort, toggle fast tier, verify the active model, check usage.');
    let b0=rc(40,84,234,386,'#1e1d22',14,'#6e5ea1',1.4)+art('model',56,102,50)+t(56,182,'Model controls',19,'#f5f3ef',700)+t(56,206,'Mid-session tuning',13.5,'#a5afc8',500)+pill(56,222,122,28,'/model picker','#232128','#ece9e3',12,'#6e5ea1')+ln(62,284,190,284,'#36333d',2)+cir(86,284,7,'#967fe0')+cir(134,284,7,'#5fa6c5')+cir(182,284,7,'#c18e38')+t(56,324,'one console for',13,'#a5afc8',500)+t(56,344,'catalog + reasoning +',13,'#a5afc8',500)+t(56,364,'verification + usage',13,'#a5afc8',500)+rc(56,396,200,50,'#1b1a1f',9,'#34323c',1)+t(70,417,'active model status',13,'#e9e7e1',600)+t(70,435,'pick, tune, then verify',12,'#a29d94',500);
    s+=part(0,b0,40,84,234,386,14);
    let b1=rc(294,84,230,166,'#1e1d22',13,'#34323c',1.3)+art('cloud',310,98,40)+t(310,162,'Refresh catalog',18,'#f5f3ef',700)+pill(310,174,166,28,'/refresh-model-list','#212026','#e1ded7',12,'#383540')+t(310,224,'Bypass the catalog cache and',12.5,'#a5afc8',500)+t(310,242,'fetch fresh models.',12.5,'#a5afc8',500);
    s+=part(1,b1,294,84,230,166,13);
    let b2=rc(544,84,218,386,'#1e1d22',13,'#34323c',1.3)+art('brain',560,100,40)+t(560,168,'Reasoning effort',18,'#f5f3ef',700)+pill(560,182,170,28,'/effort low..max','#212026','#e1ded7',12,'#383540')+['low','medium','high','max'].map((l,k)=>{const y=238+k*48;return t(560,y,l,13.5,'#e9e7e1',500)+rc(640,y-11,98,10,'#312f38',4)+rc(640,y-11,28+k*20,10,k===3?'#967fe0':'#948d81',4)+cir(640+28+k*20,y-6,4,k===3?'#e1ded8':'#a2b7e0');}).join('')+t(560,444,'show or change effort',13,'#a5afc8',500);
    s+=part(2,b2,544,84,218,386,13);
    let b3=rc(782,84,258,142,'#1e1d22',13,'#34323c',1.3)+art('rocket',798,98,40)+t(850,118,'Fast service tier',17.5,'#f5f3ef',700)+pill(798,160,122,28,'/fast toggle','#212026','#e1ded7',12,'#383540')+rc(944,164,70,26,'#312f38',13)+cir(958,177,9,'#967fe0')+t(850,200,'fast tier when available',12,'#a5afc8',500);
    s+=part(3,b3,782,84,258,142,13);
    let b4=rc(782,240,258,142,'#1e1d22',13,'#34323c',1.3)+art('checks',798,254,40)+t(850,274,'Verify active model',17.5,'#f5f3ef',700)+pill(798,316,136,28,'/model-status','#212026','#e1ded7',12,'#383540')+t(850,356,'live verification evidence',12.5,'#a5afc8',500)+t(850,374,'for the active model',12,'#a29d94',500);
    s+=part(4,b4,782,240,258,142,13);
    let b5=rc(782,396,258,86,'#1e1d22',13,'#37564f',1.3)+art('credit',796,408,34)+t(840,424,'Credits & pacing',16.5,'#f5f3ef',700)+pill(840,434,86,26,'/usage','#162422','#a1dbc4',12,'#385950')+t(934,452,'plan + pacing',12.5,'#a5afc8',500)+rc(840,462,180,5,'#222127',2.5)+rc(840,462,122,5,'#5fa6c5',2.5);
    s+=part(5,b5,782,396,258,86,13);
    return {kind:'workspace/slash-model-tuning',svg:s,height:500};
  };

  SC['operations-slash-autonomous-loops']=()=>{
    if(m){
      let s=mhead('Autonomous task loops','From an open todo card to a supervised overnight run.');
      s+=part(0,rc(16,68,328,64,'#1f1e23',14,'#6e5ea1',1.4)+art('rocket',26,82,40)+t(78,98,'Autonomous runs',17,'#f5f3ef',700)+t(78,119,'beyond one turn',13,'#b9a8f0',500),16,68,328,64,14);
      let b1=rc(16,144,328,100,'#1d1c22',14,'#34323c',1.3)+art('checks',28,162,40)+t(82,174,'Todo list card',16.5,'#f5f3ef',700)+pill(82,184,104,24,'/todos  /todo','#212026','#e1ded7',11.5,'#383540')+rc(30,220,140,12,'#312f38',6)+rc(30,220,96,12,'#967fe0',6)+t(180,231,'show open todos',12.5,'#a5afc8',500);
      s+=part(1,b1,16,144,328,100,14);
      let b2=rc(16,256,328,100,'#1d1c22',14,'#34323c',1.3)+art('play',28,274,40)+t(82,286,'Resume open todos',16.5,'#f5f3ef',700)+pill(82,296,142,24,'/poke [on|off|status]','#212026','#e1ded7',11,'#383540')+t(30,338,'Auto-continuation toggle or resume now.',12.5,'#a5afc8',500);
      s+=part(2,b2,16,256,328,100,14);
      let b3=rc(16,368,328,100,'#1d1c22',14,'#34323c',1.3)+art('brain',28,386,40)+t(82,398,'Improve loop',16.5,'#f5f3ef',700)+pill(82,408,94,24,'/improve','#212026','#e1ded7',12,'#383540')+t(30,450,'Launch an autonomous improvement pass.',12.5,'#a5afc8',500);
      s+=part(3,b3,16,368,328,100,14);
      let b4=rc(16,480,328,100,'#1d1c22',14,'#34323c',1.3)+art('bug',28,498,40)+t(82,510,'Test loop',16.5,'#f5f3ef',700)+pill(82,520,72,24,'/test','#212026','#e1ded7',12,'#383540')+t(30,562,'Launch an autonomous verification loop.',12.5,'#a5afc8',500);
      s+=part(4,b4,16,480,328,100,14);
      let b5=rc(16,592,328,120,'#1d1c22',14,'#6e5ea1',1.3)+art('clock',28,608,40)+t(82,622,'Overnight run',16.5,'#f5f3ef',700)+pill(82,632,104,24,'/overnight','#232128','#ece9e3',12,'#6e5ea1')+t(30,684,'Supervises a multi-step coordinator run.',13,'#a5afc8',500);
      s+=part(5,b5,16,592,328,120,14);
      [244,356,468,580].forEach((y)=>s+=arrow(180,y,180,y+12,'#8c8578',2));
      return {kind:'workspace/slash-autonomous-loops',svg:s,height:740};
    }
    let s=head('Autonomous task loops','Beyond one turn: todo cards, poke, improve and test loops, and a supervised overnight coordinator run.');
    let b0=rc(40,80,1000,56,'#1f1e23',13,'#6e5ea1',1.4)+art('rocket',54,90,36)+t(98,105,'Autonomous runs',19,'#f5f3ef',700)+pill(272,96,140,26,'beyond one turn','#232128','#ece9e3',12,'#6e5ea1')+t(432,114,'pick up open todos, keep going, verify, or supervise a longer run',13.5,'#a5afc8',500);
    s+=part(0,b0,40,80,1000,56,13);
    let b1=rc(60,154,220,210,'#1e1d22',13,'#34323c',1.3)+art('checks',76,168,38)+t(122,188,'Todo list card',17,'#f5f3ef',700)+pill(76,204,134,26,'/todos · /todo','#212026','#e1ded7',11.5,'#383540')+['inspect failing test','apply the fix','verify result'].map((x,k)=>{const y=254+k*32;return cir(84,y-4,6,k===0?'#967fe0':'#312f38')+t(100,y,x,13,'#e9e7e1',500);}).join('')+rc(76,350,184,5,'#312f38',2.5)+rc(76,350,110,5,'#967fe0',2.5);
    s+=part(1,b1,60,154,220,210,13);
    let b2=rc(296,154,220,210,'#1e1d22',13,'#34323c',1.3)+art('play',312,168,38)+t(356,188,'Resume open todos',16.5,'#f5f3ef',700)+pill(312,204,142,26,'/poke [on|off|status]','#212026','#e1ded7',11,'#383540')+rc(312,252,188,32,'#1b1a1f',8,'#34323c',1)+t(326,273,'auto-poke',12.5,'#e9e7e1',500)+rc(438,259,48,18,'#393641',9)+cir(476,268,6,'#4eb18d')+t(312,316,'Resume work on open todos',13,'#a5afc8',500)+t(312,338,'or toggle continuation.',13,'#a5afc8',500);
    s+=part(2,b2,296,154,220,210,13);
    let b3=rc(532,154,220,210,'#1e1d22',13,'#34323c',1.3)+pth('M558 224c0-23 18-38 37-38c22 0 36 13 36 31','#7e87b3',2)+cir(560,228,3,'#967fe0')+art('brain',562,172,38)+t(612,188,'Improve loop',17,'#f5f3ef',700)+pill(548,204,94,26,'/improve','#212026','#e1ded7',12,'#383540')+t(548,284,'Run an autonomous',13,'#a5afc8',500)+t(548,304,'improvement loop.',13,'#a5afc8',500)+t(548,336,'keeps iterating on the task',12,'#a29d94',500);
    s+=part(3,b3,532,154,220,210,13);
    let b4=rc(768,154,272,210,'#1e1d22',13,'#34323c',1.3)+art('bug',784,168,38)+t(830,188,'Test loop',17,'#f5f3ef',700)+pill(784,204,80,26,'/test','#212026','#e1ded7',12,'#383540')+rc(784,252,240,74,'#1b1a1f',9,'#34323c',1)+t(798,276,'run verification loop',13.5,'#e9e7e1',500)+rc(798,288,200,7,'#312f38',3.5)+rc(798,288,142,7,'#5fa6c5',3.5)+t(798,314,'until checks settle',12,'#a29d94',500)+t(784,340,'Autonomous verification pass.',12.5,'#a5afc8',500);
    s+=part(4,b4,768,154,272,210,13);
    let b5=rc(296,380,744,84,'#1e1d22',13,'#6e5ea1',1.3)+art('clock',312,398,42)+t(368,416,'Overnight run',18,'#f5f3ef',700)+pill(368,430,108,26,'/overnight','#232128','#ece9e3',12.5,'#6e5ea1')+t(490,447,'Supervises a multi-step coordinator run',13.5,'#a5afc8',500)+ln(708,424,1012,424,'#3e3b47',1.8)+[0,1,2,3].map((k)=>cir(740+k*86,424,6,k===3?'#c18e38':'#948d81')).join('')+t(806,406,'night watch',11.5,'#a7a298',500,'start',true);
    s+=part(5,b5,296,380,744,84,13);
    s+=arrow(281,258,291,258,'#928b7f',2.2)+arrow(517,258,527,258,'#928b7f',2.2)+arrow(753,258,763,258,'#928b7f',2.2)+arrow(404,365,404,375,'#928b7f',2.2,'4 5');
    return {kind:'workspace/slash-autonomous-loops',svg:s,height:490};
  };

  SC['operations-slash-session-tools']=()=>{
    if(m){
      let s=mhead('Session housekeeping','Find, rename, inspect and track sessions.');
      s+=part(0,rc(16,68,328,66,'#1f1e23',14,'#6e5ea1',1.4)+art('chat',26,82,40)+t(78,98,'Session commands',17,'#f5f3ef',700)+t(78,119,'type / in the prompt',13,'#a5afc8',500)+pill(252,86,68,26,'/','#232128','#f1efea',15,'#6e5ea1'),16,68,328,66,14);
      let b1=rc(16,146,328,106,'#1d1c22',14,'#34323c',1.3)+art('search',28,164,40)+t(82,176,'Live or finished runs',16.5,'#f5f3ef',700)+pill(82,186,88,24,'/active','#212026','#e1ded7',12,'#383540')+pill(178,186,68,24,'/back','#212026','#e1ded7',12,'#383540')+t(30,230,'Find running sessions or jump back.',12.5,'#a5afc8',500);
      s+=part(1,b1,16,146,328,106,14);
      let b2=rc(16,264,328,106,'#1d1c22',14,'#34323c',1.3)+art('link',28,282,40)+t(82,294,'Bookmark a session',16.5,'#f5f3ef',700)+pill(82,304,128,24,'/save [label]','#212026','#e1ded7',12,'#383540')+t(30,348,'Sort the saved session to the top.',12.5,'#a5afc8',500);
      s+=part(2,b2,16,264,328,106,14);
      let b3=rc(16,382,328,106,'#1d1c22',14,'#34323c',1.3)+art('edit',28,400,40)+t(82,412,'Rename a session',16.5,'#f5f3ef',700)+pill(82,422,148,24,'/rename <name>','#212026','#e1ded7',12,'#383540')+t(30,466,'Give the session a memorable name.',12.5,'#a5afc8',500);
      s+=part(3,b3,16,382,328,106,14);
      let b4=rc(16,500,328,106,'#1d1c22',14,'#34323c',1.3)+art('document',28,518,40)+t(82,530,'Session transcript',16.5,'#f5f3ef',700)+pill(82,540,124,24,'/transcript','#212026','#e1ded7',12,'#383540')+t(30,584,'Open or print the JSON transcript.',12.5,'#a5afc8',500);
      s+=part(4,b4,16,500,328,106,14);
      let b5=rc(16,618,328,106,'#1d1c22',14,'#6e5ea1',1.3)+art('chart',28,636,40)+t(82,648,'Track initiatives',16.5,'#f5f3ef',700)+pill(82,658,112,24,'/initiatives','#232128','#ece9e3',12,'#6e5ea1')+t(30,702,'Multi-session goals stay tracked.',12.5,'#a5afc8',500);
      s+=part(5,b5,16,618,328,106,14);
      return {kind:'workspace/slash-session-tools',svg:s,height:750};
    }
    let s=head('Session housekeeping','Long-session tools: find live or finished runs, bookmark, rename, inspect the transcript and track initiatives.');
    let b0=rc(40,82,232,372,'#1e1d22',13,'#6e5ea1',1.4)+art('chat',54,96,40)+t(102,118,'Session commands',18,'#f5f3ef',700)+t(54,146,'Type / in the prompt',13,'#a5afc8',500)+pill(54,158,64,28,'/','#232128','#f1efea',15,'#6e5ea1')+t(54,220,'RECENT SESSIONS',11.5,'#a29d94',700,'start',true);
    ['auth refactor','docs update','test sweep','release check'].forEach((n,k)=>{const y=238+k*44;b0+=rc(54,y,204,36,k===0?'#2e2c35':'#1f1e23',8,k===0?'#6e5ea1':'#312f38',1)+cir(68,y+18,4,k===0?'#967fe0':'#403d49')+t(80,y+23,n,13,k===0?'#f7f6f3':'#b3bcda',500);});
    s+=part(0,b0,40,82,232,372,13);
    let b1=rc(288,82,354,148,'#1e1d22',13,'#34323c',1.3)+art('search',302,94,34)+t(344,114,'Live or finished runs',17,'#f5f3ef',700)+pill(302,130,84,26,'/active','#212026','#e1ded7',12,'#383540')+pill(394,130,70,26,'/back','#212026','#e1ded7',12,'#383540')+rc(302,168,326,22,'#1b1a1f',6)+rc(302,168,112,22,'#2f2d35',6)+t(314,184,'running now',12,'#9fc7df',500,'start',true)+t(436,184,'which sessions are working or ready',12,'#a7a298',500)+t(302,210,'Return to the session you came from.',12.5,'#a5afc8',500);
    s+=part(1,b1,288,82,354,148,13);
    let b2=rc(658,82,382,108,'#1e1d22',13,'#34323c',1.3)+art('link',672,94,34)+t(714,114,'Bookmark a session',17,'#f5f3ef',700)+pill(672,130,130,26,'/save [label]','#212026','#e1ded7',12,'#383540')+t(816,148,'sorts to the top',12.5,'#a5afc8',500)+rc(950,96,32,38,'#2f2d36',4,'#7664ae',1.4)+pth('M966 96v-8l16 12-16 12v-8z','#b5a3ef',1.5,'#967fe0')+t(672,180,'Label the snapshot for quick recall.',12.5,'#a5afc8',500);
    s+=part(2,b2,658,82,382,108,13);
    let b3=rc(658,202,382,108,'#1e1d22',13,'#34323c',1.3)+art('edit',672,214,34)+t(714,234,'Rename a session',17,'#f5f3ef',700)+pill(672,250,170,26,'/rename <name>','#212026','#e1ded7',12,'#383540')+rc(856,248,170,30,'#1b1a1f',7,'#938d80',1.2)+t(868,268,'auth rewrite',13,'#f4f3ef',500,'start',true)+ln(970,256,970,272,'#b5a3ef',2)+t(672,300,'Rename from chat or shell with rayu session rename.',12,'#a7a298',500);
    s+=part(3,b3,658,202,382,108,13);
    let b4=rc(288,242,354,170,'#1e1d22',13,'#34323c',1.3)+art('document',302,254,34)+t(344,274,'Session transcript',17,'#f5f3ef',700)+pill(302,288,120,26,'/transcript','#212026','#e1ded7',12,'#383540')+rc(302,326,326,70,'#1b1a1f',8,'#34323c',1)+t(314,346,'{',12.5,'#9faedf',600,'start',true)+t(326,362,'"role": "user", "text": "..."',12,'#e9e7e1',500,'start',true)+t(326,378,'"tool": "edit", "ok": true',12,'#abbae3',500,'start',true)+t(314,392,'}',12.5,'#9faedf',600,'start',true);
    s+=part(4,b4,288,242,354,170,13);
    let b5=rc(658,322,382,132,'#1e1d22',13,'#6e5ea1',1.3)+art('chart',672,334,34)+t(714,354,'Track initiatives',17,'#f5f3ef',700)+pill(672,368,116,26,'/initiatives','#232128','#ece9e3',12,'#6e5ea1')+[0,1,2].map((k)=>{const y=408+k*12;return t(672,y+4,'initiative '+(k+1),11.5,'#a5afc8',500,'start',true)+rc(744,y-3,236,7,'#312f38',3.5)+rc(744,y-3,178-k*36,7,k===0?'#967fe0':'#948d81',3.5);}).join('');
    s+=part(5,b5,658,322,382,132,13);
    return {kind:'workspace/slash-session-tools',svg:s,height:500};
  };

  SC['operations-slash-side-panels']=()=>{
    if(m){
      let s=mhead('Side panel shortcuts','Ask aside, inspect tools, mirror chat, dictate, cancel or fix.');
      s+=part(0,rc(16,68,328,112,'#1e1d22',14,'#6e5ea1',1.3)+art('chat',28,84,38)+t(80,98,'Side chat helpers',16.5,'#f5f3ef',700)+pill(80,108,162,24,'/btw <question>','#232128','#ece9e3',11.5,'#6e5ea1')+rc(30,144,300,24,'#1b1a1f',7,'#938d80',1.1)+t(42,160,'why is the build slow?',12.5,'#f4f3ef',500,'start',true)+t(80,136,'quick side question, main chat untouched',11.5,'#a7a298',500),16,68,328,112,14);
      let b1=rc(16,192,328,96,'#1d1c22',14,'#34323c',1.3)+art('tool',28,210,38)+t(80,222,'Inspect live tools',16.5,'#f5f3ef',700)+pill(80,232,102,24,'/observe','#212026','#e1ded7',12,'#383540')+t(30,274,'Inspect live tool context in the side panel.',12.5,'#a5afc8',500);
      s+=part(1,b1,16,192,328,96,14);
      let b2=rc(16,300,328,96,'#1d1c22',14,'#34323c',1.3)+art('layers',28,318,38)+t(80,330,'Split-view mirror',16.5,'#f5f3ef',700)+pill(80,340,114,24,'/splitview','#212026','#e1ded7',12,'#383540')+t(30,382,'Mirror the main chat in the side panel.',12.5,'#a5afc8',500);
      s+=part(2,b2,16,300,328,96,14);
      let b3=rc(16,408,328,100,'#1d1c22',14,'#34323c',1.3)+art('mic',28,428,38)+t(80,440,'Dictate prompts',16.5,'#f5f3ef',700)+key(80,450,'Ctrl+Space',112,30,12.5)+pill(202,452,60,26,'/voice','#212026','#e1ded7',11.5,'#383540')+t(30,494,'Dictate via microphone or external command.',12.5,'#a5afc8',500);
      s+=part(3,b3,16,408,328,100,14);
      let b4=rc(16,520,328,88,'#1d1c22',14,'#654951',1.3)+art('shield',28,540,36)+t(80,550,'Cancel a turn',16.5,'#f5f3ef',700)+pill(80,560,86,24,'/cancel','#251c22','#f3cdd5',12,'#654951')+t(178,576,'stop current generation or flow',12.5,'#a5afc8',500);
      s+=part(4,b4,16,520,328,88,14);
      let b5=rc(16,620,328,100,'#1d1c22',14,'#6e5ea1',1.3)+art('settings',28,640,38)+t(80,652,'Recover stalled turn',16.5,'#f5f3ef',700)+pill(80,662,66,24,'/fix','#232128','#ece9e3',12,'#6e5ea1')+t(30,704,'Recover a stalled session turn.',12.5,'#a5afc8',500);
      s+=part(5,b5,16,620,328,100,14);
      return {kind:'workspace/slash-side-panels',svg:s,height:750};
    }
    let s=head('Side panel shortcuts','Use the side panel without disturbing the main chat: ask aside, observe tools, mirror chat, dictate, cancel or recover.');
    s+=rc(36,82,550,256,'#1c1b21',14,'#33303a',1.3)+t(54,112,'MAIN CHAT',11.5,'#a29d94',700,'start',true)+rc(54,128,336,42,'#232128',10)+t(68,154,'refactor auth and keep it small',14,'#efede7',500)+rc(216,184,350,74,'#222026',12,'#34323c',1)+t(232,210,'I will inspect session.ts, change the guard,',13.5,'#e9e7e1',500)+t(232,232,'and run the focused auth test.',13.5,'#e9e7e1',500)+t(54,304,'streaming turn stays in the main thread',12.5,'#a7a298',500);
    let b0=rc(612,82,432,130,'#1e1d22',13,'#6e5ea1',1.3)+art('chat',626,94,36)+t(672,114,'Side chat helpers',18,'#f5f3ef',700)+pill(672,128,160,26,'/btw <question>','#232128','#ece9e3',12,'#6e5ea1')+rc(626,164,404,30,'#1b1a1f',8,'#938d80',1.2)+t(638,184,'why is the build slow?',14,'#f4f3ef',500,'start',true)+t(626,206,'Quick side question; main chat untouched.',12.5,'#a5afc8',500);
    s+=part(0,b0,612,82,432,130,13);
    let b1=rc(612,224,432,96,'#1e1d22',13,'#34323c',1.3)+art('tool',626,236,36)+t(672,256,'Inspect live tools',18,'#f5f3ef',700)+pill(672,270,102,26,'/observe','#212026','#e1ded7',12,'#383540')+t(818,288,'live tool context',13,'#a5afc8',500)+t(818,306,'in the side panel',12.5,'#a29d94',500);
    s+=part(1,b1,612,224,432,96,13);
    let b2=rc(612,332,432,96,'#1e1d22',13,'#34323c',1.3)+art('layers',626,344,36)+t(672,364,'Split-view mirror',18,'#f5f3ef',700)+pill(672,378,116,26,'/splitview','#212026','#e1ded7',12,'#383540')+t(818,392,'mirror chat',13,'#a5afc8',500)+t(818,410,'in the side panel',12.5,'#a29d94',500);
    s+=part(2,b2,612,332,432,96,13);
    let b3=rc(36,352,172,92,'#1e1d22',13,'#34323c',1.3)+art('mic',48,364,32)+t(86,382,'Dictate',16,'#f5f3ef',700)+key(48,396,'Ctrl+Space',122,30,12)+t(178,416,'voice',12,'#a5afc8',500)+t(48,432,'/voice  ·  dictate',11.5,'#a29d94',500,'start',true);
    s+=part(3,b3,36,352,172,92,13);
    let b4=rc(218,352,172,92,'#1e1d22',13,'#654951',1.3)+art('shield',230,364,32)+t(268,382,'Cancel',16,'#f5f3ef',700)+pill(230,396,86,28,'/cancel','#251c22','#f3cdd5',12,'#654951')+t(230,444,'stop generation / flow',12,'#a5afc8',500);
    s+=part(4,b4,218,352,172,92,13);
    let b5=rc(400,352,172,92,'#1e1d22',13,'#6e5ea1',1.3)+art('settings',412,364,32)+t(450,382,'Recover',16,'#f5f3ef',700)+pill(412,396,70,28,'/fix','#232128','#ece9e3',12,'#6e5ea1')+t(412,444,'recover a stalled turn',12,'#a5afc8',500);
    s+=part(5,b5,400,352,172,92,13);
    return {kind:'workspace/slash-side-panels',svg:s,height:490};
  };

  SC['recover-a-session']=()=>{
    if(m){
      let s=mhead('Recover a session','Saved live: resume, search, rewind or fork.');
      s+=part(0,rc(16,68,328,112,'#1d1c22',14,'#34323c',1.3)+art('folder',28,82,38)+t(78,96,'Saved session',16.5,'#f5f3ef',700)+t(78,116,'~/.rayu/sessions/',13,'#abbae3',500,'start',true)+rc(30,128,300,34,'#1b1a1f',7,'#34323c',1)+t(42,150,'session_fox_1795191775193_...json',12.5,'#e9e7e1',500,'start',true)+t(30,176,'transcript · cwd · model · status',12,'#a29d94',500),16,68,328,112,14);
      s+=part(1,rc(16,192,328,94,'#1d1c22',14,'#34323c',1.3)+art('play',28,210,38)+t(80,222,'Resume',16.5,'#f5f3ef',700)+key(80,232,'rayu --resume',156,30,12.5)+pill(244,234,74,26,'/resume','#212026','#e1ded7',11.5,'#383540')+t(80,278,'Open the session picker.',12.5,'#a5afc8',500),16,192,328,94,14);
      s+=part(2,rc(16,298,328,104,'#1d1c22',14,'#34323c',1.3)+art('search',28,316,38)+t(80,328,'Find by text',16.5,'#f5f3ef',700)+rc(80,338,248,30,'#1b1a1f',7,'#938d80',1.1)+t(92,358,'fixed the auth bug',13,'#f4f3ef',500,'start',true)+t(80,388,'Searches names + transcripts.',12.5,'#a5afc8',500),16,298,328,104,14);
      s+=part(3,rc(16,414,328,106,'#1d1c22',14,'#654951',1.3)+t(30,438,'Rewind a message',16.5,'#f5f3ef',700)+pill(226,422,100,24,'/rewind 4','#251c22','#f3cdd5',11.5,'#654951')+ln(42,470,316,470,'#3e3b47',1.8)+[0,1,2,3,4,5].map((k)=>{const x=52+k*48;return cir(x,470,7,k<4?'#967fe0':'#4f3e44')+(k>3?ln(x-5,465,x+5,475,'#e8a3ac',1.8):'');}).join('')+t(30,502,'Drops everything after message 4.',12.5,'#a5afc8',500),16,414,328,106,14);
      s+=part(4,rc(16,532,328,94,'#1d1c22',14,'#37564f',1.3)+t(30,556,'Undo the rewind',16.5,'#f5f3ef',700)+pill(236,540,84,24,'/rewind undo','#162422','#a1dbc4',11,'#385950')+pth('M72 592c48-38 168-38 212 0','#61be83',2,'none','5 6')+t(30,610,'Restores the messages the last rewind removed.',12.5,'#a5afc8',500),16,532,328,94,14);
      s+=part(5,rc(16,638,328,120,'#1d1c22',14,'#6e5ea1',1.3)+t(30,662,'Fork a copy',16.5,'#f5f3ef',700)+pill(236,646,84,24,'/fork','#232128','#ece9e3',12,'#6e5ea1')+pth('M62 706h50v-22h76','#928b7f',1.8)+pth('M112 706v26h76','#928b7f',1.8)+cir(198,684,6,'#967fe0')+cir(198,732,6,'#5fa6c5')+t(212,688,'original',11.5,'#a5afc8',500,'start',true)+t(212,736,'copy',11.5,'#a5afc8',500,'start',true)+t(30,748,'New window; this conversation stays untouched.',11.5,'#a29d94',500),16,638,328,120,14);
      return {kind:'workspace/session-recovery',svg:s,height:790};
    }
    let s=head('Recover a session','Sessions save continuously. Resume, search transcripts, rewind a message, undo, or fork a copy.');
    let b0=rc(40,82,238,372,'#1e1d22',13,'#34323c',1.3)+art('folder',54,96,38)+t(100,118,'Saved session',18,'#f5f3ef',700)+t(54,156,'One JSON file per session',13,'#a5afc8',500)+pill(54,168,188,28,'~/.rayu/sessions/','#212026','#e1ded7',12,'#383540')+rc(54,210,198,82,'#1b1a1f',9,'#34323c',1)+t(66,232,'session_fox_',12.5,'#e9e7e1',500,'start',true)+t(66,250,'1795191775193_',12.5,'#e9e7e1',500,'start',true)+t(66,268,'b3fe756d07741edb.json',12,'#abbae3',500,'start',true)+t(54,324,'transcript',13,'#a5afc8',500)+t(54,346,'working directory',13,'#a5afc8',500)+t(54,368,'provider + model',13,'#a5afc8',500)+t(54,390,'short name + status',13,'#a5afc8',500)+t(54,424,'saved continuously',12.5,'#a29d94',500);
    s+=part(0,b0,40,82,238,372,13);
    let b1=rc(296,82,326,132,'#1e1d22',13,'#34323c',1.3)+art('play',310,94,36)+t(356,114,'Resume',18,'#f5f3ef',700)+pill(310,134,154,28,'rayu --resume','#212026','#e1ded7',12,'#383540')+pill(472,134,88,28,'/resume','#212026','#e1ded7',12,'#383540')+t(310,184,'Open the picker for this project.',13,'#a5afc8',500)+t(310,201,'rayu --resume <id> jumps straight in.',12,'#a29d94',500);
    s+=part(1,b1,296,82,326,132,13);
    let b2=rc(296,228,326,128,'#1e1d22',13,'#34323c',1.3)+art('search',310,240,36)+t(356,260,'Find by text',18,'#f5f3ef',700)+rc(310,276,296,30,'#1b1a1f',8,'#938d80',1.2)+t(322,296,'fixed the auth bug',13.5,'#f4f3ef',500,'start',true)+t(310,330,'Search session names and transcript text.',12.5,'#a5afc8',500)+t(310,347,'"the one where we fixed the auth bug"',12,'#a29d94',500);
    s+=part(2,b2,296,228,326,128,13);
    s+=rc(646,82,394,372,'#1b1a1f',14,'#33303a',1.2)+t(664,108,'SESSION HISTORY',11.5,'#a29d94',700,'start',true);
    let b3=rc(658,118,370,94,'#1e1d22',12,'#654951',1.2)+t(674,142,'/rewind 4',15.5,'#f3cdd5',600,'start',true)+t(764,142,'drops everything after message 4',12,'#a5afc8',500)+ln(678,174,1006,174,'#3e3b47',1.8);
    [0,1,2,3,4,5].forEach((k)=>{const x=688+k*56;b3+=cir(x,174,7,k<4?'#967fe0':'#403136')+(k<4?tc(x,178,String(k+1),10,'#1a191e',700,true):ln(x-5,168,x+5,180,'#e8a3ac',1.8));}); b3+=pill(830,188,82,18,'keep here','#232128','#ece9e3',10.5,'#6e5ea1');
    s+=part(3,b3,658,118,370,94,12);
    let b4=rc(658,220,370,86,'#1e1d22',12,'#37564f',1.2)+t(674,244,'/rewind undo',15.5,'#d1f4eb',600,'start',true)+t(804,244,'restores removed messages',12.5,'#a5afc8',500)+pth('M994 274c-46-32-128-32-174 0','#61be83',2,'none','5 6')+[4,5,6].map((m,k)=>{const x=982-k*42;return cir(x,284,6,'#4eb18d')+tc(x,288,String(m),9.5,'#0f1e1a',700,true);}).join('');
    s+=part(4,b4,658,220,370,86,12);
    let b5=rc(658,314,370,128,'#1e1d22',12,'#6e5ea1',1.2)+t(674,340,'/fork',15.5,'#f1efea',600,'start',true)+t(734,340,'opens an untouched copy in a new window',12.5,'#a5afc8',500)+pth('M690 368h62v22h96','#928b7f',1.8)+pth('M752 368v40h96','#928b7f',1.8)+cir(868,390,7,'#967fe0')+cir(868,408,7,'#5fa6c5')+t(884,394,'original conversation',11.5,'#a5afc8',500,'start',true)+t(884,412,'new copy',11.5,'#a5afc8',500,'start',true)+t(690,428,'same starting point, two approaches',12,'#a7a298',500);
    s+=part(5,b5,658,314,370,128,12);
    return {kind:'workspace/session-recovery',svg:s,height:500};
  };

  SC['sessions-fork-or-transfer']=()=>{
    if(m){
      let s=mhead('Pick how to branch','Choose by intent, not by command name.');
      s+=part(0,rc(16,68,328,86,'#1f1e23',14,'#6e5ea1',1.4)+art('search',28,86,40)+t(80,98,'Branching goal',17,'#f5f3ef',700)+t(80,120,'choose by intent',13,'#a5afc8',500)+pill(80,128,74,20,'/fork','#232128','#ece9e3',10.5,'#6e5ea1')+pill(160,128,86,20,'/transfer','#232128','#ece9e3',10.5,'#6e5ea1')+pill(252,128,66,20,'cloud','#232128','#ece9e3',10.5,'#6e5ea1'),16,68,328,86,14);
      let b1=rc(16,168,328,124,'#1d1c22',14,'#34323c',1.3)+art('branch',28,188,44)+t(84,202,'Explore two approaches',17,'#f5f3ef',700)+pill(84,212,182,26,'/fork · untouched copy','#212026','#e1ded7',12,'#383540')+t(84,262,'Open the conversation in a new window.',13,'#a5afc8',500)+pth('M262 214v20h34M296 234h-34v18','#928b7f',1.8)+cir(306,214,5,'#967fe0')+cir(306,262,5,'#5fa6c5');
      s+=part(1,b1,16,168,328,124,14);
      let b2=rc(16,306,328,124,'#1d1c22',14,'#34323c',1.3)+art('layers',28,326,44)+t(84,340,'Shed history debt',17,'#f5f3ef',700)+pill(84,350,182,26,'/transfer + open todos','#212026','#e1ded7',12,'#383540')+t(84,400,'Fresh session with compacted context.',13,'#a5afc8',500)+t(84,420,'A copy of open todos comes along.',12.5,'#a29d94',500);
      s+=part(2,b2,16,306,328,124,14);
      let b3=rc(16,444,328,144,'#1d1c22',14,'#6e5ea1',1.3)+art('cloud',28,464,44)+t(84,478,'Move child to cloud',17,'#f5f3ef',700)+pill(84,488,144,26,'rayu cloud fork','#232128','#ece9e3',12,'#6e5ea1')+t(84,538,'Fork into a child session, then move',13,'#a5afc8',500)+t(84,558,'the child to a cloud host.',13,'#a5afc8',500);
      s+=part(3,b3,16,444,328,144,14);
      [154,292,430].forEach((y)=>s+=arrow(180,y,180,y+12,'#8c8578',2));
      return {kind:'workspace/session-branching',svg:s,height:640};
    }
    let s=head('Pick how to branch','Choose by goal: /fork keeps an untouched copy, /transfer carries compact context, cloud fork moves a child.');
    let b0=rc(44,188,230,128,'#1f1e23',14,'#6e5ea1',1.4)+art('search',58,200,40)+t(108,220,'Branching goal',18.5,'#f5f3ef',700)+t(58,266,'choose by intent',13.5,'#a5afc8',500)+pill(58,278,64,24,'/fork','#232128','#ece9e3',11.5,'#6e5ea1')+pill(128,278,82,24,'/transfer','#232128','#ece9e3',11.5,'#6e5ea1')+pill(216,278,46,24,'cloud','#232128','#ece9e3',11.5,'#6e5ea1');
    s+=part(0,b0,44,188,230,128,14);
    let b1=rc(330,84,344,120,'#1e1d22',13,'#34323c',1.3)+art('branch',344,96,38)+t(392,116,'Explore two approaches',18,'#f5f3ef',700)+pill(344,136,182,28,'/fork · untouched copy','#212026','#e1ded7',12.5,'#383540')+t(344,184,'Open the conversation in a new window.',13,'#a5afc8',500)+pth('M604 102v26h34M638 128h-34v18','#928b7f',1.8)+cir(648,102,5,'#967fe0')+cir(648,146,5,'#5fa6c5');
    s+=part(1,b1,330,84,344,120,13);
    let b2=rc(330,230,344,120,'#1e1d22',13,'#34323c',1.3)+art('layers',344,242,38)+t(392,262,'Shed history debt',18,'#f5f3ef',700)+pill(344,282,214,28,'/transfer + open todos','#212026','#e1ded7',12.5,'#383540')+t(344,330,'Fresh session keeps compacted context',12.5,'#a5afc8',500)+t(344,346,'and a copy of open todos.',12.5,'#a5afc8',500);
    s+=part(2,b2,330,230,344,120,13);
    let b3=rc(718,152,320,180,'#1e1d22',13,'#6e5ea1',1.3)+art('cloud',732,164,40)+t(782,186,'Move child to cloud',18,'#f5f3ef',700)+pill(732,202,152,28,'rayu cloud fork','#232128','#ece9e3',12.5,'#6e5ea1')+t(732,256,'Fork into a child session,',13,'#a5afc8',500)+t(732,276,'then move the child to a cloud host.',13,'#a5afc8',500)+rc(732,292,122,26,'#212026',8)+t(746,310,'local parent',12,'#e9e7e1',500,'start',true)+pth('M858 305h26','#928b7f',1.8,'none','4 5')+pth('M884 305l-7-5v10z','#928b7f',1,'#928b7f')+rc(888,292,134,26,'#242229',8,'#3b3843',1)+t(902,310,'cloud child',12,'#e4e1da',500,'start',true);
    s+=part(3,b3,718,152,320,180,13);
    s+=arrow(275,238,324,150,'#928b7f',2.2)+arrow(275,262,324,286,'#928b7f',2.2)+arrow(275,276,712,240,'#928b7f',2.2);
    return {kind:'workspace/session-branching',svg:s,height:490};
  };

  SC['sessions-compaction-modes']=()=>{
    if(m){
      let s=mhead('Compaction modes','Summarize older turns before the window gets crowded.');
      s+=part(0,rc(16,68,328,94,'#1e1d22',14,'#6e5ea1',1.3)+art('brain',28,84,38)+t(78,96,'Long conversation',16.5,'#f5f3ef',700)+t(78,116,'summarizes older turns',13,'#a5afc8',500)+rc(30,132,300,12,'#222127',5)+rc(30,132,212,12,'#967fe0',5)+t(234,126,'used',11.5,'#b5a3ef',600,'start',true)+t(266,126,'free',11.5,'#a29d94',600,'start',true),16,68,328,94,14);
      let b1=rc(16,174,328,110,'#1d1c22',14,'#34323c',1.3)+t(30,198,'Reactive mode',16.5,'#f5f3ef',700)+pill(228,182,104,24,'fixed threshold','#212026','#e1ded7',11.5,'#383540')+t(30,222,'Compacts at 0.80 of the window.',13,'#a5afc8',500)+rc(30,236,300,10,'#222127',4)+rc(30,236,240,10,'#948d81',4)+ln(270,232,270,252,'#e5c896',2)+t(276,252,'0.80',11.5,'#e5c896',600,'start',true);
      s+=part(1,b1,16,174,328,110,14);
      let b2=rc(16,296,328,110,'#1d1c22',14,'#34323c',1.3)+t(30,320,'Proactive mode',16.5,'#f5f3ef',700)+pill(216,304,116,24,'15-turn window','#212026','#e1ded7',11.5,'#383540')+t(30,344,'Projects growth and compacts early.',13,'#a5afc8',500)+pth('M30 394L108 384L172 366L226 340L282 312', '#5fa6c5',2.2)+ln(282,312,330,312,'#e5c896',1.5,'4 4')+t(330,304,'threshold soon',11,'#e5c896',600,'end',true);
      s+=part(2,b2,16,296,328,110,14);
      let b3=rc(16,418,328,110,'#1d1c22',14,'#34323c',1.3)+t(30,442,'Semantic mode',16.5,'#f5f3ef',700)+pill(218,426,104,24,'topic shift','#212026','#e1ded7',11.5,'#383540')+t(30,466,'Compacts when the topic changes.',13,'#a5afc8',500)+[['A',30,92,'#34323c'],['B',132,98,'#6e5ea1'],['C',240,90,'#37564f']].map((q)=>rc(q[1],484,q[2],24,q[3],6)+tc(q[1]+q[2]/2,501,q[0],12,'#f4f3ef',700,true)).join('');
      s+=part(3,b3,16,418,328,110,14);
      let b4=rc(16,540,328,108,'#1d1c22',14,'#6e5ea1',1.3)+t(30,564,'Switch per session',16.5,'#f5f3ef',700)+pill(30,574,184,26,'/compact mode semantic','#232128','#ece9e3',12,'#6e5ea1')+pill(30,610,86,22,'reactive','#212026','#a5afc8',11)+pill(122,610,86,22,'proactive','#212026','#a5afc8',11)+pill(214,610,86,22,'semantic','#2e2c35','#f1efea',11,'#6e5ea1');
      s+=part(4,b4,16,540,328,108,14);
      return {kind:'workspace/compaction-modes',svg:s,height:680};
    }
    let s=head('Compaction modes','Long conversations summarize older turns. Pick the trigger: fixed threshold, projected growth or a topic shift.');
    let b0=rc(40,84,286,388,'#1e1d22',13,'#6e5ea1',1.3)+art('brain',56,98,44)+t(56,166,'Long conversation',19,'#f5f3ef',700)+t(56,190,'summarizes older turns into a smaller record',13,'#a5afc8',500)+rc(64,216,44,198,'#222127',10)+[0,1,2,3,4,5,6,7,8].map((k)=>rc(70,232+k*19,32,13,k<4?'#6e5ea1':'#967fe0',4)).join('')+t(64,432,'window',11.5,'#a29d94',500,'start',true)+pth('M122 310h28','#7e87b3',2)+pth('M150 310l-8-6v12z','#7e87b3',1,'#7e87b3')+rc(160,254,148,114,'#1b1a1f',10,'#938d80',1.2)+t(174,280,'compacted',14,'#f1efea',700)+t(174,302,'summary',14,'#f1efea',700)+ln(174,318,288,318,'#3d3a45',2)+ln(174,334,270,334,'#3d3a45',2)+ln(174,350,282,350,'#3d3a45',2)+t(160,398,'older turns -> summary',12.5,'#a7a298',500);
    s+=part(0,b0,40,84,286,388,13);
    let b1=rc(346,84,690,94,'#1e1d22',13,'#34323c',1.3)+t(364,116,'Reactive mode',18.5,'#f5f3ef',700)+pill(520,98,132,26,'fixed threshold','#212026','#e1ded7',12,'#383540')+t(364,146,'Compact when the context fraction reaches 0.80.',13.5,'#a5afc8',500)+rc(704,104,300,10,'#222127',4)+rc(704,104,240,10,'#948d81',4)+ln(944,96,944,122,'#e5c896',2)+t(938,96,'0.80',11.5,'#e5c896',600,'start',true)+t(938,130,'threshold',11.5,'#a7a298',500,'start',true);
    s+=part(1,b1,346,84,690,94,13);
    let b2=rc(346,190,690,94,'#1e1d22',13,'#34323c',1.3)+t(364,222,'Proactive mode',18.5,'#f5f3ef',700)+pill(522,204,160,26,'15-turn lookahead','#212026','#e1ded7',12,'#383540')+t(364,252,'Projected growth says the threshold is near; compact early.',13.5,'#a5afc8',500)+pth('M808 266L838 256L870 248L906 232L948 218L996 208','#5fa6c5',2.2)+ln(996,208,1022,208,'#e5c896',1.5,'4 4')+t(928,276,'projected growth',11.5,'#a7a298',500);
    s+=part(2,b2,346,190,690,94,13);
    let b3=rc(346,296,690,94,'#1e1d22',13,'#34323c',1.3)+t(364,328,'Semantic mode',18.5,'#f5f3ef',700)+pill(520,310,130,26,'topic shift','#212026','#e1ded7',12,'#383540')+t(364,358,'Compact when the conversation changes topic.',13.5,'#a5afc8',500)+[['A',790,76,'#34323c'],['B',870,84,'#6e5ea1'],['C',958,58,'#37564f']].map((q)=>rc(q[1],326,q[2],28,q[3],7)+tc(q[1]+q[2]/2,345,q[0],13,'#f4f3ef',700,true)).join('')+ln(868,320,868,362,'#e5c896',1.6,'4 4')+ln(956,320,956,362,'#e5c896',1.6,'4 4');
    s+=part(3,b3,346,296,690,94,13);
    let b4=rc(346,402,690,70,'#1e1d22',13,'#6e5ea1',1.3)+t(364,442,'Switch per session',17,'#f5f3ef',700)+pill(524,414,192,28,'/compact mode semantic','#232128','#ece9e3',12.5,'#6e5ea1')+pill(730,414,88,28,'reactive','#212026','#a5afc8',12)+pill(826,414,88,28,'proactive','#212026','#a5afc8',12)+pill(922,414,86,28,'semantic','#2e2c35','#f1efea',12,'#6e5ea1');
    s+=part(4,b4,346,402,690,70,13);
    return {kind:'workspace/compaction-modes',svg:s,height:500};
  };

  SC['sessions-context-inspect']=()=>{
    if(m){
      let s=mhead('/context report','Inspect the prompt, tools, messages and window use.');
      s+=part(0,rc(16,68,328,72,'#1f1e23',14,'#6e5ea1',1.4)+art('search',28,84,38)+t(78,96,'/context report',17,'#f5f3ef',700)+t(78,118,'full assembled prompt',13,'#a5afc8',500)+pill(230,86,102,24,'no inference','#232128','#ece9e3',11.5,'#6e5ea1'),16,68,328,72,14);
      s+=part(1,rc(16,152,328,106,'#1d1c22',14,'#34323c',1.3)+t(30,178,'System prompt sections',16.5,'#f5f3ef',700)+t(30,198,'the assembled prompt in order',12.5,'#a5afc8',500)+['#3d3a45','#6e5ea1','#3e5e67','#37564f'].map((c,k)=>rc(30,210+k*10,300,7,c,3)).join(''),16,152,328,106,14);
      s+=part(2,rc(16,270,328,98,'#1d1c22',14,'#34323c',1.3)+t(30,296,'Effective tool list',16.5,'#f5f3ef',700)+t(30,316,'tools exposed right now',12.5,'#a5afc8',500)+['search','read','edit','shell'].map((q,k)=>pill(30+k*74,330,66,24,q,'#212026','#e1ded7',12,'#383540')).join(''),16,270,328,98,14);
      s+=part(3,rc(16,380,328,94,'#1d1c22',14,'#34323c',1.3)+t(30,404,'Active messages',16.5,'#f5f3ef',700)+rc(30,416,132,22,'#232128',6)+t(40,432,'user',11.5,'#e9e7e1',500,'start',true)+rc(170,416,114,22,'#2e2c35',6)+t(180,432,'assistant',11.5,'#ece9e3',500,'start',true)+t(30,462,'the turns in the context window',12.5,'#a5afc8',500),16,380,328,94,14);
      s+=part(4,rc(16,486,328,100,'#1d1c22',14,'#37564f',1.3)+t(30,510,'Window usage',16.5,'#f5f3ef',700)+t(30,530,'how full the context window is',12.5,'#a5afc8',500)+rc(30,542,300,12,'#222127',5)+rc(30,542,186,12,'#4eb18d',5)+t(216,566,'used',11.5,'#a1dbc4',600,'start',true)+t(282,566,'free',11.5,'#a29d94',600,'start',true),16,486,328,100,14);
      s+=part(5,rc(16,598,328,144,'#1d1c22',14,'#6e5ea1',1.3)+art('document',28,614,38)+t(78,628,'Short version /info',16.5,'#f5f3ef',700)+t(78,650,'id, model, provider, account, tokens',12.5,'#a5afc8',500)+[['session id','...'],['model','active'],['provider','connected'],['account','signed in'],['token counters','used / left']].map((q,k)=>{const y=674+k*14;return t(30,y,q[0],11.5,'#a7a298',500)+t(180,y,q[1],11.5,'#efede7',500);}).join(''),16,598,328,144,14);
      return {kind:'workspace/context-inspect',svg:s,height:770};
    }
    let s=head('Inspect with /context','Prints the assembled system prompt, effective tool list, active messages and window usage without running inference.');
    s+=rc(40,80,596,392,'#1b1a1f',14,'#33303a',1.3);
    let b0=rc(52,90,572,50,'#1f1e23',11,'#6e5ea1',1.3)+art('search',62,97,32)+t(100,112,'/context report',18,'#f5f3ef',700)+pill(244,98,168,26,'no inference cost','#232128','#ece9e3',12,'#6e5ea1')+t(430,114,'prints the prompt + tools',12,'#a7a298',500);
    s+=part(0,b0,52,90,572,50,11);
    let b1=rc(54,150,568,82,'#1e1d22',12,'#34323c',1.2)+t(68,174,'System prompt sections',16,'#f5f3ef',700)+t(280,174,'assembled system prompt',12.5,'#a5afc8',500)+['#3d3a45','#6e5ea1','#3e5e67','#37564f'].map((c,k)=>rc(68,184+k*11,538,7,c,3)).join('');
    s+=part(1,b1,54,150,568,82,12);
    let b2=rc(54,242,568,68,'#1e1d22',12,'#34323c',1.2)+t(68,266,'Effective tool list',16,'#f5f3ef',700)+t(260,266,'tools exposed now',12.5,'#a5afc8',500)+['search','read','edit','shell'].map((q,k)=>pill(68+k*78,278,68,24,q,'#212026','#e1ded7',12,'#383540')).join('')+t(388,294,'no inference · no pending memory consumed',11.5,'#a7a298',500);
    s+=part(2,b2,54,242,568,68,12);
    let b3=rc(54,320,568,58,'#1e1d22',12,'#34323c',1.2)+t(68,342,'Active messages',16,'#f5f3ef',700)+rc(220,328,130,24,'#232128',6)+t(232,344,'user',12,'#e9e7e1',500,'start',true)+rc(360,328,148,24,'#2e2c35',6)+t(372,344,'assistant',12,'#ece9e3',500,'start',true)+rc(518,328,92,24,'#222127',6)+t(528,344,'tool',12,'#abcce3',500,'start',true)+t(68,368,'active messages in the window',12,'#a7a298',500);
    s+=part(3,b3,54,320,568,58,12);
    let b4=rc(54,386,568,70,'#1e1d22',12,'#37564f',1.2)+t(68,412,'Window usage',16,'#f5f3ef',700)+t(68,432,'how full the context window is',12.5,'#a5afc8',500)+rc(300,400,300,12,'#222127',5)+rc(300,400,188,12,'#4eb18d',5)+t(490,432,'used',11.5,'#a1dbc4',600,'start',true)+t(556,432,'free',11.5,'#a29d94',600,'start',true);
    s+=part(4,b4,54,386,568,70,12);
    let b5=rc(660,150,382,170,'#1e1d22',13,'#6e5ea1',1.3)+art('document',674,162,34)+t(716,182,'Short version /info',18,'#f5f3ef',700)+[['session id','...'],['model','active'],['provider','connected'],['account','signed in'],['token counters','used / left']].map((q,k)=>{const y=216+k*21;return t(677,y,q[0],13,'#a7a298',500)+t(826,y,q[1],13,'#efede7',500);}).join('')+ln(676,222,1026,222,'#33303a',1)+ln(676,264,1026,264,'#33303a',1)+ln(676,306,1026,306,'#33303a',1);
    s+=part(5,b5,660,150,382,170,13);
    s+=rc(660,340,382,116,'#1c1b21',13,'#34323c',1.2)+t(678,370,'NO INFERENCE COST',12,'#a29d94',700,'start',true)+t(678,396,'It does not run a model or consume',13.5,'#e9e7e1',500)+t(678,416,'a pending memory. Use it to see why',13.5,'#e9e7e1',500)+t(678,436,'the model is behaving a certain way.',13.5,'#e9e7e1',500);
    return {kind:'workspace/context-inspect',svg:s,height:500};
  };

  SC['sessions-session-files']=()=>{
    if(m){
      let s=mhead('Where sessions live','One JSON file carries transcript, cwd, model and status.');
      s+=part(0,rc(16,68,328,100,'#1f1e23',14,'#6e5ea1',1.4)+art('files',28,82,38)+t(78,96,'Session JSON file',16.5,'#f5f3ef',700)+t(78,116,'~/.rayu/sessions/',13,'#abbae3',500,'start',true)+rc(30,130,300,28,'#1b1a1f',7,'#34323c',1)+t(42,149,'session_fox_1795191775193_...json',12.5,'#e9e7e1',500,'start',true),16,68,328,100,14);
      const r=[['"transcript"','Full transcript','user · assistant · tool turns'],['"working_directory"','Working directory','per-project grouping in the picker'],['"provider", "model"','Provider and model','who answered the turn'],['"short_name", "status"','Short name and status','picker metadata']];
      r.forEach((q,k)=>{const y=180+k*112; const b=rc(16,y,328,100,'#1d1c22',14,'#34323c',1.3)+t(30,y+26,q[0],13,'#abbae3',600,'start',true)+t(30,y+50,q[1],16.5,'#f5f3ef',700)+t(30,y+72,q[2],13,'#a5afc8',500)+rc(30,y+82,300,9,'#232128',4.5)+rc(30,y+82,k===0?132:210,9,k===0?'#967fe0':'#898376',4.5); s+=part(k+1,b,16,y,328,100,14);});
      s+=part(5,rc(16,628,328,122,'#1d1c22',14,'#37564f',1.3)+art('settings',28,644,38)+t(78,658,'Relocate the tree',16.5,'#f5f3ef',700)+pill(30,674,144,28,'RAYU_HOME','#162422','#a1dbc4',12,'#385950')+pill(182,674,142,28,'RAYU_CONFIG_DIR','#162422','#a1dbc4',11.5,'#385950')+t(30,730,'Move the whole session tree safely.',12.5,'#a5afc8',500),16,628,328,122,14);
      return {kind:'workspace/session-json-file',svg:s,height:780};
    }
    let s=head('Where sessions live','Every session is one JSON file under ~/.rayu/sessions/ carrying the transcript, working directory, provider, model, name and status.');
    let b0=rc(44,82,656,84,'#1f1e23',13,'#6e5ea1',1.3)+art('files',58,94,40)+t(108,114,'Session JSON file',18,'#f5f3ef',700)+t(108,137,'~/.rayu/sessions/',13.5,'#abbae3',600,'start',true)+t(286,114,'session_fox_...json',13,'#a5afc8',500,'start',true)+t(286,137,'one file per session  ·  saved continuously',12.5,'#a29d94',500);
    s+=part(0,b0,44,82,656,84,13);
    let b1=rc(44,178,656,58,'#1e1d22',12,'#34323c',1.2)+t(60,212,'"transcript"',14,'#abbae3',600,'start',true)+rc(238,192,120,28,'#232128',7)+t(252,211,'user',12.5,'#e9e7e1',500,'start',true)+rc(368,192,142,28,'#2e2c35',7)+t(382,211,'assistant',12.5,'#ece9e3',500,'start',true)+rc(520,192,102,28,'#222127',7)+t(534,211,'tool',12.5,'#abcce3',500,'start',true)+t(686,212,'full transcript',11.5,'#a29d94',500,'end',true);
    s+=part(1,b1,44,178,656,58,12);
    let b2=rc(44,248,656,58,'#1e1d22',12,'#34323c',1.2)+t(60,282,'"working_directory"',14,'#abbae3',600,'start',true)+pill(268,266,118,28,'/project','#212026','#e1ded7',12.5,'#383540')+t(404,282,'per-project grouping',13,'#e9e7e1',500)+t(686,282,'opens for where you are',11.5,'#a7a298',500,'end',true);
    s+=part(2,b2,44,248,656,58,12);
    let b3=rc(44,318,656,58,'#1e1d22',12,'#34323c',1.2)+t(60,352,'"provider", "model"',14,'#abbae3',600,'start',true)+pill(274,336,108,28,'provider','#212026','#e1ded7',12.5,'#383540')+pill(392,336,88,28,'model','#232128','#ece9e3',12.5,'#6e5ea1')+t(500,352,'who answered the turn',13,'#e9e7e1',500);
    s+=part(3,b3,44,318,656,58,12);
    let b4=rc(44,388,656,58,'#1e1d22',12,'#34323c',1.2)+t(60,422,'"short_name", "status"',14,'#abbae3',600,'start',true)+pill(286,406,100,28,'auth fix','#212026','#e1ded7',12.5,'#383540')+pill(396,406,78,28,'status','#162422','#a1dbc4',12.5,'#385950')+t(490,422,'picker metadata',13,'#e9e7e1',500);
    s+=part(4,b4,44,388,656,58,12);
    let b5=rc(732,178,286,268,'#1e1d22',13,'#37564f',1.3)+art('settings',748,192,40)+t(748,252,'Relocate the tree',18,'#f5f3ef',700)+t(748,276,'Move the whole tree with:',13,'#a5afc8',500)+pill(748,290,134,28,'RAYU_HOME','#162422','#a1dbc4',12.5,'#385950')+pill(748,328,186,28,'RAYU_CONFIG_DIR','#162422','#a1dbc4',12.5,'#385950')+pth('M764 380h44v20h84','#928b7f',1.8)+pth('M808 380v44h84','#928b7f',1.8)+rc(854,368,132,26,'#212026',7)+t(868,386,'sessions',12,'#e9e7e1',500,'start',true)+rc(854,400,132,26,'#212026',7)+t(868,418,'memory + config',12,'#e9e7e1',500,'start',true)+t(748,440,'sessions, memory and config follow.',12,'#a7a298',500);
    s+=part(5,b5,732,178,286,268,13);
    return {kind:'workspace/session-json-file',svg:s,height:500};
  };

  SC['how-instructions-load']=()=>{
    if(m){
      let s=mhead('How instructions load','At session start: later files add, later wins.');
      const r=[['1','PROJECT','AGENTS.md','Repo-wide rules'],['2','PROJECT','RAYU.md','Adds to AGENTS.md'],['3','PROJECT','.rayu/RAYU.md','Rules inside .rayu'],['4','PERSONAL','RAYU.local.md','Keep out of git'],['5','GLOBAL','~/AGENTS.md + ~/.rayu/RAYU.md','Global rules append too']];
      r.forEach((q,k)=>{const y=68+k*108; const c=['#312e38','#35323c','#3b3843','#403d49','#705ea9'][k]; const b=rc(16,y,328,98,c,14,'#898376',1.2)+cir(40,y+24,13,'#1c1b20')+tc(40,y+28.5,q[0],12,'#efede7',700,true)+pill(236,y+12,94,22,q[1],'#1c1b20','#e1ded7',10.5,'#3d3a46')+t(30,y+60,q[2],15,'#f7f6f3',700,'start',true)+t(30,y+84,q[3],13,'#e7e4de',500); s+=part(k,b,16,y,328,98,14); if(k<4)s+=arrow(180,y+98,180,y+106,'#989286',1.8);});
      s+=t(24,642,'Earlier adds  →  later overrides on conflict.',13,'#a5afc8',500)+t(24,664,'Deduplicated by canonical path.',12.5,'#a29d94',500);
      return {kind:'workspace/instruction-load-stack',svg:s,height:690};
    }
    let s=head('How instructions load','Instruction files load in order at session start. Later files add to earlier ones; when two disagree, the later one wins.');
    s+=ln(46,94,46,430,'#898376',2)+pth('M46 430l-6-12h12z','#898376',1,'#898376')+t(34,84,'LOAD ORDER',11.5,'#a29d94',700,'start',true)+t(34,454,'later wins',12,'#b5a3ef',600,'start',true);
    const r=[['1','PROJECT','AGENTS.md','Repo-wide rules'],['2','PROJECT','RAYU.md','Adds to AGENTS.md'],['3','PROJECT','.rayu/RAYU.md','Project rules inside .rayu'],['4','PERSONAL','RAYU.local.md','Keep out of git'],['5','GLOBAL','~/AGENTS.md  +  ~/.rayu/RAYU.md','Global rules append too']];
    r.forEach((q,k)=>{const x=64+k*12, y=88+k*74, w=716-k*12; const c=['#2f2d36','#33313b','#393641','#3d3a46','#6c5ca3'][k]; let b=rc(x,y,w,64,c,12,'#898376',1.2)+cir(x+32,y+32,15,'#1b1a1f')+tc(x+32,y+37,q[0],13.5,'#f4f3ef',700,true)+pill(x+64,y+11,94,22,q[1],'#1b1a1f','#e1ded7',10.5,'#3d3a46')+t(x+64,y+52,q[2],16,'#f7f6f3',700,'start',true)+t(x+w-18,y+37,q[3],13,'#e6e3dd',500,'end',true); s+=part(k,b,x,y,w,64,12);});
    s+=rc(812,88,232,364,'#1b1a1f',14,'#34323c',1.2)+t(828,116,'EFFECTIVE PROMPT',11.5,'#a29d94',700,'start',true)+t(828,148,'Layers stack in order.',15,'#f5f3ef',600)+[0,1,2,3].map((k)=>rc(828,162+k*14,200-k*8,9,['#3d3a45','#6e5ea1','#3e5e67','#37564f'][k],3)).join('')+ln(828,236,1028,236,'#33303a',1)+t(828,262,'CONFLICT EXAMPLE',11.5,'#a29d94',700,'start',true)+t(828,286,'AGENTS.md',12.5,'#a5afc8',600,'start',true)+t(828,304,'"use npm"',13.5,'#e9e7e1',500,'start',true)+pth('M828 316v14','#928b7f',1.8)+pth('M828 330l-5-8h10z','#928b7f',1,'#928b7f')+t(844,326,'later file',11.5,'#a7a298',500,'start',true)+t(828,354,'RAYU.local.md',12.5,'#b9a8f0',600,'start',true)+t(828,372,'"use pnpm"',13.5,'#f7f6f3',600,'start',true)+rc(828,388,200,34,'#222127',8,'#6e5ea1',1.2)+t(842,411,'winner: pnpm',14.5,'#f1efea',700)+t(828,440,'deduped by canonical path',11.5,'#a29d94',500);
    return {kind:'workspace/instruction-load-stack',svg:s,height:490};
  };

  SC['sessions-instruction-content']=()=>{
    if(m){
      let s=mhead('What belongs in AGENTS.md','Commands, architecture, etiquette, style.');
      s+=part(0,rc(16,68,328,72,'#1f1e23',14,'#6e5ea1',1.4)+art('document',28,84,38)+t(78,96,'Instruction file content',16.5,'#f5f3ef',700)+t(78,118,'what earns a line',13,'#a5afc8',500)+pill(238,86,94,24,'AGENTS.md','#232128','#ece9e3',11,'#6e5ea1'),16,68,328,72,14);
      let b1=rc(16,150,328,108,'#1d1c22',14,'#34323c',1.3)+art('terminal',28,166,38)+t(80,178,'Non-obvious commands',16.5,'#f5f3ef',700)+t(80,198,'build, lint, single test',12.5,'#a5afc8',500)+rc(30,212,300,38,'#1b1a1f',7,'#34323c',1)+t(42,228,'cargo build --locked --bin rayu',12.5,'#abbae3',500,'start',true)+t(42,243,'cargo check -p rayucode-tui --lib',12.5,'#abbae3',500,'start',true);
      s+=part(1,b1,16,150,328,108,14);
      let b2=rc(16,268,328,108,'#1d1c22',14,'#34323c',1.3)+art('layers',28,284,38)+t(80,296,'Multi-file architecture',16.5,'#f5f3ef',700)+t(80,316,'takes several files to understand',12.5,'#a5afc8',500)+ln(72,346,112,332,'#928b7f',1.6)+ln(72,346,148,350,'#928b7f',1.6)+ln(112,332,148,350,'#928b7f',1.6)+rc(56,332,28,14,'#2e2c35',4)+rc(100,324,28,14,'#2f2d36',4)+rc(138,344,28,14,'#2f2d35',4);
      s+=part(2,b2,16,268,328,108,14);
      let b3=rc(16,386,328,108,'#1d1c22',14,'#34323c',1.3)+art('git',28,402,38)+t(80,414,'Repo etiquette',16.5,'#f5f3ef',700)+t(80,434,'branch names · commit style · env',12.5,'#a5afc8',500)+pill(30,448,82,24,'branches','#212026','#e9e7e1',11.5,'#383540')+pill(120,448,82,24,'commits','#212026','#e9e7e1',11.5,'#383540')+pill(210,448,86,24,'env vars','#212026','#e9e7e1',11.5,'#383540');
      s+=part(3,b3,16,386,328,108,14);
      let b4=rc(16,504,328,108,'#1d1c22',14,'#34323c',1.3)+art('edit',28,520,38)+t(80,532,'Short style rules',16.5,'#f5f3ef',700)+t(80,552,'only when they differ from defaults',12.5,'#a5afc8',500)+rc(30,566,300,30,'#1b1a1f',7,'#34323c',1)+t(42,586,'No unwrap() in library code.',13,'#abbae3',500,'start',true);
      s+=part(4,b4,16,504,328,108,14);
      let b5=rc(16,622,328,140,'#1d1c22',14,'#654951',1.3)+art('search',28,638,38)+t(80,650,'Leave out the obvious',16.5,'#f5f3ef',700)+t(80,672,'Rayu can discover these:',13,'#a5afc8',500)+['directory listings','standard commands','generic advice'].map((q,k)=>{const y=694+k*20;return cir(36,y-4,3,'#654951')+t(48,y,q,12.5,'#f1c5cd',500)+ln(46,y-4,46+q.length*6.5,y-4,'#e598a4',1.2);}).join('')+t(30,752,'Long files cost tokens every turn.',11.5,'#a7a298',500);
      s+=part(5,b5,16,622,328,140,14);
      return {kind:'workspace/instruction-content',svg:s,height:790};
    }
    let s=head('What belongs in AGENTS.md','Non-obvious commands, multi-file architecture, repo etiquette and short style rules. Leave out what Rayu can discover.');
    s+=rc(40,82,572,372,'#1b1a1f',14,'#34323c',1.3);
    let b0=rc(54,92,544,52,'#1f1e23',11,'#6e5ea1',1.3)+art('document',64,100,32)+t(104,116,'Instruction file content',18,'#f5f3ef',700)+t(104,134,'what earns a line',12,'#a5afc8',500)+pill(448,100,136,28,'AGENTS.md','#232128','#ece9e3',12,'#6e5ea1');
    s+=part(0,b0,54,92,544,52,11);
    let b1=rc(54,154,544,60,'#1e1d22',11,'#34323c',1.1)+art('terminal',64,164,28)+t(100,180,'Non-obvious commands',14.5,'#f5f3ef',700)+t(100,198,'build, lint, single test',11.5,'#a5afc8',500)+rc(272,164,312,42,'#1b1a1f',7,'#34323c',1)+t(282,181,'cargo build --locked --bin rayu',12,'#abbae3',500,'start',true)+t(282,198,'cargo check -p rayucode-tui --lib',12,'#abbae3',500,'start',true);
    s+=part(1,b1,54,154,544,60,11);
    let b2=rc(54,222,544,58,'#1e1d22',11,'#34323c',1.1)+art('layers',64,232,30)+t(102,248,'Multi-file architecture',15.5,'#f5f3ef',700)+t(102,267,'needs several files to understand',12,'#a5afc8',500)+ln(366,258,402,242,'#928b7f',1.6)+ln(366,258,434,258,'#928b7f',1.6)+ln(402,242,434,258,'#928b7f',1.6)+rc(350,248,28,14,'#2e2c35',4)+rc(388,236,28,14,'#2f2d36',4)+rc(424,252,28,14,'#2f2d35',4)+rc(470,238,114,24,'#212026',6)+t(480,254,'architecture',11.5,'#e9e7e1',500,'start',true);
    s+=part(2,b2,54,222,544,58,11);
    let b3=rc(54,288,544,58,'#1e1d22',11,'#34323c',1.1)+art('git',64,298,30)+t(102,314,'Repo etiquette',15.5,'#f5f3ef',700)+t(102,333,'branch names, commit style, env vars',12,'#a5afc8',500)+pill(314,296,88,26,'branches','#212026','#e9e7e1',12,'#383540')+pill(410,296,88,26,'commits','#212026','#e9e7e1',12,'#383540')+pill(506,296,76,26,'env','#212026','#e9e7e1',12,'#383540');
    s+=part(3,b3,54,288,544,58,11);
    let b4=rc(54,354,544,62,'#1e1d22',11,'#34323c',1.1)+art('edit',64,366,30)+t(102,382,'Short style rules',15.5,'#f5f3ef',700)+t(102,401,'only if they differ from defaults',12,'#a5afc8',500)+rc(306,370,276,32,'#1b1a1f',7,'#34323c',1)+t(318,391,'No unwrap() in library code.',13,'#abbae3',500,'start',true);
    s+=part(4,b4,54,354,544,62,11);
    let b5=rc(636,82,404,372,'#1e1d22',14,'#654951',1.3)+art('search',652,96,40)+t(702,118,'Leave out the obvious',18.5,'#f5f3ef',700)+t(652,146,'Rayu can discover these on its own:',13.5,'#a5afc8',500)+['directory listings','standard commands','generic advice'].map((q,k)=>{const y=184+k*46;return rc(652,y-22,370,36,'#1b1a1f',8,'#372e38',1)+t(668,y,q,14.5,'#cbc0cd',500)+ln(666,y-5,666+q.length*7.4,y-5,'#e598a4',1.6);}).join('')+ln(652,334,1020,334,'#372e38',1)+t(652,362,'WHY IT MATTERS',11.5,'#b58f9d',700,'start',true)+t(652,386,'A long instruction file costs tokens',14,'#e9e7e1',500)+t(652,407,'every turn and receives less attention.',14,'#e9e7e1',500)+t(652,432,'Keep it short, specific and useful.',13,'#a5afc8',500);
    s+=part(5,b5,636,82,404,372,14);
    return {kind:'workspace/instruction-content',svg:s,height:500};
  };

  SC['sessions-prompt-overlays']=()=>{
    if(m){
      let s=mhead('Prompt overlay files','Two optional overlays append prompt text.');
      s+=part(0,rc(16,68,328,72,'#1f1e23',14,'#6e5ea1',1.4)+art('document',28,84,38)+t(78,96,'Prompt overlays',16.5,'#f5f3ef',700)+t(78,118,'extra system prompt text',13,'#a5afc8',500),16,68,328,72,14);
      let b1=rc(16,152,328,112,'#1d1c22',14,'#34323c',1.3)+art('folder',28,170,38)+t(80,182,'Project overlay',16.5,'#f5f3ef',700)+t(80,204,'.rayu/prompt-overlay.md',13,'#abbae3',600,'start',true)+rc(30,220,300,26,'#1b1a1f',6,'#34323c',1)+t(42,237,'project-specific prompt text appended',12,'#e9e7e1',500,'start',true);
      s+=part(1,b1,16,152,328,112,14);
      let b2=rc(16,276,328,112,'#1d1c22',14,'#34323c',1.3)+art('globe',28,294,38)+t(80,306,'Global overlay',16.5,'#f5f3ef',700)+t(80,328,'~/.rayu/prompt-overlay.md',13,'#abbae3',600,'start',true)+rc(30,344,300,26,'#1b1a1f',6,'#34323c',1)+t(42,361,'global prompt text appended',12,'#e9e7e1',500,'start',true);
      s+=part(2,b2,16,276,328,112,14);
      let b3=rc(16,400,328,120,'#1d1c22',14,'#61523b',1.3)+art('layers',28,416,38)+t(80,428,'Not instructions',16.5,'#f5f3ef',700)+t(30,462,'Appended to the system prompt, not',13,'#e9e7e1',500)+t(30,482,'overriding rules in the same sense.',13,'#e9e7e1',500)+t(30,504,'Instructions are rules; overlays add text.',12,'#a5afc8',500);
      s+=part(3,b3,16,400,328,120,14);
      let b4=rc(16,532,328,158,'#1d1c22',14,'#37564f',1.3)+art('link',28,548,38)+t(80,560,'Symlink dedupe',16.5,'#f5f3ef',700)+t(80,582,'canonical path check',13,'#a5afc8',500)+rc(30,596,116,28,'#1b1a1f',7,'#34323c',1)+t(42,615,'path A',12,'#e9e7e1',500,'start',true)+rc(30,632,116,28,'#1b1a1f',7,'#34323c',1)+t(42,651,'symlink B',12,'#e9e7e1',500,'start',true)+pth('M146 610h30v26h30','#928b7f',1.8)+pth('M146 646h30v-10h30','#928b7f',1.8)+rc(206,616,126,50,'#162422',9,'#385950',1.2)+t(218,638,'one canonical path',11.5,'#a1dbc4',600,'start',true)+t(218,656,'loads once',12,'#a1dbc4',500,'start',true)+t(30,680,'A symlink cannot load the same content twice.',12,'#a29d94',500);
      s+=part(4,b4,16,532,328,158,14);
      return {kind:'workspace/prompt-overlays',svg:s,height:720};
    }
    let s=head('Prompt overlay files','Two optional overlays append prompt text without becoming instructions in the hierarchy.');
    let b0=rc(54,92,646,50,'#1f1e23',11,'#6e5ea1',1.3)+art('document',64,100,32)+t(104,116,'Prompt overlays',18,'#f5f3ef',700)+t(104,134,'extra appended system prompt text',12,'#a5afc8',500)+pill(494,102,190,28,'not instruction files','#232128','#ece9e3',12,'#6e5ea1');
    s+=part(0,b0,54,92,646,50,11);
    let b1=rc(54,156,646,80,'#1e1d22',12,'#34323c',1.2)+art('folder',66,170,38)+t(114,190,'Project overlay',17.5,'#f5f3ef',700)+t(114,213,'.rayu/prompt-overlay.md',13.5,'#abbae3',600,'start',true)+t(420,190,'project-specific prompt text',13.5,'#a5afc8',500)+rc(420,200,264,22,'#1b1a1f',5,'#34323c',1)+ln(430,211,670,211,'#888277',2)+ln(430,216,630,216,'#3c3945',2);
    s+=part(1,b1,54,156,646,80,12);
    let b2=rc(54,250,646,80,'#1e1d22',12,'#34323c',1.2)+art('globe',66,264,38)+t(114,284,'Global overlay',17.5,'#f5f3ef',700)+t(114,307,'~/.rayu/prompt-overlay.md',13.5,'#abbae3',600,'start',true)+t(420,284,'global prompt text',13.5,'#a5afc8',500)+rc(420,294,264,22,'#1b1a1f',5,'#34323c',1)+ln(430,305,670,305,'#888277',2)+ln(430,310,644,310,'#3c3945',2);
    s+=part(2,b2,54,250,646,80,12);
    let b3=rc(54,344,646,84,'#1f1d23',12,'#6f634a',1.3)+art('layers',66,360,38)+t(114,380,'Not instructions',17.5,'#ecdab3',700)+t(114,404,'Appended to the system prompt, not overriding rules in the same sense.',13,'#d4cbb8',500)+t(114,423,'The six instruction files are rules; overlays just add prompt text.',12.5,'#aaa18e',500);
    s+=part(3,b3,54,344,646,84,12);
    let b4=rc(742,156,298,200,'#1e1d22',13,'#37564f',1.3)+art('link',756,168,38)+t(804,190,'Symlink dedupe',18,'#f5f3ef',700)+t(804,212,'canonical path check',13,'#a5afc8',500)+rc(756,232,112,28,'#1b1a1f',7,'#34323c',1)+t(768,251,'path A',12.5,'#e9e7e1',500,'start',true)+rc(756,270,112,28,'#1b1a1f',7,'#34323c',1)+t(768,289,'symlink B',12.5,'#e9e7e1',500,'start',true)+pth('M872 246h26v22h28','#928b7f',1.8)+pth('M872 284h26v-16h28','#928b7f',1.8)+rc(926,246,98,42,'#162422',8,'#385950',1.2)+t(938,265,'load once',12.5,'#a1dbc4',600,'start',true)+t(938,281,'one target',11.5,'#95ccbe',500,'start',true)+t(756,332,'A symlink cannot load the same file twice.',12.5,'#a5afc8',500);
    s+=part(4,b4,742,156,298,200,13);
    s+=rc(742,374,298,80,'#1c1b21',12,'#34323c',1.2)+t(758,400,'Both overlays are optional.',14,'#efede7',600)+t(758,422,'They append after the assembled prompt.',13,'#a5afc8',500)+t(758,440,'Remove them to return to the base prompt.',12.5,'#a29d94',500);
    return {kind:'workspace/prompt-overlays',svg:s,height:500};
  };

  SC['sessions-memory-cli']=()=>{
    if(m){
      let s=mhead('Manage auto-memory store','Inspect, filter, search, export or import ~/.rayu/memory.');
      s+=part(0,rc(16,68,328,64,'#1f1e23',14,'#6e5ea1',1.4)+art('memory',26,82,40)+t(78,98,'rayu memory',17,'#f5f3ef',700)+t(78,119,'~/.rayu/memory store',13,'#abbae3',500,'start',true),16,68,328,64,14);
      const r=[['rayu memory stats','Store statistics','totals by scope + tag'],['rayu memory list -s global -t build','List with filters','scope and tag filters'],['rayu memory search "test command"','Search the store','find notes by query'],['rayu memory export memories.json -s all','Export memories','write notes to a JSON file'],['rayu memory import memories.json -s project','Import memories','bring notes into a scope']];
      r.forEach((q,k)=>{const y=144+k*112; let b=rc(16,y,328,102,'#1d1c22',14,'#34323c',1.3)+sec(36,y+26,k+1,'#967fe0')+t(58,y+31,q[1],16.5,'#f5f3ef',700); if(k===4){b+=rc(30,y+42,300,36,'#19181d',6,'#34323c',1)+t(42,y+57,'$ rayu memory import',12,'#abbae3',600,'start',true)+t(42,y+72,'  memories.json -s project',12,'#abbae3',600,'start',true);}else{b+=rc(30,y+44,300,26,'#19181d',6,'#34323c',1)+t(42,y+61,'$ '+q[0],12,'#abbae3',600,'start',true);} b+=t(30,y+92,q[2],12.5,'#a5afc8',500); s+=part(k+1,b,16,y,328,102,14);});
      return {kind:'workspace/memory-cli',svg:s,height:720};
    }
    let s=head('Manage auto-memory store','Inspect, filter, search, export and import the per-project notes under ~/.rayu/memory.');
    s+=chrome(40,82,616,372,'Terminal  ·  rayu memory');
    let b0=art('memory',54,121,18)+t(80,135,'rayu memory',15.5,'#f5f3ef',700)+t(208,135,'~/.rayu/memory',13,'#abbae3',600,'start',true)+pill(522,119,118,22,'per project','#232128','#ece9e3',11.5,'#6e5ea1');
    s+=part(0,b0,52,118,592,24,8);
    let b1=rc(52,144,592,44,'#1b1a1f',8,'#322f39',1)+t(64,164,'$ rayu memory stats',13.5,'#abbae3',600,'start',true)+rc(322,154,108,8,'#312f38',4)+rc(322,154,74,8,'#967fe0',4)+rc(440,154,110,8,'#312f38',4)+rc(440,154,58,8,'#5fa6c5',4)+t(560,166,'store totals',11.5,'#a29d94',500);
    s+=part(1,b1,52,144,592,44,8);
    let b2=rc(52,196,592,66,'#1b1a1f',8,'#322f39',1)+t(64,216,'$ rayu memory list -s global -t build',13.5,'#abbae3',600,'start',true)+t(64,237,'note 1  ·  build      note 2  ·  test command',12.5,'#e9e7e1',500,'start',true)+t(64,253,'filtered by scope  -s global   and tag  -t build',11.5,'#a29d94',500);
    s+=part(2,b2,52,196,592,66,8);
    let b3=rc(52,270,592,54,'#1b1a1f',8,'#938d80',1.2)+t(64,290,'$ rayu memory search "test command"',13.5,'#abbae3',600,'start',true)+rc(64,298,384,20,'#232128',5)+t(74,312,'match  ·  how to run the single test',12,'#ece9e3',500,'start',true)+t(466,312,'search result',11.5,'#a29d94',500);
    s+=part(3,b3,52,270,592,54,8);
    let b4=rc(52,332,592,44,'#1b1a1f',8,'#322f39',1)+t(64,352,'$ rayu memory export memories.json -s all',13.5,'#abbae3',600,'start',true)+pill(502,338,126,26,'saved to file','#162422','#a1dbc4',11.5,'#385950');
    s+=part(4,b4,52,332,592,44,8);
    let b5=rc(52,384,592,50,'#1b1a1f',8,'#322f39',1)+t(64,404,'$ rayu memory import memories.json -s project',13.5,'#abbae3',600,'start',true)+t(64,423,'notes merged into the project scope',12,'#a5afc8',500)+pill(502,394,126,26,'import ready','#162422','#a1dbc4',11.5,'#385950');
    s+=part(5,b5,52,384,592,50,8);
    s+=rc(684,82,356,372,'#1b1a1f',14,'#34323c',1.2)+art('folder',700,94,38)+t(748,116,'Memory store',18,'#f5f3ef',700)+t(700,154,'LOADED SELECTIVELY',11.5,'#a29d94',700,'start',true)+['project notes','commands that worked','files that matter','corrections you made'].map((q,k)=>{const y=174+k*38;return rc(700,y,322,30,'#1e1d22',8,k===0?'#6e5ea1':'#312f38',1)+cir(716,y+15,4,k===0?'#967fe0':'#403d49')+t(730,y+20,q,13.5,k===0?'#f7f6f3':'#e9e7e1',500);}).join('')+ln(700,344,1022,344,'#33303a',1)+t(700,370,'Turn it off for one session',14,'#f5f3ef',600)+pill(700,382,104,28,'/memory off','#212026','#e1ded7',12,'#383540')+pill(814,382,100,28,'/memory on','#212026','#e1ded7',12,'#383540')+t(700,434,'[features] memory = false disables it by default.',12,'#a29d94',500,'start',true);
    return {kind:'workspace/memory-cli',svg:s,height:500};
  };

  SC['sessions-memory-suffix']=()=>{
    if(m){
      let s=mhead('How recalled memory lands','Request-only suffix by default; transcript stays clean.');
      s+=part(0,rc(16,68,328,118,'#1e1d22',14,'#6e5ea1',1.3)+art('memory',28,84,38)+t(78,96,'Auto-memory loads',16.5,'#f5f3ef',700)+t(78,118,'per-project notes',13,'#a5afc8',500)+t(30,148,'commands · files · corrections',12.5,'#abbae3',500)+rc(30,158,300,16,'#1b1a1f',5,'#34323c',1)+t(42,171,'loaded selectively from ~/.rayu/memory',11.5,'#a7a298',500),16,68,328,118,14);
      let b1=rc(16,198,328,156,'#1e1d22',14,'#938d80',1.3)+t(30,222,'Injected as suffix',16.5,'#f5f3ef',700)+pill(224,208,106,24,'request-only','#232128','#ece9e3',11,'#6e5ea1')+t(30,246,'MODEL REQUEST',10.5,'#a29d94',700,'start',true)+rc(30,256,300,42,'#1b1a1f',8,'#34323c',1)+t(42,276,'conversation messages',13,'#e9e7e1',500,'start',true)+ln(42,284,242,284,'#898376',3)+pth('M42 302v10','#928b7f',2,'none','3 4')+rc(30,310,300,32,'#222127',8,'#7664ae',1.3)+t(42,330,'recalled memory suffix',13.5,'#f1efea',600,'start',true)+t(220,330,'attached last',11.5,'#b5a3ef',500);
      s+=part(1,b1,16,198,328,156,14);
      let b2=rc(16,366,328,134,'#1e1d22',14,'#37564f',1.3)+art('document',28,382,36)+t(78,396,'Transcript stays clean',16.5,'#f5f3ef',700)+t(78,418,'memory is not saved in history',13,'#a5afc8',500)+rc(30,432,300,38,'#1b1a1f',8,'#34323c',1)+t(42,448,'user message',12.5,'#e9e7e1',500,'start',true)+t(42,462,'assistant reply',12.5,'#e9e7e1',500,'start',true)+t(30,490,'no recalled suffix recorded by default',12.5,'#a1dbc4',500);
      s+=part(2,b2,16,366,328,134,14);
      let b3=rc(16,512,328,154,'#1e1d22',14,'#61523b',1.3)+art('settings',28,528,36)+t(78,542,'Persist if wanted',16.5,'#f5f3ef',700)+t(78,564,'persist_memory_injections = true',11.5,'#e5c896',600,'start',true)+rc(30,578,300,32,'#1b1a1f',8,'#34323c',1)+t(42,598,'false  →  request-only suffix',12.5,'#e9e7e1',500,'start',true)+rc(30,616,300,32,'#26221c',8,'#61523b',1.2)+t(42,636,'true   →  recorded in transcript',12.5,'#e5c896',600,'start',true)+t(30,658,'Opt in when you want recall kept in history.',11.5,'#a7a298',500);
      s+=part(3,b3,16,512,328,154,14);
      return {kind:'workspace/memory-suffix',svg:s,height:700};
    }
    let s=head('How recalled memory lands','Recalled memory is injected as a request-only suffix by default, so the transcript stays clean.');
    let b0=rc(40,106,220,330,'#1e1d22',13,'#6e5ea1',1.3)+art('memory',56,120,42)+t(56,186,'Auto-memory loads',18,'#f5f3ef',700)+t(56,210,'per-project notes',13.5,'#a5afc8',500)+['commands that worked','files that matter','what you corrected'].map((q,k)=>{const y=240+k*38;return rc(56,y,188,30,'#1b1a1f',7,k===0?'#36343e':'#232128',1)+cir(70,y+15,4,k===0?'#967fe0':'#403d49')+t(84,y+20,q,12.5,'#e9e7e1',500);}).join('')+t(56,386,'~/.rayu/memory',12.5,'#abbae3',500,'start',true)+t(56,408,'loaded selectively',12,'#a29d94',500);
    s+=part(0,b0,40,106,220,330,13);
    let b1=rc(292,92,420,224,'#1e1d22',13,'#938d80',1.4)+t(310,122,'Injected as suffix',18.5,'#f5f3ef',700)+pill(522,104,172,28,'request-only default','#232128','#ece9e3',12,'#6e5ea1')+t(310,150,'MODEL REQUEST',11,'#a29d94',700,'start',true)+rc(310,160,384,72,'#1b1a1f',9,'#34323c',1)+t(326,188,'conversation messages',14,'#e9e7e1',600)+ln(326,200,650,200,'#898376',4)+ln(326,214,598,214,'#3b3843',4)+pth('M432 234v14','#928b7f',2,'none','3 4')+pth('M432 248l-5-8h10z','#928b7f',1,'#928b7f')+rc(350,264,344,38,'#222127',9,'#7664ae',1.3)+t(366,288,'recalled memory suffix',14.5,'#f1efea',700)+t(598,288,'attached last',12,'#b5a3ef',500);
    s+=part(1,b1,292,92,420,224,13);
    let b2=rc(292,332,420,132,'#1e1d22',13,'#37564f',1.3)+art('document',308,346,38)+t(358,366,'Transcript stays clean',18,'#f5f3ef',700)+t(358,388,'the request-only suffix is not saved',13,'#a5afc8',500)+rc(310,404,220,30,'#1b1a1f',7,'#34323c',1)+t(322,424,'user message',12.5,'#e9e7e1',500,'start',true)+rc(310,440,220,18,'#1b1a1f',7)+t(322,453,'assistant reply',12.5,'#e9e7e1',500,'start',true)+pill(550,400,144,28,'not in history','#162422','#a1dbc4',11.5,'#385950')+t(550,448,'recorded conversation',11.5,'#a29d94',500);
    s+=part(2,b2,292,332,420,132,13);
    let b3=rc(742,92,298,372,'#1e1d22',13,'#61523b',1.3)+art('settings',756,106,38)+t(804,128,'Persist if wanted',18,'#f5f3ef',700)+t(804,150,'opt recalled memory into history',13,'#a5afc8',500)+rc(760,170,262,34,'#1b1a1f',8,'#34323c',1)+t(772,192,'persist_memory_injections',12.5,'#e5c896',600,'start',true)+rc(760,220,262,54,'#222127',9,'#34313b',1)+t(774,242,'false  (default)',12.5,'#e9e7e1',600)+t(774,262,'request-only suffix',12.5,'#a5afc8',500)+pth('M798 274v18','#928b7f',1.8)+pth('M798 292l-5-8h10z','#928b7f',1,'#928b7f')+rc(760,300,262,62,'#26221c',9,'#61523b',1.3)+t(774,324,'true',13,'#e5c896',700)+t(774,344,'recalled memory is recorded',12.5,'#e1d4bc',500)+t(760,396,'Set it in [features] inside config.toml.',12,'#a7a298',500)+t(760,424,'Request suffix by default keeps the',12.5,'#a5afc8',500)+t(760,442,'transcript focused on conversation.',12.5,'#a5afc8',500);
    s+=part(3,b3,742,92,298,372,13);
    s+=arrow(262,270,286,270,'#928b7f',2.2)+arrow(504,316,504,326,'#928b7f',2,'4 5')+pth('M736 280h-18','#928b7f',1.8,'none','4 5');
    return {kind:'workspace/memory-suffix',svg:s,height:500};
  };

  SC['sessions-where-rules-go']=()=>{
    if(m){
      let s=mhead('Where does it belong?','Rules, config, MCP servers and skills each live in a file.');
      s+=part(0,rc(16,68,328,80,'#1f1e23',14,'#6e5ea1',1.4)+art('search',28,86,38)+t(78,98,'What are you adding?',16.5,'#f5f3ef',700)+t(78,120,'pick the right file by purpose',13,'#a5afc8',500),16,68,328,80,14);
      const r=[['Rules for the model','AGENTS.md / RAYU.md','Use pnpm, not npm. Follow repo style.','document','#6e5ea1'],['TUI, hooks, tools','~/.rayu/config.toml','TUI behavior, hooks, tool exposure.','settings','#37564f'],['Repo MCP servers','./.mcp.json or ./.rayu/mcp.json','MCP servers for this repo.','plug','#37353f'],['Repo skills','.rayu/skills/<name>/SKILL.md','Skills available in this repo.','layers','#3d3a45']];
      r.forEach((q,k)=>{const y=160+k*132; let b=rc(16,y,328,122,'#1d1c22',14,q[4],1.3)+art(q[3],28,y+18,42)+t(82,y+38,q[0],16.5,'#f5f3ef',700)+pill(82,y+48,236,26,q[1],'#212026','#e1ded7',11.5,'#383540')+t(30,y+102,q[2],13,'#a5afc8',500); s+=part(k+1,b,16,y,328,122,14); if(k<3)s+=arrow(180,y+122,180,y+130,'#8c8578',1.8);});
      return {kind:'workspace/rules-routing',svg:s,height:710};
    }
    let s=head('Where does it belong?','Rules the model follows, TUI behavior and tools, repo MCP servers and repo skills each have a different home.');
    let b0=rc(40,184,226,140,'#1f1e23',14,'#6e5ea1',1.4)+art('search',56,198,42)+t(106,220,'What are you',18,'#f5f3ef',700)+t(106,242,'adding?',18,'#f5f3ef',700)+t(56,282,'pick the right file',13.5,'#a5afc8',500)+t(56,302,'by purpose, not habit.',13,'#a29d94',500);
    s+=part(0,b0,40,184,226,140,14);
    let b1=rc(310,84,338,150,'#1e1d22',13,'#6e5ea1',1.3)+art('document',326,96,38)+t(374,116,'Rules for the model',18,'#f5f3ef',700)+pill(326,134,238,28,'AGENTS.md / RAYU.md','#232128','#ece9e3',12.5,'#6e5ea1')+t(326,186,'"use pnpm, not npm"',13.5,'#e9e7e1',500)+t(326,208,'branch names, commit style, required env',12.5,'#a5afc8',500);
    s+=part(1,b1,310,84,338,150,13);
    let b2=rc(674,84,366,150,'#1e1d22',13,'#37564f',1.3)+art('settings',690,96,38)+t(738,116,'TUI, hooks, tools',18,'#f5f3ef',700)+pill(690,134,240,28,'~/.rayu/config.toml','#162422','#a1dbc4',12.5,'#385950')+t(690,186,'TUI behavior and hooks',13.5,'#e9e7e1',500)+t(690,208,'which tools are exposed',12.5,'#a5afc8',500);
    s+=part(2,b2,674,84,366,150,13);
    let b3=rc(310,284,338,150,'#1e1d22',13,'#37353f',1.3)+art('plug',326,296,38)+t(374,316,'Repo MCP servers',18,'#f5f3ef',700)+pill(326,334,154,28,'./.mcp.json','#222127','#abcce3',12.5,'#3a3742')+pill(488,334,150,28,'./.rayu/mcp.json','#222127','#abcce3',11.5,'#3a3742')+t(326,386,'MCP servers for this repository',13.5,'#e9e7e1',500)+t(326,408,'configure them in the repo, not globally',12.5,'#a5afc8',500);
    s+=part(3,b3,310,284,338,150,13);
    let b4=rc(674,284,366,150,'#1e1d22',13,'#3d3a45',1.3)+art('layers',690,296,38)+t(738,316,'Repo skills',18,'#f5f3ef',700)+pill(690,334,128,28,'.rayu/skills/','#201e24','#e5bcd6',12.5,'#654a5d')+pill(826,334,180,28,'<name>/SKILL.md','#201e24','#e5bcd6',12.5,'#654a5d')+t(690,386,'Skills available in this repo',13.5,'#e9e7e1',500)+t(690,408,'loaded from the project skills folder',12.5,'#a5afc8',500);
    s+=part(4,b4,674,284,366,150,13);
    s+=arrow(272,232,304,164,'#928b7f',2.2)+arrow(272,254,304,348,'#928b7f',2.2)+arrow(272,240,668,154,'#928b7f',2.2)+arrow(272,266,668,344,'#928b7f',2.2);
    return {kind:'workspace/rules-routing',svg:s,height:490};
  };

  SC['editor-integrations']=()=>{
    if(m){
      let s=mhead('Editor integrations','Four front doors, one daemon.');
      s+=part(0,rc(16,68,328,112,'#1e1d22',14,'#6e5ea1',1.5)+art('server',28,84,42)+t(82,98,'Shared Rayu daemon',17,'#f5f3ef',700)+t(82,120,'auth · sessions · MCP · skills',13,'#b9a8f0',500)+pill(82,132,166,26,'one local engine','#232128','#ece9e3',12,'#6e5ea1')+t(82,172,'four front doors stay in sync',12,'#a7a298',500),16,68,328,112,14);
      const r=[['RayuCode Desktop','Standalone Electron app','laptop','#5fa6c5','api-bridge'],['VS Code extension','RayuCode.rayucode','code','#967fe0','sidebar + tabs'],['ACP editors','Zed · JetBrains · Neovim','plug','#4eb18d','stdio JSON-RPC'],['Claude bridges','Claude Code + Claude Desktop','link','#c18e38','route via Rayu']];
      r.forEach((q,k)=>{const y=194+k*108; const b=rc(16,y,328,98,'#1d1c22',14,'#34323c',1.3)+art(q[2],28,y+28,42)+t(82,y+34,q[0],16.5,'#f5f3ef',700)+t(82,y+56,q[1],13,'#a5afc8',500)+pill(82,y+68,128,22,q[4],'#212026','#e1ded7',11,'#383540'); s+=part(k+1,b,16,y,328,98,14);});
      return {kind:'workspace/editor-integrations',svg:s,height:680};
    }
    let s=head('Editor integrations','Desktop, VS Code, ACP editors and Claude bridges sit on one shared Rayu daemon.');
    let b0=rc(386,160,308,190,'#1e1d22',16,'#6e5ea1',1.5)+art('server',402,174,48)+t(462,198,'Shared Rayu daemon',19,'#f5f3ef',700)+pill(402,246,196,28,'auth · sessions · MCP','#232128','#ece9e3',12,'#6e5ea1')+t(402,300,'skills · config · settings',13.5,'#a5afc8',500)+t(402,324,'one local engine, four front doors',12.5,'#a29d94',500);
    s+=part(0,b0,386,160,308,190,16);
    let b1=rc(44,92,262,128,'#1e1d22',13,'#34323c',1.3)+art('laptop',58,104,38)+t(108,124,'RayuCode Desktop',18,'#f5f3ef',700)+t(58,160,'Standalone Electron app',13,'#a5afc8',500)+pill(58,170,168,26,'rayu api-bridge','#212026','#e1ded7',12,'#383540')+t(58,212,'shared sessions + settings',12,'#a7a298',500);
    s+=part(1,b1,44,92,262,128,13);
    let b2=rc(774,92,262,128,'#1e1d22',13,'#34323c',1.3)+art('code',788,104,38)+t(838,124,'VS Code extension',18,'#f5f3ef',700)+t(788,160,'RayuCode.rayucode',13,'#a5afc8',500)+pill(788,170,176,26,'Secondary Sidebar + tabs','#212026','#e1ded7',11.5,'#383540')+t(788,212,'same skills, MCP + config',12,'#a7a298',500);
    s+=part(2,b2,774,92,262,128,13);
    let b3=rc(44,316,262,132,'#1e1d22',13,'#34323c',1.3)+art('plug',58,328,38)+t(108,348,'ACP editors',18,'#f5f3ef',700)+t(58,382,'Zed · JetBrains · Neovim',13,'#a5afc8',500)+pill(58,392,188,26,'rayu acp · stdio','#212026','#e1ded7',12,'#383540')+t(58,436,'reuses the shared daemon',12,'#a7a298',500);
    s+=part(3,b3,44,316,262,132,13);
    let b4=rc(774,316,262,132,'#1e1d22',13,'#34323c',1.3)+art('link',788,328,38)+t(838,348,'Claude bridges',18,'#f5f3ef',700)+t(788,382,'Claude Code + Claude Desktop',13,'#a5afc8',500)+pill(788,392,166,26,'route via Rayu','#212026','#e1ded7',12,'#383540')+t(788,436,'Anthropic CLIs, Rayu account',12,'#a7a298',500);
    s+=part(4,b4,774,316,262,132,13);
    s+=arrow(310,172,380,214,'#928b7f',2.2)+arrow(770,172,700,214,'#928b7f',2.2)+arrow(310,356,380,306,'#928b7f',2.2)+arrow(770,356,700,306,'#928b7f',2.2);
    return {kind:'workspace/editor-integrations',svg:s,height:500};
  };

  SC['fix-shift-enter']=()=>{
    if(m){
      let s=mhead('Fix Shift+Enter newlines','Configure the terminal, or use a guaranteed newline.');
      let b0=rc(16,68,328,124,'#1e1d22',14,'#6e5ea1',1.3)+sec(36,94,1,'#967fe0')+t(58,100,'Run terminal setup',16.5,'#f5f3ef',700)+pill(58,112,152,26,'/terminal-setup','#232128','#ece9e3',12,'#6e5ea1')+rc(30,148,300,30,'#19181d',7,'#34323c',1)+t(42,168,'$ rayu  →  /terminal-setup',13,'#abbae3',600,'start',true)+t(30,184,'Configures key reporting automatically.',12.5,'#a5afc8',500);
      s+=part(0,b0,16,68,328,124,14);
      let b1=rc(16,204,328,132,'#1e1d22',14,'#61523b',1.3)+sec(36,230,2,'#c18e38')+t(58,236,'Inside tmux',16.5,'#f5f3ef',700)+t(58,258,'~/.tmux.conf',13,'#e5c896',600,'start',true)+rc(30,268,300,46,'#1b1a1f',7,'#34323c',1)+t(42,284,'set -g extended-keys on',12.5,'#e9e7e1',500,'start',true)+t(42,302,"set -as terminal-features 'xterm*:extkeys'",11.5,'#abbae3',500,'start',true)+t(30,328,'Use when modified keys behave oddly in tmux.',11.5,'#a7a298',500);
      s+=part(1,b1,16,204,328,132,14);
      let b2=rc(16,348,328,110,'#1e1d22',14,'#34323c',1.3)+sec(36,374,3,'#5fa6c5')+t(58,380,'Check shortcuts',16.5,'#f5f3ef',700)+pill(58,390,124,26,'/keys refresh','#212026','#e1ded7',12,'#383540')+t(30,438,'Diagnose terminal, tmux or OS conflicts.',13,'#a5afc8',500);
      s+=part(2,b2,16,348,328,110,14);
      let b3=rc(16,470,328,130,'#1e1d22',14,'#37564f',1.3)+sec(36,496,4,'#4eb18d')+t(58,502,'Fallback newline',16.5,'#f5f3ef',700)+key(30,516,'Alt+Enter',110,34,13)+tc(172,538,'or',12,'#a29d94',500,false)+key(202,516,'\\',44,34,16)+key(254,516,'Enter',66,34,13.5)+t(30,580,'Always inserts a newline in any terminal.',12.5,'#a5afc8',500);
      s+=part(3,b3,16,470,328,130,14);
      s+=rc(16,616,308,0,'#131313',0)+rc(16,616,328,126,'#19181d',14,'#34323c',1)+t(30,640,'rayu  ·  fixed prompt',12,'#a29d94',700,'start',true)+t(30,672,'> line one',14,'#f5f3ef',500,'start',true)+t(30,694,'  line two',14,'#f5f3ef',500,'start',true)+t(30,724,'Shift+Enter now inserts a newline',12.5,'#a1dbc4',500);
      return {kind:'workspace/fix-shift-enter',svg:s,height:770};
    }
    let s=head('Fix Shift+Enter newlines','If Shift+Enter submits your prompt, run /terminal-setup, tune tmux, check shortcuts, or use a guaranteed fallback.');
    s+=chrome(40,84,548,364,'rayu  ·  interactive TUI');
    s+=t(64,144,'> line one',16,'#f5f3ef',500,'start',true)+t(64,174,'  line two',16,'#f5f3ef',500,'start',true)+rc(58,194,508,34,'#251c22',7,'#654951',1)+t(72,217,'Shift+Enter sent the prompt instead of a newline',13.5,'#ecb3bc',500,'start',true)+t(64,266,'/terminal-setup',16,'#abbae3',600,'start',true)+t(64,298,'Configuring key reporting for this terminal...',14,'#a5afc8',500)+t(64,330,'ready: Shift+Enter inserts a newline',14,'#93d0b0',600,'start',true)+rc(58,356,508,74,'#1b1a1f',9,'#34323c',1)+t(72,382,'GUARANTEED FALLBACK',11.5,'#a29d94',700,'start',true)+key(72,394,'Alt+Enter',118,30,13)+tc(214,414,'or',12,'#a29d94',500,false)+key(246,394,'\\',44,30,16)+key(298,394,'Enter',72,30,13.5)+t(388,414,'always inserts a newline',12.5,'#a5afc8',500);
    let b0=rc(616,84,420,94,'#1e1d22',13,'#6e5ea1',1.3)+sec(636,110,1,'#967fe0')+t(660,116,'Run terminal setup',18,'#f5f3ef',700)+pill(660,128,148,28,'/terminal-setup','#232128','#ece9e3',12,'#6e5ea1')+t(822,146,'configures key reporting automatically',12,'#a5afc8',500);
    s+=part(0,b0,616,84,420,94,13);
    let b1=rc(616,190,420,94,'#1e1d22',13,'#61523b',1.3)+sec(636,216,2,'#c18e38')+t(660,222,'Inside tmux',18,'#f5f3ef',700)+rc(660,234,360,40,'#1b1a1f',7,'#34323c',1)+t(672,251,'set -g extended-keys on',12.5,'#e9e7e1',500,'start',true)+t(672,267,"set -as terminal-features 'xterm*:extkeys'",11.5,'#abbae3',500,'start',true);
    s+=part(1,b1,616,190,420,94,13);
    let b2=rc(616,296,420,90,'#1e1d22',13,'#34323c',1.3)+sec(636,322,3,'#5fa6c5')+t(660,328,'Check shortcuts',18,'#f5f3ef',700)+pill(660,340,130,28,'/keys refresh','#212026','#e1ded7',12,'#383540')+t(804,358,'diagnose conflicting keybindings',12.5,'#a5afc8',500);
    s+=part(2,b2,616,296,420,90,13);
    let b3=rc(616,398,420,80,'#1e1d22',13,'#37564f',1.3)+sec(636,424,4,'#4eb18d')+t(660,430,'Fallback newline',17.5,'#f5f3ef',700)+key(660,442,'Alt+Enter',108,30,13)+tc(782,462,'or',12,'#a29d94',500,false)+key(808,442,'\\',40,30,16)+key(856,442,'Enter',68,30,13.5)+t(938,460,'always works',12,'#b5b1a9',500);
    s+=part(3,b3,616,398,420,80,13);
    return {kind:'workspace/fix-shift-enter',svg:s,height:500};
  };

  SC['integrations-acp-editor-profile']=()=>{
    if(m){
      let s=mhead('Choose ACP editor profile','Stdio JSON-RPC, shared daemon access.');
      let b0=rc(16,68,328,112,'#1e1d22',14,'#6e5ea1',1.3)+art('plug',28,84,40)+t(80,98,'Rayu ACP bridge',16.5,'#f5f3ef',700)+t(80,120,'Zed · JetBrains · Neovim',13,'#a5afc8',500)+pill(80,132,188,26,'rayu acp --profile','#232128','#ece9e3',12,'#6e5ea1')+t(80,172,'stdio JSON-RPC  ·  shared daemon',12,'#a7a298',500);
      s+=part(0,b0,16,68,328,112,14);
      let b1=rc(16,192,328,122,'#1d1c22',14,'#34323c',1.3)+sec(36,218,1,'#5fa6c5')+t(58,224,'Standard profile',16.5,'#f5f3ef',700)+pill(218,206,112,24,'core level','#212026','#e1ded7',11.5,'#383540')+t(58,248,'Core ACP prompt/response and',13,'#a5afc8',500)+t(58,268,'workspace capabilities.',13,'#a5afc8',500)+pill(58,280,158,24,'--profile standard','#212026','#abbae3',12,'#383540');
      s+=part(1,b1,16,192,328,122,14);
      let b2=rc(16,326,328,122,'#1d1c22',14,'#6e5ea1',1.3)+sec(36,352,2,'#967fe0')+t(58,358,'Extended profile',16.5,'#f5f3ef',700)+pill(218,340,112,24,'richer tools','#232128','#ece9e3',11.5,'#6e5ea1')+t(58,382,'Adds richer tool and session',13,'#a5afc8',500)+t(58,402,'extensions over standard ACP.',13,'#a5afc8',500)+pill(58,414,158,24,'--profile extended','#232128','#ece9e3',12,'#6e5ea1');
      s+=part(2,b2,16,326,328,122,14);
      let b3=rc(16,460,328,146,'#1d1c22',14,'#37564f',1.3)+sec(36,486,3,'#4eb18d')+t(58,492,'Full profile',16.5,'#f5f3ef',700)+pill(220,474,108,24,'full daemon','#162422','#a1dbc4',11.5,'#385950')+t(58,516,'Exposes full Rayu daemon',13,'#a5afc8',500)+t(58,536,'capabilities over ACP.',13,'#a5afc8',500)+pill(58,548,158,24,'--profile full','#162422','#a1dbc4',12,'#385950')+t(58,590,'Sessions, auth, MCP and skills stay shared.',12,'#a7a298',500);
      s+=part(3,b3,16,460,328,146,14);
      return {kind:'workspace/acp-profiles',svg:s,height:650};
    }
    let s=head('Choose ACP editor profile','Launch rayu acp over stdio JSON-RPC for Zed, JetBrains or Neovim, and choose how much of the shared daemon to expose.');
    s+=rc(36,98,246,312,'#1c1b21',14,'#33303a',1.2)+t(54,126,'ACP EDITOR HOSTS',11.5,'#a29d94',700,'start',true);
    [['Zed','plug'],['JetBrains','code'],['Neovim','terminal']].forEach((q,k)=>{const y=146+k*74;s+=rc(52,y,214,58,k===0?'#232128':'#1e1d22',10,k===0?'#3b3843':'#34323c',1)+art(q[1],64,y+10,38)+t(114,y+28,q[0],16,'#f5f3ef',600)+t(114,y+46,'editor / plugin',11.5,'#a7a298',500);});
    s+=t(54,388,'any ACP-compatible host',12.5,'#a5afc8',500);
    let b0=rc(314,98,190,312,'#1e1d22',14,'#6e5ea1',1.4)+art('plug',332,112,38)+t(332,174,'Rayu ACP',17.5,'#f5f3ef',700)+t(332,196,'bridge',17.5,'#f5f3ef',700)+pill(326,208,166,26,'rayu acp','#232128','#ece9e3',12,'#6e5ea1')+pth('M328 266h162','#928b7f',2)+pth('M490 266l-12-6v12z','#928b7f',1,'#928b7f')+pth('M490 288h-162','#5fa6c5',2)+pth('M328 288l12-6v12z','#5fa6c5',1,'#5fa6c5')+t(336,320,'stdio JSON-RPC',13,'#e9e7e1',600,'start',true)+t(336,342,'--profile extended',12.5,'#abbae3',500,'start',true)+t(336,368,'shared daemon',12,'#a5afc8',500)+t(336,388,'auth + sessions + MCP',11.5,'#a29d94',500);
    s+=part(0,b0,314,98,190,312,14);
    s+=arrow(292,200,308,220,'#928b7f',2)+arrow(292,270,308,256,'#928b7f',2);
    let b1=rc(540,86,500,100,'#1e1d22',13,'#34323c',1.3)+sec(562,116,1,'#5fa6c5')+t(588,122,'Standard profile',18,'#f5f3ef',700)+t(588,146,'Core ACP prompt/response and workspace capabilities.',13,'#a5afc8',500)+pill(588,156,166,24,'--profile standard','#212026','#e1ded7',12,'#383540')+[0,1,2].map((k)=>rc(906+k*30,108,20,8,k<1?'#5fa6c5':'#312f38',3)).join('');
    s+=part(1,b1,540,86,500,100,13);
    let b2=rc(580,200,460,100,'#1e1d22',13,'#6e5ea1',1.4)+sec(602,230,2,'#967fe0')+t(628,236,'Extended profile',18,'#f5f3ef',700)+t(628,260,'Adds richer tool and session extensions.',13,'#a5afc8',500)+pill(628,270,166,24,'--profile extended','#232128','#ece9e3',12,'#6e5ea1')+[0,1,2].map((k)=>rc(886+k*30,222,20,8,k<2?'#967fe0':'#312f38',3)).join('');
    s+=part(2,b2,580,200,460,100,13);
    let b3=rc(620,314,420,100,'#1e1d22',13,'#37564f',1.3)+sec(642,344,3,'#4eb18d')+t(668,350,'Full profile',18,'#f5f3ef',700)+t(668,374,'Exposes full Rayu daemon capabilities.',13,'#a5afc8',500)+pill(668,384,140,24,'--profile full','#162422','#a1dbc4',12,'#385950')+[0,1,2].map((k)=>rc(886+k*30,336,20,8,'#4eb18d',3)).join('');
    s+=part(3,b3,620,314,420,100,13);
    s+=ln(528,138,528,362,'#3d3a46',2)+[138,250,364].map((y)=>cir(528,y,5,'#967fe0')).join('')+t(538,442,'ACP sessions reuse your ~/.rayu auth, sessions, MCP servers and skills.',12.5,'#a7a298',500);
    return {kind:'workspace/acp-profiles',svg:s,height:490};
  };

  SC['integrations-terminal-emulator-picker']=()=>{
    if(m){
      let s=mhead('Pick a terminal emulator','Any ANSI terminal works.');
      let b0=rc(16,68,328,136,'#1e1d22',14,'#6e5ea1',1.3)+art('terminal',28,84,40)+t(80,98,'ANSI terminal support',16.5,'#f5f3ef',700)+t(80,120,'adapts to width + color depth',13,'#a5afc8',500)+rc(30,134,300,28,'#19181d',7,'#34323c',1)+t(42,153,'$ rayu',13,'#abbae3',600,'start',true)+[['#df7e88',0],['#dfb87e',1],['#65ba8d',2],['#5fa6c5',3],['#967fe0',4]].map((q)=>rc(30+q[1]*34,172,24,10,q[0],4)).join('')+t(30,198,'width  ·  color  ·  Unicode',12,'#a7a298',500);
      s+=part(0,b0,16,68,328,136,14);
      let b1=rc(16,216,328,136,'#1d1c22',14,'#34323c',1.3)+art('keyboard',28,232,38)+t(80,246,'Shift+Enter keys',16.5,'#f5f3ef',700)+t(80,268,'enhanced key reporting',12.5,'#a5afc8',500)+pill(30,280,68,24,'iTerm2','#212026','#e9e7e1',12,'#383540')+pill(106,280,60,24,'Kitty','#212026','#e9e7e1',12,'#383540')+pill(174,280,76,24,'WezTerm','#212026','#e9e7e1',12,'#383540')+pill(30,310,76,24,'Ghostty','#212026','#e9e7e1',12,'#383540')+pill(114,310,108,24,'VS Code term','#212026','#e9e7e1',11.5,'#383540')+pill(230,310,102,24,'Windows','#212026','#e9e7e1',11.5,'#383540');
      s+=part(1,b1,16,216,328,136,14);
      let b2=rc(16,364,328,146,'#1d1c22',14,'#34323c',1.3)+art('image',28,380,38)+t(80,394,'Truecolor and Khmer',16.5,'#f5f3ef',700)+t(80,416,'crisp Unicode + color',12.5,'#a5afc8',500)+['Kitty','WezTerm','Ghostty','iTerm2','Windows','GNOME'].map((q,k)=>pill(30+(k%3)*98,430+Math.floor(k/3)*32,88,24,q,'#212026','#e9e7e1',11.5,'#383540')).join('')+t(30,494,'modern GNOME Terminal also supported',12,'#a7a298',500);
      s+=part(2,b2,16,364,328,146,14);
      let b3=rc(16,522,328,130,'#1d1c22',14,'#37564f',1.3)+art('layers',28,538,38)+t(80,552,'Long-lived sessions',16.5,'#f5f3ef',700)+t(80,574,'daemon or optional tmux',13,'#a5afc8',500)+rc(30,588,130,32,'#212026',8)+t(42,609,'daemon',12.5,'#a1dbc4',600,'start',true)+pill(172,588,86,32,'tmux','#162422','#a1dbc4',12,'#385950')+t(30,638,'Closing the terminal does not kill work.',12,'#a7a298',500);
      s+=part(3,b3,16,522,328,130,14);
      return {kind:'workspace/terminal-picker',svg:s,height:690};
    }
    let s=head('Pick a terminal emulator','Rayu fits any ANSI terminal. These add enhanced keys, truecolor, crisp Unicode and Khmer rendering.');
    let b0=rc(40,84,320,352,'#1e1d22',14,'#6e5ea1',1.3)+art('terminal',56,98,42)+t(108,122,'ANSI terminal support',18,'#f5f3ef',700)+t(56,166,'adapts automatically to screen width',13.5,'#a5afc8',500)+t(56,188,'and color depth',13.5,'#a5afc8',500)+rc(56,208,288,74,'#19181d',9,'#34323c',1)+t(70,234,'$ rayu',15,'#abbae3',600,'start',true)+t(70,258,'> theme  ·  width  ·  color',13,'#e9e7e1',500,'start',true)+pth('M70 300h260','#928b7f',2)+pth('M70 300l10-5v10zM330 300l-10-5v10z','#928b7f',1,'#928b7f')+t(70,330,'screen width',12.5,'#a7a298',500,'start',true)+t(270,330,'color depth',12.5,'#a7a298',500,'start',true)+['#df7e88','#dfb87e','#65ba8d','#5fa6c5','#967fe0','#d782af'].map((c,k)=>rc(56+k*40,354,30,14,c,4)).join('')+t(56,400,'any ANSI terminal emulator',13,'#a5afc8',500);
    s+=part(0,b0,40,84,320,352,13);
    let b1=rc(388,84,656,108,'#1e1d22',13,'#34323c',1.3)+art('keyboard',402,96,38)+t(452,116,'Shift+Enter keys',18,'#f5f3ef',700)+t(618,116,'enhanced keys',13,'#a5afc8',500)+key(402,126,'Shift+Enter',142,30,13)+['iTerm2','Kitty','WezTerm','Ghostty'].map((q,k)=>{const ws=[64,54,72,68]; let x=560; for(let j=0;j<k;j++)x+=ws[j]+8; return pill(x,127,ws[k],28,q,'#212026','#e9e7e1',11.5,'#383540');}).join('')+pill(560,157,118,24,'VS Code terminal','#212026','#e9e7e1',11.5,'#383540')+pill(686,157,132,24,'Windows Terminal','#212026','#e9e7e1',11.5,'#383540');
    s+=part(1,b1,388,84,656,108,13);
    let b2=rc(388,204,656,100,'#1e1d22',13,'#34323c',1.3)+art('image',402,216,38)+t(452,236,'Truecolor and Khmer',18,'#f5f3ef',700)+['#5fa6c5','#967fe0','#4eb18d','#c18e38'].map((c,k)=>rc(704+k*26,226,18,10,c,4)).join('')+t(816,236,'crisp Unicode + color',13,'#a5afc8',500)+['Kitty','WezTerm','Ghostty','iTerm2','Windows Terminal','GNOME Terminal'].map((q,k)=>{const ws=[58,68,68,62,130,112]; let x=452; for(let j=0;j<k;j++)x+=ws[j]+8; return pill(x,254,ws[k],26,q,'#212026','#e9e7e1',11.5,'#383540');}).join('');
    s+=part(2,b2,388,204,656,100,13);
    let b3=rc(388,316,656,128,'#1e1d22',13,'#37564f',1.3)+art('layers',402,328,38)+t(452,348,'Long-lived sessions',18,'#f5f3ef',700)+t(452,370,'The daemon already keeps sessions running after quit.',13.5,'#a5afc8',500)+rc(452,384,128,32,'#212026',8,'#36333d',1)+t(466,405,'TUI client',12.5,'#e9e7e1',500,'start',true)+pth('M588 400h44','#928b7f',2)+pth('M632 400l-9-5v10z','#928b7f',1,'#928b7f')+rc(642,384,166,32,'#162422',8,'#385950',1)+t(656,405,'daemon keeps work',12.5,'#a1dbc4',600,'start',true)+pill(824,386,104,28,'tmux optional','#212026','#e1ded7',11.5,'#383540')+pill(938,386,92,28,'reattach','#232128','#ece9e3',12,'#6e5ea1');
    s+=part(3,b3,388,316,656,128,13);
    return {kind:'workspace/terminal-picker',svg:s,height:500};
  };

  SC['integrations-terminal-reattach-daemon']=()=>{
    if(m){
      let s=mhead('Reattach after terminal close','Closing the terminal does not kill background work.');
      let b0=rc(16,68,328,116,'#1e1d22',14,'#654951',1.3)+art('terminal',28,84,38)+t(78,98,'Close the terminal',16.5,'#f5f3ef',700)+t(78,120,'TUI client exits',13,'#ecb3bc',500)+rc(30,136,300,30,'#19181d',7,'#34323c',1)+t(42,156,'$ exit   ·   window closes',12.5,'#abbae3',500,'start',true)+t(30,180,'The local terminal window goes away.',12,'#a7a298',500);
      s+=part(0,b0,16,68,328,116,14);
      let b1=rc(16,196,328,116,'#1e1d22',14,'#37564f',1.3)+art('server',28,212,38)+t(78,226,'Daemon stays alive',16.5,'#f5f3ef',700)+t(78,248,'background work continues',13,'#a1dbc4',500)+rc(30,262,300,14,'#212026',6)+rc(30,262,214,14,'#4eb18d',6)+t(30,296,'The engine runs outside the terminal.',12,'#a7a298',500);
      s+=part(1,b1,16,196,328,116,14);
      let b2=rc(16,324,328,136,'#1e1d22',14,'#6e5ea1',1.3)+art('layers',28,340,38)+t(78,354,'Subagents keep running',16.5,'#f5f3ef',700)+t(78,376,'Orchestrator runs survive',13,'#ece9e3',500)+rc(30,390,300,22,'#212026',6)+t(42,406,'subagents',12,'#e9e7e1',500,'start',true)+rc(200,394,120,8,'#312f38',4)+rc(200,394,88,8,'#967fe0',4)+rc(30,420,300,22,'#212026',6)+t(42,436,'Orchestrator',12,'#e9e7e1',500,'start',true)+rc(200,424,120,8,'#312f38',4)+rc(200,424,64,8,'#5fa6c5',4)+t(30,452,'Closing the terminal does not cancel them.',11.5,'#a7a298',500);
      s+=part(2,b2,16,324,328,136,14);
      let b3=rc(16,472,328,168,'#1e1d22',14,'#37564f',1.3)+art('link',28,488,38)+t(78,502,'Reattach the session',16.5,'#f5f3ef',700)+t(78,524,'pick up where the work is',13,'#a5afc8',500)+key(30,540,'rayu --resume',190,36,13.5)+rc(236,540,92,36,'#162422',9,'#385950',1)+t(248,563,'attached',12.5,'#a1dbc4',600,'start',true)+rc(30,590,300,34,'#19181d',7,'#34323c',1)+t(42,612,'same session  ·  tasks still running',12.5,'#e9e7e1',500,'start',true);
      s+=part(3,b3,16,472,328,168,14);
      [184,312,460].forEach((y)=>s+=arrow(180,y,180,y+12,'#8c8578',2));
      return {kind:'workspace/daemon-reattach',svg:s,height:680};
    }
    let s=head('Reattach after terminal close','Closing the terminal only exits the TUI client. The daemon keeps background work alive for rayu --resume.');
    s+=rc(300,84,740,376,'#1c1b21',16,'#322f39',1.2)+t(320,114,'BACKGROUND DAEMON',11.5,'#a29d94',700,'start',true);
    let b0=rc(40,96,244,300,'#1e1d22',14,'#654951',1.3)+art('terminal',56,110,38)+t(56,168,'Close the terminal',18,'#f5f3ef',700)+t(56,192,'TUI client exits',13.5,'#ecb3bc',500)+rc(56,210,212,112,'#19181d',9,'#34323c',1)+t(70,234,'$ rayu',13,'#abbae3',600,'start',true)+t(70,256,'> drafting a reply',12.5,'#e9e7e1',500,'start',true)+t(70,280,'$ exit',13,'#abbae3',600,'start',true)+t(70,302,'terminal window closes',12,'#a5afc8',500)+t(56,350,'The local window goes away.',13,'#a5afc8',500)+t(56,372,'The work does not.',13,'#ecb3bc',600);
    s+=part(0,b0,40,96,244,300,14);
    let b1=rc(322,104,310,156,'#1e1d22',13,'#37564f',1.3)+art('server',338,118,42)+t(390,138,'Daemon stays alive',18,'#f5f3ef',700)+t(338,188,'Background work continues inside',13.5,'#a5afc8',500)+t(338,208,'the engine after the client exits.',13.5,'#a5afc8',500)+rc(338,226,276,12,'#212026',5)+rc(338,226,212,12,'#4eb18d',5)+t(338,254,'still running',12,'#a1dbc4',600,'start',true);
    s+=part(1,b1,322,104,310,156,13);
    let b2=rc(652,104,368,156,'#1e1d22',13,'#6e5ea1',1.3)+art('layers',668,118,38)+t(716,138,'Subagents keep running',18,'#f5f3ef',700)+t(668,178,'subagents',12.5,'#e9e7e1',500)+rc(760,168,238,9,'#312f38',4)+rc(760,168,186,9,'#967fe0',4)+t(668,210,'Orchestrator runs',12.5,'#e9e7e1',500)+rc(760,200,238,9,'#312f38',4)+rc(760,200,138,9,'#5fa6c5',4)+t(668,242,'Closing the terminal does not cancel them.',12.5,'#a7a298',500);
    s+=part(2,b2,652,104,368,156,13);
    let b3=rc(440,304,580,136,'#1e1d22',13,'#37564f',1.3)+art('link',456,318,38)+t(504,338,'Reattach the session',18,'#f5f3ef',700)+t(504,360,'The daemon still owns the session; reopen it with:',13,'#a5afc8',500)+key(504,374,'rayu --resume',190,36,14)+rc(710,374,144,36,'#162422',9,'#385950',1)+t(724,397,'task still running',12.5,'#a1dbc4',600,'start',true)+rc(870,374,132,36,'#19181d',9,'#34323c',1)+t(884,397,'same session',12.5,'#e9e7e1',500,'start',true);
    s+=part(3,b3,440,304,580,136,13);
    s+=arrow(288,222,316,218,'#928b7f',2.2)+arrow(476,264,476,298,'#928b7f',2.2)+arrow(626,262,646,240,'#928b7f',2,'4 5');
    return {kind:'workspace/daemon-reattach',svg:s,height:490};
  };

  SC['integrations-clipboard-image-pasting']=()=>{
    if(m){
      let s=mhead('Enable clipboard image pasting','Paste clipboard text or images into the TUI.');
      let b0=rc(16,68,328,186,'#1e1d22',14,'#6e5ea1',1.3)+art('image',28,84,38)+t(78,98,'Paste into the TUI',16.5,'#f5f3ef',700)+key(30,114,'Ctrl+V',94,34,13.5)+key(132,114,'Alt+V',84,34,13.5)+rc(30,162,300,78,'#1b1a1f',9,'#34323c',1)+rc(42,174,72,52,'#312f38',6)+cir(78,200,14,'#5fa6c5')+pth('M74 200l11 7v-14z','#1d1b21',1,'#1d1b21')+t(128,190,'clipboard image',13,'#e9e7e1',600,'start',true)+ln(128,202,310,202,'#888277',2)+ln(128,216,280,216,'#3c3945',2)+t(30,246,'text or image from clipboard',12,'#a7a298',500);
      s+=part(0,b0,16,68,328,186,14);
      let b1=rc(16,264,328,106,'#1d1c22',14,'#37564f',1.3)+art('laptop',28,282,40)+t(80,294,'macOS and Windows',16.5,'#f5f3ef',700)+t(80,316,'works out of the box',13,'#a1dbc4',600)+t(30,358,'Clipboard text and images paste cleanly.',12.5,'#a5afc8',500);
      s+=part(1,b1,16,264,328,106,14);
      let b2=rc(16,382,328,122,'#1d1c22',14,'#37353f',1.3)+art('download',28,400,38)+t(78,412,'Linux Wayland',16.5,'#f5f3ef',700)+pill(78,422,116,26,'wl-clipboard','#222127','#abcce3',12.5,'#3a3742')+t(210,439,'install package',12,'#a5afc8',500)+t(30,472,'Install wl-clipboard for image pasting.',12.5,'#a5afc8',500);
      s+=part(2,b2,16,382,328,122,14);
      let b3=rc(16,514,328,142,'#1d1c22',14,'#37353f',1.3)+art('terminal',28,532,38)+t(78,544,'Linux X11 and WSL',16.5,'#f5f3ef',700)+pill(78,554,90,26,'xclip','#222127','#abcce3',13,'#3a3742')+pill(176,554,104,26,'X11 + WSL','#232128','#ece9e3',11.5,'#6e5ea1')+t(30,604,'Install xclip on X11 or WSL.',13,'#a5afc8',500)+t(30,628,'Multi-file clipboard paste also works.',12,'#a7a298',500);
      s+=part(3,b3,16,514,328,142,14);
      return {kind:'workspace/clipboard-paste',svg:s,height:690};
    }
    let s=head('Enable clipboard image pasting','Paste clipboard text or images with Ctrl+V / Alt+V. macOS and Windows work out of the box; Linux needs a clipboard tool.');
    let b0=rc(40,86,326,358,'#1e1d22',14,'#6e5ea1',1.3)+art('image',56,100,42)+t(106,124,'Paste into the TUI',19,'#f5f3ef',700)+key(56,144,'Ctrl+V',104,38,14)+key(170,144,'Alt+V',92,38,14)+rc(56,200,294,112,'#1b1a1f',10,'#34323c',1)+rc(72,216,96,76,'#312f38',8)+cir(120,254,20,'#5fa6c5')+pth('M113 254l16 10v-20z','#1d1b21',1,'#1d1b21')+t(186,240,'clipboard image',14,'#e9e7e1',600)+ln(186,254,330,254,'#888277',3)+ln(186,274,306,274,'#3c3945',3)+t(56,344,'Pasted image appears in the prompt',13.5,'#a5afc8',500)+t(56,368,'or attaches to the current message.',13.5,'#a5afc8',500)+t(56,404,'No plugin needed on macOS or Windows.',12.5,'#a7a298',500);
    s+=part(0,b0,40,86,326,358,14);
    let b1=rc(390,86,650,92,'#1e1d22',13,'#37564f',1.3)+art('laptop',404,98,38)+t(454,118,'macOS and Windows',18,'#f5f3ef',700)+t(454,142,'Clipboard text and image pasting works out of the box.',13.5,'#a5afc8',500)+pill(856,102,166,28,'no setup needed','#162422','#a1dbc4',12.5,'#385950')+t(454,162,'Multi-file clipboard paste also works in Windows Terminal.',12,'#a7a298',500);
    s+=part(1,b1,390,86,650,92,13);
    let b2=rc(390,190,650,114,'#1e1d22',13,'#37353f',1.3)+art('download',404,202,38)+t(454,222,'Linux Wayland',18,'#f5f3ef',700)+pill(454,234,158,30,'wl-clipboard','#222127','#abcce3',13.5,'#3a3742')+t(630,254,'install this package',14,'#e9e7e1',500)+rc(454,274,560,16,'#19181d',6,'#34323c',1)+t(466,286,'Wayland session  ·  clipboard images bridge into the TUI',12,'#a7a298',500);
    s+=part(2,b2,390,190,650,114,13);
    let b3=rc(390,316,650,124,'#1e1d22',13,'#37353f',1.3)+art('terminal',404,328,38)+t(454,348,'Linux X11 and WSL',18,'#f5f3ef',700)+pill(454,360,102,30,'xclip','#222127','#abcce3',14,'#3a3742')+pill(568,360,100,30,'X11','#232128','#ece9e3',13,'#6e5ea1')+pill(680,360,100,30,'WSL','#232128','#ece9e3',13,'#6e5ea1')+t(794,380,'install xclip',14,'#e9e7e1',500)+rc(454,400,560,16,'#19181d',6,'#34323c',1)+t(466,412,'X11 desktop or WSL session  ·  clipboard images ready',12,'#a7a298',500);
    s+=part(3,b3,390,316,650,124,13);
    s+=t(40,458,'Text and image paste both use the same keys.',12.5,'#a7a298',500,'start',true);
    return {kind:'workspace/clipboard-paste',svg:s,height:480};
  };

  const f=SC[d.id];
  if(f) return f();
  const n=d.nodes.length; let fs=''; fs+=t(32,34,d.title||'Workspace',22,'#f5f3ef',700); let col=m?1:3;
  for(let i=0;i<n;i++){const x=m?18:32+(i%3)*344, y=m?74+i*118:86+Math.floor(i/3)*152; const w=m?324:326; fs+=part(i,rc(x,y,w,102,'#1f1e23',12,'#35323c',1)+t(x+16,y+34,d.nodes[i].title,17,'#f5f3ef',700)+t(x+16,y+60,d.nodes[i].subtitle,13.5,'#a5afc8',500),x,y,w,102,12);}
  return {kind:'workspace/fallback',svg:fs,height:m?Math.max(680,110+n*118):Math.max(480,110+Math.ceil(n/3)*152)};
};

export default scene;
