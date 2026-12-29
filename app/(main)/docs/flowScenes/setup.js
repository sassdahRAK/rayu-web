/* Adapted from the RayuCode Field guide scene module "setup"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
  /* RayuCode field-guide story scenes — setup, models, configuration, releases.
     Returns {kind, svg (inner markup of 1080-wide or 360-wide SVG), height}. */
  const W=m?360:1080;
  const C={pan:'#1e1d23',pan2:'#222027',pan3:'#2f2d36',line:'#35333d',line2:'#3e3b46',ink:'#f5f3ef',mut:'#c4c1ba',dim:'#9e9a91',vio:'#967fe0',vio2:'#b5a3ef',blue:'#77a2d2',blue2:'#718ad0',cyn:'#5eb3c5',grn:'#61be83',mint:'#72cbbd',amb:'#cea948',org:'#d3905a',pink:'#d782af',red:'#da8282',term:'#1a191e',term2:'#1d1c21'};
  const T=u.text, A=u.art, esc=u.esc;
  const AC='story-accent';
  const R=(x,y,w,h,fill,r,stroke,sw,ac)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(r==null?10:r)+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+(sw||2)+'"':'')+(ac?' class="'+ac+'"':'')+'/>';
  const Ln=(x1,y1,x2,y2,stroke,sw,extra)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" stroke-width="'+(sw||2)+'" stroke-linecap="round" '+(extra||'')+'/>';
  const Pa=(p,stroke,sw,fill,extra)=>'<path d="'+p+'" fill="'+(fill||'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+(sw||2)+'" stroke-linecap="round" stroke-linejoin="round"':'')+' '+(extra||'')+'/>';
  const Ci=(cx,cy,r,fill,stroke,sw)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+(sw||2)+'"':'')+'/>';
  const Tx=(x,y,val,size,fill,weight,anchor,mono)=>T(x,y,String(val),size||16,fill||C.ink,weight||500,anchor||'start',!!mono);
  const Mid=(x,y,val,size,fill,weight,mono)=>Tx(x,y,val,size,fill,weight,'middle',mono);
  const End=(x,y,val,size,fill,weight,mono)=>Tx(x,y,val,size,fill,weight,'end',mono);
  const Tag=(x,y,s,c)=>'<text x="'+x+'" y="'+y+'" font-family="Courier New, monospace" font-size="12" font-weight="700" letter-spacing="1.3" fill="'+(c||C.dim)+'">'+esc(s)+'</text>';
  const TagM=(x,y,s,c)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Courier New, monospace" font-size="12" font-weight="700" letter-spacing="1.3" fill="'+(c||C.dim)+'">'+esc(s)+'</text>';
  const Dots=(x,y)=>Ci(x,y,5.5,C.red)+Ci(x+17,y,5.5,C.amb)+Ci(x+34,y,5.5,C.grn);
  const Chip=(x,y,w,h,label,fill,stroke,tc,size,mono,ac)=>R(x,y,w,h,fill||C.pan2,9,stroke||'none',1.8,ac)+Mid(x+w/2,y+h/2+(size||13)*0.36,label,size||13,tc||C.ink,600,mono!==false);
  const Kbd=(x,y,w,label,tc,fill,stroke)=>R(x,y,w,28,fill||'#2f2d35',7,stroke||C.line2,1.6)+Mid(x+w/2,y+18.6,label,12,tc||C.ink,700,true);
  const Tri=(x,y,dir,c,s)=>{s=s||7;const pts={r:[x,y-s,x+s*1.5,y,x,y+s],d:[x-s,y,x+s,y,x,y+s*1.5],u:[x-s,y,x+s,y,x,y-s*1.5],l:[x,y-s,x-s*1.5,y,x,y+s]}[dir];return '<polygon points="'+pts.join(' ')+'" fill="'+c+'"/>';};
  const Hook=(th,c1,c2)=>'<defs><linearGradient id="ssg-'+esc(String(d.id))+'-'+th+'" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+c1+'"/><stop offset="0.55" stop-color="'+C.vio+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient></defs>';
  const SC={};
/* ---------- install (hero installer picker on a laptop) ---------- */
SC['install']=(()=>{
  if(!m){
    const p=[];
    let deco='';
    deco+=Pa('M22 462 Q22 450 38 450 H850 Q866 450 866 462 L838 478 Q832 484 816 484 H72 Q56 484 50 478 Z','#403d4a',2.5,'#322f39');
    deco+=R(394,448,100,10,'#222026',5);
    deco+=R(36,14,816,438,'#242229',26,'#403d49',2.6);
    deco+=R(56,34,776,398,'#1b191e',14,'#1e1c22',2);
    deco+=Dots(78,56)+Tx(132,61,'RayuCode Setup — choose your installer',14,C.dim,500,'start',true);
    deco+=Ln(56,76,832,76,'#322f39',2);
    deco+=Tag(82,112,'GET RAYUCODE',C.cyn)+Tx(82,152,'Pick where you work',30,C.ink,700)+Tx(82,180,'One native engine — five ways in.',16.5,C.mut);
    deco+=A('rocket',104,208,140);
    deco+=R(82,364,290,46,'#1e1c22',10,C.line,1.6)+Tx(98,393,'rayu',15,C.cyn,700,'start',true)+Tx(148,393,'native binary · no Node or npm',13.5,C.mut);
    const row=(i,y,tc,title,sub,cmd,size)=>R(392,y,424,58,'#1f1d23',12,tc,1.8,AC)+R(400,y+10,38,38,'#1c1b20',9,C.line,1.4)+A(d.nodes[i].icon,405,y+15,28)+Tx(448,y+25,title,19,C.ink,600)+Tx(448,y+47,sub,size||13,cmd?tc:C.mut,cmd?600:500,'start',!!cmd)+Pa('M794 '+(y+22)+' l8 8 -8 8',tc,2.4);
    p[1]=row(1,92,C.cyn,'macOS & Linux CLI','curl -fsSL https://rayucode.com/install | bash',true,13);
    p[2]=row(2,158,C.blue,'Windows CLI','irm https://rayucode.com/install.ps1 | iex',true,13);
    p[3]=row(3,224,C.vio,'Desktop installer','Standalone GUI · rayucode.com/download',false,14);
    p[4]=row(4,290,C.grn,'VS Code extension','RayuCode.rayucode',true,13);
    p[5]=row(5,356,C.amb,'Build from source','cargo build --release --bin rayu',true,13);
    p[0]=R(862,40,192,420,'#1e1c22',16,'#393742',1.8,AC)+A('download',909,64,98)+Mid(958,204,'RayuCode install',20,C.ink,700)+Mid(958,228,'One engine, pick a path',14.5,C.mut)+Ln(886,252,1030,252,C.line,1.5)+Tx(886,286,'Five installers',15,C.ink,600)+Tx(886,312,'One native engine',15,C.ink,600)+Tx(886,338,'Checksum verified',15,C.ink,600)+Tx(886,364,'No Node or npm',15,C.ink,600)+Mid(958,430,'select a path to open it',13,C.cyn,600);
    return {k:'installer-picker-laptop',h:500,p:p,deco:deco,j:{1:'install-macos-linux',2:'install-windows',3:'install-desktop',4:'install-vscode',5:'install-build-from-source'}};
  }
  const p=[];
  p[0]=A('download',12,12,54)+Tx(78,40,'RayuCode install',21,C.ink,700)+Tx(78,64,'One engine, pick a path',15,C.mut)+Ln(78,74,232,74,C.vio,2.6,'class="story-accent"');
  let deco='';
  deco+=Pa('M14 678 Q14 666 30 666 H330 Q346 666 346 678 L326 692 Q322 696 310 696 H50 Q38 696 34 692 Z','#403d4a',2.2,'#322f39');
  deco+=R(10,88,340,578,'#242229',18,'#403d49',2.4);
  deco+=R(22,100,316,554,'#1b191e',11,'#1e1c22',1.6);
  deco+=Dots(38,121)+Tx(92,125,'RayuCode Setup',12.5,C.dim,500,'start',true)+Ln(22,138,338,138,'#322f39',1.6);
  deco+=Tx(36,168,'Choose your installer',20.5,C.ink,700)+Tx(36,191,'Five paths · one engine',14.5,C.mut);
  const big=(i,y,tc,title,l1,l2,s1)=>R(28,y,304,92,'#1f1d23',11,tc,1.7,AC)+A(d.nodes[i].icon,36,y+8,28)+Tx(72,y+24,title,16.5,C.ink,600)+Pa('M310 '+(y+15)+' l7 7 -7 7',tc,2.2)+Tx(38,y+50,l1,s1||13,tc,600,'start',true)+Tx(38,y+71,l2,13,tc,600,'start',true);
  const small=(i,y,tc,title,sub,size)=>R(28,y,304,62,'#1f1d23',11,tc,1.7,AC)+A(d.nodes[i].icon,36,y+9,28)+Tx(72,y+24,title,16.5,C.ink,600)+Pa('M310 '+(y+15)+' l7 7 -7 7',tc,2.2)+Tx(38,y+47,sub,size||13,tc,600,'start',true);
  p[1]=big(1,208,C.cyn,'macOS & Linux CLI','curl -fsSL https://rayucode.com/install','| bash',12.4);
  p[2]=big(2,308,C.blue,'Windows CLI','irm https://rayucode.com/install.ps1','| iex');
  p[3]=small(3,408,C.vio,'Desktop installer','rayucode.com/download');
  p[4]=small(4,478,C.grn,'VS Code extension','RayuCode.rayucode');
  p[5]=small(5,548,C.amb,'Build from source','cargo build --release --bin rayu',12.8);
  return {k:'installer-picker-laptop',h:706,p:p,deco:deco,j:{1:'install-macos-linux',2:'install-windows',3:'install-desktop',4:'install-vscode',5:'install-build-from-source'}};
})

/* ---------- install-overview (terminal walkthrough) ---------- */
SC['install-overview']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,674,452,'#1a191e',16,'#393641',2)+Dots(50,50)+Tx(120,55,'bash — install overview',13.5,C.dim,500,'start',true)+Ln(26,72,700,72,'#322f39',1.6);
    p[0]=R(42,82,644,76,'#1f1d23',11,C.cyn,1.7,AC)+Tx(58,116,'$',17,C.grn,700,'start',true)+Tx(80,116,'curl -fsSL https://rayucode.com/install | bash',16,C.ink,600,'start',true)+Tx(78,142,'No Node, npm, or root privileges required',14.2,C.mut);
    p[1]=R(42,166,644,62,'#1e1c22',11,'#33313a',1.6,AC)+Tx(64,194,'✓ verifying SHA256SUMS',15.5,C.grn,600,'start',true)+Chip(512,180,158,32,'checked first','#16211d',C.grn,C.mint,13,false)+Tx(64,214,'checksum must match the release asset',14,C.mut);
    p[2]=R(42,236,644,86,'#1e1c22',11,'#34323c',1.6,AC)+Tx(64,262,'✓ installed  ~/.rayu/builds/stable/rayu',14.5,C.ink,500,'start',true)+Tx(64,286,'✓ linked     ~/.local/bin/rayu',14.5,C.cyn,600,'start',true)+Tx(64,310,'launcher on PATH  ·  bundled ripgrep included',13.5,C.mut);
    p[3]=R(42,330,644,68,'#1f1d23',11,C.amb,1.7,AC)+Tx(64,356,'# open a new terminal first',15,C.amb,600,'start',true)+Tx(64,380,'so the shell reloads PATH and finds rayu',14,C.mut);
    p[4]=R(42,406,644,58,'#1e1c22',11,C.line2,1.6,AC)+Tx(58,440,'$',16,C.grn,700,'start',true)+Tx(80,440,'rayu version',16,C.ink,600,'start',true)+R(262,426,8,17,C.cyn,2)+End(668,440,'prints the release you run',13.5,C.mut);
    deco+=Tx(716,58,'One command, any machine',20.5,C.ink,700);
    const b=(y,tc,t)=>Ci(722,y-5,3.5,tc)+Tx(736,y,t,15.5,C.ink,500);
    deco+=b(96,C.cyn,'macOS & Linux → bash installer')+b(130,C.blue,'Windows → PowerShell installer')+b(164,C.grn,'SHA-256 checksum before install')+b(198,C.vio,'No Node, npm, or root required')+b(232,C.amb,'Bundled ripgrep for search');
    deco+=A('shield',956,268,88)+R(920,372,112,34,'#16211d',9,C.grn,1.6)+Mid(976,394,'SHA-256',14,C.mint,700,true);
    deco+=Tx(716,444,'Every release publishes SHA256SUMS.',14,C.mut);
    return {k:'bash-install-walkthrough',h:500,p:p,deco:deco};
  }
  let deco=R(8,10,344,548,'#1a191e',15,'#393641',2)+Dots(28,32)+Tx(84,36,'bash — install',12.5,C.dim,500,'start',true)+Ln(8,48,352,48,'#322f39',1.4);
  p[0]=R(18,58,324,112,'#1f1d23',11,C.cyn,1.7,AC)+Tx(28,86,'$ curl -fsSL https://rayucode.com/install',13,C.grn,600,true)+Tx(28,108,'  | bash',13,C.cyn,600,true)+Tx(28,142,'No Node, npm, or root needed',14,C.mut);
  p[1]=R(18,180,324,70,'#1e1c22',11,'#33313a',1.6,AC)+Tx(30,210,'✓ verifying SHA256SUMS',13.5,C.grn,600,true)+Tx(30,232,'checksum checked before install',13.5,C.mut);
  p[2]=R(18,260,324,104,'#1e1c22',11,'#34323c',1.6,AC)+Tx(30,286,'✓ builds/stable/rayu',13.5,C.ink,500,true)+Tx(30,308,'✓ ~/.local/bin/rayu',13.5,C.cyn,600,true)+Tx(30,332,'launcher on PATH',13.5,C.mut)+Tx(30,352,'ripgrep bundled too',13.5,C.mut);
  p[3]=R(18,372,324,74,'#1f1d23',11,C.amb,1.7,AC)+Tx(30,400,'# open a new terminal first',13.2,C.amb,600,true)+Tx(30,426,'so the shell reloads PATH',13.5,C.mut);
  p[4]=R(18,454,324,92,'#1e1c22',11,C.line2,1.6,AC)+Tx(30,486,'$ rayu version',14,C.grn,600,true)+R(184,472,8,16,C.cyn,2)+Tx(30,512,'prints the release you run',13.5,C.mut);
  deco+=Chip(8,574,108,36,'no npm','#1f1d23',C.line,C.mut,12.5)+Chip(124,574,108,36,'no root','#1f1d23',C.line,C.mut,12.5)+Chip(240,574,112,36,'SHA-256','#16211d',C.grn,C.mint,12.5);
  deco+=Tx(16,636,'One line, any machine.',14.5,C.mut);
  return {k:'bash-install-walkthrough',h:650,p:p,deco:deco};
})

/* ---------- version (release channels + update paths) ---------- */
SC['version']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(26,28,420,260,'#1a191e',15,'#393641',2,AC)+Dots(48,50)+Tx(110,55,'terminal — version check',13,C.dim,500,'start',true)+Ln(26,72,446,72,'#322f39',1.5)+Tx(48,116,'$',17,C.grn,700,'start',true)+Tx(70,116,'rayu version --json',17,C.ink,600,'start',true)+Tx(70,144,'prints the release you run',14.5,C.mut)+Ln(48,164,424,164,C.line,1.4)+Tx(48,192,'update_channel = "preview"',14.5,C.cyn,500,'start',true)+Tx(48,216,'in ~/.rayu/config.toml · stable | preview',13.3,C.dim);
    p[4]=R(26,302,420,162,'#1a191e',15,C.line,2,AC)+Dots(48,324)+Tx(110,329,'TUI session',13,C.dim,500,'start',true)+Ln(26,346,446,346,'#322f39',1.5)+R(44,360,384,86,'#1e1d22',10,C.line,1.5)+Tx(58,394,'>',16,C.grn,700,'start',true)+Tx(80,394,'/update',17,C.ink,600,'start',true)+Tx(80,420,'update from inside the running session',14,C.mut);
    deco+=Tx(468,58,'Release channels & update paths',23,C.ink,700)+Tx(468,84,'switch channels with a flag — no reinstall',15,C.mut);
    deco+=R(468,140,108,42,'#1f1d23',10,C.cyn,1.8)+Mid(522,167,'stable',16.5,C.mint,700)+R(468,306,108,42,'#201e24',10,C.vio,1.8)+Mid(522,333,'preview',16.5,C.vio2,700);
    deco+=Ln(592,161,852,161,C.line2,6)+Tri(864,161,'r',C.cyn,8)+Ln(592,327,852,327,C.line2,6)+Tri(864,327,'r',C.vio2,8);
    deco+=Ci(612,161,5,C.cyn)+Ci(802,161,4,C.dim)+Ci(770,327,4,C.dim);
    deco+=Tx(612,122,'updates your current channel',13.5,C.mut)+Tx(592,360,'opt into preview releases',13.5,C.mut);
    deco+=Tx(468,440,'Both channels pass SHA-256 verification before installing.',15,C.mut);
    p[1]=R(614,132,180,46,'#211f26',11,C.cyn,2,AC)+Mid(704,161,'rayu update',16.3,C.ink,600,true);
    p[2]=R(870,118,126,252,'#1e1d22',18,C.grn,2.2,AC)+A('shield',904,134,58)+Mid(933,220,'SHA-256',15.5,C.grn,700)+Mid(933,300,'checked on',14,C.ink)+Mid(933,322,'every update',14,C.ink)+Pa('M922 344 l9 9 17 -18',C.grn,3.2);
    p[3]=Tx(744,214,'switch channel:',13,C.mut)+Pa('M160 284 M690 180 C690 246 722 286 780 312',C.cyn,3)+Tri(786,316,'r',C.cyn,8)+R(744,224,280,36,'#1d1c21',9,C.cyn,1.8,AC)+Mid(884,247,'rayu update --channel preview',15,C.cyn,600,true);
    return {k:'release-channel-map',h:500,p:p,deco:deco};
  }
  let deco=Tx(14,36,'Versions & release channels',20,C.ink,700);
  p[0]=R(8,48,344,166,'#1a191e',14,'#393641',2,AC)+Tx(24,80,'$ rayu version --json',14,C.ink,600,'start',true)+Tx(24,106,'prints the release you run',14,C.mut)+Ln(24,122,336,122,C.line,1.3)+Tx(24,148,'update_channel = "preview"',13,C.cyn,500,'start',true)+Tx(24,172,'in ~/.rayu/config.toml',12.8,C.dim,500,'start',true)+Tx(24,196,'stable or preview',13.5,C.mut);
  deco+=R(14,240,86,34,'#1f1d23',9,C.cyn,1.8)+Mid(57,262,'stable',14,C.mint,700)+Ln(104,257,332,257,C.line2,5)+Tri(340,257,'r',C.cyn,7);
  deco+=R(14,394,86,34,'#201e24',9,C.vio,1.8)+Mid(57,416,'preview',14,C.vio2,700)+Ln(104,411,332,411,C.line2,5)+Tri(340,411,'r',C.vio2,7);
  p[1]=R(112,236,124,42,'#211f26',10,C.cyn,2,AC)+Mid(174,262,'rayu update',13.4,C.ink,600,true);
  p[2]=R(278,232,60,200,'#1e1d22',14,C.grn,2.2,AC)+A('shield',291,244,34)+Mid(308,300,'SHA-256',11.5,C.grn,700)+Mid(308,338,'checked',11.5,C.ink)+Mid(308,356,'on every',11.5,C.ink)+Mid(308,374,'update',11.5,C.ink);
  p[3]=Tx(96,304,'switch channel:',12.5,C.mut)+Pa('M250 284 C250 342 240 378 235 394',C.cyn,2.8)+Tri(235,401,'d',C.cyn,7)+R(96,312,140,48,'#1d1c21',9,C.cyn,1.8,AC)+Mid(166,332,'rayu update',12.6,C.cyn,600,true)+Mid(166,351,'--channel preview',11.8,C.ink,600,true);
  p[4]=R(8,462,344,96,'#1a191e',14,C.line,2,AC)+Dots(28,486)+Tx(84,490,'TUI session',12.5,C.dim,500,'start',true)+R(24,502,312,44,'#1e1d22',9,C.line,1.5)+Tx(38,529,'>',14,C.grn,700,'start',true)+Tx(58,529,'/update',15,C.ink,600,'start',true)+End(322,529,'update in session',13,C.mut);
  deco+=Tx(16,590,'Stable is the default; preview is opt-in.',14,C.mut)+Tx(16,612,'Every update is SHA-256 checked.',14,C.mut);
  return {k:'release-channel-map',h:638,p:p,deco:deco};
})

/* ---------- install-macos-linux (bash install terminal) ---------- */
SC['install-macos-linux']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,684,452,'#1a191e',16,'#393641',2)+Dots(50,50)+Tx(120,55,'bash — macOS & Linux',13.5,C.dim,500,'start',true)+Ln(26,72,710,72,'#322f39',1.6);
    p[0]=R(42,84,652,76,'#1f1d23',11,C.cyn,1.7,AC)+Tx(58,118,'$',16.5,C.grn,700,'start',true)+Tx(80,118,'curl -fsSL https://rayucode.com/install | bash',15.6,C.ink,600,'start',true)+Tx(80,144,'No Node, npm, or root needed',14.5,C.mut);
    p[1]=R(42,170,652,68,'#1e1c22',11,'#322f39',1.6,AC)+Tx(64,200,'✓ verifying SHA256SUMS',15.5,C.grn,600,'start',true)+Chip(520,186,156,32,'checked first','#16211d',C.grn,C.mint,13,false)+Tx(64,224,'checksum checked before install',14,C.mut);
    p[2]=R(42,248,652,78,'#1e1c22',11,C.line2,1.6,AC)+Tx(64,275,'→ match CPU architecture',15.5,C.ink,600)+Chip(64,288,108,28,'x86_64','#222027',C.blue,C.ink,13.5)+Chip(182,288,118,28,'aarch64','#222027',C.vio,C.ink,13.5);
    p[3]=R(42,336,652,84,'#1e1c22',11,'#34323c',1.6,AC)+Tx(64,364,'✓ installed  ~/.rayu/builds/stable/rayu',14.5,C.ink,500,'start',true)+Tx(64,388,'✓ linked     ~/.local/bin/rayu',14.5,C.cyn,600,'start',true)+Tx(64,410,'launcher symlink now resolves on PATH',13.5,C.mut);
    p[4]=R(42,428,652,46,'#16211d',11,C.grn,1.6,AC)+A(d.nodes[4].icon,52,435,32)+Tx(94,456,'bundled ripgrep — search works immediately',15,C.mint,600);
    deco+=Tx(738,60,'Where it lands',19,C.ink,700);
    deco+=R(738,84,304,84,'#1e1c22',12,C.cyn,1.7)+Tag(756,108,'ON PATH',C.cyn)+Tx(756,134,'~/.local/bin/rayu',14.4,C.ink,600,'start',true)+Tx(756,156,'launcher symlink',13,C.mut);
    deco+=Pa('M890 172 L890 196',C.cyn,2.4)+Tri(890,202,'d',C.cyn,6);
    deco+=R(738,206,304,86,'#1e1c22',12,C.vio,1.7)+Tag(756,230,'INSTALLED BINARY',C.vio2)+Tx(756,256,'~/.rayu/builds/stable/rayu',13.8,C.ink,600,'start',true)+Tx(756,278,'x86_64 · aarch64 · no sudo',13,C.mut);
    deco+=R(738,306,304,58,'#1e1c22',12,C.line,1.5)+A('search',748,317,34)+Tx(794,332,'ripgrep next to rayu',14.5,C.ink,600)+Tx(794,350,'search works out of the box',13,C.mut);
    deco+=Tx(738,398,'The installer verifies SHA256SUMS',14,C.mut)+Tx(738,420,'before writing the binary.',14,C.mut);
    return {k:'bash-install-terminal',h:500,p:p,deco:deco};
  }
  let deco=R(8,10,344,536,'#1a191e',15,'#393641',2)+Dots(28,32)+Tx(84,36,'bash — macOS & Linux',12.5,C.dim,500,'start',true)+Ln(8,48,352,48,'#322f39',1.4);
  p[0]=R(18,58,324,112,'#1f1d23',11,C.cyn,1.7,AC)+Tx(28,86,'$ curl -fsSL https://rayucode.com/install',12.7,C.grn,600,'start',true)+Tx(28,108,'  | bash',13,C.cyn,600,'start',true)+Tx(28,142,'No Node, npm, or root needed',14,C.mut);
  p[1]=R(18,180,324,70,'#1e1c22',11,'#322f39',1.6,AC)+Tx(30,210,'✓ verifying SHA256SUMS',13.5,C.grn,600,'start',true)+Tx(30,232,'checksum checked before install',13.5,C.mut);
  p[2]=R(18,260,324,96,'#1e1c22',11,C.line2,1.6,AC)+Tx(30,288,'match CPU architecture:',14,C.ink,600)+Chip(30,300,112,30,'x86_64','#222027',C.blue,C.ink,13.5)+Chip(152,300,120,30,'aarch64','#222027',C.vio,C.ink,13.5);
  p[3]=R(18,366,324,104,'#1e1c22',11,'#34323c',1.6,AC)+Tx(30,394,'✓ builds/stable/rayu',13.5,C.ink,500,'start',true)+Tx(30,418,'✓ ~/.local/bin/rayu',13.5,C.cyn,600,'start',true)+Tx(30,444,'launcher on PATH',13.5,C.mut);
  p[4]=R(18,480,324,56,'#16211d',11,C.grn,1.6,AC)+A('search',26,493,28)+Tx(62,510,'ripgrep bundled',14,C.mint,600)+Tx(62,530,'search works immediately',13,C.mut);
  deco+=R(8,558,344,140,'#1e1c22',14,C.line,1.6)+Tag(24,584,'WHERE IT LANDS',C.dim)+Tx(24,610,'~/.local/bin/rayu',13.5,C.cyn,600,'start',true)+Pa('M32 620 L32 640',C.line2,2.2)+Tri(32,646,'d',C.line2,6)+Tx(24,670,'~/.rayu/builds/stable/rayu',13.5,C.vio2,600,'start',true);
  return {k:'bash-install-terminal',h:716,p:p,deco:deco};
})

/* ---------- install-windows (PowerShell terminal + path map) ---------- */
SC['install-windows']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,680,452,'#1a191e',16,'#393641',2)+Dots(50,50)+Tx(120,55,'PowerShell — Windows',13.5,C.dim,500,'start',true)+Ln(26,72,706,72,'#322f39',1.6);
    p[0]=R(42,84,648,80,'#1f1d23',11,C.blue,1.7,AC)+Tx(58,120,'PS>',15.5,C.cyn,700,'start',true)+Tx(98,120,'irm https://rayucode.com/install.ps1 | iex',15.2,C.ink,600,'start',true)+Tx(98,146,'PowerShell installer for Windows',14.5,C.mut);
    p[1]=R(42,174,648,64,'#1e1c22',11,'#322f39',1.6,AC)+Tx(64,202,'✓ verifying SHA256SUMS',15.5,C.grn,600,'start',true)+Tx(64,224,'checked before install',14,C.mut);
    p[2]=R(42,248,648,84,'#1e1c22',11,C.line2,1.6,AC)+Tx(64,276,'✓ stable executable → builds\\stable\\rayu.exe',14.2,C.ink,600,'start',true)+Tx(64,300,'%LOCALAPPDATA%\\rayu\\builds\\stable\\rayu.exe',13.5,C.vio2,500,'start',true)+Tx(64,322,'or under $RAYU_HOME\\builds when set',13.4,C.mut);
    p[3]=R(42,342,648,76,'#1e1c22',11,'#34323c',1.6,AC)+Tx(64,370,'✓ bin shim → %LOCALAPPDATA%\\rayu\\bin',14.2,C.cyn,600,'start',true)+Tx(64,396,'added to your user PATH',14,C.mut);
    p[4]=R(42,424,648,50,'#1e1d22',11,C.amb,1.7,AC)+A('lock',52,433,32)+Tx(94,444,'SmartScreen prompt?',15,C.amb,600)+Tx(94,463,'verify the SHA256SUMS checksum first',13.6,C.mut);
    deco+=Tx(730,60,'Windows on-disk layout',18.5,C.ink,700);
    deco+=R(730,82,318,42,'#1e1c22',10,C.line2,1.6)+Tx(746,109,'%LOCALAPPDATA%\\rayu\\',13.6,C.ink,600,'start',true);
    deco+=Ln(750,124,750,222,C.line2,2)+Ln(750,157,766,157,C.line2,2)+Ln(750,222,766,222,C.line2,2);
    deco+=R(766,136,282,42,'#1e1c22',10,C.cyn,1.6)+Tx(780,164,'bin\\rayu.exe',13.5,C.cyn,600,'start',true)+End(1036,164,'on PATH',12.5,C.mint,600);
    deco+=R(766,188,282,68,'#1e1c22',10,C.vio,1.6)+Tx(780,214,'builds\\stable\\rayu.exe',13.5,C.vio2,600,'start',true)+Tx(780,240,'stable release binary',13.5,C.mut);
    deco+=R(730,272,318,58,'#1f1e24',11,C.amb,1.5)+Tx(746,296,'$RAYU_HOME\\builds',13.5,C.amb,600,'start',true)+Tx(746,316,'used instead when RAYU_HOME is set',13,C.mut);
    deco+=R(730,344,318,98,'#1e1d22',12,C.amb,1.7)+A('lock',744,360,38)+Tx(794,376,'SmartScreen warning?',15.2,C.amb,600)+Tx(746,404,'Verify the checksum from SHA256SUMS',13,C.mut)+Tx(746,426,'before allowing it to run.',13,C.mut);
    return {k:'powershell-install-terminal',h:500,p:p,deco:deco};
  }
  let deco=R(8,10,344,560,'#1a191e',15,'#393641',2)+Dots(28,32)+Tx(84,36,'PowerShell — Windows',12.5,C.dim,500,'start',true)+Ln(8,48,352,48,'#322f39',1.4);
  p[0]=R(18,58,324,116,'#1f1d23',11,C.blue,1.7,AC)+Tx(28,86,'PS> irm https://rayucode.com/install.ps1',12.8,C.ink,600,'start',true)+Tx(28,108,'  | iex',13,C.blue,600,'start',true)+Tx(28,144,'PowerShell installer for Windows',14,C.mut);
  p[1]=R(18,184,324,68,'#1e1c22',11,'#322f39',1.6,AC)+Tx(30,212,'✓ verifying SHA256SUMS',13.5,C.grn,600,'start',true)+Tx(30,234,'checked before install',13.5,C.mut);
  p[2]=R(18,262,324,112,'#1e1c22',11,C.line2,1.6,AC)+Tx(30,290,'✓ stable executable',13.5,C.ink,600,'start',true)+Tx(30,312,'%LOCALAPPDATA%\\rayu\\builds\\',12.8,C.vio2,500,'start',true)+Tx(30,334,'  stable\\rayu.exe',12.8,C.vio2,500,'start',true)+Tx(30,358,'or $RAYU_HOME\\builds when set',13,C.mut);
  p[3]=R(18,384,324,92,'#1e1c22',11,'#34323c',1.6,AC)+Tx(30,412,'✓ bin shim on PATH',13.5,C.cyn,600,'start',true)+Tx(30,436,'%LOCALAPPDATA%\\rayu\\bin',12.8,C.cyn,500,'start',true)+Tx(30,460,'added to your user PATH',13.5,C.mut);
  p[4]=R(18,486,324,74,'#1e1d22',11,C.amb,1.7,AC)+Tx(30,512,'SmartScreen prompt?',14.5,C.amb,600)+Tx(30,536,'verify the SHA256SUMS checksum first',13.2,C.mut);
  deco+=Tx(14,602,'If RAYU_HOME is set, builds land under it.',13.5,C.mut);
  return {k:'powershell-install-terminal',h:624,p:p,deco:deco};
})

/* ---------- install-desktop (download hub around an app window) ---------- */
SC['install-desktop']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    const rows=[[1,44,C.cyn,'macOS / Linux script','curl -fsSL https://rayucode.com/desktop | bash',13.8],[2,146,C.blue,'Windows PowerShell','irm https://rayucode.com/install-desktop.ps1 | iex',12.8],[3,248,C.vio,'Direct download','rayucode.com/download',14],[4,350,C.amb,'GitHub Releases','Choeng-Rayu/rayucode-app',14]];
    rows.forEach(r=>{
      const y=r[1];
      deco+=Pa('M444 '+Math.round(44+404*(0.125+0.25*(r[0]-1)+(r[0]===4?-0.0:0)))+' C500 '+(y+43)+' 512 '+(y+43)+' 560 '+(y+43),'#393741',2,'none','stroke-dasharray="3 8"');
      deco+=Ci(562,y+43,4,r[2]);
      p[r[0]]=R(568,y,488,86,'#1f1d23',14,r[2],1.8,AC)+R(580,y+14,58,58,'#1c1b20',12,C.line,1.5)+A(d.nodes[r[0]].icon,592,y+26,34)+Tx(654,y+32,r[3],19.5,C.ink,600)+Tx(654,y+60,r[4],r[5],r[2],600,'start',true);
    });
    p[0]=R(36,44,408,404,'#211f25',20,C.vio,2.4,AC)+Dots(60,64)+Mid(240,68,'RayuCode Desktop',13,C.mut,600)+R(52,96,376,336,'#1d1b21',14,'#34313b',1.5)+A('laptop',165,108,150)+Mid(240,296,'RayuCode Desktop',26,C.ink,700)+Mid(240,322,'Standalone GUI app',16,C.mut)+R(74,342,320,40,'#16211d',10,C.grn,1.6)+Mid(234,367,'runs on the shared local rayu engine',14,C.mint,600)+Mid(240,410,'macOS · Windows · Linux',13.5,C.dim);
    return {k:'desktop-download-hub',h:492,p:p,deco:deco};
  }
  p[0]=R(10,10,340,206,'#211f25',16,C.vio,2.2,AC)+Dots(28,32)+End(334,36,'Desktop app',12,C.dim,600)+A('laptop',138,24,84)+Mid(180,142,'RayuCode Desktop',21,C.ink,700)+Mid(180,166,'Standalone GUI app',15,C.mut)+R(30,180,300,28,'#16211d',9,C.grn,1.5)+Mid(180,199,'runs on the shared local rayu engine',12.5,C.mint,600);
  const big=(i,y,tc,title,l1,l2,s2)=>R(10,y,340,104,'#1f1d23',13,tc,1.7,AC)+A(d.nodes[i].icon,22,y+10,28)+Tx(60,y+30,title,16.5,C.ink,600)+Tx(24,y+58,l1,s2||13,tc,600,'start',true)+Tx(24,y+80,l2,13,tc,600,'start',true);
  p[1]=big(1,226,C.cyn,'macOS / Linux script','curl -fsSL https://rayucode.com/desktop','| bash');
  p[2]=big(2,340,C.blue,'Windows PowerShell','irm https://rayucode.com/install-desktop.ps1','| iex',12.0);
  const sm=(i,y,tc,title,cmd)=>R(10,y,340,86,'#1f1d23',13,tc,1.7,AC)+A(d.nodes[i].icon,22,y+10,28)+Tx(60,y+30,title,16.5,C.ink,600)+Tx(24,y+64,cmd,13.5,tc,600,'start',true);
  p[3]=sm(3,454,C.vio,'Direct download','rayucode.com/download');
  p[4]=sm(4,550,C.amb,'GitHub Releases','Choeng-Rayu/rayucode-app');
  return {k:'desktop-download-hub',h:680,p:p,deco:Tx(16,664,'Desktop ships for macOS, Windows and Linux.',13.5,C.mut)};
})
/* ---------- install-vscode (editor window + independent sign-ins) ---------- */
SC['install-vscode']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,604,452,'#1c1b20',16,'#393641',2)+Dots(50,50)+Tx(120,55,'Visual Studio Code — my-app',13.5,C.dim,500,'start',true)+Ln(26,72,630,72,'#322f39',1.6);
    p[0]=R(44,92,208,96,'#211f25',12,C.blue,1.8,AC)+A('code',54,102,34)+Tx(96,124,'RayuCode',17.5,C.ink,600)+Tx(96,146,'RayuCode.rayucode',12.6,C.mut,500,'start',true)+Chip(54,158,86,24,'Install','#33303a',C.blue,C.ink,12,false);
    p[1]=R(262,92,334,88,'#211f25',12,C.cyn,1.8,AC)+A('key',274,106,36)+Tx(322,128,'Use VS Code auth',17.5,C.ink,600)+Tx(322,150,'Built-in auth provider',13.8,C.mut);
    deco+=Pa('M429 180 L429 204',C.cyn,2.4)+Tri(429,210,'d',C.cyn,6);
    p[2]=R(262,214,334,96,'#16211d',12,C.mint,1.8,AC)+Tx(282,244,'Sign in to Rayu',17.5,C.ink,600)+Tx(282,266,'writes its own auth file',13.8,C.mut)+Tx(282,290,'~/.rayu/auth/vscode.json',14,C.mint,600,'start',true);
    p[4]=R(44,344,552,112,'#211f25',12,C.vio,1.8,AC)+Tx(64,374,'Shared workspace',17.5,C.ink,600)+Chip(64,388,150,38,'sessions','#242229',C.cyn,C.ink,14)+Chip(224,388,124,38,'MCP','#242229',C.grn,C.ink,14)+Chip(358,388,150,38,'config','#242229',C.amb,C.ink,14)+Tx(64,440,'the same engine, sessions and settings as the CLI',13.5,C.mut);
    p[3]=R(654,110,402,208,'#1f1d23',14,C.amb,1.8,AC)+Tx(676,142,'Sign-out stays independent',18.5,C.ink,600)+R(676,158,358,44,'#16211d',10,C.mint,1.5)+Tx(692,186,'~/.rayu/auth/vscode.json',13.8,C.mint,600,'start',true)+End(1020,186,'VS Code',12.5,C.mint,600)+R(676,210,358,44,'#1f1e24',10,C.line2,1.5)+Tx(692,238,'~/.rayu/rayu-auth.json',13.8,C.ink,500,'start',true)+End(1020,238,'CLI',12.5,C.mut,600)+Tx(676,280,'Signing out of VS Code leaves the CLI signed in.',13.6,C.mut)+Tx(676,302,'Each surface keeps its own Rayu sign-in.',13.6,C.dim);
    deco+=Tx(654,60,'Independent sign-ins',22,C.ink,700)+Tx(654,86,'one shared engine, separate auth files',15,C.mut);
    deco+=Tx(654,360,'The extension also auto-downloads and',14,C.mut)+Tx(654,382,'updates the rayu engine on first launch.',14,C.mut)+A('code',960,346,76);
    return {k:'vscode-auth-window',h:500,p:p,deco:deco};
  }
  let deco=A('code',12,14,40)+Tx(66,40,'VS Code extension',20,C.ink,700)+Tx(66,64,'RayuCode.rayucode · one shared engine',13.5,C.mut);
  p[0]=R(10,86,340,86,'#211f25',13,C.blue,1.8,AC)+A('code',22,98,32)+Tx(68,118,'Install extension',16.5,C.ink,600)+Tx(68,142,'RayuCode.rayucode',13,C.mut,500,'start',true)+Chip(270,124,64,28,'Install','#33303a',C.blue,C.mint,12.5,false);
  p[1]=R(10,188,340,84,'#211f25',13,C.cyn,1.8,AC)+A('key',22,204,32)+Tx(68,224,'Use VS Code auth',16.5,C.ink,600)+Tx(68,248,'Built-in auth provider',13.8,C.mut);
  p[2]=R(10,288,340,100,'#16211d',13,C.mint,1.8,AC)+Tx(26,318,'Sign in to Rayu',16.5,C.ink,600)+Tx(26,340,'writes its own sign-in file',13.5,C.mut)+Tx(26,366,'~/.rayu/auth/vscode.json',13.2,C.mint,600,'start',true);
  p[3]=R(10,404,340,126,'#1f1d23',13,C.amb,1.8,AC)+Tx(26,430,'Sign-out stays independent',16.5,C.ink,600)+R(26,446,308,32,'#16211d',8,C.mint,1.4)+Tx(38,467,'~/.rayu/auth/vscode.json',12.6,C.mint,600,'start',true)+End(322,467,'VS Code',12,C.mint,600)+R(26,484,308,32,'#1f1e24',8,C.line2,1.4)+Tx(38,505,'~/.rayu/rayu-auth.json',12.6,C.ink,500,'start',true)+End(322,505,'CLI',12,C.mut,600);
  p[4]=R(10,546,340,122,'#211f25',13,C.vio,1.8,AC)+Tx(26,576,'Shared workspace',16.5,C.ink,600)+Chip(26,590,92,34,'sessions','#242229',C.cyn,C.ink,13)+Chip(126,590,92,34,'MCP','#242229',C.grn,C.ink,13)+Chip(226,590,98,34,'config','#242229',C.amb,C.ink,13)+Tx(26,646,'same engine, MCP & config as the CLI',13.3,C.mut);
  return {k:'vscode-auth-window',h:690,p:p,deco:deco};
})

/* ---------- install-verify-release (checksum comparison sheet) ---------- */
SC['install-verify-release']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(30,40,312,384,'#1f1d23',16,C.vio,1.8,AC)+Tag(52,74,'RELEASE ASSET',C.vio2)+A('download',54,96,62)+Tx(54,196,'Release binary',22,C.ink,700)+R(54,214,264,40,'#1c1b20',9,C.line,1.5)+Tx(68,240,'Choeng-Rayu/rayucode-v2',13.2,C.ink,500,'start',true)+Tx(54,288,'Linux · macOS · Windows',14.5,C.mut)+Tx(54,312,'x86_64 · aarch64 builds',14.5,C.mut)+Ln(54,332,318,332,C.line,1.4)+Tx(54,360,'Downloaded from the',14,C.mut)+Tx(54,382,'GitHub Releases page.',14,C.mut);
    p[1]=R(374,40,330,384,'#1f1d23',16,C.cyn,1.8,AC)+Tag(396,74,'CHECKSUM FILE',C.cyn)+A('document',396,96,54)+Tx(396,188,'SHA256SUMS',20,C.ink,700,'start',true)+Tx(396,214,'One line per release asset,',14.5,C.mut)+Tx(396,236,'published with every release.',14.5,C.mut)+R(396,258,250,11,'#37343e',5)+Ci(404,263.5,5,C.cyn)+R(396,282,190,11,'#37343e',5)+Ci(404,287.5,5,C.vio)+R(396,306,222,11,'#37343e',5)+Ci(404,311.5,5,C.mint)+Tx(396,344,'open it and find your asset’s line',13.8,C.dim)+R(396,360,286,38,'#16211d',9,C.grn,1.6)+Mid(539,384,'published with every release',13.5,C.mint,600);
    p[2]=R(736,40,316,212,'#1f1d23',16,C.grn,1.8,AC)+Tx(760,78,'Compare the two hashes',19,C.ink,600)+Tx(760,108,'binary',12.5,C.dim,500,'start',true)+R(760,118,206,12,'#37343e',6)+R(760,118,150,12,C.vio2,6)+Tx(760,154,'SHA256SUMS',12.5,C.dim,500,'start',true)+R(760,164,206,12,'#37343e',6)+R(760,164,150,12,C.cyn,6)+Ci(1010,143,26,'#182a21',C.grn,2)+Pa('M998 143 l8 8 16 -17',C.grn,3.4)+Tx(760,206,'They must match before you run it.',14,C.mut)+Tx(760,230,'A mismatch means stop.',14,C.amb,600);
    p[3]=R(736,268,316,156,'#1e1d22',16,C.amb,1.8,AC)+A('lock',752,284,42)+Tx(806,304,'SmartScreen warning?',17,C.amb,600)+Tx(806,328,'on Windows downloads',13.5,C.mut)+Tx(752,364,'Verify the checksum from SHA256SUMS,',14,C.mut)+Tx(752,388,'then allow the app to run.',14,C.mut);
    return {k:'checksum-verification',h:452,p:p,deco:deco};
  }
  p[0]=R(10,10,340,142,'#1f1d23',13,C.vio,1.8,AC)+A('download',22,22,42)+Tx(76,44,'Release binary',17,C.ink,600)+Tx(76,68,'Choeng-Rayu/rayucode-v2',12.6,C.mut,500,'start',true)+Ln(24,82,336,82,C.line,1.3)+Tx(24,108,'Linux · macOS · Windows',14,C.mut)+Tx(24,132,'x86_64 & aarch64 builds',13.5,C.dim);
  p[1]=R(10,164,340,142,'#1f1d23',13,C.cyn,1.8,AC)+Tx(24,192,'SHA256SUMS',16.5,C.ink,700,'start',true)+A('document',292,174,38)+Tx(24,214,'one line per release asset',13.5,C.mut)+R(24,228,240,9,'#37343e',4.5)+R(24,244,170,9,'#37343e',4.5)+R(24,260,206,9,'#37343e',4.5)+Tx(24,290,'published with every release',13.3,C.cyn,600);
  p[2]=R(10,318,340,172,'#1f1d23',13,C.grn,1.8,AC)+Tx(24,348,'Compare the two',16.5,C.ink,600)+Tx(24,374,'binary',12.5,C.dim,500,'start',true)+R(116,362,162,10,'#37343e',5)+R(116,362,112,10,C.vio2,5)+Tx(24,408,'SHA256SUMS',12.5,C.dim,500,'start',true)+R(116,396,162,10,'#37343e',5)+R(116,396,112,10,C.cyn,5)+Ci(304,384,22,'#182a21',C.grn,2)+Pa('M293 384 l7 7 13 -14',C.grn,3)+Tx(24,440,'must match before running',14,C.mut)+Tx(24,464,'a mismatch means stop',13.5,C.amb,600);
  p[3]=R(10,502,340,134,'#1e1d22',13,C.amb,1.8,AC)+A('lock',22,514,36)+Tx(68,536,'SmartScreen warning?',16.5,C.amb,600)+Tx(24,574,'Verify the checksum from SHA256SUMS,',13.3,C.mut)+Tx(24,596,'then allow it to run.',13.3,C.mut)+Tx(24,620,'Windows downloads only',12.5,C.dim);
  return {k:'checksum-verification',h:656,p:p,deco:''};
})

/* ---------- install-path-fix (PATH precedence stack) ---------- */
SC['install-path-fix']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[1]=R(26,36,380,244,'#1a191e',15,'#393641',2,AC)+Dots(48,58)+Tx(110,63,'which rayu',13,C.dim,500,'start',true)+Ln(26,78,406,78,'#322f39',1.5)+Tx(48,116,'$ which rayu',16,C.ink,600,'start',true)+R(44,130,344,42,'#16211d',9,C.grn,1.5)+Tx(58,157,'1',13,C.grn,700,'start',true)+Tx(80,157,'~/.local/bin/rayu',14,C.ink,600,'start',true)+End(376,157,'chosen',12.5,C.grn,600)+Tx(58,194,'2',13,C.dim,700,'start',true)+Tx(80,194,'~/.cargo/bin/rayu',13.5,C.dim,500,'start',true)+End(376,194,'skipped',12.5,C.dim)+Tx(58,226,'3',13,C.dim,700,'start',true)+Tx(80,226,'npm global bin',13.5,C.dim,500,'start',true)+End(376,226,'skipped',12.5,C.dim)+Tx(48,262,'first match wins',13,C.mut);
    p[0]=R(26,296,380,156,'#1f1d23',15,C.cyn,1.8,AC)+A('terminal',44,312,42)+Tx(100,336,'Open a new terminal',18,C.ink,600)+Tx(100,360,'so PATH reloads',14,C.mut)+Tx(100,386,'After any PATH edit, start a fresh',13.5,C.mut)+Tx(100,408,'shell and run which rayu again.',13.5,C.mut);
    deco+=Tx(440,50,'PATH lookup order',19,C.ink,700)+End(1056,50,'top of PATH is searched first',13,C.dim);
    p[2]=R(440,84,616,86,'#16211d',13,C.grn,2,AC)+R(458,102,62,36,'#162a22',9,C.grn,1.5)+Mid(489,126,'1st',14,C.grn,700)+Tx(538,112,'~/.local/bin',16.5,C.ink,700,'start',true)+Tx(538,138,'$HOME/.local/bin — must come first on PATH',14,C.mut)+A('link',990,102,48);
    deco+=R(440,180,616,58,'#1f1d23',12,C.line,1.5)+R(458,192,62,34,'#1d1c21',9,C.line2,1.4)+Mid(489,214,'2nd',13,C.dim,700)+Tx(538,215,'~/.cargo/bin',15,C.mut,500,'start',true)+End(1038,215,'old Rust install',12.5,C.dim);
    deco+=R(440,248,616,58,'#1f1d23',12,C.line,1.5)+R(458,260,62,34,'#1d1c21',9,C.line2,1.4)+Mid(489,282,'3rd',13,C.dim,700)+Tx(538,283,'npm global bin',15,C.mut,500,'start',true)+End(1038,283,'legacy Node CLI',12.5,C.dim);
    p[3]=R(440,318,616,74,'#201c18',13,C.amb,1.9,AC)+A('tool',454,332,40)+Tx(506,346,'npm uninstall -g @rayu-dev/rayu-cli',15,C.amb,600,'start',true)+Tx(506,370,'removes the legacy Node CLI that can shadow rayu',13.8,C.mut);
    p[4]=R(440,404,616,72,'#16211d',13,C.grn,1.9,AC)+A('checks',454,418,40)+Tx(506,436,'Native rayu wins',18,C.ink,700)+Tx(506,458,'rayu version confirms the native binary',13.8,C.mut);
    return {k:'path-precedence-stack',h:500,p:p,deco:deco};
  }
  let deco=Tx(14,36,'Fix PATH shadowing',20,C.ink,700);
  p[0]=R(10,50,340,84,'#1f1d23',13,C.cyn,1.7,AC)+A('terminal',22,66,34)+Tx(66,86,'Open a new terminal',16.5,C.ink,600)+Tx(66,108,'so PATH reloads',13.8,C.mut);
  p[1]=R(10,146,340,148,'#1a191e',13,'#393641',1.7,AC)+Tx(24,178,'$ which rayu',14,C.ink,600,'start',true)+R(22,190,276,36,'#16211d',8,C.grn,1.4)+Tx(32,213,'1  ~/.local/bin/rayu',12.6,C.ink,600,'start',true)+End(286,213,'chosen',12,C.grn,600)+Tx(32,248,'2  ~/.cargo/bin/rayu',12.6,C.dim,500,'start',true)+Tx(32,274,'3  npm global bin',12.6,C.dim,500,'start',true);
  p[2]=R(10,306,340,82,'#16211d',13,C.grn,1.9,AC)+R(22,318,46,30,'#162a22',8,C.grn,1.4)+Mid(45,339,'1st',12.5,C.grn,700)+Tx(80,340,'~/.local/bin',15,C.ink,700,'start',true)+Tx(24,374,'must come before cargo & npm bins',13,C.mut);
  deco+=R(10,398,340,36,'#1f1d23',10,C.line,1.4)+Tx(24,421,'2   ~/.cargo/bin',13,C.mut,500,'start',true)+R(10,440,340,36,'#1f1d23',10,C.line,1.4)+Tx(24,463,'3   npm global bin',13,C.mut,500,'start',true);
  p[3]=R(10,488,340,100,'#201c18',13,C.amb,1.9,AC)+Tx(24,518,'Remove the old npm CLI',16,C.ink,600)+Tx(24,544,'npm uninstall -g',13,C.amb,600,'start',true)+Tx(24,566,'@rayu-dev/rayu-cli',13,C.amb,600,'start',true);
  p[4]=R(10,600,340,94,'#16211d',13,C.grn,1.9,AC)+A('checks',22,614,38)+Tx(72,636,'Native rayu wins',16.5,C.ink,700)+Tx(72,660,'rayu version confirms it',13.8,C.mut);
  return {k:'path-precedence-stack',h:714,p:p,deco:deco};
})

/* ---------- install-binary-layout (filesystem tree sketch) ---------- */
SC['install-binary-layout']=(()=>{
  const p=[];
  if(!m){
    let deco=R(430,28,622,452,'#1d1b21',16,C.line,1.8)+Ln(462,110,462,440,C.line2,2);
    p[0]=A('folder',448,44,42)+Tx(504,68,'Rayu home layout',20,C.ink,700)+Tx(504,92,'~/.rayu — Linux & macOS paths',13.8,C.mut)+Ln(504,102,706,102,C.vio,2.6,'class="story-accent"');
    p[1]=R(28,150,330,124,'#1f1d23',14,C.cyn,1.9,AC)+Tag(48,178,'ON PATH',C.cyn)+A('link',296,166,40)+Tx(48,208,'~/.local/bin/rayu',15,C.ink,600,'start',true)+Tx(48,234,'launcher symlink',14,C.mut)+Tx(48,256,'launches the stable binary',13,C.dim);
    p[2]=R(472,120,556,78,'#1f1d23',12,C.vio,1.8,AC)+A('terminal',486,136,40)+Tx(542,152,'~/.rayu/builds/stable/rayu',14.2,C.ink,600,'start',true)+Tx(542,176,'stable release binary',13.8,C.mut);
    p[3]=R(472,208,556,68,'#1f1d23',12,C.blue,1.8,AC)+A('layers',486,220,38)+Tx(540,236,'~/.rayu/builds/versions/<ver>/',14,C.ink,600,'start',true)+Tx(540,258,'immutable store shared by CLI, Desktop, VS Code',13.5,C.mut);
    p[4]=R(472,286,556,68,'#1f1d23',12,C.amb,1.8,AC)+A('settings',486,298,38)+Tx(540,314,'~/.rayu/config.toml',14,C.ink,600,'start',true)+Tx(540,336,'main TOML configuration',13.8,C.mut);
    p[5]=R(472,364,556,88,'#1f1d23',12,C.mint,1.8,AC)+A('lock',486,382,38)+Tx(540,396,'rayu-auth.json  ·  sessions/',14,C.ink,600,'start',true)+Tx(540,420,'CLI sign-in + saved conversation transcripts',13.5,C.mut)+Tx(540,440,'auth/desktop.json · auth/vscode.json for the other surfaces',12.6,C.dim);
    deco+=Tx(32,72,'The rayu on your PATH',19,C.ink,700)+Tx(32,96,'is a link into ~/.rayu',13.5,C.mut);
    deco+=Pa('M362 212 C 404 212 424 160 464 160',C.cyn,2.4,'none','stroke-dasharray="4 7"')+Tri(468,160,'r',C.cyn,7)+Tx(366,190,'symlink →',12.5,C.cyn,600,'start',true);
    deco+=Tag(32,326,'SHARED BY EVERY SURFACE',C.dim)+Chip(28,340,88,34,'CLI','#1f1d23',C.cyn,C.ink,13)+Chip(124,340,112,34,'Desktop','#1f1d23',C.vio,C.ink,13)+Chip(244,340,114,34,'VS Code','#1f1d23',C.grn,C.ink,13)+Tx(32,404,'One immutable version store,',14,C.mut)+Tx(32,426,'reused by all three surfaces.',14,C.mut);
    return {k:'filesystem-tree',h:500,p:p,deco:deco};
  }
  let deco=A('folder',12,12,42)+Tx(64,38,'Rayu home layout',19,C.ink,700)+Tx(64,60,'~/.rayu — Linux & macOS paths',13,C.mut)+Ln(64,70,300,70,C.vio,2.4,'class="story-accent"');
  p[0]=deco;
  p[1]=R(10,84,340,76,'#1f1d23',13,C.cyn,1.8,AC)+A('link',22,100,34)+Tx(66,112,'~/.local/bin/rayu',13.4,C.ink,600,'start',true)+Tx(66,136,'launcher symlink on PATH',13.3,C.mut);
  deco=Pa('M180 166 L180 184',C.line2,2.2)+Tri(180,190,'d',C.line2,6)+R(10,194,340,304,'#1d1b21',14,C.line,1.7);
  p[2]=R(20,206,320,72,'#1f1d23',11,C.vio,1.7,AC)+Tx(34,238,'~/.rayu/builds/stable/rayu',12.8,C.ink,600,'start',true)+Tx(34,262,'stable release binary',13.3,C.mut);
  p[3]=R(20,286,320,70,'#1f1d23',11,C.blue,1.7,AC)+Tx(34,316,'~/.rayu/builds/versions/<ver>/',12.4,C.ink,600,'start',true)+Tx(34,340,'shared store for every surface',13.3,C.mut);
  p[4]=R(20,364,320,62,'#1f1d23',11,C.amb,1.7,AC)+Tx(34,392,'~/.rayu/config.toml',12.8,C.ink,600,'start',true)+Tx(34,414,'main TOML configuration',13.3,C.mut);
  p[5]=R(20,434,320,56,'#1f1d23',11,C.mint,1.7,AC)+Tx(34,458,'rayu-auth.json · sessions/',12.4,C.ink,600,'start',true)+Tx(34,478,'CLI sign-in + saved transcripts',12.8,C.mut);
  deco+=Tag(14,526,'SHARED BY EVERY SURFACE',C.dim)+Chip(10,538,86,34,'CLI','#1f1d23',C.cyn,C.ink,13)+Chip(104,538,108,34,'Desktop','#1f1d23',C.vio,C.ink,13)+Chip(220,538,116,34,'VS Code','#1f1d23',C.grn,C.ink,13)+Tx(14,600,'One version store, all three surfaces.',13.5,C.mut);
  return {k:'filesystem-tree',h:620,p:p,deco:deco};
})

/* ---------- install-build-from-source (build terminal + output) ---------- */
SC['install-build-from-source']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,700,452,'#1a191e',16,'#393641',2)+Dots(50,50)+Tx(120,55,'bash — build from source',13.5,C.dim,500,'start',true)+Ln(26,72,726,72,'#322f39',1.6);
    p[0]=R(42,84,652,80,'#1f1d23',11,C.cyn,1.7,AC)+Tx(58,118,'$',16,C.grn,700,'start',true)+Tx(78,118,'git clone https://github.com/Choeng-Rayu/rayucode-v2.git',14.4,C.ink,600,'start',true)+Tx(78,144,'clones the Rust CLI repository',14,C.mut);
    p[1]=R(42,174,652,68,'#1e1c22',11,C.line2,1.6,AC)+Tx(58,204,'$',15.5,C.grn,700,'start',true)+Tx(78,204,'cd rayucode-v2',15,C.ink,600,'start',true)+Tx(78,228,'enter the source folder',14,C.mut);
    p[2]=R(42,252,652,120,'#1e1c22',11,C.vio,1.8,AC)+Tx(58,282,'$',15.5,C.grn,700,'start',true)+Tx(78,282,'cargo build --release --bin rayu',15,C.ink,600,'start',true)+Tx(78,306,'compiles the native binary',14,C.mut)+Tx(78,334,'→ target/release/rayu',14.2,C.mint,600,'start',true)+Chip(536,266,142,32,'Rust · cargo','#222026',C.vio,C.ink,12.5,false);
    p[3]=R(42,382,652,82,'#1f1d23',11,C.pink,1.7,AC)+A('laptop',56,396,40)+Tx(108,412,'Other surfaces build from rayucode-app',16,C.ink,600)+Tx(108,438,'Desktop & VS Code: Choeng-Rayu/rayucode-app',13.6,C.mut);
    deco+=Tx(752,60,'Build output',19,C.ink,700)+R(752,80,300,150,'#16211d',14,C.grn,1.8)+A('rocket',770,94,52)+Tx(770,182,'rayu',22,C.mint,700,'start',true)+Tx(770,208,'target/release/rayu',13.4,C.ink,500,'start',true)+R(752,246,300,44,'#1f1d23',11,C.line,1.5)+Mid(902,274,'Rust toolchain + cargo',14.5,C.mut)+R(752,300,300,44,'#1f1d23',11,C.line,1.5)+Mid(902,328,'No Node or npm runtime',14.5,C.mut)+Tx(752,376,'Public releases are compiled',13.8,C.mut)+Tx(752,398,'from this same repository.',13.8,C.mut);
    return {k:'source-build-terminal',h:500,p:p,deco:deco};
  }
  let deco=R(8,10,344,486,'#1a191e',15,'#393641',2)+Dots(28,32)+Tx(84,36,'build from source',12.5,C.dim,500,'start',true)+Ln(8,48,352,48,'#322f39',1.4);
  p[0]=R(18,58,324,104,'#1f1d23',11,C.cyn,1.7,AC)+Tx(28,86,'$ git clone',13.2,C.grn,600,'start',true)+Tx(28,108,'  https://github.com/',13.2,C.ink,600,'start',true)+Tx(28,130,'  Choeng-Rayu/rayucode-v2.git',13.2,C.ink,600,'start',true)+Tx(28,152,'clone the Rust CLI repo',13.4,C.mut);
  p[1]=R(18,170,324,78,'#1e1c22',11,C.line2,1.6,AC)+Tx(28,198,'$ cd rayucode-v2',13.5,C.ink,600,'start',true)+Tx(28,224,'enter the source folder',13.5,C.mut);
  p[2]=R(18,256,324,120,'#1e1c22',11,C.vio,1.8,AC)+Tx(28,284,'$ cargo build --release --bin rayu',12.9,C.ink,600,'start',true)+Tx(28,308,'compiles the native binary',13.5,C.mut)+Tx(28,334,'→ target/release/rayu',13.4,C.mint,600,'start',true)+Tx(28,358,'Rust toolchain + cargo',12.8,C.vio2,600);
  p[3]=R(18,384,324,96,'#1f1d23',11,C.pink,1.7,AC)+A('laptop',26,398,32)+Tx(66,414,'Other surfaces',16,C.ink,600)+Tx(26,446,'from Choeng-Rayu/rayucode-app',12.8,C.mut)+Tx(26,466,'Desktop & VS Code live there',13,C.dim);
  deco+=R(8,508,344,130,'#16211d',14,C.grn,1.8)+A('rocket',20,524,48)+Tx(80,550,'rayu',20,C.mint,700,'start',true)+Tx(80,574,'target/release/rayu',13.2,C.ink,500,'start',true)+Tx(24,612,'Rust toolchain + cargo — no Node or npm',13.4,C.mut);
  return {k:'source-build-terminal',h:658,p:p,deco:deco};
})

/* ---------- sessions-uninstall-cli (deletion map) ---------- */
SC['sessions-uninstall-cli']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,610,452,'#1b1a1f',16,'#3f2f3c',1.8)+Tag(48,58,'UNINSTALL CLI',C.red)+Tx(48,88,'Remove the binary',22,C.ink,700)+Tx(48,112,'macOS & Linux commands',14,C.mut);
    p[0]=R(46,130,570,80,'#1d1c21',12,C.red,1.8,AC)+Tx(62,162,'rm -f ~/.local/bin/rayu',15.5,C.red,600,'start',true)+Tx(62,188,'removes the launcher symlink',13.8,C.mut);
    p[1]=R(46,220,570,74,'#1d1c21',12,C.org,1.8,AC)+Tx(62,250,'rm -rf ~/.rayu/builds',15.5,C.org,600,'start',true)+Tx(62,272,'deletes every managed build',13.8,C.mut);
    p[2]=R(46,304,570,74,'#1d1c21',12,C.amb,1.8,AC)+Tx(62,334,'rm -rf ~/.rayu/builds-lock',15.5,C.amb,600,'start',true)+Tx(62,356,'clears the build lock file',13.8,C.mut);
    deco+=R(46,392,570,62,'#1f1d23',11,C.line,1.5)+Tx(62,418,'Windows: delete rayu.exe in %LOCALAPPDATA%\\rayu\\bin',12.6,C.mut,500,'start',true)+Tx(62,440,'and the builds folder under %LOCALAPPDATA%\\rayu.',12.6,C.dim,500,'start',true);
    p[3]=R(656,24,398,452,'#1e1d23',16,C.amb,1.8,AC)+Tag(678,58,'OPTIONAL — FULL WIPE',C.amb)+Tx(678,90,'Delete ~/.rayu too',21,C.ink,700)+Tx(678,116,'wipes saved data as well as the CLI',13.8,C.mut)+R(678,134,354,42,'#1e1c22',10,C.line2,1.5)+Tx(692,160,'sessions/',13.8,C.cyn,600,'start',true)+End(1020,160,'saved transcripts',12.8,C.mut)+R(678,184,354,42,'#1e1c22',10,C.line2,1.5)+Tx(692,210,'rayu-auth.json',13.8,C.mint,600,'start',true)+End(1020,210,'CLI sign-in',12.8,C.mut)+R(678,234,354,42,'#1e1c22',10,C.line2,1.5)+Tx(692,260,'config.toml',13.8,C.amb,600,'start',true)+End(1020,260,'settings',12.8,C.mut)+R(678,284,354,42,'#1e1c22',10,C.line2,1.5)+Tx(692,310,'auth/',13.8,C.vio2,600,'start',true)+End(1020,310,'Desktop & VS Code sign-ins',12.8,C.mut)+Tx(678,360,'Also remove ~/.config/rayucode to',13.8,C.mut)+Tx(678,382,'delete the saved API key file.',13.8,C.mut)+R(678,404,354,48,'#201c18',11,C.amb,1.5)+A('shield',688,415,26)+Tx(724,424,'Keep ~/.rayu to reinstall',13.6,C.ink,600)+Tx(724,442,'and stay signed in.',13,C.mut);
    return {k:'deletion-map',h:500,p:p,deco:deco};
  }
  let deco=Tx(14,36,'Uninstall the CLI',20,C.ink,700)+Tx(14,58,'macOS & Linux commands',13.5,C.mut);
  p[0]=R(10,72,340,86,'#1d1c21',13,C.red,1.8,AC)+Tx(26,106,'rm -f ~/.local/bin/rayu',13.5,C.red,600,'start',true)+Tx(26,132,'removes the launcher symlink',13.8,C.mut);
  p[1]=R(10,168,340,82,'#1d1c21',13,C.org,1.8,AC)+Tx(26,202,'rm -rf ~/.rayu/builds',13.5,C.org,600,'start',true)+Tx(26,228,'deletes managed builds',13.8,C.mut);
  p[2]=R(10,260,340,82,'#1d1c21',13,C.amb,1.8,AC)+Tx(26,294,'rm -rf ~/.rayu/builds-lock',13.5,C.amb,600,'start',true)+Tx(26,320,'clears the build lock file',13.8,C.mut);
  deco+=Tx(14,372,'Windows: delete rayu.exe in',13.3,C.mut)+Tx(14,392,'%LOCALAPPDATA%\\rayu\\bin and builds.',12.8,C.dim,500,'start',true);
  p[3]=R(10,410,340,356,'#1e1d23',14,C.amb,1.8,AC)+Tag(24,438,'OPTIONAL — FULL WIPE',C.amb)+Tx(24,468,'Delete ~/.rayu too',18,C.ink,700)+Tx(24,490,'wipes sessions, auth, config',13.5,C.mut)+R(24,502,312,42,'#1e1c22',10,C.line2,1.4)+Tx(36,528,'sessions/',13.3,C.cyn,600,'start',true)+End(324,528,'transcripts',12.6,C.mut)+R(24,552,312,42,'#1e1c22',10,C.line2,1.4)+Tx(36,578,'rayu-auth.json',13.3,C.mint,600,'start',true)+End(324,578,'CLI sign-in',12.6,C.mut)+R(24,602,312,42,'#1e1c22',10,C.line2,1.4)+Tx(36,628,'config.toml',13.3,C.amb,600,'start',true)+End(324,628,'settings',12.6,C.mut)+R(24,652,312,42,'#1e1c22',10,C.line2,1.4)+Tx(36,678,'auth/',13.3,C.vio2,600,'start',true)+End(324,678,'Desktop & VS Code',12.6,C.mut)+Tx(36,722,'Also remove ~/.config/rayucode to',13.2,C.mut)+Tx(36,742,'delete the saved API key file.',13.2,C.mut);
  deco+=Tx(14,790,'Keep ~/.rayu to reinstall and stay signed in.',13.4,C.mut);
  return {k:'deletion-map',h:812,p:p,deco:deco};
})
/* ---------- first-session (TUI walkthrough) ---------- */
SC['first-session']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(26,24,372,206,'#1a191e',15,'#393641',2,AC)+Dots(48,48)+Tx(110,53,'terminal — sign in',13,C.dim,500,'start',true)+Ln(26,68,398,68,'#322f39',1.5)+Tx(46,104,'$',16,C.grn,700,'start',true)+Tx(66,104,'rayu login',16,C.ink,600,'start',true)+Tx(66,132,'opens browser sign-in',14,C.mut)+Tx(66,154,'or paste RAYU_API_KEY',14,C.mut)+Chip(46,172,168,30,'rayu_sk_live_…','#1f1d23',C.line2,C.cyn,12.5);
    p[1]=R(26,244,372,232,'#1a191e',15,C.line,2,AC)+Dots(48,268)+Tx(110,273,'terminal — launch',13,C.dim,500,'start',true)+Ln(26,288,398,288,'#322f39',1.5)+Tx(46,326,'$',16,C.grn,700,'start',true)+Tx(66,326,'cd ~/projects/my-app',16,C.ink,600,'start',true)+Tx(46,360,'$',16,C.grn,700,'start',true)+Tx(66,360,'rayu',16,C.cyn,700,'start',true)+Tx(66,388,'launch inside any project folder',14,C.mut)+Tx(66,412,'First launch walks you through',13.5,C.dim)+Tx(66,432,'signing in.',13.5,C.dim)+A('terminal',310,398,62);
    deco+=R(420,24,636,456,'#1b191e',16,'#3c3944',2)+Dots(446,46)+Tx(500,51,'rayu — ~/projects/my-app',13.5,C.dim,500,'start',true)+Ln(420,66,1056,66,'#322f39',1.5);
    p[2]=Tag(444,92,'YOU',C.dim)+R(444,102,588,54,'#222027',12,C.blue,1.6,AC)+Tx(462,135,'Explain how authentication works in this repo. Give me file paths.',16,C.ink,500)+Kbd(444,164,62,'Enter',C.grn,'#16211d',C.grn)+Tx(520,183,'sends the prompt; Rayu explores with read, glob, grep & bash',13.5,C.mut);
    p[3]=R(444,222,588,64,'#1e1d22',12,C.cyn,1.7,AC)+Tx(460,261,'@src/auth/session.rs',16,C.cyn,600,'start',true)+Tx(678,261,'check if expired refresh tokens can race',15,C.ink,500)+R(458,268,204,3,C.cyn,1.5)+Tx(444,308,'autocomplete triggers as you type — the file is attached as context',13.5,C.mut);
    p[4]=Tx(444,336,'Shift+Tab cycles permission modes:',14,C.mut)+R(444,344,102,32,'#211f25',9,C.line,1.5)+Mid(495,365,'Full Manage',12.5,C.mut,600,false)+R(552,344,58,32,'#1b2b31',9,C.cyn,2,AC)+Mid(581,365,'Plan',12.5,C.cyn,700,false)+R(616,344,52,32,'#211f25',9,C.line,1.5)+Mid(642,365,'Ask',12.5,C.mut,600,false)+R(674,344,82,32,'#211f25',9,C.line,1.5)+Mid(715,365,'Auto-edit',12.5,C.mut,600,false)+R(762,344,110,32,'#211f25',9,C.line,1.5)+Mid(817,365,'Orchestrator',12.5,C.mut,600,false)+Tx(444,412,'/plan split the config parser',13.8,C.cyn,600,'start',true)+Tx(444,434,'into validation and loading modules',13.8,C.mint,500,'start',true);
    return {k:'tui-first-session',h:500,p:p,deco:deco};
  }
  let deco=A('user',12,10,34)+Tx(56,34,'Your first session',19,C.ink,700)+Tx(56,56,'terminal-first quickstart',13,C.mut);
  p[0]=R(10,68,340,102,'#1e1c22',13,C.cyn,1.8,AC)+Tx(24,98,'$ rayu login',13.5,C.grn,600,'start',true)+Tx(24,122,'opens browser sign-in',13.5,C.mut)+Tx(24,148,'or paste RAYU_API_KEY',13.5,C.mut);
  p[1]=R(10,180,340,80,'#1e1c22',13,C.line2,1.8,AC)+Tx(24,210,'$ cd ~/projects/my-app',13,C.ink,600,'start',true)+Tx(24,232,'$ rayu',13,C.cyn,600,'start',true)+Tx(178,232,'launch in project',13,C.mut);
  deco+=R(10,272,340,436,'#1b191e',15,'#3c3944',2)+Dots(32,292)+Tx(86,296,'rayu — ~/projects/my-app',12.5,C.dim,500,'start',true)+Ln(10,306,350,306,'#322f39',1.4);
  p[2]=Tag(24,330,'YOU',C.dim)+R(24,338,312,58,'#222027',11,C.blue,1.6,AC)+Tx(36,362,'Explain how authentication',15,C.ink,500)+Tx(36,382,'works in this repo.',15,C.ink,500)+Kbd(24,404,60,'Enter',C.grn,'#16211d',C.grn)+Tx(94,422,'sends the prompt',13.5,C.mut);
  p[3]=R(24,444,312,84,'#1e1d22',11,C.cyn,1.7,AC)+Tx(36,470,'@src/auth/session.rs',13.5,C.cyn,600,'start',true)+Tx(36,490,'check if expired refresh',14,C.ink,500)+Tx(36,510,'tokens can race',14,C.ink,500)+Tx(24,548,'autocomplete triggers as you type',13.3,C.mut);
  p[4]=Tx(24,574,'Shift+Tab cycles permission modes:',13.3,C.mut)+R(24,584,100,30,'#211f25',8,C.line,1.4)+Mid(74,604,'Full Manage',12,C.mut,600,false)+R(132,584,56,30,'#1b2b31',8,C.cyn,2,AC)+Mid(160,604,'Plan',12,C.cyn,700,false)+R(196,584,50,30,'#211f25',8,C.line,1.4)+Mid(221,604,'Ask',12,C.mut,600,false)+R(24,620,84,30,'#211f25',8,C.line,1.4)+Mid(66,640,'Auto-edit',12,C.mut,600,false)+R(116,620,104,30,'#211f25',8,C.line,1.4)+Mid(168,640,'Orchestrator',12,C.mut,600,false)+Tx(24,674,'/plan split the config parser',13,C.cyn,600,'start',true)+Tx(24,694,'into validation and loading modules',13,C.mint,500,'start',true);
  return {k:'tui-first-session',h:722,p:p,deco:deco};
})

/* ---------- shared-engine (daemon hub) ---------- */
SC['shared-engine']=(()=>{
  const p=[];
  if(!m){
    let deco=Tx(540,52,'One engine, every surface',24,C.ink,700,'middle')+Tx(540,80,'CLI, Desktop & VS Code attach to one local daemon',15.5,C.mut,500,'middle')+Tag(32,36,'SEPARATE SIGN-INS',C.dim)+Tag(746,80,'SHARED ON DISK',C.dim);
    const link=(x1,y1,x2,y2,c)=>Pa('M'+x1+' '+y1+' C'+(x1+30)+' '+y1+' '+(x2-30)+' '+y2+' '+x2+' '+y2,c,2.2,'none','stroke-dasharray="4 7"');
    deco+=link(360,96,416,178,C.cyn)+link(360,204,416,226,C.vio2)+link(360,312,416,276,C.grn)+link(704,200,738,166,C.cyn)+link(704,248,738,306,C.amb);
    p[0]=R(420,120,280,216,'#211f25',22,C.vio,2.6,AC)+A('server',508,136,64)+Mid(560,230,'Shared rayu daemon',21,C.ink,700)+Mid(560,256,'rayu serve',14.5,C.cyn,600,true)+Mid(560,280,'rayu api-bridge',13.5,C.mut,500,true)+Ci(560,308,4,C.grn)+Tx(572,312,'local · one per machine',12.5,C.dim);
    const surf=(i,y,c,title,path)=>R(30,y,330,88,'#1f1d23',13,c,1.8,AC)+A(d.nodes[i].icon,44,y+18,36)+Tx(94,y+36,title,17.5,C.ink,600)+Tx(94,y+60,path,13.2,C.mut,500,'start',true);
    p[1]=surf(1,52,C.cyn,'CLI sign-in','~/.rayu/rayu-auth.json');
    p[2]=surf(2,160,C.vio,'Desktop sign-in','~/.rayu/auth/desktop.json');
    p[3]=surf(3,268,C.grn,'VS Code sign-in','~/.rayu/auth/vscode.json');
    p[4]=R(742,96,308,120,'#1f1d23',13,C.cyn,1.8,AC)+A('chat',756,112,42)+Tx(812,140,'Shared sessions',18,C.ink,600)+Tx(812,164,'~/.rayu/sessions/',13.2,C.mut,500,'start',true)+Tx(758,196,'every surface reads the same transcripts',13.2,C.dim);
    p[5]=R(742,240,308,128,'#1f1d23',13,C.amb,1.8,AC)+A('settings',756,256,42)+Tx(812,284,'Shared settings',18,C.ink,600)+Tx(812,308,'~/.rayu/config.toml',13.2,C.mut,500,'start',true)+Tx(758,340,'one config for CLI, Desktop, VS Code',13.2,C.dim);
    deco+=Tx(746,412,'Sign-ins stay separate per surface.',14.5,C.mut)+Tx(746,436,'Sessions, MCP and settings sync through the daemon.',13.2,C.dim);
    return {k:'daemon-hub-map',h:486,p:p,deco:deco};
  }
  let deco=Tx(14,34,'One shared engine',20,C.ink,700)+Tx(14,56,'one local daemon · three surfaces',13.5,C.mut);
  p[0]=R(20,70,320,130,'#211f25',16,C.vio,2.2,AC)+A('server',152,80,56)+Mid(180,170,'Shared rayu daemon',18,C.ink,700)+Mid(180,194,'rayu serve / api-bridge',12.8,C.cyn,600,true);
  deco+=Pa('M180 206 L180 222',C.line2,2.2)+Tri(180,228,'d',C.line2,6);
  const surf=(i,y,c,title,path)=>R(10,y,340,76,'#1f1d23',12,c,1.7,AC)+A(d.nodes[i].icon,22,y+12,32)+Tx(66,y+28,title,16.5,C.ink,600)+Tx(66,y+52,path,12.4,C.mut,500,'start',true);
  p[1]=surf(1,234,C.cyn,'CLI sign-in','~/.rayu/rayu-auth.json');
  p[2]=surf(2,320,C.vio,'Desktop sign-in','~/.rayu/auth/desktop.json');
  p[3]=surf(3,406,C.grn,'VS Code sign-in','~/.rayu/auth/vscode.json');
  deco+=Tag(14,508,'SHARED ON DISK',C.dim);
  p[4]=R(10,520,340,80,'#1f1d23',12,C.cyn,1.7,AC)+A('chat',22,532,36)+Tx(70,552,'Shared sessions',16.5,C.ink,600)+Tx(70,576,'~/.rayu/sessions/',12.8,C.mut,500,'start',true);
  p[5]=R(10,612,340,80,'#1f1d23',12,C.amb,1.7,AC)+A('settings',22,624,36)+Tx(70,644,'Shared settings',16.5,C.ink,600)+Tx(70,668,'~/.rayu/config.toml',12.8,C.mut,500,'start',true);
  deco+=Tx(14,718,'Sign-ins stay separate; sessions & settings sync.',13.3,C.mut);
  return {k:'daemon-hub-map',h:738,p:p,deco:deco};
})

/* ---------- install-prompt-shortcuts (prefix legend) ---------- */
SC['install-prompt-shortcuts']=(()=>{
  const p=[];
  if(!m){
    p[0]=R(60,36,960,84,'#1f1d23',20,C.vio,2,AC)+A('chat',82,56,40)+Tx(136,72,'Prompt bar',22,C.ink,700)+Tx(136,98,'Three prefixes change what happens when you type inside the TUI',15,C.mut)+End(996,82,'type · press Enter',13,C.cyn,600);
    const panel=(i,x,tc,sigil,sigSize,title,kicker,desc,l1,l2,effect,sx,tx)=>R(x,144,300,276,'#1f1d23',15,tc,1.9,AC)+Tx(sx||(x+22),144+64,sigil,sigSize,tc,700,'start',true)+Tx(tx||(x+90),144+44,title,19.5,C.ink,700)+Tag(tx||(x+90),144+66,kicker,tc)+Tx(x+24,144+110,desc,15,C.mut)+R(x+24,144+128,252,80,'#1a191e',10,tc,1.5)+Tx(x+38,144+162,l1,14.8,tc,600,'start',true)+Tx(x+38,144+186,l2,13.5,C.mut)+Tx(x+24,144+244,effect,14.2,C.ink,500);
    p[1]=panel(1,60,C.cyn,'@',44,'File or symbol','FILE OR SYMBOL','Reference a file or symbol','@src/auth/session.rs','autocomplete as you type','adds that file to the prompt');
    p[2]=panel(2,390,C.amb,'!',44,'Inline shell','RUN A SHELL CHECK','Run a quick shell check inline','!git status --short','no agent turn needed','prints output, keeps the thread');
    p[3]=panel(3,720,C.pink,'/btw',28,'Side question','ASK WITHOUT CLUTTER','Ask a side question','/btw what does the retry','helper return on 429?','answer arrives without clutter',752,844);
    return {k:'prompt-prefix-legend',h:448,p:p,deco:''};
  }
  p[0]=R(10,10,340,84,'#1f1d23',15,C.vio,2,AC)+A('chat',22,28,38)+Tx(70,46,'Prompt bar',17.5,C.ink,700)+Tx(70,68,'Three prefixes inside the TUI',13.5,C.mut);
  const pan=(i,y,tc,sigil,sigSize,sigX,titleX,title,kicker,l1,l2,effect)=>R(10,y,340,210,'#1f1d23',14,tc,1.9,AC)+Tx(sigX,y+62,sigil,sigSize,tc,700,'start',true)+Tx(titleX,y+40,title,18,C.ink,700)+Tag(titleX,y+62,kicker,tc)+R(24,y+82,312,88,'#1a191e',10,tc,1.5)+Tx(38,y+116,l1,14.2,tc,600,'start',true)+Tx(38,y+142,l2,13.5,C.mut)+Tx(24,y+196,effect,14,C.ink,500);
  p[1]=pan(1,104,C.cyn,'@',40,30,88,'File or symbol','FILE OR SYMBOL','@src/auth/session.rs','autocomplete as you type','adds the file to your prompt');
  p[2]=pan(2,326,C.amb,'!',40,30,88,'Inline shell','RUN A SHELL CHECK','!git status --short','no agent turn needed','prints output, keeps the thread');
  p[3]=pan(3,548,C.pink,'/btw',30,24,115,'Side question','ASK WITHOUT CLUTTER','/btw what does the retry','helper return on 429?','answer arrives without clutter');
  return {k:'prompt-prefix-legend',h:770,p:p,deco:''};
})

/* ---------- choose-model (model picker + effort/context) ---------- */
SC['choose-model']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(26,24,600,176,'#1a191e',15,'#393641',2,AC)+Tag(48,50,'BROWSE — COMMAND LINE',C.dim)+Tx(48,84,'$ rayu model list',16,C.ink,600,'start',true);
    const ids=['deepseek-v4.1-flash-cloud','deepseek-v4-pro','us.anthropic.claude-sonnet-4-6','us.anthropic.claude-opus-4-6','grok-4.7','longcat-2.5'];
    ids.forEach((id,k)=>{const cx=48+(k%2)*292,cy=116+Math.floor(k/2)*24;p[0]+=Tx(cx,cy,id,13.4,C.mut,500,'start',true);});
    p[1]=R(26,216,600,260,'#1c1b20',15,C.line,2,AC)+Tag(48,244,'SWITCH — /model PICKER',C.cyn);
    p[1]=p[1]+R(44,252,564,180,'#1a191e',12,C.line2,1.6)+Tx(60,280,'/model deepseek-v4-pro',15,C.vio2,600,'start',true)+Ln(60,290,592,290,C.line,1.3)+R(60,300,532,38,'#302e37',9,C.blue,1.6,AC)+Tx(76,325,'deepseek-v4-pro',14.5,C.ink,600,'start',true)+End(576,325,'Enter switches',12.5,C.cyn,600)+Ln(60,384,592,384,C.line,1.2)+Tx(76,366,'us.anthropic.claude-sonnet-4-6',14,C.mut,500,'start',true)+Tx(76,408,'longcat-2.5',14,C.mut,500,'start',true);
    p[2]=R(38,436,536,36,'#1f1d23',10,C.amb,1.7,AC)+Kbd(46,440,74,'Ctrl+O',C.amb,'#2f2d35',C.amb)+Tx(132,460,'pins the highlighted model as your default',14.5,C.mut);
    deco+=R(652,24,404,452,'#1e1c22',16,C.line,1.8)+Tag(674,50,'MODEL DETAIL',C.dim)+Tx(674,86,'deepseek-v4-pro',17,C.ink,700,'start',true)+Tx(674,110,'exact catalog id — no short aliases',14,C.mut,500,'start',true);
    p[3]=R(672,126,364,164,'#201e24',12,C.amb,1.8,AC)+Tag(690,152,'REASONING EFFORT',C.amb)+Tx(690,182,'/effort high',16,C.amb,600,'start',true)+R(690,198,68,26,'#302e37',7,C.line,1.4)+Mid(724,216,'low',12.5,C.dim,600,true)+R(766,198,68,26,'#302e37',7,C.line,1.4)+Mid(800,216,'med',12.5,C.dim,600,true)+R(842,198,68,26,C.amb,7,C.amb,1.4)+Mid(876,216,'high',12.5,'#1a160c',700,true)+R(918,198,68,26,'#302e37',7,C.line,1.4)+Mid(952,216,'max',12.5,C.dim,600,true)+Tx(690,256,'/effort cycles or picks low → max',13.8,C.mut)+Tx(690,278,'higher effort = more thinking tokens per turn',12.8,C.dim);
    p[4]=R(672,304,364,150,'#201e24',12,C.cyn,1.8,AC)+Tag(690,330,'CONTEXT WINDOW',C.cyn)+R(690,344,328,20,'#302e37',10)+R(690,344,210,20,C.cyn,10)+Ln(952,334,952,374,C.amb,2.6)+Tx(952,330,'',12,C.amb)+Chip(690,380,96,30,'/compact','#1f1d23',C.cyn,C.mint,13)+Chip(796,380,96,30,'/context','#1f1d23',C.cyn,C.mint,13)+Tx(690,438,'compaction summarizes early turns',13.8,C.mut);
    return {k:'model-picker-effort',h:500,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,176,'#1a191e',13,'#393641',1.8,AC)+Tag(22,34,'BROWSE — RAYU MODEL LIST',C.dim)+Tx(22,60,'$ rayu model list',13.8,C.ink,600,'start',true);
  ['deepseek-v4.1-flash-cloud','deepseek-v4-pro','us.anthropic.claude-sonnet-4-6','us.anthropic.claude-opus-4-6','grok-4.7','longcat-2.5'].forEach((id,k)=>{p[0]+=Tx(22,86+k*17,id,12.2,C.mut,500,'start',true);});
  p[1]=R(10,198,340,200,'#1c1b20',13,C.line,1.8,AC)+Tag(22,220,'SWITCH — /model PICKER',C.cyn)+R(20,228,320,160,'#1a191e',11,C.line2,1.5)+Tx(32,256,'/model deepseek-v4-pro',13.5,C.vio2,600,'start',true)+Ln(32,266,328,266,C.line,1.2)+R(28,272,304,34,'#302e37',8,C.blue,1.5)+Tx(40,295,'deepseek-v4-pro',13.2,C.ink,600,'start',true)+Tx(40,330,'us.anthropic.claude-sonnet-4-6',12.6,C.mut,500,'start',true)+Tx(40,364,'longcat-2.5',12.6,C.mut,500,'start',true);
  p[2]=R(10,408,340,68,'#1f1d23',12,C.amb,1.6,AC)+Kbd(22,428,78,'Ctrl+O',C.amb,'#2f2d35',C.amb)+Tx(112,440,'pin this model as',13.8,C.ink,500)+Tx(112,460,'your default',13.8,C.ink,500);
  p[3]=R(10,488,340,150,'#201e24',12,C.amb,1.8,AC)+Tag(22,512,'REASONING EFFORT',C.amb)+Tx(22,538,'/effort high',14.2,C.amb,600,'start',true);
  [['low',22,C.dim,'#302e37',C.line,C.dim],['med',100,C.dim,'#302e37',C.line,C.dim],['high',178,'#1a160c',C.amb,C.amb,'#1a160c'],['max',256,C.dim,'#302e37',C.line,C.dim]].forEach(t=>{p[3]+=R(t[1],550,70,26,t[3],7,t[4],1.4)+Mid(t[1]+35,567.5,t[0],12.2,t[5],700,true);});
  p[3]+=Tx(22,606,'low → max · more effort, more thinking',13,C.mut)+Tx(22,626,'tokens per turn',12.8,C.dim);
  p[4]=R(10,648,340,148,'#201e24',12,C.cyn,1.8,AC)+Tag(22,672,'CONTEXT WINDOW',C.cyn)+R(22,684,316,18,'#302e37',9)+R(22,684,200,18,C.cyn,9)+Ln(275,676,275,712,C.amb,2.4)+Chip(22,720,90,28,'/compact','#1f1d23',C.cyn,C.mint,12.5)+Chip(120,720,90,28,'/context','#1f1d23',C.cyn,C.mint,12.5)+Tx(22,776,'compaction summarizes early turns',13,C.mut);
  return {k:'model-picker-effort',h:806,p:p,deco:deco};
})

/* ---------- install-model-ids-cli (exact ids terminal + composer) ---------- */
SC['install-model-ids-cli']=(()=>{
  const p=[];
  if(!m){
    let deco=R(26,24,660,452,'#1a191e',16,'#393641',2)+Dots(50,50)+Tx(120,55,'terminal — exact model ids',13.5,C.dim,500,'start',true)+Ln(26,72,686,72,'#322f39',1.6);
    p[0]=R(44,80,624,64,'#25191f',11,C.red,1.7,AC)+Chip(60,96,88,32,'sonnet','#181118',C.red,C.red,13)+R(60,111,88,2,C.red,1)+Chip(158,96,80,32,'opus','#181118',C.red,C.red,13)+R(158,111,80,2,C.red,1)+Tx(258,117,'not accepted on --model',14.5,C.mut);
    const cmd=(i,y,c,line,sub)=>R(44,y,624,64,'#1e1c22',11,c,1.6,AC)+Tx(60,y+28,'$',14.5,C.grn,700,'start',true)+Tx(82,y+28,line,14.8,C.ink,600,'start',true)+Tx(82,y+50,sub,13.5,C.mut);
    p[1]=cmd(1,154,C.cyn,'rayu --model deepseek-v4.1-flash-cloud','pick one model id for this launch');
    p[2]=cmd(2,226,C.vio,'rayu model list','every id you can pass to --model');
    p[3]=cmd(3,298,C.mint,'rayu model list --json','machine-readable catalog output');
    p[4]=cmd(4,370,C.amb,'rayu model list --verbose','adds the provider selection summary');
    p[5]=R(708,56,348,336,'#1f1d23',14,C.blue,1.8,AC)+A('model',974,72,54)+Tx(730,92,'Desktop & VS Code',19,C.ink,700)+Tx(730,116,'pick from the Composer’s model',14.5,C.mut)+Tx(730,138,'dropdown — synced with the engine.',14.5,C.mut)+R(728,154,308,84,'#1a191e',12,C.line,1.5)+R(740,170,232,44,'#302e37',10,C.blue,1.6)+Tx(750,197,'deepseek-v4.1-flash-cloud',12.6,C.ink,600,'start',true)+Pa('M958 186 l7 7 -7 7',C.cyn,2.2)+Tx(730,268,'The same selection and per-role',14,C.mut)+Tx(730,290,'defaults sync cleanly with the engine.',14,C.mut)+Tx(730,332,'Pickers show labels.',13.2,C.dim)+Chip(730,344,150,30,'exact ids required','#1f1d23',C.cyn,C.cyn,12.5,false);
    deco+=Tx(708,430,'Short aliases like sonnet or opus never reach',14,C.mut)+Tx(708,452,'the API — always pass a catalog id.',14,C.mut);
    return {k:'model-id-terminal',h:500,p:p,deco:deco};
  }
  let deco=Tx(14,36,'Exact model ids',20,C.ink,700);
  p[0]=R(10,50,340,92,'#25191f',13,C.red,1.7,AC)+Tag(24,74,'ALIASES REJECTED',C.red)+Chip(24,86,86,30,'sonnet','#181118',C.red,C.red,12.5)+R(24,100,86,2,C.red,1)+Chip(118,86,74,30,'opus','#181118',C.red,C.red,12.5)+R(118,100,74,2,C.red,1)+Tx(204,106,'— not accepted',13,C.mut);
  const cmd=(i,y,c,label,l1,l2,note)=>R(10,y,340,l2?104:86,'#1e1c22',13,c,1.6,AC)+Tag(24,y+22,label,c)+(l2?Tx(24,y+50,l1,13.5,C.ink,600,'start',true)+Tx(24,y+72,l2,13.5,C.ink,600,'start',true):Tx(24,y+52,l1,13.5,C.ink,600,'start',true)+Tx(24,y+74,note,13,C.mut));
  p[1]=cmd(1,152,C.cyn,'PICK AT LAUNCH','$ rayu --model','deepseek-v4.1-flash-cloud');
  p[2]=cmd(2,266,C.vio,'LIST ALL IDS','$ rayu model list',null,'every id for --model');
  p[3]=cmd(3,362,C.mint,'JSON OUTPUT','$ rayu model list --json',null,'machine-readable catalog info');
  p[4]=cmd(4,458,C.amb,'VERBOSE','$ rayu model list --verbose',null,'provider selection summary');
  p[5]=R(10,554,340,142,'#1f1d23',13,C.blue,1.8,AC)+A('model',22,568,32)+Tx(64,588,'Desktop & VS Code',16.5,C.ink,600)+Tx(24,626,'Pick from the Composer’s model dropdown',13.3,C.mut)+R(24,640,312,42,'#302e37',9,C.blue,1.6)+Tx(38,666,'deepseek-v4.1-flash-cloud',12.8,C.ink,600,'start',true)+Pa('M312 655 l6 6 -6 6',C.cyn,2);
  return {k:'model-id-terminal',h:712,p:p,deco:deco};
})

/* ---------- install-model-by-workload (workload → id matcher) ---------- */
SC['install-model-by-workload']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(26,34,272,412,'#211f25',16,C.vio,2.2,AC)+A('model',112,58,100)+Mid(162,196,'Choose by workload',21,C.ink,700)+Mid(162,222,'Exact ids, no aliases',15,C.mut)+Ln(62,244,262,244,C.line2,1.6)+Tx(56,278,'Match the job on the left to',14,C.mut)+Tx(56,300,'the exact catalog id on the right.',14,C.mut)+R(52,326,220,96,'#1d1b21',12,C.vio,1.6)+Tx(70,356,'Every id comes from',14,C.mut)+Tx(70,380,'rayu model list',13.8,C.vio2,600,'start',true)+Tx(70,404,'and the live catalog.',14,C.mut);
    deco+=Tag(330,46,'WORKLOAD',C.dim)+Tag(666,46,'EXACT MODEL ID',C.dim);
    const rows=[[1,C.cyn,'Fast everyday coding','deepseek-v4.1-flash-cloud'],[2,C.vio2,'Tough architecture','deepseek-v4-pro'],[3,C.mint,'Balanced precision','us.anthropic.claude-sonnet-4-6'],[4,C.amb,'Heavy planning','us.anthropic.claude-opus-4-6'],[5,C.pink,'Extra-long context','longcat-2.5']];
    rows.forEach(r=>{const y=64+(r[0]-1)*82;p[r[0]]=R(330,y,726,70,'#1e1c22',13,r[1],1.8,AC)+A(d.nodes[r[0]].icon,344,y+17,36)+Tx(392,y+32,r[2],17.5,C.ink,600)+Pa('M628 '+(y+35)+' h26 m-6 -5 l6 5 -6 5',r[1],2.2)+R(662,y+15,380,40,'#1b191e',10,r[1],1.5)+Tx(678,y+40,r[3],14.3,r[1],600,'start',true);});
    return {k:'workload-model-matcher',h:478,p:p,deco:deco};
  }
  p[0]=R(10,10,340,126,'#211f25',14,C.vio,2,AC)+A('model',22,24,42)+Tx(76,46,'Choose by workload',19,C.ink,700)+Tx(76,70,'Exact ids, no aliases',14,C.mut)+Ln(24,88,336,88,C.line2,1.4)+Tx(24,112,'Match the job to a catalog id.',14,C.mut);
  const rows=[[1,C.cyn,'Fast everyday coding','deepseek-v4.1-flash-cloud'],[2,C.vio2,'Tough architecture','deepseek-v4-pro'],[3,C.mint,'Balanced precision','us.anthropic.claude-sonnet-4-6'],[4,C.amb,'Heavy planning','us.anthropic.claude-opus-4-6'],[5,C.pink,'Extra-long context','longcat-2.5']];
  rows.forEach(r=>{const y=148+(r[0]-1)*112;p[r[0]]=R(10,y,340,104,'#1e1c22',13,r[1],1.8,AC)+A(d.nodes[r[0]].icon,22,y+10,30)+Tx(62,y+30,r[2],16.5,C.ink,600)+R(22,y+44,316,44,'#1b191e',10,r[1],1.5)+Tx(36,y+72,r[3],13.2,r[1],600,'start',true);});
  return {k:'workload-model-matcher',h:714,p:p,deco:''};
})

/* ---------- install-vision-attachments (attachment funnel) ---------- */
SC['install-vision-attachments']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    const xs=[26,234,442,650,858],Y=58,W_=196,Hh=196;
    const arrow=(k,c)=>{const cx=xs[k]+W_/2;deco+=Pa('M'+cx+' '+(Y+Hh+4)+' L'+cx+' 322',c,2.2)+Tri(cx,330,'d',c,6);};
    p[0]=R(xs[0],Y,W_,Hh,'#162422',14,C.grn,1.9,AC)+A('image',xs[0]+14,Y+12,38)+Tx(xs[0]+14,Y+76,'Use a vision model',15.4,C.ink,600)+Tx(xs[0]+14,Y+104,'check the catalog for',13.4,C.mut)+Tx(xs[0]+14,Y+124,'vision support',13.8,C.grn,600)+Tx(xs[0]+14,Y+152,'then attach images',13.4,C.mut)+Tx(xs[0]+14,Y+174,'and files.',13.4,C.mut);
    p[1]=R(xs[1],Y,W_,Hh,'#1f1d23',14,C.cyn,1.9,AC)+A('keyboard',xs[1]+14,Y+12,38)+Tx(xs[1]+14,Y+76,'Paste from clipboard',15.4,C.ink,600)+Kbd(xs[1]+14,Y+90,70,'Ctrl+V',C.ink)+Kbd(xs[1]+90,Y+90,62,'Alt+V',C.ink)+Tx(xs[1]+14,Y+146,'in the TUI',14,C.mut)+Tx(xs[1]+14,Y+170,'image lands in prompt',13.2,C.dim);
    p[2]=R(xs[2],Y,W_,Hh,'#1f1d23',14,C.vio,1.9,AC)+A('laptop',xs[2]+14,Y+12,38)+Tx(xs[2]+14,Y+76,'Drag and drop',15.4,C.ink,600)+Tx(xs[2]+14,Y+102,'Desktop or VS Code',14.2,C.mut)+R(xs[2]+14,Y+118,168,52,'#1c1b20',10,C.line2,1.5)+Mid(xs[2]+98,Y+149,'drop image here',13.2,C.dim,500);
    p[3]=R(xs[3],Y,W_,Hh,'#1f1d23',14,C.mint,1.9,AC)+A('files',xs[3]+14,Y+12,38)+Tx(xs[3]+14,Y+76,'Attach by path',15.4,C.ink,600)+Tx(xs[3]+14,Y+112,'@path/to/image.png',13.2,C.mint,600,'start',true)+Tx(xs[3]+14,Y+146,'in any prompt',14,C.mut)+Tx(xs[3]+14,Y+170,'vision model reads it',13.2,C.dim);
    p[4]=R(xs[4],Y,W_,Hh,'#1f1d23',14,C.pink,1.9,AC)+A('code',xs[4]+14,Y+12,38)+Tx(xs[4]+14,Y+76,'Attach source files',15.4,C.ink,600)+Tx(xs[4]+14,Y+112,'@file',13.4,C.pink,600,'start',true)+Tx(xs[4]+14,Y+146,'autocomplete as you type',13.2,C.mut)+Tx(xs[4]+14,Y+170,'adds source context',13.2,C.dim);
    arrow(0,C.grn);arrow(1,C.cyn);arrow(2,C.vio);arrow(3,C.mint);arrow(4,C.pink);
    deco+=R(26,330,1028,124,'#1f1e23',20,C.vio,2.2)+Tag(50,358,'PROMPT BAR',C.dim)+R(50,366,980,54,'#1a191e',12,C.line2,1.6)+R(62,376,126,34,'#222027',9,C.cyn,1.5)+Mid(125,398,'image.png',12.4,C.cyn,600,true)+R(196,376,222,34,'#222027',9,C.blue,1.5)+Tx(208,398,'@src/auth/session.rs',12.4,C.ink,500,'start',true)+Tx(430,398,'check if expired refresh tokens can race',14.6,C.ink,500)+Tx(50,442,'everything you attach becomes context in this prompt',13.4,C.mut);
    return {k:'attachment-funnel',h:480,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,92,'#162422',13,C.grn,1.8,AC)+A('image',22,24,38)+Tx(72,44,'Use a vision model',16.5,C.ink,600)+Tx(72,68,'check catalog for vision support',13.2,C.mut);
  p[1]=R(10,114,340,112,'#1f1d23',13,C.cyn,1.8,AC)+A('keyboard',22,128,34)+Tx(68,148,'Paste from clipboard',16.5,C.ink,600)+Kbd(24,164,80,'Ctrl+V',C.ink)+Kbd(112,164,70,'Alt+V',C.ink)+Tx(24,212,'the image lands in your prompt',13.2,C.mut);
  p[2]=R(10,238,340,86,'#1f1d23',13,C.vio,1.8,AC)+A('laptop',22,252,34)+Tx(68,272,'Drag and drop',16.5,C.ink,600)+Tx(24,310,'in Desktop or VS Code',13.8,C.mut);
  p[3]=R(10,336,340,86,'#1f1d23',13,C.mint,1.8,AC)+A('files',22,350,34)+Tx(68,370,'Attach by path',16.5,C.ink,600)+Tx(24,406,'@path/to/image.png',13.2,C.mint,600,'start',true);
  p[4]=R(10,434,340,86,'#1f1d23',13,C.pink,1.8,AC)+A('code',22,448,34)+Tx(68,468,'Attach source files',16.5,C.ink,600)+Tx(24,504,'@file',13.2,C.pink,600,'start',true)+Tx(82,504,'+ autocomplete as you type',13.2,C.mut);
  deco+=Pa('M180 524 L180 542',C.line2,2.2)+Tri(180,548,'d',C.line2,6)+R(10,552,340,134,'#1f1e23',15,C.vio,2)+Tag(24,578,'PROMPT BAR',C.dim)+R(24,588,142,32,'#222027',8,C.cyn,1.4)+Mid(95,609,'image.png',12.2,C.cyn,600,true)+R(24,628,270,32,'#222027',8,C.blue,1.4)+Tx(36,649,'@src/auth/session.rs',12.2,C.ink,500,'start',true)+Tx(24,678,'attached → context in the prompt',13,C.mut);
  return {k:'attachment-funnel',h:700,p:p,deco:deco};
})

/* ---------- config-layers (terraced precedence slabs) ---------- */
SC['config-layers']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    const slab=(i,y,x,c,title,line,lineMono,tag)=>R(x,y,700,88,'#201e24',14,c,1.9,AC)+A(d.nodes[i].icon,x+18,y+22,44)+Tx(x+76,y+42,title,19,C.ink,700)+Tx(x+76,y+66,line,lineMono?14:14.2,lineMono?c:C.mut,lineMono?600:500,'start',!!lineMono)+End(x+684,y+46,tag,12.5,lineMono?c:C.dim,600);
    p[0]=slab(0,310,48,C.blue,'Global settings','~/.rayu/config.toml',true,'BASE');
    p[1]=slab(1,224,88,C.vio2,'Add project overrides','./.rayu/config.toml',true,'OVERRIDES GLOBAL');
    p[2]=slab(2,138,128,C.mint,'Tweak inside the TUI','/config opens settings',true,'EDITS YOUR SETTINGS');
    p[3]=slab(3,52,168,C.amb,'Override one invocation','CLI flags for one run',false,'HIGHEST · ONE RUN');
    deco+=Pa('M960 428 L960 72',C.amb,3)+Tri(960,60,'u',C.amb,9)+Tx(960,470,'first read ↑',13,C.dim,500,'middle')+Tx(960,42,'last word wins',13.5,C.amb,700,'middle');
    return {k:'precedence-terraces',h:496,p:p,deco:deco};
  }
  let deco=Tx(14,34,'How settings stack',20,C.ink,700);
  p[0]=R(10,58,326,114,'#201e24',13,C.blue,1.8,AC)+A('settings',22,72,34)+Tx(66,90,'Global settings',17,C.ink,600)+Tx(22,130,'~/.rayu/config.toml',13,C.blue,600,'start',true)+Tx(22,156,'base defaults',13,C.mut);
  p[1]=R(18,186,326,114,'#201e24',13,C.vio2,1.8,AC)+A('folder',30,200,34)+Tx(74,218,'Add project overrides',16.5,C.ink,600)+Tx(30,258,'./.rayu/config.toml',13,C.vio2,600,'start',true)+Tx(30,284,'wins over global',13,C.mut);
  p[2]=R(26,314,326,114,'#201e24',13,C.mint,1.8,AC)+A('terminal',38,328,34)+Tx(82,346,'Tweak inside the TUI',16.5,C.ink,600)+Tx(38,386,'/config opens settings',13,C.mint,600,'start',true)+Tx(38,412,'saved from the session',13,C.mut);
  p[3]=R(34,442,318,114,'#201e24',13,C.amb,1.8,AC)+A('tool',46,456,34)+Tx(90,474,'Override one run',16.5,C.ink,600)+Tx(46,514,'CLI flags for one invocation',13.8,C.ink,500)+Tx(46,540,'highest precedence · then gone',12.8,C.amb,600);
  deco+=Tx(14,592,'Later layers win; CLI flags apply once.',13.3,C.mut);
  return {k:'precedence-terraces',h:612,p:p,deco:deco};
})

/* ---------- install-session-hibernation (timeline + gauges) ---------- */
SC['install-session-hibernation']=(()=>{
  const p=[];
  if(!m){
    let deco=Pa('M282 180 L292 180',C.line2,2.2)+Tri(296,180,'r',C.line2,6)+Pa('M282 180 M556 150 C562 150 560 150 566 150',C.line2,2)+Tri(562,150,'r',C.line2,6)+Pa('M556 150 L562 150',C.line2,2)+Pa('M432 232 L432 244',C.line2,2.2)+Tri(432,250,'d',C.line2,6)+Pa('M556 340 L562 340',C.line2,2)+Tri(562,340,'r',C.line2,6);
    p[0]=R(26,40,252,392,'#1e1c22',16,C.blue,1.9,AC)+Ci(152,150,72,'#1e1d22',C.blue,3)+Ci(152,150,3,C.blue)+Pa('M152 150 L152 108',C.blue,3)+Pa('M152 150 L188 168',C.cyn,3)+Mid(152,166,'1800s',20,C.ink,700,true)+Mid(152,260,'Idle timeout',18,C.ink,700)+Mid(152,286,'hibernation_idle_secs',13,C.blue,600,true)+Mid(152,308,'= 1800',13,C.mut,500,true)+Mid(152,340,'0 disables hibernation',13.5,C.mut)+Mid(152,368,'idle session pauses here',13.5,C.dim)+Mid(152,398,'then hibernates',13.5,C.blue,600);
    p[1]=R(300,40,250,190,'#1f1d23',14,C.mint,1.9,AC)+Tag(320,68,'HIBERNATE MODE',C.mint)+Tx(320,98,'Pick hibernate mode',17.5,C.ink,600)+Chip(320,110,210,30,'caches','#1f1d23',C.cyn,C.ink,14,true)+Chip(320,146,210,30,'transcript','#1f1d23',C.vio2,C.ink,14,true)+Chip(320,182,210,30,'exit','#1f1d23',C.mut,C.ink,14,true);
    p[2]=R(300,246,250,186,'#1f1d23',14,C.vio,1.9,AC)+Tag(320,274,'WAKE MODE',C.vio2)+Tx(320,302,'Choose wake mode',17.5,C.ink,600)+R(318,316,100,66,'#222027',10,C.cyn,1.7)+Mid(368,348,'internal',13,C.cyn,700,true)+Mid(368,366,'on its own',11.5,C.mut)+R(426,316,104,66,'#1e1d22',10,C.line2,1.5)+Mid(478,348,'external',13,C.mut,600,true)+Mid(478,366,'on request',11.5,C.dim)+Tx(320,404,'wakes on its own or on request',13.2,C.mut);
    p[3]=R(566,40,236,190,'#1f1d23',14,C.pink,1.9,AC)+A('phone',584,56,40)+Tx(584,120,'Mobile push alerts',17,C.ink,600)+Tx(584,146,'mobile_push = true',13,C.pink,600,'start',true)+Tx(584,172,'sent when paired',13.4,C.mut)+R(584,186,200,30,'#1e1d22',8,C.pink,1.5)+Ci(598,201,4,C.pink)+Tx(610,205,'push notification',12.2,C.mut);
    p[4]=R(566,248,488,184,'#1f1d23',14,C.amb,1.9,AC)+Tag(588,276,'COMPACTION BACKUP',C.amb)+Tx(588,304,'Compaction safety net',17.5,C.ink,600)+R(588,320,444,22,'#242229',11)+R(588,320,355,22,C.amb,11)+Ln(943,310,943,354,C.amb,2.6)+Mid(943,302,'.80',12,C.amb,700,true)+Tx(588,378,'reactive_threshold = 0.80',13.5,C.amb,600,'start',true)+Tx(588,404,'summarizes early turns before the window fills',13.8,C.mut);
    deco+=Tx(30,458,'Idle sessions hibernate instead of holding memory; transcripts stay on disk.',14,C.mut);
    return {k:'hibernation-timeline',h:480,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,150,'#1e1c22',14,C.blue,1.9,AC)+Ci(62,80,40,'#1e1d22',C.blue,2.6)+Pa('M62 44 A36 36 0 1 1 28 88',C.blue,3)+Ci(94,86,4,C.cyn)+Mid(62,85,'1800s',12.5,C.ink,700,true)+Tx(118,52,'Idle timeout',17,C.ink,700)+Tx(118,76,'hibernation_idle_secs',12.6,C.blue,600,'start',true)+Tx(118,98,'= 1800',12.6,C.mut,500,'start',true)+Tx(24,140,'0 disables hibernation',13.2,C.mut);
  p[1]=R(10,172,340,146,'#1f1d23',14,C.mint,1.9,AC)+Tag(24,196,'HIBERNATE MODE',C.mint)+Tx(24,222,'Pick hibernate mode',16.5,C.ink,600)+Chip(24,236,92,34,'caches','#1f1d23',C.cyn,C.ink,13)+Chip(124,236,110,34,'transcript','#1f1d23',C.vio2,C.ink,13)+Chip(242,236,84,34,'exit','#1f1d23',C.mut,C.ink,13)+Tx(24,298,'where the idle session rests',13.2,C.mut);
  p[2]=R(10,330,340,146,'#1f1d23',14,C.vio,1.9,AC)+Tag(24,354,'WAKE MODE',C.vio2)+Tx(24,380,'Choose wake mode',16.5,C.ink,600)+R(24,394,148,42,'#222027',9,C.cyn,1.6)+Mid(98,420,'internal',13,C.cyn,700,true)+R(182,394,144,42,'#1e1d22',9,C.line2,1.5)+Mid(254,420,'external',13,C.mut,600,true)+Tx(24,462,'wake on its own or on request',13.2,C.mut);
  p[3]=R(10,488,340,110,'#1f1d23',14,C.pink,1.9,AC)+A('phone',22,502,36)+Tx(70,522,'Mobile push alerts',16.5,C.ink,600)+Tx(70,546,'mobile_push = true',13.2,C.pink,600,'start',true)+Tx(24,584,'a push when paired',13.2,C.mut);
  p[4]=R(10,610,340,150,'#1f1d23',14,C.amb,1.9,AC)+Tag(24,634,'COMPACTION BACKUP',C.amb)+Tx(24,660,'Compaction safety net',16.5,C.ink,600)+R(24,674,312,18,'#242229',9)+R(24,674,250,18,C.amb,9)+Ln(274,666,274,702,C.amb,2.4)+Tx(24,712,'reactive_threshold = 0.80',13,C.amb,600,'start',true)+Tx(24,744,'summarizes early turns in time',13.2,C.mut);
  return {k:'hibernation-timeline',h:776,p:p,deco:deco};
})

/* ---------- install-ambient-loop (loop map + config sheet) ---------- */
SC['install-ambient-loop']=(()=>{
  const p=[];
  if(!m){
    let deco=Ci(330,250,152,'none','#393641',2)+Pa('M432 140 A152 152 0 0 1 482 250',C.cyn,2.2)+Tri(486,256,'r',C.cyn,6)+Pa('M256 346 A152 152 0 0 1 200 268',C.vio2,2.2)+Tri(196,262,'u',C.vio2,6)+Pa('M450 350 A152 152 0 0 1 350 402',C.pink,2.2)+Tri(344,402,'l',C.pink,6)+Pa('M190 220 A152 152 0 0 1 240 132',C.mint,2.2)+Tri(246,128,'r',C.mint,6);
    p[0]=R(236,188,188,124,'#1f1e24',16,C.red,2,AC)+Mid(330,218,'Ambient loop',17.5,C.ink,700)+R(296,230,68,28,'#302e37',14,C.line2,1.8)+Ci(312,244,9,'#a6a39b')+Mid(330,280,'OFF by default',14,C.red,700)+Mid(330,300,'enabled = false',12.5,C.dim,500,true);
    p[1]=R(32,212,200,78,'#1f1d23',13,C.cyn,1.8,AC)+A('model',42,228,32)+Tx(82,244,'Provider & model',14.6,C.ink,600)+Tx(44,272,'provider · model · keys',11.8,C.cyn,500,'start',true);
    p[2]=R(200,34,260,78,'#1f1d23',13,C.mint,1.8,AC)+A('clock',212,50,34)+Tx(256,66,'Bound the interval',15.6,C.ink,600)+Tx(256,88,'5 to 120 minutes per cycle',13,C.mint,500);
    p[3]=R(430,212,210,78,'#1f1d23',13,C.vio2,1.8,AC)+A('shield',440,228,32)+Tx(480,244,'Pause while active',14.6,C.ink,600)+Tx(442,272,'pause_on_active_session',11.8,C.vio2,600,'start',true);
    p[4]=R(200,378,260,78,'#1f1d23',13,C.pink,1.8,AC)+A('branch',212,394,34)+Tx(256,410,'Prefix its work',15.6,C.ink,600)+Tx(256,432,'ambient/',13.4,C.pink,600,'start',true)+Tx(330,432,'branches',13.4,C.mut);
    deco+=R(660,34,396,432,'#1d1b21',16,C.line,1.8)+A('settings',678,50,40)+Tx(730,78,'[ambient]',18,C.vio2,700,'start',true)+Tx(730,100,'in ~/.rayu/config.toml',12.8,C.mut,500,'start',true)+R(678,122,360,296,'#1a191e',12,C.line,1.5)+Tx(694,152,'[ambient]',13.5,C.vio2,600,'start',true)+Tx(694,178,'enabled = false',13.2,C.amb,600,'start',true)+Tx(694,204,'provider = ""',13.2,C.mut,500,'start',true)+Tx(694,230,'model = ""',13.2,C.mut,500,'start',true)+Tx(694,256,'min_interval_minutes = 5',13.2,C.cyn,500,'start',true)+Tx(694,282,'max_interval_minutes = 120',13.2,C.cyn,500,'start',true)+Tx(694,308,'pause_on_active_session = true',13.2,C.cyn,500,'start',true)+Tx(694,334,'work_branch_prefix = "ambient/"',13.2,C.pink,500,'start',true)+Tx(694,360,'visible = true',13.2,C.mut,500,'start',true)+Tx(694,392,'# off until you opt in',12.8,C.dim,500,'start',true)+Tx(694,444,'rayu ambient runs the loop',14,C.mut);
    return {k:'ambient-loop-sheet',h:500,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,118,'#1f1e24',14,C.red,1.9,AC)+A('lock',22,26,36)+Tx(70,46,'Off by default',18,C.ink,700)+R(272,28,58,28,'#302e37',14,C.line2,1.8)+Ci(288,42,9,'#a6a39b')+Tx(70,72,'enabled = false',13.4,C.amb,600,'start',true)+Tx(24,102,'opt in before ambient cycles run',13.2,C.mut);
  const car=(i,y,c,icon,title,sub1,sub2)=>R(10,y,340,94,'#1f1d23',13,c,1.8,AC)+A(icon,22,y+14,34)+Tx(68,y+30,title,16.5,C.ink,600)+(sub2?Tx(68,y+54,sub1,13.1,c,600,'start',true)+Tx(68,y+74,sub2,12.8,C.mut):Tx(68,y+56,sub1,13.2,C.mut));
  p[1]=car(1,140,C.cyn,'model','Pick provider & model','provider, model, keys');
  p[2]=car(2,244,C.mint,'clock','Bound the interval','5 to 120 minutes between cycles');
  p[3]=car(3,348,C.vio2,'shield','Pause while active','pause_on_active_session');
  p[4]=car(4,452,C.pink,'branch','Prefix its work','ambient/','work branches');
  deco+=R(10,558,340,238,'#1d1b21',14,C.line,1.6)+Tx(24,588,'[ambient]',14.5,C.vio2,700,'start',true)+Tx(24,612,'enabled = false',12.6,C.amb,600,'start',true)+Tx(24,634,'provider = ""',12.6,C.mut,500,'start',true)+Tx(24,656,'model = ""',12.6,C.mut,500,'start',true)+Tx(24,678,'min_interval_minutes = 5',12.6,C.cyn,500,'start',true)+Tx(24,700,'max_interval_minutes = 120',12.6,C.cyn,500,'start',true)+Tx(24,722,'pause_on_active_session = true',12.6,C.cyn,500,'start',true)+Tx(24,744,'work_branch_prefix = "ambient/"',12.6,C.pink,500,'start',true)+Tx(24,766,'visible = true',12.6,C.mut,500,'start',true)+Tx(24,786,'# in ~/.rayu/config.toml',12,C.dim,500,'start',true);
  return {k:'ambient-loop-sheet',h:808,p:p,deco:deco};
})

/* ---------- v3-highlights (RayuCode 3.0.0 release sheet) ---------- */
SC['v3-highlights']=(()=>{
  const p=[];
  if(!m){
    let deco='';
    p[0]=R(26,28,380,444,'#211f25',18,C.vio,2.2,AC)+Tag(50,64,'RELEASE',C.vio2)+Tx(48,156,'3.0.0',80,C.ink,700)+R(48,180,246,40,'#1d1c21',10,C.vio,1.6)+Mid(171,206,'Released 2026-11-21',14.5,C.ink,600)+Tx(50,260,'A rewrite of the CLI as one native',15.5,C.mut)+Tx(50,284,'binary — flags, config format and',15.5,C.mut)+Tx(50,308,'commands all changed from v2.',15.5,C.mut)+A('rocket',58,332,84)+Tx(162,374,'Not an update to v2:',13.6,C.vio2,600)+Tx(162,396,'a new generation.',13.6,C.mut);
    p[1]=R(426,28,306,212,'#1f1d23',14,C.blue,1.8,AC)+A('rocket',444,44,44)+Tag(666,60,'BINARY',C.blue,700)+Tx(444,128,'One native binary',21,C.ink,700)+Tx(444,154,'Rust · x86_64 & aarch64',13.4,C.blue,600)+Tx(444,184,'No Node, npm, Bun or Python',14.4,C.mut)+Tx(444,206,'runtime. No sudo needed.',14.4,C.mut);
    p[2]=R(426,256,306,216,'#1f1d23',14,C.grn,1.8,AC)+A('shield',444,272,44)+Tag(652,288,'VERIFIED',C.grn)+Tx(444,356,'Verified downloads',21,C.ink,700)+Tx(444,382,'SHA256SUMS per release',13.4,C.grn,600)+Tx(444,412,'Installer and rayu update check',14.4,C.mut)+Tx(444,434,'the checksum before installing.',14.4,C.mut);
    p[3]=R(748,28,306,140,'#1f1d23',14,C.amb,1.8,AC)+A('branch',764,40,36)+Tx(764,102,'Migrates from v2',18.5,C.ink,700)+Tx(764,126,'v2 renamed to rayu-legacy',13.2,C.amb,600)+Tx(764,150,'~/.rayu settings and sessions stay.',13.2,C.mut);
    p[4]=R(748,184,306,160,'#1f1d23',14,C.cyn,1.8,AC)+A('terminal',764,196,36)+Tx(764,260,'New command set',18.5,C.ink,700)+Tx(764,284,'rayu run · account · model',13.2,C.cyn,600)+Tx(764,310,'One-shot mode is rayu run.',13.8,C.mut)+Tx(764,330,'Old subcommands are gone.',13.8,C.mut);
    p[5]=R(748,360,306,112,'#1f1d23',14,C.vio2,1.8,AC)+A('settings',764,372,32)+Tx(764,430,'TOML settings',18.5,C.ink,700)+Tx(764,454,'~/.rayu/config.toml',13.2,C.vio2,600);
    return {k:'release-sheet',h:492,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,176,'#211f25',15,C.vio,2,AC)+Tag(24,34,'RELEASE',C.vio2)+Tx(22,102,'3.0.0',58,C.ink,700)+R(24,116,230,34,'#1d1c21',9,C.vio,1.5)+Mid(139,139,'Released 2026-11-21',13.4,C.ink,600)+Tx(24,172,'Not an update to v2 — a rewrite.',13.6,C.mut);
  const tile=(i,y,c,icon,title,mono,body)=>R(10,y,340,112,'#1f1d23',13,c,1.7,AC)+A(icon,22,y+12,32)+Tx(66,y+30,title,16.5,C.ink,600)+Tx(24,y+64,mono,13,c,600,'start',true)+Tx(24,y+90,body,13.4,C.mut);
  p[1]=tile(1,198,C.blue,'rocket','One native binary','Rust · no Node or npm','One executable · no sudo needed.');
  p[2]=tile(2,318,C.grn,'shield','Verified downloads','SHA256SUMS per release','Installer & rayu update verify it.');
  p[3]=tile(3,438,C.amb,'branch','Migrates from v2','v2 renamed to rayu-legacy','~/.rayu keeps settings, keys, sessions.');
  p[4]=tile(4,558,C.cyn,'terminal','New command set','rayu run · account · model','One-shot mode is rayu run.');
  p[5]=tile(5,678,C.vio2,'settings','TOML settings','~/.rayu/config.toml','Readable TOML config everywhere.');
  return {k:'release-sheet',h:802,p:p,deco:deco};
})
/* ---------- role-models (role → model slot matrix + config sheet) ---------- */
SC['role-models']=(()=>{
  const p=[];
  const rows=[[1,C.blue,'Swarm workers','swarm_model'],[2,C.vio2,'Subagent tasks','subagent_model'],[3,C.mint,'Review passes','review_model'],[4,C.amb,'Judge passes','judge_model'],[5,C.pink,'Auto-memory jobs','memory_model']];
  if(!m){
    let deco=Tag(440,50,'ROLE',C.dim)+TagM(925,50,'MODEL SLOT',C.dim);
    p[0]=R(26,34,360,420,'#1f1d23',16,C.vio,1.9,AC)+A('settings',46,52,46)+Tx(106,86,'~/.rayu/config.toml',15.5,C.amb,600,'start',true)+Tag(46,138,'AGENT ROLE DEFAULTS',C.vio2)+Tx(46,180,'[agents]',28,C.vio2,700,'start',true)+Tx(46,210,'Per-role defaults live here',15,C.mut)+Ln(46,230,366,230,C.line,1.4)+Tx(46,260,'Give each background job its own',14.6,C.mut)+Tx(46,282,'model instead of reusing one.',14.6,C.mut)+R(46,302,320,82,'#1c1b20',11,C.line,1.5)+Tx(60,330,'autoselect = true',13.6,C.vio2,600,'start',true)+Tx(60,352,'picks per-role defaults',13,C.mut)+Tx(60,372,'from the catalog',13,C.mut)+A('model',296,318,50)+Tx(46,416,'Also editable via /agents and',13.8,C.mut)+Tx(46,438,'/subagent-model in the TUI.',13.8,C.mut);
    rows.forEach(r=>{const y=66+(r[0]-1)*78;
      p[r[0]]=R(440,y,616,68,'#1f1d23',13,r[1],1.8,AC)+A(d.nodes[r[0]].icon,454,y+16,36)+Tx(502,y+30,r[2],17.2,C.ink,600)+Tx(502,y+52,r[3],13.6,r[1],600,'start',true)+Pa('M700 '+(y+34)+' h30 m-6 -5 l6 5 -6 5',r[1],2.2)+R(760,y+14,280,40,'#1b191e',10,r[1],1.5)+Tx(776,y+39,'<model id>',13.6,r[1],500,'start',true)+End(1028,y+39,'slot',12,C.dim,600);
    });
    deco+=Tx(440,482,'Empty or "inherit" matches the parent model.',14,C.mut);
    return {k:'role-model-matrix',h:500,p:p,deco:deco};
  }
  let deco='';
  p[0]=R(10,10,340,154,'#1f1d23',14,C.vio,1.9,AC)+A('settings',22,22,36)+Tx(68,44,'~/.rayu/config.toml',13.4,C.amb,600,'start',true)+Tag(22,80,'AGENT ROLE DEFAULTS',C.vio2)+Tx(22,118,'[agents]',28,C.vio2,700,'start',true)+Tx(22,144,'Give each background job its own model.',13.6,C.mut);
  rows.forEach(r=>{const y=176+(r[0]-1)*102;
    p[r[0]]=R(10,y,340,92,'#1f1d23',13,r[1],1.8,AC)+A(d.nodes[r[0]].icon,22,y+14,34)+Tx(68,y+30,r[2],16.5,C.ink,600)+Tx(68,y+52,r[3],13.2,r[1],600,'start',true)+R(68,y+62,190,24,'#1b191e',7,r[1],1.3)+Tx(78,y+79,'<model id>',12.4,r[1],500,'start',true);
  });
  deco+=Tx(14,704,'Also editable with /agents or /subagent-model.',13.2,C.mut)+Tx(14,726,'autoselect = true picks per-role defaults.',13.2,C.dim);
  return {k:'role-model-matrix',h:748,p:p,deco:deco};
})
  /* ---------- dispatch + assembly ---------- */
  const key=String(d.id);
  let out=SC[key]?SC[key]():null;
  if(!out){
    const n=d.nodes||[];
    const p=[];
    const top=m?10:-10;
    n.forEach((nd,i)=>{
      const y=m?12+i*100:30+i*70, x=m?10:30, w=m?340:1020, h=m?88:60;
      p[i]=R(x,y,w,h,'#1f1d23',12,C.line2,1.6,AC)+Tx(x+16,y+(m?30:28),nd.title||('Step '+(i+1)),m?16:17.5,C.ink,600)+Tx(x+16,y+(m?58:50),nd.subtitle||'',m?13.4:14,C.mut,500,'start',!!(nd.subtitle&&/[\\/@~]|--/.test(nd.subtitle)));
    });
    out={k:'node-stack-fallback',h:m?20+n.length*100:40+n.length*70,p:p};
  }
  const jump=out.j||{};
  let svg=out.deco||'';
  svg=svg+out.p.map(function(b,i){return '<g data-part="'+i+'"'+(jump[i]?' data-jump="'+esc(jump[i])+'"':'')+'>'+(b||'')+'</g>';}).join('');
  return {kind:out.k, svg:svg, height:out.h};
};

export default scene;
