/* Adapted from the RayuCode Field guide scene module "network"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
  const W=m?360:1080;
  const C={pnl:'#1f1d23',pnl2:'#222127',ln:'#36333d',ink:'#f5f3ef',sub:'#c6c2bc',mut:'#99948a',blue:'#7a9dd3',ice:'#b0c4e5',cyan:'#72cbbd',vio:'#ac99ed',amb:'#cea948',pink:'#d782af',grn:'#61be83',red:'#dd828f',org:'#d3905a',sky:'#5fa6c5'};
  const r2=n=>Math.round(n*10)/10;
  const T=(x,y,v,s,c,w,a,mo)=>u.text(x,r2(y),v,s||16,c||C.ink,w||500,a||'start',!!mo);
  const B=(x,y,w,h,f,r,st)=>u.box(r2(x),r2(y),r2(w),r2(h),f,r==null?12:r,st||'none');
  const R=(x,y,w,h,f,r,ex)=>'<rect x="'+r2(x)+'" y="'+r2(y)+'" width="'+r2(w)+'" height="'+r2(h)+'" rx="'+(r||0)+'" fill="'+f+'"'+(ex?' '+ex:'')+'/>';
  const L=(x1,y1,x2,y2,c,sw,ex)=>'<line x1="'+r2(x1)+'" y1="'+r2(y1)+'" x2="'+r2(x2)+'" y2="'+r2(y2)+'" stroke="'+c+'" stroke-width="'+(sw||2)+'" stroke-linecap="round"'+(ex?' '+ex:'')+'/>';
  const P=(d,c,sw,f,ex)=>'<path d="'+d+'" fill="'+(f||'none')+'" stroke="'+(c||'none')+'" stroke-width="'+(sw==null?2:sw)+'" stroke-linecap="round" stroke-linejoin="round"'+(ex?' '+ex:'')+'/>';
  const Ci=(cx,cy,r,f,ex)=>'<circle cx="'+r2(cx)+'" cy="'+r2(cy)+'" r="'+r2(r)+'" fill="'+f+'"'+(ex?' '+ex:'')+'/>';
  const El=(cx,cy,rx,ry,f,ex)=>'<ellipse cx="'+r2(cx)+'" cy="'+r2(cy)+'" rx="'+r2(rx)+'" ry="'+r2(ry)+'" fill="'+f+'"'+(ex?' '+ex:'')+'/>';
  const A=(n,x,y,s)=>u.art(n,r2(x),r2(y),s);
  const AC=(x,y,w,h,r,c)=>'<rect class="story-accent" x="'+r2(x)+'" y="'+r2(y)+'" width="'+r2(w)+'" height="'+r2(h)+'" rx="'+(r||0)+'" fill="none" stroke="'+(c||'#baaaee')+'" stroke-width="2"/>';
  const ACC=(cx,cy,r,c)=>'<circle class="story-accent" cx="'+r2(cx)+'" cy="'+r2(cy)+'" r="'+r2(r)+'" fill="none" stroke="'+(c||'#baaaee')+'" stroke-width="2"/>';
  const Part=(i,inner,accent)=>'<g data-part="'+i+'" data-state="idle">'+inner+(accent||'')+'</g>';
  const chw=(ch,mo)=>{
    if(mo) return 0.6;
    if(ch===' ') return 0.28;
    if('iljI.,:;|!\'`'.indexOf(ch)>=0) return 0.27;
    if('frt()[]{}-"'.indexOf(ch)>=0) return 0.34;
    if('mwMW@'.indexOf(ch)>=0) return 0.86;
    const c=ch.charCodeAt(0);
    if(c>=65&&c<=90) return 0.68;
    if(c>=48&&c<=57) return 0.56;
    if('·•'.indexOf(ch)>=0) return 0.42;
    return 0.53;
  };
  const TW=(s,size,mo)=>{let w=0;s=String(s);for(let i=0;i<s.length;i++)w+=chw(s[i],!!mo);return w*size;};
  const Wrap=(s,size,maxW,mo)=>{const words=String(s).split(/\s+/);const out=[];let cur='';for(let i=0;i<words.length;i++){const w=words[i];const t=cur?cur+' '+w:w;if(cur&&TW(t,size,mo)>maxW){out.push(cur);cur=w;}else cur=t;}if(cur)out.push(cur);return out;};
  const Para=(x,y,v,s,c,w,maxW,lh,mo)=>{const ls=Wrap(v,s,maxW,mo);let o='';for(let i=0;i<ls.length;i++)o+=T(x,y+i*(lh||s*1.34),ls[i],s,c,w||500,'start',mo);return o;};
  const plW=(label,s,mo)=>TW(label,s||13,mo)+18;
  const pl=(x,y,label,bg,fg,s,mo,st)=>{s=s||13;const h=s+11;return R(x,y,TW(label,s,mo)+18,h,bg||C.pnl2,h/2,st?'stroke="'+st+'" stroke-width="1.2"':'')+T(x+9,y+h/2+s*0.35,label,s,fg||C.ink,700,'start',mo);};
  const Hd=(x1,y1,x2,y2,c,sz)=>{const s=sz||8.5,a=Math.atan2(y2-y1,x2-x1);return '<polygon points="'+r2(x2)+','+r2(y2)+' '+r2(x2-s*Math.cos(a-0.42))+','+r2(y2-s*Math.sin(a-0.42))+' '+r2(x2-s*Math.cos(a+0.42))+','+r2(y2-s*Math.sin(a+0.42))+'" fill="'+c+'"/>';};
  const Ar=(x1,y1,x2,y2,c,sw,ex)=>{const a=Math.atan2(y2-y1,x2-x1);return L(x1,y1,x2-6*Math.cos(a),y2-6*Math.sin(a),c,sw||2.5,ex)+Hd(x1,y1,x2,y2,c,8.5);};
  const Cu=(x1,y1,c1x,c1y,c2x,c2y,x2,y2,c,sw,ex)=>{const a=Math.atan2(y2-c2y,x2-c2x);return P('M'+r2(x1)+' '+r2(y1)+'C'+r2(c1x)+' '+r2(c1y)+' '+r2(c2x)+' '+r2(c2y)+' '+r2(x2-6*Math.cos(a))+' '+r2(y2-6*Math.sin(a)),c,sw||2.5,'none',ex)+Hd(c2x,c2y,x2,y2,c,8.5);};
  const Ck=(x,y,s,c)=>P('M'+r2(x)+' '+r2(y)+'l'+r2(s*.34)+' '+r2(s*.34)+'l'+r2(s*.58)+' '+r2(-s*.66),c,s*0.22);
  const Xx=(x,y,s,c)=>L(x-s/2,y-s/2,x+s/2,y+s/2,c,2.6)+L(x-s/2,y+s/2,x+s/2,y-s/2,c,2.6);
  const dots=(x,y,cols)=>Ci(x,y,3.6,cols[0])+Ci(x+13,y,3.6,cols[1])+Ci(x+26,y,3.6,cols[2]);
  const win=(x,y,w,h,fill,st,r)=>R(x,y,w,h,fill||'#1b191e',r==null?14:r,'stroke="'+(st||C.ln)+'" stroke-width="1.5"');
  const S={};

  /* ================= CHAPTER 15 — API keys ================= */

  S.api=()=>{
    const c1='#87a7d7',c2=C.vio,c3=C.pink,c4=C.cyan,c5=C.amb;
    if(m){
      const o=[];
      o.push(T(18,30,'API EXPLORER',12.5,C.mut,700,'start',true));
      let p0=El(86,124,84,68,'#34323c','opacity="0.55"')+El(86,120,60,48,'#3e3b47','opacity="0.38"');
      p0+=A('api',18,54,132);
      p0+=T(160,84,'gateway.rayucode.com',15,C.ink,700);
      p0+=pl(160,94,'rayu_sk_live_…','#231d11','#d7bc67',12,true,'#695a35');
      p0+=T(160,148,'your app  →',12.5,C.sub,600,'start',true)+T(160,166,'terminal  →',12.5,C.sub,600,'start',true);
      p0+=P('M62 186 C40 202 28 210 28 238 L28 668',C.blue,2.5);
      p0+=AC(18,66,132,105,22,'#92b1db');
      o.push(Part(0,p0,''));
      // row 1 chat bubble
      let r1='<polygon points="72,306 64,326 100,306" fill="#232128"/>';
      r1+=R(52,226,288,86,'#232128',18,'stroke="#5a75aa" stroke-width="1.6"');
      r1+=Ci(76,252,16,'#3d3a46')+A('chat',64,240,24);
      r1+=T(100,250,'Chat completions',16.5,C.ink,700);
      r1+=T(100,275,'POST',12.5,C.amb,700,'start',true)+T(100+TW('POST',12.5,true)+7,275,'/v1/chat/completions',13,'#f1eee9',500,'start',true);
      o.push(Part(1,Ar(28,270,48,270,c1,2.5)+r1,AC(52,226,288,86,18,c1)));
      // row 2 anthropic
      let r2s=R(52,324,288,84,'#212026',6,'stroke="#7862bd" stroke-width="1.6"');
      r2s+=T(62,382,'{',36,C.vio,700,'start',true);
      r2s+=T(88,352,'Anthropic Messages',16.5,C.ink,700);
      r2s+=T(88,377,'POST',12.5,C.amb,700,'start',true)+T(88+TW('POST',12.5,true)+7,377,'/v1/messages',13,'#f1eee9',500,'start',true);
      o.push(Part(2,Ar(28,366,46,366,c2,2.5)+r2s,AC(52,324,288,84,6,c2)));
      // row 3 image
      let r3=R(52,428,78,66,'#f5f3ef',4)+R(57,433,68,44,'#35323c',3);
      r3+=Ci(108,444,6,'#e3d396');
      r3+='<polygon points="57,477 77,452 95,477" fill="#8366e4"/><polygon points="81,477 101,457 125,477" fill="#d782af"/>';
      r3+=T(142,452,'Image generation',16.5,C.ink,700);
      r3+=T(142,472,'POST',12.5,C.amb,700,'start',true);
      r3+=T(142,492,'/v1/images/generations',13,'#f1eee9',500,'start',true);
      o.push(Part(3,Ar(28,462,46,462,c3,2.5)+r3,AC(48,424,290,78,12,c3)));
      // row 4 tts capsule
      let r4=R(46,522,294,86,'#192732',24,'stroke="#437f79" stroke-width="1.6"');
      const hh=[10,18,28,14,32,22,12,26,16,22,10];
      for(let i=0;i<hh.length;i++)r4+=L(240+i*8,560-hh[i]/2,240+i*8,560+hh[i]/2,'#72cbbd',3.6);
      r4+=T(66,552,'Text to speech',16.5,C.ink,700);
      r4+=T(66,576,'POST',12.5,C.amb,700,'start',true)+T(66+TW('POST',12.5,true)+7,576,'/v1/audio/speech',13,'#f1eee9',500,'start',true);
      r4+=T(66,600,'voice out · mp3 or raw audio',12,C.sub);
      o.push(Part(4,Ar(28,564,44,564,c4,2.5)+r4,AC(46,522,294,86,24,c4)));
      // row 5 models
      let r5=R(52,620,288,96,'#201d15',12,'stroke="#746239" stroke-width="1.6"');
      r5+='<circle cx="72" cy="642" r="9" fill="none" stroke="#cea948" stroke-width="3"/>'+L(79,649,87,657,'#cea948',3.5);
      r5+=T(96,648,'Model catalog',16.5,C.ink,700);
      r5+=T(68,678,'GET',13.5,C.cyan,700,'start',true)+T(68+TW('GET',13.5,true)+8,678,'/v1/models',13.5,'#f1eee9',500,'start',true);
      r5+=T(68,702,'what this key can call · cached',12,C.sub);
      o.push(Part(5,Ar(28,668,48,668,c5,2.5)+r5,AC(52,620,288,96,12,c5)));
      return {h:744,svg:o.join('')};
    }
    const o=[];
    o.push(T(36,40,'API EXPLORER',13.5,C.mut,700,'start',true));
    o.push(T(36,64,'One key in. Five destinations out.',17,C.sub,600));
    // left sources + gateway = part 0
    let p0='';
    p0+=El(480,244,156,122,'#34323c','opacity="0.42"')+El(480,236,120,92,'#3e3b47','opacity="0.32"');
    // app window
    p0+=win(30,92,210,104,'#1f1d23','#37343e',12)+dots(46,110,['#dd828f','#cea948','#61be83']);
    p0+=T(86,114,'your app',12.5,C.sub,500);
    p0+=T(44,142,'const r = await',12.5,'#f1eee9',500,'start',true);
    p0+=T(44,162,'client.chat.create({',12.5,'#92c1d8',500,'start',true);
    p0+=T(44,182,'  model, stream: true })',12.5,'#f1eee9',500,'start',true);
    // terminal window
    p0+=win(30,220,210,110,'#1c1b20','#37343e',12)+dots(46,238,['#dd828f','#cea948','#61be83']);
    p0+=T(86,242,'terminal',12.5,C.sub,500);
    p0+=T(44,270,'$ curl $BASE/v1/models',12.5,'#f1eee9',500,'start',true);
    p0+=T(44,290,'  -H "Authorization: …"',12.5,C.mut,500,'start',true);
    p0+=T(44,310,'→ "data": [ … ]',12.5,C.cyan,500,'start',true);
    // key chip under sources
    p0+=pl(30,352,'rayu_sk_live_••••','#231d11','#d7bc67',13.5,true,'#695a35');
    p0+=A('key',194,350,30);
    p0+=T(30,402,'account-scoped · not model-scoped',13.5,C.sub,600);
    // wires sources -> gateway
    p0+=P('M242 144 C312 144 322 214 370 230',C.blue,2.5)+Hd(322,212,376,232,C.blue,9);
    p0+=P('M242 272 C300 272 334 272 370 272',C.cyan,2.5)+Hd(334,272,376,272,C.cyan,9);
    p0+=Ci(306,180,4,'#e3e0da')+Ci(320,272,4,'#a0e0d3');
    // gateway
    p0+=A('api',356,118,252);
    p0+=T(480,96,'gateway.rayucode.com',20,C.ink,700,'middle');
    p0+=L(480,334,480,362,'#695a35',2);
    p0+=pl(399,364,'rayu_sk_live_••••','#231d11','#d7bc67',14,true,'#695a35');
    p0+=T(480,406,'one key · every destination',14.5,C.sub,500,'middle');
    // bus feed + spine
    p0+=P('M606 258 C622 258 636 254 640 246',C.blue,2.5)+L(640,88,640,449,C.blue,2.5);
    o.push(Part(0,p0,AC(352,114,256,244,40,'#92b1db')));
    // row 1 chat
    let r1='<polygon points="706,108 694,128 730,110" fill="#232128"/>';
    r1+=R(682,50,358,64,'#232128',20,'stroke="#5a75aa" stroke-width="1.6"');
    r1+=Ci(710,82,18,'#3d3a46')+A('chat',695,66,30);
    r1+=T(742,76,'Chat completions',19,C.ink,700);
    r1+=T(742,101,'POST',12.5,C.amb,700,'start',true)+T(742+TW('POST',12.5,true)+8,101,'/v1/chat/completions',13.5,'#f1eee9',500,'start',true);
    o.push(Part(1,Ar(640,83,680,83,c1,2.5)+r1,AC(682,50,358,64,20,c1)));
    // row 2 anthropic bracket panel
    let r2s=R(676,144,368,70,'#212026',6,'stroke="#7862bd" stroke-width="1.6"');
    r2s+=T(692,199,'{',44,C.vio,700,'start',true);
    r2s+=T(724,170,'Anthropic Messages',18.5,C.ink,700);
    r2s+=T(724,195,'POST',12.5,C.amb,700,'start',true)+T(724+TW('POST',12.5,true)+8,195,'/v1/messages',13.5,'#f1eee9',500,'start',true);
    r2s+=T(1032,168,'Anthropic wire',12.5,C.sub,500,'end');
    o.push(Part(2,Ar(640,179,674,179,c2,2.5)+r2s,AC(676,144,368,70,6,c2)));
    // row 3 picture frame
    let r3=R(684,236,106,70,'#f5f3ef',5)+R(690,242,94,44,'#35323c',3);
    r3+=Ci(764,254,6.5,'#e3d396');
    r3+='<polygon points="690,286 716,259 738,286" fill="#8366e4"/><polygon points="724,286 751,263 782,286" fill="#d782af"/>';
    r3+=R(690,292,58,6,'#d4d2ce',3);
    r3+=T(810,264,'Image generation',19,C.ink,700);
    r3+=T(810,289,'POST',12.5,C.amb,700,'start',true)+T(810+TW('POST',12.5,true)+8,289,'/v1/images/generations',13.5,'#f1eee9',500,'start',true);
    o.push(Part(3,Ar(640,272,680,272,c3,2.5)+r3,AC(678,230,364,84,14,c3)));
    // row 4 tts capsule
    let r4=R(676,332,368,64,'#192732',32,'stroke="#437f79" stroke-width="1.6"');
    const hh=[12,20,34,24,38,28,16,34,22,30,14,24,12];
    for(let i=0;i<hh.length;i++)r4+=L(700+i*7,364-hh[i]/2,700+i*7,364+hh[i]/2,'#72cbbd',4);
    r4+=T(806,358,'Text to speech',19,C.ink,700);
    r4+=T(806,383,'POST',12.5,C.amb,700,'start',true)+T(806+TW('POST',12.5,true)+8,383,'/v1/audio/speech',13.5,'#f1eee9',500,'start',true);
    o.push(Part(4,Ar(640,364,674,364,c4,2.5)+r4,AC(676,332,368,64,32,c4)));
    // row 5 model catalog
    let r5=R(676,414,368,70,'#201d15',12,'stroke="#746239" stroke-width="1.6"');
    r5+='<circle cx="704" cy="444" r="10" fill="none" stroke="#cea948" stroke-width="3"/>'+L(712,452,720,460,'#cea948',3.5);
    r5+=L(732,436,762,436,'#645c45',3)+L(732,446,754,446,'#645c45',3)+L(732,456,744,456,'#645c45',3);
    r5+=T(778,444,'Model catalog',19,C.ink,700);
    r5+=T(778,469,'GET',13.5,C.cyan,700,'start',true)+T(778+TW('GET',13.5,true)+8,469,'/v1/models',13.5,'#f1eee9',500,'start',true);
    r5+=T(1034,444,'what this key can call',12.5,C.sub,500,'end');
    o.push(Part(5,Ar(640,449,674,449,c5,2.5)+r5,AC(676,414,368,70,12,c5)));
    return {h:506,svg:o.join('')};
  };

  S['api-key-setup']=()=>{
    if(m){
      const o=[];
      const p0=win(12,24,336,344,'#1d1b21','#36333d',12)
        +R(13,25,334,34,'#212026',11)+R(13,48,334,12,'#212026',0)
        +dots(28,42,['#dd828f','#cea948','#61be83'])
        +T(58,46,'rayucode.com/dashboard/api-keys',11.5,C.sub,500,'start',true)
        +T(28,86,'API Keys',19,C.ink,700)
        +R(28,98,58,22,'#312f38',6)+T(36,113,'API Keys',11.5,C.ice,700)
        +T(98,113,'Usage',12,C.mut,500)+T(146,113,'Billing',12,C.mut,500)
        +T(28,136,'rayucode.com/dashboard/api-keys',12,C.mut,500)
        +AC(12,24,336,344,12,'#a9b9e2');
      o.push(Part(0,p0,''));
      let p1=R(28,148,150,32,'#6186c4',8)+T(103,169,'Generate API Key',12.5,'#f7f6f3',700,'middle');
      p1+=R(190,144,146,88,'#232128',10,'stroke="#566590" stroke-width="1.4"');
      p1+=T(200,161,'Name',11.5,C.mut,600)+R(198,167,130,26,'#1c1b20',6,'stroke="#566590"')+T(208,184,'ci-agent',13,C.ice,600,'start',true);
      p1+=R(272,194,56,24,'#6186c4',6)+T(300,210,'Create',11.5,'#f7f6f3',700,'middle');
      p1+=R(28,242,300,44,'#1f1d23',8,'stroke="#312f38"');
      p1+=T(40,261,'ci-agent',13.5,C.ink,700)+T(40,280,'rayu_sk_live_••••7f2a',11.5,C.sub,500,'start',true)+T(316,269,'active',11.5,C.grn,600,'end');
      o.push(Part(1,p1,AC(190,144,146,88,10,'#92b1db')));
      let p2=R(24,298,312,60,'#231e11',10,'stroke="#7b6738" stroke-width="1.6"');
      p2+=T(36,320,'Copy it once — shown at creation',12.5,C.amb,700);
      p2+=R(36,330,190,22,'#1c1b20',6,'stroke="#7b6738"')+T(44,346,'rayu_sk_live_••••••7f2a',11.5,C.ice,600,'start',true);
      p2+=R(236,330,84,22,'#cea948',6)+T(278,346,'Copy',12,'#1b160b',700,'middle');
      o.push(Part(2,p2,AC(24,298,312,60,10,C.amb)));
      let p3=win(12,384,336,200,'#1a191e','#36333d',12)+dots(28,404,['#dd828f','#cea948','#61be83'])+T(68,408,'zsh',12,C.sub,500);
      p3+=T(28,440,'$ export RAYU_API_KEY=',12.5,'#f1eee9',500,'start',true);
      p3+=T(38,460,'"rayu_sk_live_…"',12.5,'#d7bc67',500,'start',true);
      p3+=T(28,488,'$ curl $BASE/v1/models \\',12.5,C.ice,500,'start',true);
      p3+=T(38,508,'-H "Authorization: Bearer …"',12.5,C.sub,500,'start',true);
      p3+=T(28,534,'→ 200 OK · "data": [ … ]',12.5,C.cyan,500,'start',true);
      p3+=T(28,564,'env var or rayu.env (0600)',12.5,C.mut,500);
      o.push(Part(3,p3,AC(12,384,336,200,12,C.blue)));
      let p4=Ar(180,586,180,600,C.blue,2.5);
      p4+=R(12,602,336,138,'#201e24',12,'stroke="#36333d" stroke-width="1.5"');
      p4+=T(28,630,'then call the gateway',14,C.sub,700);
      p4+=T(28,658,'Authorization: Bearer',15,C.ink,700,'start',true);
      p4+=R(28,670,240,30,'#1c1b20',8,'stroke="#7b6738"')+T(38,690,'rayu_sk_live_••••••7f2a',13,C.amb,600,'start',true);
      p4+=T(28,726,'gateway.rayucode.com/v1',13.5,C.ice,600,'start',true);
      o.push(Part(4,p4,AC(12,602,336,138,12,C.ice)));
      return {h:756,svg:o.join('')};
    }
    const o=[];
    // dashboard window = part 0
    let p0=win(34,56,620,396,'#1d1b21','#36333d',14);
    p0+=R(35,57,618,36,'#212026',13)+R(35,80,618,13,'#212026',0);
    p0+=dots(54,75,['#dd828f','#cea948','#61be83']);
    p0+=R(104,64,310,22,'#1c1b20',11)+T(116,79,'rayucode.com/dashboard/api-keys',12.5,C.sub,500,'start',true);
    p0+=R(35,93,150,358,'#1e1d22',0)+L(185,93,185,451,'#312f38',1.5);
    p0+=T(52,122,'RayuCode',15.5,C.ink,700);
    const nav=[['Overview',158],['API Keys',186],['Usage',218],['Billing',248],['Members',278]];
    for(let i=0;i<nav.length;i++){
      if(i===1){p0+=R(46,166,128,30,'#312f38',8)+R(46,172,3,18,C.blue,1.5)+T(60,186,'API Keys',13.5,C.ice,700);}
      else p0+=T(60,nav[i][1],nav[i][0],13,C.sub,500);
    }
    p0+=T(204,128,'API Keys',23,C.ink,700);
    p0+=T(204,148,'Shown once; only a SHA-256 hash is stored.',12.5,C.mut);
    o.push(Part(0,p0,AC(46,166,128,30,8,'#92b1db')));
    // part 1 generate + name popover
    let p1=R(494,110,132,34,'#6186c4',9)+T(560,132,'Generate API Key',12.5,'#f7f6f3',700,'middle');
    p1+=R(468,152,158,84,'#232128',10,'stroke="#566590" stroke-width="1.4"');
    p1+=T(480,169,'Name this key',11.5,C.mut,600);
    p1+=R(478,175,138,26,'#1c1b20',6,'stroke="#566590"')+T(488,192,'ci-agent',13,C.ice,600,'start',true);
    p1+=R(544,208,72,22,'#6186c4',6)+T(580,223,'Create',11.5,'#f7f6f3',700,'middle');
    o.push(Part(1,p1,AC(468,152,158,84,10,'#92b1db')));
    // keys table (part 1 continuation? no, scenery)
    o.push(R(204,252,428,50,'#1f1d23',10,'stroke="#312f38"')+T(218,275,'ci-agent',13.5,C.ink,700)+T(218,293,'rayu_sk_live_••••7f2a',12,C.sub,500,'start',true)+T(616,281,'active',12,C.grn,600,'end'));
    // part 2 reveal once + arrow to call
    let p2=Ar(636,350,676,350,C.amb,2.5);
    p2+=R(204,314,428,74,'#231e11',12,'stroke="#7b6738" stroke-width="1.6"');
    p2+=A('key',214,330,30);
    p2+=T(252,338,'Copy it once — shown at creation only',13.5,C.amb,700);
    p2+=R(214,348,300,26,'#1c1b20',6,'stroke="#7b6738"')+T(224,365,'rayu_sk_live_••••••7f2a',13,C.ice,600,'start',true);
    p2+=R(522,348,58,26,'#cea948',6)+T(551,365,'Copy',12,'#1b160b',700,'middle');
    p2+=T(204,414,'A lost key cannot be recovered — rotate it or create a replacement.',12.8,C.mut);
    o.push(Part(2,p2,AC(204,314,428,74,12,C.amb)));
    // part 3 export terminal
    let p3=win(680,66,364,180,'#1a191e','#36333d',12)+dots(698,86,['#dd828f','#cea948','#61be83'])+T(738,90,'zsh — export the key',12.5,C.sub,500);
    p3+=T(698,124,'$ export RAYU_API_KEY=',12.5,'#f1eee9',500,'start',true);
    p3+=T(710,146,'"rayu_sk_live_…"',12.5,'#d7bc67',500,'start',true);
    p3+=T(698,174,'$ curl $BASE/v1/models \\',12.5,C.ice,500,'start',true);
    p3+=T(710,196,'-H "Authorization: Bearer $RAYU_API_KEY"',12.5,C.sub,500,'start',true);
    p3+=T(698,222,'→ 200 OK · { "data": [ … ] }',12.5,C.cyan,500,'start',true);
    o.push(Part(3,p3,AC(680,66,364,180,12,C.blue)));
    // part 4 call
    let p4=Ar(862,250,862,268,C.blue,2.5);
    p4+=R(680,270,364,156,'#201e24',12,'stroke="#36333d" stroke-width="1.5"');
    p4+=T(698,298,'then call the gateway',13.5,C.sub,700);
    p4+=T(698,330,'Authorization: Bearer',15.5,C.ink,700,'start',true);
    p4+=R(698,342,244,32,'#1c1b20',8,'stroke="#7b6738"')+T(710,363,'rayu_sk_live_••••••7f2a',13.5,C.amb,600,'start',true);
    p4+=T(698,398,'gateway.rayucode.com/v1',13.5,C.ice,600,'start',true);
    o.push(Part(4,p4,AC(680,270,364,156,12,C.ice)));
    return {h:486,svg:o.join('')};
  };

  S['api-request']=()=>{
    const lines=[
      ['from openai import OpenAI','#f1eee9'],
      ['client = OpenAI(','#f1eee9'],
      ['  base_url="https://gateway.rayucode.com/v1",','#d7bc67'],
      ['  api_key=os.environ["RAYU_API_KEY"],','#d7bc67'],
      [')','#f1eee9'],
      ['models = client.models.list()','#f1eee9'],
      ['stream = client.chat.completions.create(','#f1eee9'],
      ['  model="deepseek-v4.1-flash-cloud",','#d7bc67'],
      ['  messages=msgs, stream=True)','#a7cce2'],
      ['for chunk in stream:','#f1eee9'],
      ['  print(chunk.choices[0].delta.content or "")','#f1eee9'],
      ['# 4. GET /v1/credits → balance','#a49f94'],
      ['bal = get(HOST + "/v1/credits")','#f1eee9']
    ];
    if(m){
      const o=[];
      const badge=(i,x,y,c)=>Ci(x,y,11,'#1c1b20','stroke="'+c+'" stroke-width="2"')+T(x,y+4.5,String(i),12.5,c,700,'middle',true);
      // part 0 config card
      let p0=R(14,18,332,104,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+R(22,74,4,34,C.blue,2);
      p0+=T(30,44,'client = OpenAI(',13,'#f1eee9',500,'start',true);
      p0+=T(30,64,'  base_url="https://',13,'#d7bc67',500,'start',true);
      p0+=T(30,84,'   gateway.rayucode.com/v1",',13,'#d7bc67',500,'start',true);
      p0+=T(30,104,'  api_key=os.environ[…])',13,C.mut,500,'start',true);
      o.push(Part(0,p0,AC(14,18,332,104,12,C.blue)));
      // lanes
      const lane=(i,y,c,code,req,ret)=>Part(i,
        badge(i,36,y+26,c)
        +T(56,y+30,code,12.5,c===C.amb?'#d7bc67':'#f1eee9',500,'start',true)
        +T(64,y+56,'YOUR CLIENT',11.5,C.mut,700,'start',true)+T(298,y+56,'GATEWAY',11.5,C.mut,700,'end',true)
        +L(84,y+64,84,y+118,'#36333d',1.5,'stroke-dasharray="3 5"')
        +L(276,y+64,276,y+118,'#36333d',1.5,'stroke-dasharray="3 5"')
        +req+ret
      ,AC(14,y,332,132,12,c));
      const lan=(i,y,c,code,inner)=>Part(i,
        badge(i,36,y+26,c)+T(54,y+30,code,12.5,c===C.amb?'#d7bc67':'#f1eee9',500,'start',true)
        +T(84,y+54,'CLIENT',11.5,C.mut,700,'start',true)+T(276,y+54,'GATEWAY',11.5,C.mut,700,'end',true)
        +L(84,y+60,84,y+128,'#36333d',1.5,'stroke-dasharray="3 5"')+L(276,y+60,276,y+128,'#36333d',1.5,'stroke-dasharray="3 5"')
        +inner,AC(14,y,332,140,12,c));
      o.push(lan(1,132,C.cyan,'models = client.models.list()',
        T(180,204,'GET /v1/models',12.5,C.cyan,700,'middle',true)
        +Ar(84,212,272,212,C.cyan,2.5)
        +Ar(276,236,88,236,'#a8a399',2,'stroke-dasharray="5 5"')
        +T(180,256,'[ model ids ]',12.5,C.sub,600,'middle',true)));
      o.push(lan(2,282,'#9ca6de','client.chat.completions.create(',
        T(180,354,'POST /v1/chat/completions',12,C.ice,700,'middle',true)
        +Ar(84,362,272,362,'#9ca6de',2.5)
        +Ar(276,378,88,378,'#a8a399',2,'stroke-dasharray="5 5"')
        +R(118,384,120,26,'#222127',13,'stroke="#566590"')
        +T(178,401,'assistant message',12,C.sub,600,'middle')));
      o.push(lan(3,432,C.pink,'  messages=msgs, stream=True)',
        T(180,504,'POST /v1/chat/completions',12,C.ice,700,'middle',true)
        +Ar(84,512,272,512,C.pink,2.5)
        +R(96,524,40,16,'#16272a',5,'stroke="#437f79"')+R(146,524,40,16,'#16272a',5,'stroke="#437f79"')+R(196,524,40,16,'#16272a',5,'stroke="#437f79"')+R(246,524,40,16,'#16272a',5,'stroke="#437f79"')
        +T(180,558,'SSE chunks → text deltas',12.5,C.cyan,600,'middle')));
      o.push(lan(4,582,C.amb,'bal = get(HOST + "/v1/credits")',
        T(180,654,'GET /v1/credits',12.5,C.amb,700,'middle',true)
        +Ar(84,662,272,662,C.amb,2.5)
        +Ar(276,680,88,680,'#a8a399',2,'stroke-dasharray="5 5"')
        +R(108,686,140,24,'#201d15',12,'stroke="#695a35"')
        +T(178,703,'remaining · limits',12,C.amb,700,'middle')));
      return {h:740,svg:o.join('')};
    }
    const o=[];
    // code editor panel (scenery shell + code text)
    o.push(win(34,54,500,430,'#1b191e','#34313b',14));
    o.push(dots(54,76,['#dd828f','#cea948','#61be83'])+T(96,80,'quickstart.py',12.5,C.sub,500,'start',true));
    for(let i=0;i<lines.length;i++){
      const y=116+i*24.5;
      o.push(T(54,y,String(i+1),11.5,'#3e3b46',500,'end',true));
      o.push(T(66,y,lines[i][0],13.5,lines[i][1],500,'start',true));
    }
    // swimlane headers
    o.push(T(652,84,'YOUR CLIENT',12.5,C.mut,700,'middle',true)+T(948,84,'GATEWAY',12.5,C.mut,700,'middle',true));
    o.push(L(652,96,652,482,'#36333d',1.5,'stroke-dasharray="4 7"')+L(948,96,948,482,'#36333d',1.5,'stroke-dasharray="4 7"'));
    const bar=(y,c)=>R(40,y+6,488,3,c,1.5,'opacity="0.95"');
    const badge=(i,x,y,c)=>Ci(x,y,12,'#1c1b20','stroke="'+c+'" stroke-width="2"')+T(x,y+4.5,String(i),13,c,700,'middle',true);
    // lane 0
    let p0=bar(164,C.blue)+bar(189,C.blue);
    p0+=badge(0,584,134,C.blue);
    p0+=R(606,110,384,48,'#232128',10,'stroke="#5a75aa" stroke-width="1.6"');
    p0+=T(622,130,'SET ONCE',11.5,C.blue,700,'start',true);
    p0+=T(622,148,'base_url = https://gateway.rayucode.com/v1',13,C.ink,500,'start',true);
    o.push(Part(0,p0,ACC(584,134,17,C.blue)));
    // lane 1
    let p1=bar(239,C.cyan);
    p1+=badge(1,584,200,C.cyan)+T(790,188,'GET /v1/models',13.5,C.cyan,700,'middle',true);
    p1+=Ar(652,202,942,202,C.cyan,2.5)+Ar(948,218,658,218,'#a8a399',2,'stroke-dasharray="5 5"');
    p1+=T(790,238,'[ model ids the key may call ]',12.5,C.sub,600,'middle',true);
    o.push(Part(1,p1,ACC(584,200,17,C.cyan)));
    // lane 2
    let p2=bar(264,'#9ca6de')+bar(289,'#9ca6de');
    p2+=badge(2,584,274,'#9ca6de')+T(790,262,'POST /v1/chat/completions',13.5,C.ice,700,'middle',true);
    p2+=Ar(652,276,942,276,'#9ca6de',2.5)+Ar(948,292,658,292,'#a8a399',2,'stroke-dasharray="5 5"');
    p2+=R(730,300,120,22,'#222127',11,'stroke="#566590"')+T(790,315,'assistant message',12,C.sub,600,'middle');
    o.push(Part(2,p2,ACC(584,274,17,'#9ca6de')));
    // lane 3
    let p3=bar(314,C.pink)+bar(339,C.pink)+bar(364,C.pink);
    p3+=badge(3,584,352,C.pink)+T(790,340,'POST /v1/chat/completions · stream: true',12.5,C.ice,700,'middle',true);
    p3+=Ar(652,354,942,354,C.pink,2.5);
    p3+=R(690,368,46,18,'#1a2a2f',6,'stroke="#437f79"')+R(746,368,46,18,'#1a2a2f',6,'stroke="#437f79"')+R(802,368,46,18,'#1a2a2f',6,'stroke="#437f79"')+R(858,368,46,18,'#1a2a2f',6,'stroke="#437f79"');
    p3+=T(790,408,'SSE chunks → text deltas',12.5,C.cyan,600,'middle',true);
    o.push(Part(3,p3,ACC(584,352,17,C.pink)));
    // lane 4
    let p4=bar(389,C.amb)+bar(414,C.amb);
    p4+=badge(4,584,438,C.amb)+T(790,426,'GET /v1/credits',13.5,C.amb,700,'middle',true);
    p4+=Ar(652,440,942,440,C.amb,2.5)+R(716,452,148,24,'#201d15',12,'stroke="#695a35"')+T(790,469,'remaining · limits',12,C.amb,700,'middle',true);
    o.push(Part(4,p4,ACC(584,438,17,C.amb)));
    return {h:500,svg:o.join('')};
  };

  S['services-rotate-api-key-grace']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,116,'#1e1d22',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,44,'Dashboard → API Keys',12.5,C.mut,700)+T(28,68,'ci-agent',15,C.ink,700);
      p0+=pl(150,52,'rayu_sk_live_••••','#231d11','#d7bc67',11.5,true,'#695a35');
      p0+=R(28,84,150,32,'#6186c4',8)+T(118,105,'Rotate key',13.5,'#f7f6f3',700,'middle');
      p0+=T(192,105,'mints a new secret',12.5,C.sub,600);
      o.push(Part(0,p0,AC(12,18,336,116,12,C.blue)));
      // new key pill (inside part 0? keep separate below) -> include in part 0
      // grace vertical band
      let p1=L(180,134,180,196,'#967fe0',2);
      p1+=R(28,196,22,150,'#37353f',11,'stroke="#967fe0" stroke-width="2"');
      p1+=Ci(39,202,6,'#967fe0')+Ci(39,340,6,'#967fe0');
      p1+=T(68,216,'GRACE WINDOW',12.5,C.vio,700,'start',true)+T(68,242,'up to 7 days',21,C.ink,700);
      for(let i=0;i<7;i++)p1+=R(68+i*32,254,25,25,i<5?'#322f39':'#37353f',6,'stroke="#7862bd"')+T(80.5+i*32,271,String(i+1),12,C.ice,600,'middle',true);
      p1+=T(68,302,'old key keeps working',12.5,C.sub,600)+T(68,324,'while callers move over',12.5,C.sub,600);
      o.push(Part(1,p1,AC(28,196,44,150,12,C.vio)));
      // new key pill line between p0 and p1? put in p0 continuation
      const newKey=pl(24,150,'rayu_sk_live_…NEW','#16241e','#91d6aa',13,true,'#3d634f')+T(202,168,'minted at rotation ✓'.replace(' ✓',''),12.5,C.grn,600);
      // redeploy
      let p2=Ar(180,346,180,364,C.grn,2.5);
      p2+=R(12,366,336,124,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p2+=T(28,394,'Redeploy callers',16.5,C.ink,700)+T(28,414,'swap the RAYU_API_KEY value',12.5,C.sub);
      p2+=R(28,426,150,30,'#16241e',8,'stroke="#3d634f"')+Ck(40,437,11,C.grn)+T(58,446,'web-api',12.5,C.ink,600)+T(168,446,'NEW',11.5,C.grn,700,'end',true);
      p2+=R(190,426,142,30,'#201d15',8,'stroke="#695a35"')+Ci(202,441,4,C.amb)+T(214,446,'worker',12.5,C.ink,600)+T(322,446,'OLD',11.5,C.amb,700,'end',true);
      o.push(Part(2,p2,AC(12,366,336,124,12,C.grn)));
      // retire
      let p3=Ar(180,490,180,508,C.red,2.5);
      p3+=R(12,510,336,104,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p3+=R(28,532,52,10,'#dd828f',3)+L(36,542,32,568,'#dd828f',3)+L(72,542,76,568,'#dd828f',3);
      p3+=T(96,544,'Old key retires',17,C.ink,700)+T(96,568,'next call stops working',13.5,C.red,700)+T(96,592,'after the grace window ends',12.5,C.sub);
      o.push(Part(3,p3,AC(12,510,336,104,12,C.red)));
      o.splice(1,0,newKey);
      return {h:630,svg:o.join('')};
    }
    const o=[];
    // p0 dashboard + new key lane
    let p0=R(36,54,300,152,'#1e1d22',14,'stroke="#36333d" stroke-width="1.5"');
    p0+=T(54,82,'Dashboard → API Keys',12.5,C.mut,700);
    p0+=T(54,108,'ci-agent',15,C.ink,700)+pl(186,90,'rayu_sk_live_••••','#231d11','#d7bc67',11.5,true,'#695a35');
    p0+=R(54,122,154,36,'#6186c4',9);
    p0+=P('M72 143 a8 8 0 1 1 2.6 -6.6','#f7f6f3',2.4)+Hd(72,138,78,134,'#f7f6f3',7);
    p0+=T(94,146,'Rotate key',14,'#f7f6f3',700)+T(224,145,'mints a new secret',12.5,C.sub);
    p0+=P('M80 206 C80 300 80 380 80 420 L432 420','#61be83',2.5)+Hd(426,420,438,420,'#61be83',9);
    p0+=pl(440,404,'rayu_sk_live_…NEW','#16241e','#91d6aa',13,true,'#3d634f');
    p0+=Ar(603,420,1034,420,'#61be83',2.5)+Ci(700,420,5,'#61be83')+Ci(820,420,5,'#61be83');
    p0+=T(1038,444,'serves traffic after redeploy',12.5,C.grn,600,'end');
    o.push(Part(0,p0,AC(36,54,300,152,14,C.blue)));
    // p1 grace panel + band
    let p1=R(410,54,350,152,'#1f1e24',14,'stroke="#6c5aa5" stroke-width="1.6"');
    p1+=T(430,82,'GRACE WINDOW',12.5,C.vio,700,'start',true)+T(430,120,'up to 7 days',25,C.ink,700);
    for(let i=0;i<7;i++)p1+=R(430+i*34,136,26,26,i<5?'#322f39':'#37353f',6,'stroke="#7862bd"')+T(443+i*34,154,String(i+1),12.5,C.ice,600,'middle',true);
    p1+=T(430,188,'the old key keeps working during the window',12.5,C.sub,600);
    p1+=L(585,206,585,258,C.vio,2);
    p1+=R(140,262,740,42,'#37353f',21,'stroke="#967fe0" stroke-width="2"');
    p1+=T(510,289,'GRACE WINDOW — callers keep working on the old key',14,C.ice,700,'middle');
    p1+=Ci(140,283,7,'#967fe0')+Ci(880,283,7,'#967fe0');
    o.push(Part(1,p1,AC(410,54,350,152,14,C.vio)));
    // p2 redeploy callers
    let p2=Ar(370,384,434,416,'#61be83',2.5);
    p2+=R(36,306,330,102,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
    p2+=T(54,334,'Redeploy callers',16.5,C.ink,700)+T(54,354,'swap the RAYU_API_KEY value',12.5,C.sub);
    p2+=R(54,366,142,28,'#16241e',7,'stroke="#3d634f"')+Ck(66,378,12,C.grn)+T(86,385,'web-api',12.5,C.ink,600)+T(186,385,'NEW',11.5,C.grn,700,'end',true);
    p2+=R(210,366,140,28,'#201d15',7,'stroke="#695a35"')+Ci(222,380,4,C.amb)+T(234,385,'worker',12.5,C.ink,600)+T(340,385,'OLD',11.5,C.amb,700,'end',true);
    o.push(Part(2,p2,AC(36,306,330,102,12,C.grn)));
    // p3 retire
    let p3=L(900,206,900,322,C.red,2)+Hd(900,316,900,326,C.red,9);
    p3+=pl(440,336,'rayu_sk_live_…OLD','#231d11','#d7bc67',13,true,'#695a35');
    p3+=L(606,352,890,352,'#9b7f46',2.5);
    p3+=R(896,326,10,52,'#dd828f',4)+R(880,326,8,52,'#301e24',3,'stroke="#7a4351"');
    p3+=R(920,334,124,36,'#301e24',9,'stroke="#7a4351"')+T(982,357,'401 next call',12.5,C.red,700,'middle',true);
    p3+=R(800,54,244,152,'#24181f',14,'stroke="#7a4351" stroke-width="1.6"');
    p3+=R(820,84,62,10,'#dd828f',3)+L(829,94,825,122,'#dd828f',3)+L(873,94,877,122,'#dd828f',3);
    p3+=T(894,94,'Old key',15.5,C.ink,700)+T(894,114,'retires',15.5,C.ink,700);
    p3+=T(820,148,'next call stops working',13.5,C.red,700)+T(820,174,'after the grace window ends',12.5,C.sub);
    o.push(Part(3,p3,AC(800,54,244,152,14,C.red)));
    return {h:476,svg:o.join('')};
  };

  S['services-gateway-error-codes']=()=>{
    const rows=[
      ['400','Bad request','Bad JSON or a parameter the model lacks','fix the request body','#1e1a11','#695a35','#cea948'],
      ['401','Key rejected','bad, revoked or expired API key','check RAYU_API_KEY','#24181f','#7a4351','#dd828f'],
      ['403','Not allowed','outside your plan or this key\'s allowlist','widen plan or allowlist','#222026','#6c5aa5','#ac99ed'],
      ['429','Rate or cap reached','read the reason field in the body','honor Retry-After','#231b13','#745538','#dfb385'],
      ['503','Retry later','model unavailable or gateway at capacity','honor Retry-After','#17212a','#3a3842','#92c1d8']
    ];
    if(m){
      const o=[];
      let p0=R(12,18,336,182,'#1d1c21',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,48,'HTTP/1.1',13,'#92c1d8',600,'start',true)+R(116,31,132,24,'#301e24',7,'stroke="#7a4351"')+T(182,48,'401 Unauthorized',12.5,C.red,700,'middle',true);
      p0+=T(28,80,'{',13,'#d7bc67',500,'start',true);
      p0+=T(44,100,'"error": {',13,'#d7bc67',500,'start',true);
      p0+=T(60,120,'"message": "invalid API key",',13,'#f1eee9',500,'start',true);
      p0+=T(60,140,'"type": "authentication_error"',13,'#f1eee9',500,'start',true);
      p0+=T(44,160,'}',13,'#d7bc67',500,'start',true)+T(28,180,'}',13,'#d7bc67',500,'start',true);
      p0+=T(336,180,'read the code first.',14,C.ink,700,'end');
      o.push(Part(0,p0,AC(12,18,336,182,12,'#92c1d8')));
      for(let i=0;i<rows.length;i++){
        const r=rows[i],y=212+i*96;
        let p=Ci(42,y+30,17,['#231e11','#301e24','#302e37','#2a2017','#17212a'][i],'stroke="'+r[6]+'" stroke-width="2"');
        p+=T(42,y+37,r[0],15,r[6],700,'middle',true);
        p+=T(70,y+26,r[1],16.5,C.ink,700);
        p+=T(70,y+48,r[2],12.5,C.sub,500);
        p+=T(70,y+74,'→ '+r[3],12.5,r[6],700,'start',true);
        o.push(Part(i+1,p,AC(12,y,336,88,12,r[6])));
      }
      return {h:706,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,360,420,'#1b191e',14,'stroke="#34313b" stroke-width="1.5"');
    p0+=dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'gateway response',12.5,C.sub,500);
    p0+=T(56,120,'HTTP/1.1',14,'#92c1d8',600,'start',true);
    p0+=R(150,100,168,30,'#301e24',8,'stroke="#7a4351"')+T(234,121,'401 Unauthorized',13.5,C.red,700,'middle',true);
    const jl=[['{','#d7bc67'],['  "error": {','#d7bc67'],['    "message": "invalid API key",','#f1eee9'],['    "type": "authentication_error"','#f1eee9'],['  }','#d7bc67'],['}','#d7bc67']];
    for(let i=0;i<jl.length;i++)p0+=T(56,164+i*25,jl[i][0],14,jl[i][1],500,'start',true);
    p0+=L(56,318,376,318,'#312f38',1.5);
    p0+=T(56,350,'Read the code first.',19,C.ink,700);
    p0+=T(56,378,'Then fix the cause — do not',13.5,C.sub,500);
    p0+=T(56,400,'blindly retry 400 or 403.',13.5,C.sub,500);
    p0+=T(56,440,'Retry with backoff · 502 = upstream failed',12.5,C.mut,500);
    o.push(Part(0,p0,AC(36,54,360,420,14,'#92c1d8')));
    for(let i=0;i<rows.length;i++){
      const r=rows[i],y=56+i*84,x=420+i*10,w=624-i*10;
      let p=R(x,y,w,74,r[4],14,'stroke="'+r[5]+'" stroke-width="1.6"');
      p+=T(x+22,y+53,r[0],34,r[6],700,'start',true);
      p+=T(x+104,y+33,r[1],18.5,C.ink,700)+T(x+104,y+56,r[2],13.5,C.sub,500);
      const tw=TW(r[3],12,true);
      p+=pl(x+w-18-tw-18,y+24,r[3],'#1b191e',r[6],12,true,r[6]);
      o.push(Part(i+1,p,AC(x,y,w,74,14,r[6])));
    }
    o.push(T(430,489,'502 = the upstream provider failed',12.5,C.mut,500));
    return {h:502,svg:o.join('')};
  };

  S['services-429-limit-reasons']=()=>{
    const rows=[
      ['api_key_rpm_limit','this key\'s requests-per-minute cap','Retry-After: 60','clock','#dfb385','#2a2017','#745538'],
      ['api_key_credit_limit','this key\'s credit cap for the billing period','Retry-After: 3600','credit','#cea948','#231e11','#695a35'],
      ['weekly_limit / session_window_limit','plan pacing window reached; credit may remain','wait for the window','chart','#ac99ed','#302e37','#6c5aa5'],
      ['daily_turn_limit','the plan\'s daily turn cap','daily cap','checks','#72cbbd','#162424','#3f656f'],
      ['concurrency','too many in-flight requests; transient','retry in about 2s','layers','#92c1d8','#17212a','#3a3842']
    ];
    if(m){
      const o=[];
      let p0=R(12,18,336,176,'#1f1a15',12,'stroke="#745538" stroke-width="1.6"');
      p0+=T(28,52,'429 Too Many Requests',17,'#dfb385',700);
      p0+=T(28,82,'{ "error": { "type": … },',12.5,'#d7bc67',500,'start',true);
      p0+=T(28,102,'  "reason": "api_key_rpm_limit",',12.5,'#d7bc67',500,'start',true);
      p0+=T(28,122,'  "resetSeconds": 60 }',12.5,'#d7bc67',500,'start',true);
      p0+=T(28,152,'Read the reason field —',13.5,C.ink,700)+T(28,172,'it names the exact limit.',13.5,C.ink,700);
      o.push(Part(0,p0,AC(12,18,336,176,12,'#dfb385')));
      for(let i=0;i<rows.length;i++){
        const r=rows[i],y=206+i*96;
        let p=Ci(40,y+30,17,r[5],'stroke="'+r[6]+'" stroke-width="2"')+A(r[3],28,y+18,24);
        p+=T(66,y+27,r[0],r[0].length>24?11.5:13.5,r[4],700,'start',true);
        p+=T(66,y+49,r[1],12.5,C.sub,500);
        p+=pl(66,y+60,r[2],'#1b191e',r[4],12,true,r[6]);
        o.push(Part(i+1,p,AC(12,y,336,88,12,r[4])));
      }
      return {h:692,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,36,1008,112,'#1f1a15',14,'stroke="#745538" stroke-width="1.6"');
    p0+=T(56,82,'429',30,'#dfb385',700,'start',true)+T(110,78,'Too Many Requests',17,C.ink,700);
    p0+=T(56,102,'{ "error": { "type": "rate_limit_exceeded" },',13.5,'#d7bc67',500,'start',true);
    p0+=T(56,124,'  "reason": "api_key_rpm_limit", "resetSeconds": 60 }',13.5,'#d7bc67',500,'start',true);
    p0+=T(600,74,'Read the reason field',19,C.ink,700);
    p0+=T(600,100,'Every 429 names the limit that actually hit — retry accordingly.',13.5,C.sub,500);
    p0+=T(600,124,'Most also send Retry-After; an x-rayu-limit header may carry the reason.',12.5,C.mut,500);
    o.push(Part(0,p0,AC(36,36,1008,112,14,'#dfb385')));
    for(let i=0;i<rows.length;i++){
      const r=rows[i],y=166+i*66;
      let p=R(36,y,1008,58,'#1f1d23',12,'stroke="#34323c" stroke-width="1.4"');
      p+=Ci(66,y+29,18,r[5],'stroke="'+r[6]+'" stroke-width="2"')+A(r[3],53,y+16,26);
      p+=T(98,y+25,r[0],14.5,r[4],700,'start',true);
      p+=T(98,y+45,r[1],12.5,C.sub,500);
      const tw=TW(r[2],12.5,true);
      p+=pl(1026-tw-18,y+16,r[2],'#1b191e',r[4],12.5,true,r[6]);
      o.push(Part(i+1,p,AC(36,y,1008,58,12,r[5])));
    }
    return {h:504,svg:o.join('')};
  };

  /* --- chapter 15, part 2 --- */
  S['services-model-fallback-loop']=()=>{
    const code=[['models = [','#f1eee9'],['  "deepseek-v4.1-flash",','#d7bc67'],['  "deepseek-v4.1-flash-cloud"]','#d7bc67'],['for model in models:','#f1eee9'],['  try:','#f1eee9'],['    return client.chat.completions','#f1eee9'],['      .create(model=model,','#f1eee9'],['        messages=msgs)','#f1eee9'],['  except APIStatusError:','#dd828f'],['    continue   # next model id','#72cbbd'],['raise RuntimeError("all models failed")','#dd828f']];
    if(m){
      let p0=R(12,18,336,286,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83'])+T(68,42,'fallback.py',12,C.sub,500);
      for(let i=0;i<code.length;i++)p0+=T(30,68+i*22,String(i+1),11,'#3e3b46',500,'end',true)+T(40,68+i*22,code[i][0],12,code[i][1],500,'start',true);
      p0+=R(12,306,336,86,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"')+T(28,334,'Call first model',16,C.ink,700)+pl(28,344,'deepseek-v4.1-flash','#1b191e','#b0c4e5',12.5,true,'#5a75aa');
      const o=[Part(0,p0,AC(12,306,336,86,12,C.blue))];
      o.push(Ar(180,392,180,410,C.blue,2.5));
      let p1=R(12,412,336,86,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p1+=T(28,440,'Gateway returns an error status',15.5,C.ink,700)+T(28,466,'except APIStatusError → caught in your client',12.5,C.red,600);
      o.push(Part(1,p1,AC(12,412,336,86,12,C.red)));
      o.push(Ar(180,498,180,506,C.grn,2.5));
      let p2=R(12,508,336,94,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p2+=T(28,536,'Try next model',16,C.ink,700)+pl(28,548,'deepseek-v4.1-flash-cloud','#1b191e','#91d6aa',12,true,'#3d634f')+T(28,586,'same API key · continue the loop',12.5,C.sub);
      o.push(Part(2,p2,AC(12,508,336,94,12,C.grn)));
      o.push(Ar(180,602,180,610,C.red,2.5));
      let p3=R(12,612,336,76,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p3+=T(28,642,'All models failed → raise RuntimeError',14,'#f1c8cd',700);
      o.push(Part(3,p3,AC(12,612,336,76,12,C.red)));
      return {h:704,svg:o.join('')};
    }
    const o=[];
    let p0=win(36,54,460,400,'#1b191e','#34313b',14)+dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'fallback.py',12.5,C.sub,500);
    for(let i=0;i<code.length;i++)p0+=T(56,112+i*25,String(i+1),11.5,'#3e3b46',500,'end',true)+T(68,112+i*25,code[i][0],13.5,code[i][1],500,'start',true);
    p0+=T(56,406,'# Rayu has no auto-router endpoint:',12.5,C.mut,500,'start',true)+T(56,428,'# catch APIStatusError, try the next model id',12.5,C.mut,500,'start',true);
    p0+=R(532,66,228,84,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"')+T(550,94,'Call first model',16.5,C.ink,700)+pl(550,108,'deepseek-v4.1-flash','#1b191e','#b0c4e5',12.5,true,'#5a75aa');
    p0+=Ar(762,114,812,114,C.blue,2.5)+T(787,104,'call',12,C.sub,600,'middle');
    p0+=R(816,66,228,84,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"')+T(930,104,'gateway.rayucode.com',14,C.ink,700,'middle')+T(930,128,'answers with an error',12.5,C.sub,500,'middle');
    o.push(Part(0,p0,AC(532,66,228,84,12,C.blue)));
    let a1=P('M930 152 L932 252','#dd828f',2.5)+Hd(930,248,932,266,C.red,9)+T(946,212,'error status',12,C.red,600);
    a1+=R(816,264,228,84,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"')+T(834,292,'except APIStatusError',14,C.red,700,'start',true)+T(834,316,'caught in your client code',12.5,C.sub);
    o.push(Part(1,a1,AC(816,264,228,84,12,C.red)));
    let a2=Ar(812,306,764,306,C.grn,2.5)+T(788,298,'next id',12,C.grn,600,'middle');
    a2+=R(532,264,228,84,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"')+T(550,292,'Try next model',16.5,C.ink,700)+pl(550,306,'deepseek-v4.1-flash-cloud','#1b191e','#91d6aa',12,true,'#3d634f');
    a2+=Ar(646,262,646,154,C.amb,2.5)+T(660,214,'continue loop',12,C.amb,600);
    o.push(Part(2,a2,AC(532,264,228,84,12,C.grn)));
    let a3=Ar(930,350,930,374,C.red,2.5)+T(946,370,'list exhausted',12,C.red,600);
    a3+=R(532,378,512,70,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"')+T(552,406,'All models failed',16.5,C.red,700)+T(552,430,'raise RuntimeError("all models failed")',13,'#f1c8cd',500,'start',true);
    o.push(Part(3,a3,AC(532,378,512,70,12,C.red)));
    return {h:470,svg:o.join('')};
  };

  S['services-openai-sdk-quirks']=()=>{
    const code=[['from openai import OpenAI','#f1eee9'],['client = OpenAI(','#f1eee9'],['  base_url="https://gateway.rayucode.com/v1",','#d7bc67'],['  api_key=os.environ["RAYU_API_KEY"])','#d7bc67'],['',''],['resp = client.chat.completions.create(','#f1eee9'],['  model="deepseek-v4.1-flash-cloud",','#d7bc67'],['  messages=messages,','#f1eee9'],['  max_tokens=4096,','#b0c4e5'],['  stream=True,','#f1eee9'],['  stream_options={"include_usage": True})','#91d6aa']];
    if(m){
      const o=[];
      let p0=R(12,18,336,110,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+R(22,78,4,26,C.blue,2);
      p0+=T(30,44,'client = OpenAI(',12.5,'#f1eee9',500,'start',true);
      p0+=T(30,64,'  base_url="https://',12.5,'#d7bc67',500,'start',true);
      p0+=T(30,84,'   gateway.rayucode.com/v1",',12.5,'#d7bc67',500,'start',true);
      p0+=T(30,104,'  api_key=os.environ[…])',12.5,C.mut,500,'start',true);
      o.push(Part(0,p0,AC(12,18,336,110,12,C.blue)));
      let p1=R(12,140,336,150,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.5"');
      p1+=T(28,168,'Images as base64 data URIs',16,C.ink,700);
      p1+=R(28,182,56,40,'#35323c',5)+Ci(68,194,5,'#e3d396')+'<polygon points="30,220 50,198 66,220" fill="#8366e4"/><polygon points="54,220 70,204 82,220" fill="#d782af"/>';
      p1+=Ar(92,202,116,202,C.cyan,2.5)+pl(124,190,'data:image/png;base64,…','#19272f','#92c1d8',11.5,true,'#3a3842');
      p1+=Xx(36,250,10,C.red)+T(52,255,'remote image_url rejected',12.5,C.red,600)+T(28,278,'base64 data: URI only',12.5,C.sub);
      o.push(Part(1,p1,AC(12,140,336,150,12,C.cyan)));
      let p2=R(12,302,336,104,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p2+=T(28,330,'max_tokens = 4096',16,C.ink,700)+T(28,350,'used when you omit it',12.5,C.sub);
      p2+=L(28,376,300,376,'#36333d',6)+R(28,373,140,6,C.blue,3)+Ci(168,376,9,'#f7f6f3')+T(168,364,'4096',12.5,C.blue,700,'middle',true);
      o.push(Part(2,p2,AC(12,302,336,104,12,C.blue)));
      let p3=R(12,418,336,120,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p3+=T(28,446,'Final usage chunk',16,C.ink,700)+T(28,466,'only while streaming',12.5,C.sub);
      p3+=R(28,476,52,24,'#1b191e',6,'stroke="#36333d"')+R(88,476,52,24,'#1b191e',6,'stroke="#36333d"')+R(148,476,52,24,'#1b191e',6,'stroke="#36333d"');
      p3+=L(206,488,222,488,C.grn,2.5)+Hd(210,488,226,488,C.grn,8);
      p3+=R(232,474,100,28,'#16241e',7,'stroke="#3d634f"')+T(282,493,'usage chunk',12,C.grn,700,'middle');
      p3+=T(28,522,'stream_options: {include_usage: true}',12.5,C.grn,600,'start',true);
      o.push(Part(3,p3,AC(12,418,336,120,12,C.grn)));
      let p4=R(12,550,336,112,'#24181f',12,'stroke="#7a4351" stroke-width="1.5"');
      p4+=T(28,578,'Rejected with 400',16,C.red,700);
      p4+=pl(28,590,'n > 1','#1b191e','#f1c8cd',12.5,true,'#7a4351')+pl(92,590,'seed','#1b191e','#f1c8cd',12.5,true,'#7a4351')+pl(144,590,'logprobs','#1b191e','#f1c8cd',12.5,true,'#7a4351');
      p4+=R(262,588,70,28,'#301e24',8,'stroke="#7a4351"')+T(297,608,'400',15,C.red,700,'middle',true);
      p4+=T(28,644,'do not send these on the OpenAI route',12.5,C.sub);
      o.push(Part(4,p4,AC(12,550,336,112,12,C.red)));
      return {h:678,svg:o.join('')};
    }
    const o=[];
    let p0=win(36,54,470,414,'#1b191e','#34313b',14)+dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'openai_client.py',12.5,C.sub,500);
    for(let i=0;i<code.length;i++){if(!code[i][0])continue;o.push(T(56,114+i*25,String(i+1),11.5,'#3e3b46',500,'end',true));o.push(T(68,114+i*25,code[i][0],13.5,code[i][1],500,'start',true));}
    p0+=R(58,174,430,3,C.blue,1.5,'opacity="0.95"')+T(58,420,'# base_url must end in /v1 — the SDK appends the path',12.5,C.mut,500,'start',true);
    o.push(Part(0,p0,AC(36,54,470,414,14,C.blue)));
    // p1 images
    let p1=R(530,54,514,106,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
    p1+=T(554,80,'Images must be base64 data URIs',16.5,C.ink,700);
    p1+=R(554,92,60,40,'#35323c',5)+Ci(598,104,5,'#e3d396')+'<polygon points="556,132 578,108 596,132" fill="#8366e4"/><polygon points="582,132 600,114 612,132" fill="#d782af"/>';
    p1+=Ar(624,112,654,112,C.cyan,2.5)+pl(662,100,'data:image/png;base64,…','#19272f','#92c1d8',12.5,true,'#3a3842');
    p1+=T(554,150,'https://example.com/cat.png',12,C.mut,500,'start',true)+Xx(772,146,11,C.red)+T(788,150,'remote image_url → rejected',12,C.red,600);
    o.push(Part(1,p1,AC(530,54,514,106,12,C.cyan)));
    // p2 max_tokens
    let p2=R(530,170,514,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"');
    p2+=T(554,196,'max_tokens defaults to 4096 when omitted',16.5,C.ink,700);
    p2+=L(554,236,900,236,'#36333d',6)+R(554,233,150,6,C.blue,3)+Ci(704,236,9,'#f7f6f3');
    p2+=T(704,220,'4096',13,C.blue,700,'middle',true)+T(1040,240,'used when you omit it',12.5,C.sub,500,'end');
    o.push(Part(2,p2,AC(530,170,514,90,12,C.blue)));
    // p3 stream usage
    let p3=R(530,270,514,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"');
    p3+=T(554,296,'Streaming → final usage chunk',16.5,C.ink,700);
    p3+=R(554,318,56,26,'#1b191e',6,'stroke="#36333d"')+R(618,318,56,26,'#1b191e',6,'stroke="#36333d"')+R(682,318,56,26,'#1b191e',6,'stroke="#36333d"');
    p3+=L(748,331,764,331,C.grn,2.5)+Hd(752,331,768,331,C.grn,8);
    p3+=R(772,316,250,30,'#16241e',8,'stroke="#3d634f"')+T(784,336,'include_usage → usage chunk',12.5,C.grn,600,'start',true);
    p3+=T(554,362,'stream_options.include_usage',12,C.mut,500,'start',true);
    o.push(Part(3,p3,AC(530,270,514,90,12,C.grn)));
    // p4 rejected
    let p4=R(530,370,514,90,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
    p4+=T(554,396,'Rejected with 400',16.5,C.red,700);
    p4+=pl(554,408,'n > 1','#1b191e','#f1c8cd',12.5,true,'#7a4351')+pl(618,408,'seed','#1b191e','#f1c8cd',12.5,true,'#7a4351')+pl(670,408,'logprobs','#1b191e','#f1c8cd',12.5,true,'#7a4351');
    p4+=R(966,406,64,28,'#301e24',8,'stroke="#7a4351"')+T(998,426,'400',15,C.red,700,'middle',true);
    o.push(Part(4,p4,AC(530,370,514,90,12,C.red)));
    return {h:486,svg:o.join('')};
  };

  S['services-gateway-wire-formats']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,132,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p0+=A('cloud',22,28,50)+T(84,56,'gateway.rayucode.com',15.5,C.ink,700)+T(84,80,'ONE GATEWAY ROOT',12,C.ice,700,'start',true);
      p0+=T(28,112,'one key · two wire formats',13,C.sub,600)+P('M30 134 L30 480','#7a9dd3',2.5);
      o.push(Part(0,p0,AC(12,18,336,132,12,C.blue)));
      const r=(i,y,c,fill,stroke,title,path,pathFs,tag,tagC,opt)=>Part(i,Ar(26,y+42,42,y+42,c,2.5)+R(44,y,304,84,fill,i===1?6:12,'stroke="'+stroke+'" stroke-width="1.6"')+T(64,y+29,title,16,C.ink,700)+T(64,y+53,'POST',12.5,C.amb,700,'start',true)+T(64+TW('POST',12.5,true)+7,y+53,path,pathFs,'#f1eee9',500,'start',true)+T(64,y+73,tag,12,tagC,600),AC(44,y,304,84,i===1?6:12,c));
      o.push(r(1,162,C.blue,'#232128','#5a75aa','OpenAI Chat Completions','/v1/chat/completions',13,'OpenAI SDK · chat wire',C.sub));
      o.push(r(2,254,C.vio,'#212026','#7862bd','Anthropic Messages','/v1/messages',13,'Anthropic SDK · API-key alias',C.sub));
      o.push(r(3,346,C.cyan,'#18272f','#3f656f','Anthropic Messages','/anthropic/v1/messages',13,'native Rayu route',C.sub));
      let p4=Ar(26,480,42,480,C.grn,2.5)+R(44,438,304,84,'#16241e',12,'stroke="#3d634f" stroke-width="1.6" stroke-dasharray="6 5"');
      p4+=T(64,467,'Count tokens',16,C.ink,700)+R(226,452,72,22,'#22412e',11,'stroke="#3d634f"')+T(262,467,'FREE',12,'#91d6aa',700,'middle',true);
      p4+=T(64,491,'POST',12,C.amb,700,'start',true)+T(64+TW('POST',12,true)+7,491,'/v1/messages/count_tokens',12,'#f1eee9',500,'start',true);
      p4+=T(64,511,'Anthropic token count · no charge',12,C.sub,600);
      o.push(Part(4,p4,AC(44,438,304,84,12,C.grn)));
      let p5=R(12,540,336,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p5+=T(28,566,'AUTH HEADERS · both accepted',12,C.mut,700,'start',true);
      p5+=pl(28,578,'Authorization: Bearer','#232128','#b0c4e5',12,true,'#5a75aa')+pl(28,606,'x-api-key','#16241e','#91d6aa',12,true,'#3d634f')+T(124,623,'either header works',12,C.sub,600);
      o.push(Part(5,p5,AC(12,540,336,112,12,C.sub)));
      return {h:670,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,170,250,140,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"');
    p0+=A('cloud',44,180,46)+T(98,204,'gateway',16,C.ink,700)+T(98,224,'rayucode.com',14,C.ice,600);
    p0+=T(52,262,'ONE GATEWAY ROOT',12,C.ice,700,'start',true)+T(52,284,'one key · two wire formats',12.5,C.sub);
    p0+=P('M286 240 L330 240','#7a9dd3',2.5)+L(330,102,330,366,'#7a9dd3',2.5);
    o.push(Part(0,p0,AC(36,170,250,140,14,C.blue)));
    const r=(i,y,c,fill,stroke,title,path,tag,icon,dash)=>Part(i,Ar(330,y+38,388,y+38,c,2.5)+R(390,y,654,76,fill,i===2?6:12,'stroke="'+stroke+'" stroke-width="1.6"'+(dash?' stroke-dasharray="6 5"':''))+Ci(422,y+38,20,fill==='#232128'?'#3d3a46':'#1b191e','stroke="'+stroke+'" stroke-width="1.6"')+A(icon,408,y+24,28)+T(456,y+30,title,17,C.ink,700)+T(456,y+54,'POST',12.5,C.amb,700,'start',true)+T(456+TW('POST',12.5,true)+8,y+54,path,13.5,'#f1eee9',500,'start',true)+T(1028,y+40,tag,12.5,C.sub,600,'end'),AC(390,y,654,76,i===2?6:12,c));
    o.push(r(1,64,C.blue,'#232128','#5a75aa','OpenAI Chat Completions','/v1/chat/completions','OpenAI SDK · base ends /v1','chat'));
    o.push(r(2,152,C.vio,'#212026','#7862bd','Anthropic Messages · API-key alias','/v1/messages','Anthropic SDK','code'));
    o.push(r(3,240,C.cyan,'#18272f','#3f656f','Anthropic Messages · native Rayu route','/anthropic/v1/messages','Rayu native','server'));
    let r4=Ar(330,366,388,366,C.grn,2.5)+R(390,328,654,76,'#16241e',12,'stroke="#3d634f" stroke-width="1.6" stroke-dasharray="6 5"');
    r4+=Ci(422,366,20,'#22412e','stroke="#3d634f" stroke-width="1.6"')+A('search',408,352,28);
    r4+=T(456,358,'Count tokens',17,C.ink,700)+pl(566,340,'FREE','#22412e','#91d6aa',12,true,'#3d634f');
    r4+=T(456,382,'POST',12.5,C.amb,700,'start',true)+T(456+TW('POST',12.5,true)+8,382,'/v1/messages/count_tokens',13.5,'#f1eee9',500,'start',true)+T(1028,368,'Anthropic token counting · free',12.5,C.sub,600,'end');
    o.push(Part(4,r4,AC(390,328,654,76,12,C.grn)));
    let p5=R(36,344,250,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
    p5+=T(54,370,'AUTH HEADERS · BOTH ACCEPTED',12,C.mut,700,'start',true);
    p5+=pl(54,382,'Authorization: Bearer','#232128','#b0c4e5',12,true,'#5a75aa')+pl(54,410,'x-api-key','#16241e','#91d6aa',12,true,'#3d634f')+T(146,427,'either header',12,C.sub,600);
    p5+=Cu(286,400,260,392,214,356,178,314,C.sub,2.5);
    o.push(Part(5,p5,AC(36,344,250,112,12,C.ice)));
    o.push(T(390,444,'Same key on every route: OpenAI at /v1/chat/completions, Anthropic at /v1/messages or /anthropic/v1/messages.',12.5,C.mut,500));
    return {h:470,svg:o.join('')};
  };

  /* --- chapter 15, part 3 --- */
  S['services-response-cost-fields']=()=>{
    const pre=[['{','#d7bc67'],['  "type": "message",','#f1eee9'],['  "role": "assistant",','#f1eee9'],['  "content": [ … ],','#f1eee9']];
    const rayu=[['  "rayu": {','#d7bc67'],['    "billableTokens": 2950,','#d7bc67'],['    "tokensPerCredit": 1000,','#d7bc67'],['    "credits": 2.95','#d7bc67'],['  }','#d7bc67'],['}','#d7bc67']];
    if(m){
      const o=[];
      let p0=R(12,18,336,230,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83'])+T(68,42,'response.json',12,C.sub,500);
      for(let i=0;i<pre.length;i++)p0+=T(28,68+i*20,pre[i][0],12.5,pre[i][1],500,'start',true);
      o.push(Part(0,p0,AC(12,18,336,230,12,C.ice)));
      let p1=R(24,118,312,124,'#201d15',10,'stroke="#7b6738" stroke-width="1.4"');
      for(let i=0;i<rayu.length;i++)p1+=T(36,140+i*20,rayu[i][0],12.5,'#d7bc67',500,'start',true);
      o.push(Part(1,p1,AC(24,118,312,124,10,C.amb)));
      let p2=R(12,262,336,104,'#16241e',12,'stroke="#3d634f" stroke-width="1.5"');
      p2+=T(28,290,'OpenAI replies → usage block',16,C.ink,700);
      p2+=T(28,314,'"usage": { "prompt_tokens": …,',12.5,'#91d6aa',500,'start',true)+T(28,334,'           "completion_tokens": … }',12.5,'#91d6aa',500,'start',true);
      p2+=T(28,356,'stream: add include_usage to get it',12,C.sub);
      o.push(Part(2,p2,AC(12,262,336,104,12,C.grn)));
      let p3=R(12,378,336,84,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p3+=T(28,404,'Stream → message_delta event',15.5,C.ink,700)+R(28,414,304,34,'#1b191e',8,'stroke="#36333d"')+T(40,436,'event: message_delta → "rayu": { … }',12,C.cyan,600,'start',true);
      o.push(Part(3,p3,AC(12,378,336,84,12,C.pink)));
      let p4=R(12,472,336,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p4+=T(28,498,'Anthropic credit headers',15.5,C.ink,700);
      p4+=T(28,522,'x-rayu-credits-used: 2.95',12.5,C.ice,500,'start',true)+T(28,542,'x-rayu-credits-remaining: …',12.5,C.ice,500,'start',true)+T(28,562,'x-rayu-topup-balance: …',12.5,C.ice,500,'start',true);
      o.push(Part(4,p4,AC(12,472,336,112,12,C.ice)));
      let p5=R(12,594,336,80,'#201d15',12,'stroke="#695a35" stroke-width="1.5"');
      p5+=T(28,622,'GET /v1/credits',14,C.amb,700,'start',true)+T(28,646,'authoritative balance · echoes key limits',12.5,C.sub);
      o.push(Part(5,p5,AC(12,594,336,80,12,C.amb)));
      return {h:690,svg:o.join('')};
    }
    const o=[];
    let p0=win(36,52,560,400,'#1b191e','#34313b',14)+dots(56,74,['#dd828f','#cea948','#61be83'])+T(98,78,'response.json — cost per reply',12.5,C.sub,500);
    p0+=T(36,40,'WHERE COST SHOWS UP',13,C.mut,700,'start',true);
    for(let i=0;i<pre.length;i++)p0+=T(64,124+i*25,pre[i][0],13.5,pre[i][1],500,'start',true);
    o.push(Part(0,p0,AC(36,52,560,400,14,C.ice)));
    let p1=R(54,206,470,144,'none',10,'stroke="#7b6738" stroke-width="1.6"');
    for(let i=0;i<rayu.length;i++)p1+=T(64,224+i*25,rayu[i][0],13.5,'#d7bc67',500,'start',true);
    p1+=R(64,370,366,56,'#201d15',10,'stroke="#695a35" stroke-width="1.2"');
    p1+=T(80,394,'rayu.credits = 2.95',15,'#d7bc67',700,'start',true)+T(80,414,'billableTokens ÷ tokensPerCredit',12,C.sub);
    o.push(Part(1,p1,AC(54,206,470,144,10,C.amb)));
    let p2=R(620,52,424,112,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
    p2+=T(638,80,'OpenAI replies → usage block',16.5,C.ink,700);
    p2+=T(638,106,'"usage": { "prompt_tokens": …,',13,'#91d6aa',500,'start',true);
    p2+=T(638,128,'           "completion_tokens": … }',13,'#91d6aa',500,'start',true);
    p2+=T(638,152,'stream: stream_options.include_usage',12,C.sub);
    o.push(Part(2,p2,AC(620,52,424,112,12,C.grn)));
    let p3=R(620,176,424,84,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"');
    p3+=T(638,202,'Streaming → message_delta event',16,C.ink,700);
    p3+=R(638,214,388,32,'#1b191e',8,'stroke="#36333d"')+T(650,235,'event: message_delta → "rayu": { … }',13,C.cyan,600,'start',true);
    o.push(Part(3,p3,AC(620,176,424,84,12,C.pink)));
    let p4=R(620,272,424,104,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"');
    p4+=T(638,298,'Anthropic credit headers',16,C.ink,700);
    p4+=T(638,322,'x-rayu-credits-used: 2.95',13,C.ice,500,'start',true);
    p4+=T(638,344,'x-rayu-credits-remaining: unlimited',13,C.ice,500,'start',true);
    p4+=T(638,366,'x-rayu-topup-balance: …',13,C.ice,500,'start',true);
    o.push(Part(4,p4,AC(620,272,424,104,12,C.ice)));
    let p5=R(620,388,424,64,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
    p5+=T(638,414,'GET /v1/credits',14.5,C.amb,700,'start',true)+T(638,436,'authoritative balance · echoes key limits',12.5,C.sub);
    o.push(Part(5,p5,AC(620,388,424,64,12,C.amb)));
    return {h:480,svg:o.join('')};
  };

  S['services-model-list-fields']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,94,'#1e1d22',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'GET /v1/models · model entry',13.5,C.cyan,700,'start',true)+T(28,72,'{',13,C.sub,500,'start',true)+T(42,92,'"description": "…",',12.5,C.mut,500,'start',true);
      o.push(Part(0,p0,AC(12,18,336,94,12,'#92b1db')));
      let p1=R(12,124,336,92,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p1+=T(28,152,'"id"',14,'#9ca6de',700,'start',true)+T(28,172,'send it verbatim as the model field',12.5,C.sub);
      p1+=pl(28,182,'deepseek-v4.1-flash-cloud','#1b191e','#b0c4e5',12,true,'#5a75aa');
      o.push(Part(1,p1,AC(12,124,336,92,12,C.blue)));
      const c=(i,y,key,desc,icon,col,fill,stroke)=>Part(i,R(12,y,336,76,fill,12,'stroke="'+stroke+'" stroke-width="1.5"')+T(28,y+28,key,14,col,700,'start',true)+T(28,y+48,desc,12.5,C.sub)+A(icon,296,y+18,38),AC(12,y,336,76,12,col));
      o.push(c(2,224,'"supportsImage"','image input when true','image',C.pink,'#251828','#7c4d66'));
      o.push(c(3,306,'"supportsTools"','tool calling when true','tool',C.cyan,'#18272f','#3f656f'));
      o.push(c(4,388,'"supportsReasoning"','reasoning support when true','brain',C.vio,'#222026','#6c5aa5'));
      let p5=R(12,470,336,76,'#201d15',12,'stroke="#695a35" stroke-width="1.5"');
      p5+=T(28,498,'"contextWindow"',14,C.amb,700,'start',true)+T(28,522,'max tokens, or null',12.5,C.sub);
      p5+=L(270,494,320,494,C.amb,3)+L(270,489,270,499,C.amb,3)+L(295,489,295,499,C.amb,3)+L(320,489,320,499,C.amb,3);
      o.push(Part(5,p5,AC(12,470,336,76,12,C.amb)));
      return {h:566,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,430,406,'#1e1d22',16,'stroke="#36333d" stroke-width="1.5"');
    p0+=R(37,55,428,52,'#222127',15)+T(58,88,'MODEL ENTRY',12.5,C.mut,700,'start',true)+T(444,88,'GET /v1/models',13,C.cyan,700,'end',true);
    p0+=T(58,128,'{',13.5,C.sub,500,'start',true)+T(58,208,'"description": "…",',13.5,C.mut,500,'start',true)+T(58,450,'}',13.5,C.sub,500,'start',true);
    o.push(Part(0,p0,AC(36,54,430,406,16,'#92b1db')));
    let p1=T(58,158,'"id"',13,C.mut,600,'start',true)+T(58,184,'"deepseek-v4.1-flash-cloud"',15.5,'#b0c4e5',700,'start',true)+R(58,192,384,2,'#5a75aa',1);
    p1+=L(446,161,516,161,C.blue,2)+Ci(446,161,4,C.blue);
    p1+=R(520,126,524,70,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"')+T(540,156,'id — send it verbatim',17,C.ink,700)+T(540,181,'as the model field on every request',13,C.sub);
    o.push(Part(1,p1,AC(520,126,524,70,12,C.blue)));
    let p2=T(58,244,'"supportsImage"',13.5,C.pink,600,'start',true)+T(58,266,'boolean flag',12.5,C.mut)+R(416,236,26,20,'#251828',5,'stroke="#7c4d66"')+Ck(423,245,12,C.pink);
    p2+=L(446,250,516,250,C.pink,2)+Ci(446,250,4,C.pink);
    p2+=R(520,215,524,70,'#251828',12,'stroke="#7c4d66" stroke-width="1.6"')+T(540,246,'supportsImage',15.5,C.pink,700,'start',true)+T(540,270,'accepts image input when true',13,C.sub)+A('image',984,232,36);
    o.push(Part(2,p2,AC(520,215,524,70,12,C.pink)));
    let p3=T(58,310,'"supportsTools"',13.5,C.cyan,600,'start',true)+T(58,332,'boolean flag',12.5,C.mut)+R(416,302,26,20,'#18272f',5,'stroke="#3f656f"')+Ck(423,311,12,C.cyan);
    p3+=L(446,316,516,316,C.cyan,2)+Ci(446,316,4,C.cyan);
    p3+=R(520,281,524,70,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"')+T(540,312,'supportsTools',15.5,C.cyan,700,'start',true)+T(540,336,'tool calling when true',13,C.sub)+A('tool',984,298,36);
    o.push(Part(3,p3,AC(520,281,524,70,12,C.cyan)));
    let p4=T(58,376,'"supportsReasoning"',13.5,C.vio,600,'start',true)+T(58,398,'boolean flag',12.5,C.mut)+R(416,368,26,20,'#222026',5,'stroke="#6c5aa5"')+Ck(423,377,12,C.vio);
    p4+=L(446,382,516,382,C.vio,2)+Ci(446,382,4,C.vio);
    p4+=R(520,347,524,70,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"')+T(540,378,'supportsReasoning',15.5,C.vio,700,'start',true)+T(540,402,'reports reasoning support when true',13,C.sub)+A('brain',984,364,36);
    o.push(Part(4,p4,AC(520,347,524,70,12,C.vio)));
    let p5=T(58,438,'"contextWindow"',13.5,C.amb,600,'start',true)+T(78,456,'max tokens, or null',12,C.sub);
    p5+=L(446,438,516,438,C.amb,2)+Ci(446,438,4,C.amb);
    p5+=R(520,405,524,66,'#201d15',12,'stroke="#695a35" stroke-width="1.6"')+T(540,432,'contextWindow',15.5,C.amb,700,'start',true)+T(540,454,'max tokens, or null',13,C.sub);
    p5+=L(966,436,1020,436,C.amb,3)+L(966,430,966,442,C.amb,3)+L(993,430,993,442,C.amb,3)+L(1020,430,1020,442,C.amb,3);
    o.push(Part(5,p5,AC(520,405,524,66,12,C.amb)));
    return {h:486,svg:o.join('')};
  };

  S['services-vision-image-input']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,118,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p0+=Ci(44,56,22,'#3d3a46')+A('image',28,40,32)+T(78,52,'Pick a vision model',16,C.ink,700);
      p0+=pl(28,72,'supportsImage: true','#22412e','#91d6aa',12,true,'#3d634f')+T(28,116,'listed in GET /v1/models',12,C.sub);
      o.push(Part(0,p0,AC(12,18,336,118,12,C.blue)));
      let p1=Ar(180,138,180,144,C.cyan,2.5)+R(12,146,336,118,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
      p1+=T(28,174,'Encode as base64',16,C.ink,700);
      p1+=R(28,188,56,38,'#f5f3ef',4)+R(32,192,48,30,'#35323c',2)+Ci(68,202,4,'#e3d396')+'<polygon points="33,221 50,202 64,221" fill="#8366e4"/><polygon points="54,221 68,208 79,221" fill="#d782af"/>';
      p1+=Ar(90,207,112,207,C.cyan,2.5)+pl(120,196,'data:image/png;base64,…','#19272f','#92c1d8',11.5,true,'#3a3842')+T(28,250,'base64 data: URI only',12.5,C.sub);
      o.push(Part(1,p1,AC(12,146,336,118,12,C.cyan)));
      const ml=['messages: [{ role: "user",','  content: [{','    type: "image", data:','      "data:image/png;base64,…" },','    type: "text", text: "…" }]}]'];
      let p2=Ar(180,266,180,272,C.vio,2.5)+R(12,274,336,150,'#212026',8,'stroke="#7862bd" stroke-width="1.6"');
      p2+=T(28,302,'Send in messages',16,C.ink,700);
      for(let i=0;i<ml.length;i++)p2+=T(28,326+i*20,ml[i],11.5,'#f1eee9',500,'start',true);
      o.push(Part(2,p2,AC(12,274,336,150,8,C.vio)));
      let p3=Ar(180,426,180,432,C.red,2.5)+R(12,434,336,140,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p3+=T(28,462,'Text-only model → 400',16,C.red,700)+R(252,448,76,32,'#301e24',8,'stroke="#7a4351"')+T(290,471,'400',16,C.red,700,'middle',true);
      p3+=T(28,490,'image input on text-only returns 400',12.5,C.sub)+T(28,512,'remote image_url links rejected',12.5,C.sub)+T(28,542,'pick a vision model, send base64',12.5,C.mut);
      o.push(Part(3,p3,AC(12,434,336,140,12,C.red)));
      return {h:592,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,84,230,140,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"');
    p0+=Ci(70,118,24,'#3d3a46')+A('image',52,100,36)+T(104,116,'Pick a vision',16,C.ink,700)+T(104,136,'model',16,C.ink,700);
    p0+=pl(54,158,'supportsImage: true','#22412e','#91d6aa',12,true,'#3d634f')+T(54,204,'listed in /v1/models',12,C.sub);
    o.push(Part(0,p0,AC(36,84,230,140,14,C.blue)));
    let p1=Ar(270,154,310,154,C.cyan,2.5)+R(312,84,250,140,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
    p1+=T(332,116,'Encode as base64',16,C.ink,700);
    p1+=R(332,132,58,38,'#f5f3ef',4)+R(336,136,50,30,'#35323c',2)+Ci(373,146,4,'#e3d396')+'<polygon points="337,166 355,146 369,166" fill="#8366e4"/><polygon points="358,166 372,152 383,166" fill="#d782af"/>';
    p1+=Ar(398,152,418,152,C.cyan,2.5)+pl(426,140,'data: URI','#19272f','#92c1d8',12.5,true,'#3a3842')+T(332,200,'data:image/…;base64,… only',12.5,C.sub);
    o.push(Part(1,p1,AC(312,84,250,140,12,C.cyan)));
    let p2=Ar(562,154,600,154,C.vio,2.5)+R(602,60,442,190,'#212026',8,'stroke="#7862bd" stroke-width="1.6"');
    p2+=T(622,92,'Send in messages — image content block',15.5,C.ink,700)+T(622,120,'{',13,C.vio,500,'start',true);
    p2+=T(632,144,'messages: [{ role: "user", content: [',12.5,'#f1eee9',500,'start',true);
    p2+=T(632,168,'  { type: "image",',12.5,'#f1eee9',500,'start',true);
    p2+=T(632,192,'    data: "data:image/png;base64,…" },',12.5,'#d7bc67',500,'start',true);
    p2+=T(632,216,'  { type: "text", text: "What is this?" }]}]',12.5,'#f1eee9',500,'start',true);
    o.push(Part(2,p2,AC(602,60,442,190,8,C.vio)));
    let p3=R(36,306,1008,140,'#24181f',14,'stroke="#7a4351" stroke-width="1.6"');
    p3+=T(58,340,'Text-only model? Rejected with 400',16.5,C.red,700);
    p3+=T(58,366,'image input on a text-only model returns 400',13.5,C.sub)+T(58,390,'remote image_url links are rejected too',13.5,C.sub)+T(58,422,'Pick a vision model, encode as base64, then send the image block.',13,C.mut);
    p3+=R(860,338,58,40,'#35323c',5)+Ar(922,358,944,358,C.red,2.5)+R(948,340,76,36,'#301e24',8,'stroke="#7a4351"')+T(986,365,'400',16,C.red,700,'middle',true);
    o.push(Part(3,p3,AC(36,306,1008,140,14,C.red)));
    return {h:470,svg:o.join('')};
  };

  S['services-credit-metadata-endpoints']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,78,'#15241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p0+=T(28,64,'0',32,'#91d6aa',700,'start',true)+T(54,52,'credits charged',14.5,C.grn,700)+T(54,70,'read-only probes · safe to poll',12,C.sub);
      p0+=R(258,34,76,46,'#22412e',8,'stroke="#3d634f"')+T(296,63,'FREE',13,C.grn,700,'middle',true);
      o.push(Part(0,p0,AC(12,18,336,78,12,C.grn)));
      let p1=R(12,106,336,140,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p1+=T(28,134,'GET /v1/credits',13.5,C.cyan,700,'start',true)+T(28,160,'balance & limits',16.5,C.ink,700);
      p1+=T(28,184,'plan · used / remaining',12.5,C.sub)+T(28,204,'top-up balance · reset time',12.5,C.sub)+T(28,224,"this key's own limits",12.5,C.sub);
      o.push(Part(1,p1,AC(12,106,336,140,12,C.cyan)));
      let p2=R(12,256,336,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p2+=T(28,284,'GET /v1/_whoami',13.5,C.cyan,700,'start',true)+T(28,310,'caller identity',16.5,C.ink,700);
      p2+=Ci(46,332,15,'#3d3a46')+A('user',34,320,24)+T(72,338,'{ "userId": …, "role": "user" }',12.5,C.ice,500,'start',true);
      o.push(Part(2,p2,AC(12,256,336,112,12,'#9ca6de')));
      let p3=R(12,378,336,134,'#222026',12,'stroke="#6c5aa5" stroke-width="1.5"');
      p3+=T(28,406,'GET /v1/_entitlements',13.5,C.cyan,700,'start',true)+T(28,432,'plan entitlements',16.5,C.ink,700);
      p3+=T(28,456,'plan · status',12.5,C.sub)+T(28,476,'allowed models',12.5,C.sub)+T(28,496,'top-up balance',12.5,C.sub);
      o.push(Part(3,p3,AC(12,378,336,134,12,C.vio)));
      let p4=R(12,522,336,140,'#201d15',12,'stroke="#695a35" stroke-width="1.5"');
      p4+=T(28,550,'GET /v1/credits/topup/quote',13,C.ice,600,'start',true)+T(28,576,'current top-up price quote',16,C.ink,700);
      p4+=R(28,588,164,58,'#f5f3ef',6)+T(40,610,'TOP-UP QUOTE',11.5,'#5a3926',700,'start',true)+T(40,632,'read-only · free',11.5,'#323039',600,'start',true);
      p4+=T(208,610,'just the quote',13,C.sub,600)+T(208,632,'never charges credits',12.5,C.mut);
      o.push(Part(4,p4,AC(12,522,336,140,12,C.amb)));
      return {h:678,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,40,1008,84,'#15241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p0+=T(58,96,'0',40,'#91d6aa',700,'start',true)+T(92,78,'credits charged',15,C.grn,700)+T(92,99,'free, read-only probes',12.5,C.sub);
    p0+=T(250,76,'Read-only account probes',17.5,C.ink,700)+T(250,100,'These calls cost nothing — safe to poll for state and limits.',13.5,C.sub);
    p0+=R(880,58,144,46,'#22412e',10,'stroke="#3d634f"')+T(952,87,'FREE · GET',14,C.grn,700,'middle',true);
    o.push(Part(0,p0,AC(36,40,1008,84,14,C.grn)));
    let p1=R(36,142,240,310,'#1f1d23',14,'stroke="#36333d" stroke-width="1.5"');
    p1+=T(54,174,'GET /v1/credits',13.5,C.cyan,700,'start',true);
    p1+=P('M96 252 A60 60 0 0 1 216 252','#36333d',10)+P('M96 252 A60 60 0 0 1 186 210','#72cbbd',10)+L(156,252,190,216,'#f7f6f3',3)+Ci(156,252,6,'#f7f6f3');
    p1+=T(54,292,'balance & limits',16.5,C.ink,700)+T(54,316,'plan · used / remaining',12.5,C.sub)+T(54,336,'top-up balance',12.5,C.sub)+T(54,356,'reset time',12.5,C.sub)+T(54,376,"this key's own limits",12.5,C.sub);
    o.push(Part(1,p1,AC(36,142,240,310,14,C.cyan)));
    let p2=R(292,142,240,310,'#1f1d23',14,'stroke="#36333d" stroke-width="1.5"');
    p2+=T(310,174,'GET /v1/_whoami',13.5,C.cyan,700,'start',true);
    p2+=R(310,192,204,96,'#222127',10,'stroke="#566590" stroke-width="1.5"')+Ci(342,230,20,'#3d3a46')+A('user',326,214,32);
    p2+=T(372,226,'"role": "user"',13,C.ice,600,'start',true)+T(372,246,'"userId": …',13,C.sub,500,'start',true);
    p2+=T(310,322,'caller identity',16.5,C.ink,700)+T(310,346,'who this key belongs to',12.5,C.sub);
    o.push(Part(2,p2,AC(292,142,240,310,14,'#9ca6de')));
    let p3=R(548,142,240,310,'#222026',14,'stroke="#6c5aa5" stroke-width="1.5"');
    p3+=T(566,174,'GET /v1/_entitlements',13.5,C.cyan,700,'start',true);
    p3+=R(566,192,204,132,'#302e37',12,'stroke="#7862bd" stroke-width="1.5"');
    p3+=T(580,218,'PLAN',11.5,C.vio,700,'start',true);
    p3+=T(580,244,'status',12.5,C.sub,500)+Ci(752,240,4,C.grn);
    p3+=T(580,268,'allowed models',12.5,C.sub,500)+Ci(752,264,4,C.ice);
    p3+=T(580,292,'top-up balance',12.5,C.sub,500)+Ci(752,288,4,C.amb);
    p3+=T(566,352,'plan entitlements',16.5,C.ink,700)+T(566,376,'what the plan allows this key',12.5,C.sub);
    o.push(Part(3,p3,AC(548,142,240,310,14,C.vio)));
    let p4=R(804,142,240,310,'#201d15',14,'stroke="#695a35" stroke-width="1.5"');
    p4+=T(822,172,'GET',12.5,C.amb,700,'start',true)+T(822,190,'/v1/credits/topup/quote',12.5,C.ice,600,'start',true);
    p4+='<polygon points="822,206 1026,206 1026,322 1008,332 990,322 972,332 954,322 936,332 918,322 900,332 882,322 864,332 846,322 828,332 822,326" fill="#f5f3ef"/>';
    p4+=T(840,234,'TOP-UP QUOTE',12,'#5a3926',700,'start',true)+T(840,262,'current price',15,'#1c1a1f',700)+T(840,284,'for a credits top-up',12.5,'#393641',500);
    p4+=L(840,298,1008,298,'#a7a49f',1.5,'stroke-dasharray="4 4"')+T(840,320,'read-only · free',12.5,'#323039',600,'start',true);
    p4+=T(822,366,'top-up price quote',15.5,C.ink,700)+T(822,390,'current quote — no purchase',12.5,C.sub);
    o.push(Part(4,p4,AC(804,142,240,310,14,C.amb)));
    return {h:470,svg:o.join('')};
  };

  /* ================= CHAPTER 03 — providers & auth ================= */
  S['gateway-auth']=()=>{
    if(m){
      const o=[];
      const cr=(i,y,fill,st,col,icon,title,sub,chip)=>Part(i,R(12,y,336,92,fill,12,'stroke="'+st+'" stroke-width="1.6"')+Ci(44,y+36,20,'#1b191e','stroke="'+col+'" stroke-width="1.6"')+A(icon,29,y+21,30)+T(76,y+34,title,16.5,C.ink,700)+T(76,y+56,sub,12.5,C.sub)+R(248,y+24,86,26,'#1b191e',7,'stroke="'+col+'"')+T(291,y+42,chip,11.5,col,700,'middle',true),AC(12,y,336,92,12,col));
      o.push(cr(1,18,'#222026','#6c5aa5',C.vio,'user','Rayu account','OAuth via rayu login','rayu login'));
      o.push(cr(2,120,'#16241e','#3d634f',C.grn,'key','Rayu API key','RAYU_API_KEY in rayu.env','rayu.env'));
      o.push(Ar(180,112,180,118,C.vio,2)+Ar(180,214,180,222,C.grn,2));
      let p0=R(12,224,336,150,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p0+=A('cloud',24,236,58)+T(92,268,'gateway',17,C.ink,700)+T(92,290,'rayucode.com',14.5,C.ice,600);
      p0+=T(28,336,'Every public build connects here',13,C.sub,600)+T(28,358,'with a sign-in or an API key',12.5,C.mut);
      o.push(Part(0,p0,AC(12,224,336,150,12,C.blue)));
      o.push(Ar(180,376,180,384,C.blue,2));
      let p3=R(12,386,336,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p3+=T(28,414,'Live model catalog',16,C.ink,700)+T(28,438,'GET /v1/models · cached',13,C.cyan,600,'start',true);
      p3+=R(28,450,90,16,'#222127',5)+R(124,450,110,16,'#222127',5)+R(240,450,60,16,'#222127',5)+T(28,486,'new plan models appear without an upgrade',12.5,C.sub);
      o.push(Part(3,p3,AC(12,386,336,112,12,C.cyan)));
      let p4=R(12,510,336,112,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p4+=T(28,538,'Sign out cleanly',16,C.ink,700)+R(28,550,126,26,'#1b191e',7,'stroke="#36333d"')+T(91,568,'rayu logout',12.5,C.ice,600,'middle',true);
      p4+=T(170,568,'or /logout in the TUI',12.5,C.sub)+T(28,600,'clears sign-in and cached catalogs',12.5,C.mut);
      o.push(Part(4,p4,AC(12,510,336,112,12,C.vio)));
      return {h:642,svg:o.join('')};
    }
    const o=[];
    let p1=R(40,60,272,124,'#222026',14,'stroke="#6c5aa5" stroke-width="1.6"');
    p1+=Ci(76,96,24,'#302e37','stroke="#7862bd" stroke-width="1.6"')+A('user',58,78,36);
    p1+=T(112,92,'Rayu account',17,C.ink,700)+T(112,114,'OAuth via rayu login',13,C.sub)+pl(64,140,'rayu login','#1b191e','#baaaee',13,true,'#6c5aa5');
    p1+=Cu(316,122,346,122,356,160,406,184,C.vio,2.5);
    o.push(Part(1,p1,AC(40,60,272,124,14,C.vio)));
    let p2=R(40,244,272,124,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p2+=Ci(76,280,24,'#22412e','stroke="#3d634f" stroke-width="1.6"')+A('key',58,262,36);
    p2+=T(112,276,'Rayu API key',17,C.ink,700)+T(112,298,'RAYU_API_KEY in rayu.env',13,C.sub)+pl(64,324,'rayu.env · 0600','#1b191e','#91d6aa',13,true,'#3d634f');
    p2+=Cu(316,306,346,306,356,262,406,236,C.grn,2.5);
    o.push(Part(2,p2,AC(40,244,272,124,14,C.grn)));
    let p0=El(552,214,140,118,'#34323c','opacity="0.45"');
    p0+=R(412,120,280,196,'#232128',18,'stroke="#5a75aa" stroke-width="1.6"');
    p0+=A('cloud',438,136,88)+T(540,166,'gateway',19,C.ink,700)+T(540,188,'rayucode.com',16,C.ice,600);
    p0+=T(438,252,'Every public build connects',13.5,C.sub,600)+T(438,274,'to gateway.rayucode.com',12.5,C.sub);
    p0+=pl(438,284,'one sign-in · or one key','#1b191e','#b0c4e5',12,true,'#5a75aa');
    o.push(Part(0,p0,AC(412,120,280,196,18,'#92b1db')));
    let p3=R(756,60,288,176,'#1f1d23',14,'stroke="#36333d" stroke-width="1.5"');
    p3+=Cu(692,176,716,176,728,130,752,120,C.cyan,2.5);
    p3+=T(776,92,'Live model catalog',16.5,C.ink,700)+T(776,116,'GET /v1/models · cached',13,C.cyan,600,'start',true);
    p3+=R(776,130,248,26,'#222127',7,'stroke="#36333d"')+Ci(792,143,4,C.cyan)+T(806,148,'new model  ·  enabled for your plan',12,C.sub);
    p3+=R(776,162,248,26,'#222127',7,'stroke="#36333d"')+Ci(792,175,4,C.mut)+T(806,180,'existing model',12,C.sub);
    p3+=T(776,210,'appears without a binary upgrade',12.5,C.mut);
    o.push(Part(3,p3,AC(756,60,288,176,14,C.cyan)));
    let p4=R(756,280,288,132,'#1f1d23',14,'stroke="#36333d" stroke-width="1.5"');
    p4+=Cu(692,250,716,262,724,320,752,330,C.vio,2.5);
    p4+=R(778,302,48,80,'#222127',8,'stroke="#6c5aa5"')+'<polygon points="792,318 808,310 808,374 792,366" fill="#967fe0"/>';
    p4+=T(842,326,'Sign out cleanly',16.5,C.ink,700)+pl(842,340,'rayu logout','#1b191e','#baaaee',13,true,'#6c5aa5')+T(842,390,'or /logout inside the TUI',12.5,C.sub);
    o.push(Part(4,p4,AC(756,280,288,132,14,C.vio)));
    return {h:466,svg:o.join('')};
  };

  S['install-login-headless']=()=>{
    const qr=(x,y,s,c)=>R(x,y,s,s,'#f5f3ef',8)+R(x+8,y+8,26,26,c,4)+R(x+14,y+14,14,14,'#f5f3ef',2)+R(x+s-34,y+8,26,26,c,4)+R(x+s-28,y+14,14,14,'#f5f3ef',2)+R(x+8,y+s-34,26,26,c,4)+R(x+14,y+s-28,14,14,'#f5f3ef',2)+R(x+44,y+12,12,12,c,2)+R(x+60,y+28,12,12,c,2)+R(x+46,y+46,12,12,c,2)+R(x+62,y+62,14,14,c,2)+R(x+80,y+82,16,16,c,2)+R(x+40,y+80,12,12,c,2)+R(x+84,y+42,12,12,c,2)+R(x+68,y+102,10,10,c,2);
    if(m){
      const o=[];
      let p0=R(12,18,336,70,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+A('server',24,32,40);
      p0+=T(72,48,'SSH or headless box',15.5,C.ink,700)+T(72,70,'no local browser to open',12.5,C.sub);
      o.push(Part(0,p0,AC(12,18,336,70,12,C.sub)));
      let p1=R(12,100,336,100,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,120,['#dd828f','#cea948','#61be83'])+T(68,124,'dev@ssh-host',12,C.sub,500);
      p1+=T(28,156,'$ rayu login --no-browser',14,'#f1eee9',600,'start',true)+T(28,182,'→ prints a QR code and a URL',12.5,C.mut);
      o.push(Part(1,p1,AC(12,100,336,100,12,C.blue)));
      let p2=Ar(180,200,180,218,C.cyan,2.5)+R(12,220,336,156,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p2+=qr(28,236,104,'#1b191e');
      p2+=T(150,262,'Scan the QR',16,C.ink,700)+T(150,286,'or open the URL',16,C.ink,700)+T(150,312,'printed in the terminal',12.5,C.sub)+T(150,336,'https://rayucode.com/…',12.5,C.cyan,600,'start',true);
      o.push(Part(2,p2,AC(12,220,336,156,12,C.cyan)));
      let p3=Ar(180,376,180,394,C.vio,2.5)+R(12,396,336,116,'#1f1d23',12,'stroke="#6c5aa5" stroke-width="1.5"');
      p3+=R(28,414,52,78,'#222127',10,'stroke="#6c5aa5"')+R(36,426,36,42,'#302e37',4)+T(98,446,'Approve sign-in',16.5,C.ink,700)+T(98,470,'on another device',16.5,C.ink,700)+T(98,494,'browser or phone with the code',12.5,C.sub);
      o.push(Part(3,p3,AC(12,396,336,116,12,C.vio)));
      let p4=Ar(180,512,180,530,C.grn,2.5)+R(12,532,336,116,'#16241e',12,'stroke="#3d634f" stroke-width="1.5"');
      p4+=T(28,560,'$ rayu account status',13.5,'#f1eee9',600,'start',true)+Ck(200,554,12,C.grn)+T(218,560,'signed in',12.5,C.grn,700);
      p4+=T(28,586,'prints email, plan tier, credit summary',12.5,C.sub)+T(28,610,'confirms the account is connected',13,C.ink,600)+T(28,632,'done — the host is authenticated',12,C.mut);
      o.push(Part(4,p4,AC(12,532,336,116,12,C.grn)));
      return {h:666,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,38,286,70,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+A('server',48,52,42);
    p0+=T(100,68,'SSH or headless box',16,C.ink,700)+T(100,90,'no local browser',13,C.sub);
    o.push(Part(0,p0,AC(36,38,286,70,12,C.sub)));
    let shell=win(36,128,470,310,'#1b191e','#34313b',14)+dots(56,150,['#dd828f','#cea948','#61be83'])+T(98,154,'dev@ssh-host',12.5,C.sub,500);
    o.push(shell);
    let p1=T(58,200,'$ rayu login --no-browser',15.5,'#f1eee9',600,'start',true)+T(58,226,'→ prints a QR code and URL for this terminal',13,C.mut,500)+R(58,240,120,3,'#7a9dd3',1.5);
    o.push(Part(1,p1,AC(40,166,456,82,10,C.blue)));
    let p2=qr(58,262,132,'#1b191e');
    p2+=T(220,296,'Scan the QR',17,C.ink,700)+T(220,322,'or open the URL',17,C.ink,700)+T(220,350,'printed right in the terminal',13,C.sub)+T(220,378,'https://rayucode.com/…',13.5,C.cyan,600,'start',true)+T(220,404,'works over SSH with no browser',12.5,C.mut);
    o.push(Part(2,p2,AC(52,256,144,144,12,C.cyan)));
    let p3=Cu(508,300,540,300,540,190,556,170,C.vio,2.5);
    p3+=R(560,78,460,156,'#1f1d23',14,'stroke="#6c5aa5" stroke-width="1.6"');
    p3+=R(582,98,64,116,'#222127',12,'stroke="#6c5aa5" stroke-width="1.6"')+R(592,112,44,70,'#302e37',5)+Ci(614,192,6,'#7862bd');
    p3+=T(672,122,'Approve the sign-in',17,C.ink,700)+T(672,146,'on another device',17,C.ink,700)+T(672,176,'open the URL or scan the QR from your phone',13,C.sub);
    p3+=pl(672,192,'browser or phone','#302e37','#baaaee',13,true,'#6c5aa5');
    o.push(Part(3,p3,AC(560,78,460,156,14,C.vio)));
    let p4=Cu(614,232,614,250,614,258,614,272,C.grn,2.5);
    p4+=R(560,274,460,150,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p4+=T(582,310,'$ rayu account status',15,'#f1eee9',600,'start',true)+Ck(796,304,13,C.grn)+T(816,311,'signed in',13.5,C.grn,700);
    p4+=T(582,342,'prints email, plan tier, and credit summary',13.5,C.sub);
    p4+=T(582,372,'confirms the account is connected to this host',13.5,C.ink,600);
    p4+=T(582,400,'run it from the SSH shell after approving',12.5,C.mut);
    o.push(Part(4,p4,AC(560,274,460,150,14,C.grn)));
    return {h:474,svg:o.join('')};
  };

  S['install-model-discovery']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,92,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"')+A('cloud',24,30,42);
      p0+=T(80,54,'Gateway adds a model',16,C.ink,700)+T(28,82,'enabled for your plan',12.5,C.sub);
      p0+=R(216,66,114,22,'#22412e',11,'stroke="#3d634f"')+T(273,81,'NEW model',11.5,'#91d6aa',700,'middle',true);
      o.push(Part(0,p0,AC(12,18,336,92,12,C.blue)));
      let p1=Ar(180,110,180,124,C.cyan,2.5)+R(12,126,336,84,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
      p1+=T(28,154,'GET /v1/models',14,C.cyan,700,'start',true)+T(168,154,'fetch the live catalog',13,C.sub,600);
      p1+=T(28,182,'the daemon asks the gateway for your plan catalog',12.5,C.sub);
      o.push(Part(1,p1,AC(12,126,336,84,12,C.cyan)));
      let p2=Ar(180,210,180,224,C.blue,2.5)+R(12,226,336,124,'#1f1d23',12,'stroke="#5a75aa" stroke-width="1.6"');
      p2+=El(66,258,32,9,'#222127','stroke="#5a75aa" stroke-width="1.5"')+R(34,258,64,20,'#222127',0,'stroke="#5a75aa" stroke-width="1.5"')+El(66,278,32,9,'#222127','stroke="#5a75aa" stroke-width="1.5"');
      p2+=T(114,258,'Cache per endpoint',16,C.ink,700)+T(114,282,'new models appear —',12.5,C.sub)+T(114,302,'no binary upgrade needed',12.5,C.sub);
      p2+=T(28,332,'shows up in /model, Desktop and VS Code',12,C.mut);
      o.push(Part(2,p2,AC(12,226,336,124,12,C.blue)));
      let p3=Ar(180,350,180,364,C.amb,2.5)+R(12,366,336,112,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p3+=A('shield',24,380,36)+T(70,398,'Refresh fails?',15.5,C.amb,700)+T(70,420,'offline · network error · upstream hiccup',12,C.sub);
      p3+=T(28,452,'keep the last good catalog — never drop models',13,C.ink,700);
      o.push(Part(3,p3,AC(12,366,336,112,12,C.amb)));
      let p4=Ar(180,478,180,492,C.cyan,2.5)+R(12,494,336,98,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p4+=T(28,524,'/refresh-model-list',15,C.ice,700,'start',true)+T(28,548,'force a fresh catalog fetch at any time',13,C.sub)+T(28,572,'run it inside the TUI session',12,C.mut);
      o.push(Part(4,p4,AC(12,494,336,98,12,C.ice)));
      return {h:610,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,64,250,140,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"')+A('cloud',48,76,48);
    p0+=T(104,102,'Gateway adds a model',16,C.ink,700);
    p0+=T(54,150,'enabled for your plan',13,C.sub)+pl(54,162,'NEW model','#22412e','#91d6aa',12,true,'#3d634f');
    o.push(Part(0,p0,AC(36,64,250,140,14,C.blue)));
    let p1=R(312,84,158,100,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"')+Ar(290,134,308,134,C.cyan,2.5);
    p1+=T(330,118,'GET',13.5,C.cyan,700,'start',true)+T(330,140,'/v1/models',13.5,'#f1eee9',600,'start',true)+T(330,164,'live catalog fetch',12,C.sub);
    o.push(Part(1,p1,AC(312,84,158,100,12,C.cyan)));
    let p2=Ar(472,134,488,134,C.blue,2.5)+R(492,64,250,204,'#1f1d23',14,'stroke="#5a75aa" stroke-width="1.6"');
    p2+=El(617,98,78,16,'#222127','stroke="#5a75aa" stroke-width="1.5"')+R(539,98,156,26,'#222127',0,'stroke="#5a75aa" stroke-width="1.5"')+El(617,124,78,16,'#222127','stroke="#5a75aa" stroke-width="1.5"');
    p2+=T(617,158,'cache per endpoint',15,C.ink,700,'middle');
    p2+=T(512,188,'new models appear with no',12.5,C.sub)+T(512,208,'binary upgrade needed',12.5,C.sub);
    p2+=T(512,232,'visible in /model, Desktop,',12,C.mut)+T(512,250,'VS Code and rayu model list',12,C.mut);
    p2+=Ar(744,150,766,150,C.blue,2.5);
    o.push(Part(2,p2,AC(492,64,250,204,14,C.blue)));
    let p4=Cu(766,226,752,220,752,206,746,196,C.amb,2.5)+R(772,190,268,76,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
    p4+=T(792,220,'/refresh-model-list',14.5,C.ice,700,'start',true)+T(792,244,'force a fresh catalog fetch',12.5,C.sub);
    o.push(Part(4,p4,AC(772,190,268,76,12,C.ice)));
    let p3=Ar(617,270,617,292,C.amb,2.5)+R(492,296,552,140,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p3+=Ci(536,338,24,'#2a2017','stroke="#695a35" stroke-width="1.6"')+A('shield',516,318,40);
    p3+=T(576,334,'Refresh fails?',17,C.amb,700)+T(576,360,'offline · network error · upstream hiccup',13.5,C.sub);
    p3+=T(576,392,'Keep the last good catalog — never drop models.',14,C.ink,700);
    p3+=T(576,416,'New models simply appear on the next successful refresh.',12.5,C.mut);
    o.push(Part(3,p3,AC(492,296,552,140,14,C.amb)));
    o.push(T(772,110,'APPEARS IN',11.5,C.mut,700,'start',true));
    o.push(pl(772,120,'/model','#1f1d23',C.ice,12,true,'#36333d')+pl(844,120,'rayu model list','#1f1d23',C.ice,12,true,'#36333d'));
    o.push(pl(772,150,'Desktop','#1f1d23',C.ice,12,true,'#36333d')+pl(848,150,'VS Code','#1f1d23',C.ice,12,true,'#36333d'));
    return {h:470,svg:o.join('')};
  };

  S['install-logout-scopes']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,92,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'Sign-out scopes',17,C.ink,700)+T(28,68,'Pick what to clear — each command clears a slice.',12.5,C.sub);
      p0+=T(28,92,'columns below: OAuth · API key · catalogs',12,C.mut,500);
      o.push(Part(0,p0,AC(12,18,336,92,12,'#92b1db')));
      const row=(i,y,cmd,desc,flags,col)=>Part(i,R(12,y,336,110,'#1e1d22',12,'stroke="'+col+'" stroke-width="1.5"')+T(28,y+30,cmd,14.5,C.ice,700,'start',true)+T(28,y+52,desc[0],12.5,C.sub)+T(28,y+70,desc[1],12.5,C.sub)+['OAuth','API key','catalogs'].map((lb,k)=>R(28+k*106,y+80,98,22,flags[k]?'#301e24':'#16241e',7,'stroke="'+(flags[k]?'#7a4351':'#3d634f')+'"')+(flags[k]?Xx(40+k*106,y+91,8,C.red):Ck(38+k*106,y+89,10,C.grn))+T(52+k*106,y+96,lb,11.5,flags[k]?C.red:'#91d6aa',600)).join(''),AC(12,y,336,110,12,col));
      o.push(row(1,122,'rayu logout',['clears CLI OAuth session, saved key','and cached catalogs'],[1,1,1],C.red));
      o.push(row(2,242,'rayu logout rayu-api',['clears only the saved RAYU_API_KEY','keeps your OAuth sign-in'],[0,1,0],C.amb));
      o.push(row(3,362,'rayu account logout',['equivalent account logout','clears the account sign-in'],[1,1,1],C.vio));
      o.push(row(4,482,'/logout',['inside the TUI','same effect as the CLI logout'],[1,1,1],C.cyan));
      return {h:608,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,40,1008,84,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=T(58,72,'Sign-out scopes',19,C.ink,700)+T(58,96,'Pick what to clear — each command clears a different slice.',13.5,C.sub);
    const cols=[[680,'OAuth session'],[820,'API key'],[960,'cached catalogs']];
    for(let k=0;k<cols.length;k++)p0+=Ci(cols[k][0],64,14,'#222127','stroke="#5a75aa" stroke-width="1.6"')+T(cols[k][0],102,cols[k][1],12,C.mut,600,'middle');
    o.push(Part(0,p0,AC(36,40,1008,84,14,'#92b1db')));
    const row=(i,y,cmd,desc,flags,col)=>{
      let p=R(36,y,1008,74,'#1e1d22',12,'stroke="#312f38" stroke-width="1.4"');
      p+=T(58,y+32,cmd,15.5,C.ice,700,'start',true)+T(58,y+55,desc,12.5,C.sub);
      for(let k=0;k<3;k++){
        const cx=cols[k][0];
        if(flags[k])p+=Ci(cx,y+37,15,'#301e24','stroke="#7a4351" stroke-width="1.8"')+Xx(cx,y+37,11,C.red)+T(cx+24,y+42,'cleared',12,C.red,600);
        else p+=Ci(cx,y+37,15,'#16241e','stroke="#3d634f" stroke-width="1.8"')+Ck(cx-7,y+34,12,C.grn)+T(cx+24,y+42,'kept',12,'#91d6aa',600);
      }
      return Part(i,p,AC(36,y,1008,74,12,col));
    };
    o.push(row(1,136,'rayu logout','clears the CLI OAuth session, the saved RAYU_API_KEY and cached catalogs',[1,1,1],C.red));
    o.push(row(2,220,'rayu logout rayu-api','clears only the saved RAYU_API_KEY while keeping your OAuth sign-in',[0,1,0],C.amb));
    o.push(row(3,304,'rayu account logout','equivalent account logout — same account-wide cleanup',[1,1,1],C.vio));
    o.push(row(4,388,'/logout','inside the TUI — same effect as the CLI logout',[1,1,1],C.cyan));
    return {h:478,svg:o.join('')};
  };

  /* ================= CHAPTER 11 — SSH, ACP & bridges ================= */
  S['remote-bridges']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,102,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+A('globe',24,34,44);
      p0+=T(82,58,'Remote & bridges',17,C.ink,700)+T(82,82,'one binary, four ways in',13,C.sub,600)+T(28,102,'SSH · editors · Claude · ambient',12.5,C.mut);
      o.push(Part(0,p0,AC(12,18,336,102,12,C.ice)));
      const c=(i,y,fill,st,col,icon,title,l1,l2,cmd)=>Part(i,R(12,y,336,122,fill,12,'stroke="'+st+'" stroke-width="1.6"')+Ci(42,y+34,18,'#1b191e','stroke="'+col+'" stroke-width="1.6"')+A(icon,28,y+20,28)+T(72,y+32,title,16.5,C.ink,700)+T(28,y+66,cmd,13,col,600,'start',true)+T(28,y+90,l1,12.5,C.sub)+T(28,y+110,l2,12.5,C.sub),AC(12,y,336,122,12,col));
      o.push(c(1,134,'#18272f','#3f656f',C.cyan,'terminal','SSH sessions','remote host keeps files, tools,','credentials and execution','$ rayu --ssh dev'));
      o.push(c(2,264,'#212026','#7862bd',C.vio,'code','ACP editors','JSON-RPC over stdio','Zed · JetBrains · Neovim','rayu acp --profile extended'));
      o.push(c(3,394,'#222026','#6c5aa5','#a18ce6','plug','Claude Code','loopback Anthropic-compatible bridge','your Rayu account + catalog','rayu --claude-code'));
      o.push(c(4,524,'#201d15','#695a35',C.amb,'clock','Ambient mode','opt-in background loop','pauses while you are active','rayu ambient status'));
      return {h:662,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,150,260,180,'#1f1d23',16,'stroke="#36333d" stroke-width="1.6"');
    p0+=Ci(84,196,28,'#222127','stroke="#5a75aa" stroke-width="1.6"')+A('globe',60,172,48);
    p0+=T(126,194,'Remote &',18,C.ink,700)+T(126,216,'bridges',18,C.ink,700);
    p0+=T(56,258,'one binary, four ways in',13.5,C.sub,600)+T(56,282,'SSH · editors · Claude · ambient',12.5,C.sub);
    p0+=P('M296 240 L334 240','#b4afa6',2.5)+L(334,135,334,322,'#b4afa6',2.5);
    o.push(Part(0,p0,AC(36,150,260,180,16,C.ice)));
    let p1=Ar(334,135,368,135,C.cyan,2.5)+R(372,50,318,170,'#18272f',14,'stroke="#3f656f" stroke-width="1.6"');
    p1+=Ci(402,84,19,'#233e48','stroke="#3f656f" stroke-width="1.6"')+A('terminal',388,70,28)+T(434,90,'SSH sessions',17,C.ink,700);
    p1+=T(392,126,'$ rayu --ssh dev',14.5,'#f1eee9',600,'start',true);
    p1+=T(392,152,'files, tools, credentials and',12.5,C.sub)+T(392,172,'execution stay on the remote host',12.5,C.sub);
    p1+=pl(392,184,'OpenSSH config','#1b191e',C.cyan,12,true,'#3f656f');
    o.push(Part(1,p1,AC(372,50,318,170,14,C.cyan)));
    let p2=Ar(334,322,368,322,C.vio,2.5)+R(372,234,318,176,'#212026',10,'stroke="#7862bd" stroke-width="1.6"');
    p2+=Ci(402,268,19,'#302e37','stroke="#7862bd" stroke-width="1.6"')+A('code',388,254,28)+T(434,274,'ACP editors',17,C.ink,700);
    p2+=T(392,310,'rayu acp --profile extended',13.5,'#f1eee9',600,'start',true);
    p2+=T(392,336,'JSON-RPC over stdio — your daemon,',12.5,C.sub)+T(392,356,'account, skills and MCP servers',12.5,C.sub);
    p2+=pl(392,368,'Zed','#1b191e',C.vio,12,true,'#6c5aa5')+pl(444,368,'JetBrains','#1b191e',C.vio,12,true,'#6c5aa5')+pl(526,368,'Neovim','#1b191e',C.vio,12,true,'#6c5aa5');
    o.push(Part(2,p2,AC(372,234,318,176,10,C.vio)));
    let p3=R(706,50,318,170,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"');
    p3+=Ci(736,84,19,'#302e37','stroke="#6c5aa5" stroke-width="1.6"')+A('plug',722,70,28)+T(768,90,'Claude Code',17,C.ink,700);
    p3+=T(724,126,'rayu --claude-code',14,C.ink,700,'start',true);
    p3+=T(724,152,'loopback Anthropic-compatible bridge',12.5,C.sub);
    p3+=T(724,174,'uses your Rayu account + model catalog',12.5,C.sub);
    p3+=pl(724,186,'tokens never touch disk','#1b191e','#baaaee',11.5,true,'#6c5aa5');
    o.push(Part(3,p3,AC(706,50,318,170,12,'#a18ce6')));
    let p4=R(706,234,318,176,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
    p4+='<circle cx="738" cy="270" r="22" fill="none" stroke="#cea948" stroke-width="2" stroke-dasharray="5 5"/>'+A('clock',720,252,36);
    p4+=T(772,276,'Ambient mode',17,C.ink,700);
    p4+=T(724,310,'rayu ambient status',14,'#d7bc67',700,'start',true);
    p4+=T(724,336,'opt-in background agent loop',13,C.sub);
    p4+=T(724,358,'tends memory, checks sessions, safe fixes',12.5,C.sub);
    p4+=T(724,382,'on ambient/ branches · pauses when you are active',11.5,C.mut);
    o.push(Part(4,p4,AC(706,234,318,176,12,C.amb)));
    return {h:444,svg:o.join('')};
  };

  S['remote-ssh']=()=>{
    const OR='#d3905a',ORD='#2f241a',ORL='#82532f';
    if(m){
      const o=[];
      let p0=R(12,18,336,136,'#2f241a',12,'stroke="#82532f" stroke-width="1.6"');
      p0+=R(24,34,88,48,'#1f1d23',8,'stroke="#3f656f"')+T(36,54,'local',11.5,C.cyan,700)+T(36,72,'TUI',12.5,C.ink,700);
      p0+=R(248,34,88,48,'#231b13',8,'stroke="#d3905a"')+T(260,54,'remote',11.5,OR,700)+T(260,72,'host',12.5,C.ink,700);
      p0+=L(112,58,246,58,OR,4)+P('M140 58 L160 40 L180 58','#d3905a',2.5)+P('M180 58 L200 40 L220 58','#d3905a',2.5);
      p0+=pl(90,92,'rayu --ssh dev',ORD,'#dfb385',13,true,ORL);
      p0+=T(24,128,'files · tools · credentials · execution stay remote',12,C.sub);
      o.push(Part(0,p0,AC(12,18,336,136,12,OR)));
      let p1=Ar(180,154,180,170,'#a18ce6',2.5)+R(12,172,336,96,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"');
      p1+=T(28,200,'Authenticate remotely',16,C.ink,700)+pl(28,210,'/login','#1b191e','#baaaee',12.5,true,'#6c5aa5')+T(96,228,'tokens stay 0600 on the remote host',12.5,C.sub);
      o.push(Part(1,p1,AC(12,172,336,96,12,'#a18ce6')));
      let p2=Ar(180,268,180,284,C.cyan,2.5)+R(12,286,336,100,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
      p2+=T(28,314,'Remote commands → remote daemon',14.5,C.ink,700);
      p2+=pl(28,326,'/model','#1b191e',C.cyan,12,true,'#3f656f')+pl(96,326,'/plan','#1b191e',C.cyan,12,true,'#3f656f')+pl(162,326,'/git','#1b191e',C.cyan,12,true,'#3f656f');
      p2+=T(28,374,'workspace, model and session state live host-side',12,C.sub);
      o.push(Part(2,p2,AC(12,286,336,100,12,C.cyan)));
      let p3=Ar(180,386,180,402,C.amb,2.5)+R(12,404,336,100,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p3+=T(28,432,'Survive disconnects',16,C.ink,700)+T(28,456,'laptop sleeps → active turns keep running',12.5,C.sub)+T(28,480,'continue_on_disconnect · reattach refreshes history',12,C.amb,600);
      o.push(Part(3,p3,AC(12,404,336,100,12,C.amb)));
      return {h:520,svg:o.join('')};
    }
    const o=[];
    let p0='';
    // laptop
    p0+=R(70,150,220,140,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"')+R(84,162,192,92,'#1b191e',6);
    p0+=T(98,190,'local TUI',13,C.cyan,700)+T(98,214,'fast interface on your laptop',12.5,C.sub);
    p0+=T(98,238,'/model  /plan  /git',12.5,'#f1eee9',600,'start',true);
    p0+=R(60,290,240,12,'#222127',6);
    // bridge
    p0+=L(310,300,700,300,'#d3905a',6);
    p0+=P('M356 300 L410 204 L464 300','#d3905a',3)+P('M540 300 L594 204 L648 300','#d3905a',3)+L(410,204,594,204,'#d3905a',2.5);
    p0+=L(410,204,410,300,'#82532f',1.5)+L(594,204,594,300,'#82532f',1.5);
    p0+=pl(437,310,'rayu --ssh dev',ORD,'#dfb385',14,true,ORL);
    p0+=T(505,180,'files · tools · credentials · execution stay remote',12.5,C.sub,600,'middle');
    // remote host
    let r=Ar(702,220,752,220,OR,2.5);
    r+=R(756,150,288,164,'#231b13',14,'stroke="#82532f" stroke-width="1.6"');
    r+=R(774,168,92,128,'#19130e',10,'stroke="#745538"')+Ci(790,188,4,C.grn)+Ci(790,212,4,C.grn)+Ci(790,236,4,C.amb)+L(802,188,852,188,'#745538',4)+L(802,212,842,212,'#745538',4)+L(802,236,852,236,'#745538',4)+R(780,262,80,22,'#1b191e',5);
    r+=T(874,184,'Remote host',16,C.ink,700)+T(874,208,'dev via ~/.ssh/config',12.5,C.sub)+T(874,232,'files · credentials · execution',12,C.sub)+T(874,256,'continue_on_disconnect',12,C.amb,600,'start',true);
    p0+=r;
    o.push(Part(0,p0,AC(58,148,940,196,16,OR)));
    // auth card
    let p1=R(720,32,324,84,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"');
    p1+=L(880,116,880,148,'#967fe0',2.5)+Ci(880,134,4,'#967fe0');
    p1+=pl(738,46,'/login','#1b191e','#baaaee',13,true,'#6c5aa5')+T(810,66,'Authenticate remotely',15.5,C.ink,700)+T(738,96,'tokens stored 0600 on the remote host',12.5,C.sub);
    o.push(Part(1,p1,AC(720,32,324,84,12,'#a18ce6')));
    // commands strip
    let p2=R(720,336,324,86,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
    p2+=T(738,362,'Remote commands → remote daemon',13.5,C.ink,700);
    p2+=pl(738,372,'/model','#1b191e',C.cyan,12,true,'#3f656f')+pl(806,372,'/plan','#1b191e',C.cyan,12,true,'#3f656f')+pl(870,372,'/git','#1b191e',C.cyan,12,true,'#3f656f');
    p2+=Ar(900,334,900,320,C.cyan,2.5);
    o.push(Part(2,p2,AC(720,336,324,86,12,C.cyan)));
    // disconnect
    let p3=R(60,376,356,92,'#1f1d23',12,'stroke="#695a35" stroke-width="1.6"');
    p3+=P('M238 374 C250 352 262 330 270 304','#cea948',2,'none','stroke-dasharray="5 5"');
    p3+=A('clock',78,392,36)+T(128,412,'Laptop sleeps or disconnects',14.5,C.ink,700)+T(128,436,'active turns keep running on the remote host',12.5,C.amb,600);
    o.push(Part(3,p3,AC(60,376,356,92,12,C.amb)));
    return {h:480,svg:o.join('')};
  };

  S['operations-ssh-launch-flags']=()=>{
    const tags=[
      ['0',C.blue,'#232128','#5a75aa','#87a7d7','Attach remote TUI','--ssh dev','TUI runs locally;','work stays remote'],
      ['1',C.amb,'#201d15','#695a35','#cea948','Remote workdir','--remote-working-dir','opens a remote folder'],
      ['2',C.pink,'#251828','#7c4d66','#d782af','Resume remote session','--resume session_id','reattach by session id'],
      ['3',C.cyan,'#18272f','#3f656f','#72cbbd','Custom remote binary','--ssh-binary path','when rayu is not on PATH'],
      ['4',C.vio,'#222026','#6c5aa5','#ac99ed','Isolated remote socket','--ssh-server-socket','separate remote daemon socket']
    ];
    if(m){
      const o=[];
      let p0=R(12,18,336,96,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83']);
      p0+=T(28,66,'$ rayu --ssh dev',13,C.blue,700,'start',true);
      p0+=T(28,86,'  --remote-working-dir /srv/my-app',12,C.amb,600,'start',true);
      p0+=T(28,104,'  --resume session_remote_id',12,C.pink,600,'start',true);
      o.push(Part(0,p0,AC(12,18,336,96,12,C.blue)));
      o.push(Part(1,R(12,124,336,82,'#201d15',12,'stroke="#695a35" stroke-width="1.6"')+T(28,150,'Remote workdir',15.5,C.ink,700)+T(28,172,'--remote-working-dir',12.5,C.amb,700,'start',true)+T(28,194,'opens a folder path on the remote host',12.5,C.sub),AC(12,124,336,82,12,C.amb)));
      o.push(Part(2,R(12,214,336,82,'#251828',12,'stroke="#7c4d66" stroke-width="1.6"')+T(28,240,'Resume remote session',15.5,C.ink,700)+T(28,262,'--resume session_id',12.5,C.pink,700,'start',true)+T(28,284,'reattach to a remote session id',12.5,C.sub),AC(12,214,336,82,12,C.pink)));
      o.push(Part(3,R(12,304,336,82,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"')+T(28,330,'Custom remote binary',15.5,C.ink,700)+T(28,352,'--ssh-binary path',12.5,C.cyan,700,'start',true)+T(28,374,'when rayu is not on the remote PATH',12.5,C.sub),AC(12,304,336,82,12,C.cyan)));
      o.push(Part(4,R(12,394,336,82,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"')+T(28,420,'Isolated remote socket',15.5,C.ink,700)+T(28,442,'--ssh-server-socket',12.5,C.vio,700,'start',true)+T(28,464,'separate remote daemon socket',12.5,C.sub),AC(12,394,336,82,12,C.vio)));
      let p5=R(12,484,336,128,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p5+=T(28,512,'OpenSSH config alias',15.5,C.ink,700)+T(28,538,'dev  or  user@hostname',13.5,C.ice,700,'start',true)+T(28,560,'from your existing ~/.ssh/config',12.5,C.sub)+T(28,584,'verified host keys · no interactive SSH prompts',12,C.mut);
      o.push(Part(5,p5,AC(12,484,336,128,12,C.ice)));
      return {h:628,svg:o.join('')};
    }
    const o=[];
    // command bar scenery + tokens
    o.push(R(36,32,1008,100,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(56,54,['#dd828f','#cea948','#61be83'])+T(98,58,'zsh',12,C.sub,500));
    o.push(T(56,82,'$',14.5,C.mut,600,'start',true)+T(72,82,'rayu',14.5,C.ink,700,'start',true)+T(120,82,'--ssh dev',14.5,C.blue,700,'start',true));
    o.push(T(216,82,'--remote-working-dir',14.5,C.amb,700,'start',true)+T(390,82,'/srv/my-app',14.5,C.sub,500,'start',true));
    o.push(T(56,106,'      --resume',14.5,C.pink,700,'start',true)+T(160,106,'session_remote_id',14.5,C.sub,500,'start',true)+T(352,106,'--ssh-binary',14.5,C.cyan,700,'start',true)+T(474,106,'/path/to/rayu',14.5,C.sub,500,'start',true));
    o.push(T(56,128,'      --ssh-server-socket',14.5,C.vio,700,'start',true)+T(252,128,'<path>',14.5,C.sub,500,'start',true));
    // tag cards
    for(let i=0;i<tags.length;i++){
      const t=tags[i],x=36+i*202,y=178,w=190,h=130;
      let p=L(x+95,134,x+95,y,'#948d81',1.6,'stroke-dasharray="4 5"')+Ci(x+95,y,5,t[4]);
      p+=R(x,y+6,w,h,t[2],12,'stroke="'+t[3]+'" stroke-width="1.6"');
      p+=T(x+16,y+34,t[5],13.5,C.ink,700)+T(x+16,y+58,t[6],12.5,t[4],700,'start',true)+T(x+16,y+82,t[7],12,C.sub)+(t[8]?T(x+16,y+100,t[8],12,C.sub):'');
      o.push(Part(Number(t[0]),p,AC(x,y+6,w,h,12,t[4])));
    }
    let p5=R(36,330,1008,120,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p5+=R(58,348,250,84,'#1b191e',10,'stroke="#36333d"')+T(74,374,'Host dev',13.5,C.ice,600,'start',true)+T(74,396,'  HostName <server>',12.5,C.sub,500,'start',true)+T(74,416,'  User <you>',12.5,C.sub,500,'start',true);
    p5+=T(336,370,'Use your existing OpenSSH config',16.5,C.ink,700)+T(336,396,'Pass an alias like dev, or user@hostname directly.',13.5,C.sub);
    p5+=T(336,422,'Uses verified host keys and never prompts interactively at the SSH layer.',13,C.mut);
    o.push(Part(5,p5,AC(36,330,1008,120,14,C.ice)));
    return {h:472,svg:o.join('')};
  };

  S['operations-ssh-sign-in']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,92,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'Inside the SSH-attached TUI',15.5,C.ink,700)+pl(28,56,'/login','#1b191e','#baaaee',13,true,'#6c5aa5')+T(96,74,'checks if the remote host needs auth',12,C.sub)+T(28,98,'then offers two ways to sign in',12.5,C.mut);
      o.push(Part(0,p0,AC(12,18,336,92,12,'#92b1db')));
      let p1=Ar(180,110,180,126,C.cyan,2.5)+R(12,128,336,86,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p1+=T(28,156,'Remote OAuth',16,C.ink,700)+T(28,180,'browser or QR sign-in via /login',13,C.sub)+T(28,200,'no local token files needed',12,C.mut);
      o.push(Part(1,p1,AC(12,128,336,86,12,C.blue)));
      let p2=Ar(180,214,180,230,C.vio,2.5)+R(12,232,336,86,'#212026',12,'stroke="#7862bd" stroke-width="1.6"');
      p2+=T(28,260,'QR sign-in',16,C.ink,700)+T(28,284,'rayu login --no-browser',13,'#f1eee9',600,'start',true)+T(28,306,'prints a QR code and URL',12.5,C.sub);
      o.push(Part(2,p2,AC(12,232,336,86,12,C.vio)));
      let p3=Ar(180,318,180,334,C.grn,2.5)+R(12,336,336,120,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p3+=R(28,352,48,58,'#22412e',8,'stroke="#61be83"')+P('M40 362 v-8 a12 12 0 0 1 24 0 v8','#61be83',3)+Ci(52,380,5,'#91d6aa');
      p3+=T(94,374,'Tokens stay remote',16,C.ink,700)+T(94,398,'stored 0600 on the host',13,C.grn,700)+T(28,436,'never written to your laptop',12.5,C.sub);
      o.push(Part(3,p3,AC(12,336,336,120,12,C.grn)));
      let p4=Ar(180,456,180,472,C.amb,2.5)+R(12,474,336,120,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p4+=T(28,502,'One-time credential import',15.5,C.ink,700)+T(28,524,'confirm Yes · No is selected by default',12.5,C.sub);
      p4+=R(28,536,72,28,'#1b191e',7,'stroke="#695a35"')+T(64,555,'No',12.5,C.ink,700,'middle',true)+R(108,536,72,28,'#22412e',7,'stroke="#3d634f"')+T(144,555,'Yes',12.5,'#91d6aa',700,'middle',true)+T(196,555,'explicit confirmation',12.5,C.mut);
      o.push(Part(4,p4,AC(12,474,336,120,12,C.amb)));
      let p5=Ar(180,594,180,610,C.cyan,2.5)+R(12,612,336,76,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
      p5+=T(28,640,'Copied over SSH stdin',15.5,C.ink,700)+T(28,664,'no shell history · no chat leak',13,C.cyan,700);
      o.push(Part(5,p5,AC(12,612,336,76,12,C.cyan)));
      return {h:706,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,168,236,146,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=T(56,198,'Inside the SSH TUI',16,C.ink,700)+pl(56,210,'/login','#1b191e','#baaaee',13,true,'#6c5aa5');
    p0+=T(56,266,'detects whether the remote host',12.5,C.sub)+T(56,286,'needs authentication',12.5,C.sub)+P('M272 240 L302 240','#b4afa6',2.5);
    o.push(Part(0,p0,AC(36,168,236,146,14,'#92b1db')));
    let p1=Cu(302,222,318,222,318,128,336,122,C.blue,2.5)+R(340,64,340,112,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
    p1+=T(360,96,'Remote OAuth',16.5,C.ink,700)+T(360,122,'browser or QR sign-in via /login',13.5,C.sub)+T(360,148,'sign in directly on the remote host',12.5,C.mut);
    o.push(Part(1,p1,AC(340,64,340,112,12,C.blue)));
    let p2=Ar(680,120,708,120,C.vio,2.5)+R(712,64,308,112,'#212026',12,'stroke="#7862bd" stroke-width="1.6"');
    p2+=T(732,96,'QR sign-in',16.5,C.ink,700)+T(732,122,'rayu login --no-browser',13.5,'#f1eee9',600,'start',true)+T(732,148,'prints a QR/URL for headless boxes',12.5,C.sub)+L(870,170,870,228,C.vio,2.5);
    o.push(Part(2,p2,AC(712,64,308,112,12,C.vio)));
    let p3=R(872,232,172,206,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p3+=R(916,254,84,66,'#22412e',10,'stroke="#61be83" stroke-width="2"')+P('M934 266 v-12 a24 24 0 0 1 48 0 v12','#61be83',4)+Ci(958,288,6,'#91d6aa');
    p3+=T(958,352,'Tokens stay remote',15,C.ink,700,'middle')+T(958,378,'stored 0600 on the host',12.5,C.grn,600,'middle')+T(958,402,'not on your laptop',12.5,C.sub,500,'middle')+T(958,422,'no token in logs',12,C.mut,500,'middle');
    o.push(Part(3,p3,AC(872,232,172,206,14,C.grn)));
    let p4=Cu(302,262,318,262,318,306,336,312,C.amb,2.5)+R(340,258,420,112,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
    p4+=T(360,290,'One-time credential import',16.5,C.ink,700)+T(360,314,'explicit confirmation · No is the default',13,C.sub);
    p4+=R(360,326,196,30,'#1b191e',8,'stroke="#695a35"')+R(438,330,52,22,'#1b191e',6,'stroke="#695a35"')+T(464,346,'No',12,C.ink,700,'middle',true)+R(498,330,50,22,'#22412e',6,'stroke="#3d634f"')+T(523,346,'Yes',12,'#91d6aa',700,'middle',true)+T(572,346,'copy local login',12,C.mut);
    o.push(Part(4,p4,AC(340,258,420,112,12,C.amb)));
    let p5=Ar(550,372,550,392,C.cyan,2.5)+R(340,394,420,64,'#1f1d23',12,'stroke="#3f656f" stroke-width="1.6"');
    p5+=T(360,422,'Copied over SSH stdin',15,C.ink,700)+T(360,444,'no shell history · no chat leak',13,C.cyan,600);
    o.push(Part(5,p5,AC(340,394,420,64,12,C.cyan)));
    let p6=Ar(760,300,868,300,C.grn,2.5);
    o.push(p6);
    return {h:480,svg:o.join('')};
  };

  S['operations-ssh-command-scope']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,124,'#1f1d23',12,'stroke="#5a75aa" stroke-width="1.6"');
      p0+=T(28,46,'SSH command routing',16,C.ink,700)+T(28,68,'slash commands sort by where they land',12,C.sub);
      p0+=pl(28,80,'/git','#2f241a','#dfb385',12,true,'#745538')+pl(88,80,'/theme','#18272f',C.cyan,12,true,'#3f656f')+pl(162,80,'/telegram-bot','#24181f',C.red,12,true,'#7a4351');
      p0+=T(28,128,'remote daemon · local display · blocked',12,C.mut);
      o.push(Part(0,p0,AC(12,18,336,124,12,'#92b1db')));
      const c=(i,y,fill,st,col,title,chips,desc)=>Part(i,R(12,y,336,90,fill,12,'stroke="'+st+'" stroke-width="1.6"')+T(28,y+28,title,15.5,C.ink,700)+chips.map((t,k)=>pl(28+k*66,y+36,t,'#1b191e',col,12,true,st)).join('')+T(28,y+78,desc,12.5,C.sub),AC(12,y,336,90,12,col));
      o.push(c(1,150,'#2f241a','#745538','#dfb385','Remote workspace',['/git','/plan','/todos'],'run on the remote daemon + workspace'));
      o.push(c(2,248,'#2a2017','#745538','#dfb385','Remote session state',['/compact','/rewind'],'session, history and context change host-side'));
      o.push(c(3,346,'#18272f','#3f656f',C.cyan,'Local display only',['/theme','/keys'],'stay local to your own terminal'));
      let p4=R(12,444,336,100,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p4+=T(28,472,'Blocked · fails closed',15.5,C.red,700)+pl(28,480,'/telegram-bot','#1b191e',C.red,12,true,'#7a4351')+pl(150,480,'/ssh','#1b191e',C.red,12,true,'#7a4351')+Xx(236,493,10,C.red);
      p4+=T(28,528,'never silently acts on your laptop',12.5,C.sub);
      o.push(Part(4,p4,AC(12,444,336,100,12,C.red)));
      return {h:560,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,130,320,170,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
    p0+=T(54,156,'COMMANDS YOU TYPE',11.5,C.mut,700,'start',true);
    p0+=pl(54,166,'/model','#2f241a','#dfb385',12.5,true,'#745538')+pl(123,166,'/plan','#2f241a','#dfb385',12.5,true,'#745538')+pl(189,166,'/git','#2f241a','#dfb385',12.5,true,'#745538')+pl(249,166,'/todos','#2f241a','#dfb385',12.5,true,'#745538');
    p0+=pl(54,200,'/compact','#2f241a','#dfb385',12.5,true,'#745538')+pl(146,200,'/rewind','#2f241a','#dfb385',12.5,true,'#745538')+pl(233,200,'/theme','#18272f',C.cyan,12.5,true,'#3f656f');
    p0+=pl(54,234,'/telegram-bot','#24181f',C.red,12.5,true,'#7a4351')+pl(176,234,'/ssh','#24181f',C.red,12.5,true,'#7a4351')+pl(230,234,'/keys','#18272f',C.cyan,12.5,true,'#3f656f');
    p0+=L(356,216,378,216,'#b4afa6',2.5);
    p0+=R(380,130,250,170,'#1f1d23',14,'stroke="#5a75aa" stroke-width="1.6"');
    p0+=Ci(412,164,20,'#222127','stroke="#5a75aa" stroke-width="1.6"')+A('branch',398,150,28);
    p0+=T(442,162,'SSH command',15.5,C.ink,700)+T(442,182,'routing',15.5,C.ink,700);
    p0+=T(398,228,'Slash commands sort by',12.5,C.sub)+T(398,248,'where they take effect',12.5,C.sub);
    p0+=T(398,274,'remote daemon · local · blocked',12,C.mut);
    p0+=P('M630 216 L656 216','#b4afa6',2.5)+L(656,86,656,384,'#b4afa6',2.5);
    o.push(Part(0,p0,AC(36,130,594,170,14,'#92b1db')));
    let p1=Ar(656,86,676,86,'#d3905a',2.5)+R(680,44,364,86,'#2f241a',12,'stroke="#745538" stroke-width="1.6"');
    p1+=T(700,72,'Remote workspace',16,C.ink,700);
    p1+=pl(700,80,'/git','#19130e','#dfb385',12,true,'#745538')+pl(752,80,'/plan','#19130e','#dfb385',12,true,'#745538')+pl(812,80,'/todos','#19130e','#dfb385',12,true,'#745538');
    p1+=T(700,120,'targets the remote daemon and workspace',12.5,C.sub);
    o.push(Part(1,p1,AC(680,44,364,86,12,'#d3905a')));
    let p2b=Ar(656,182,676,182,'#dfb385',2.5)+R(680,140,364,86,'#2a2017',12,'stroke="#745538" stroke-width="1.6"');
    p2b+=T(700,168,'Remote session state',16,C.ink,700);
    p2b+=pl(700,176,'/compact','#19130e','#dfb385',12,true,'#745538')+pl(796,176,'/rewind','#19130e','#dfb385',12,true,'#745538')+pl(878,176,'/clear','#19130e','#dfb385',12,true,'#745538');
    p2b+=T(700,216,'model, context and history change on the host',12.5,C.sub);
    o.push(Part(2,p2b,AC(680,140,364,86,12,'#dfb385')));
    let p3=Ar(656,278,676,278,C.cyan,2.5)+R(680,236,364,86,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
    p3+=T(700,264,'Local display only',16,C.cyan,700);
    p3+=pl(700,272,'/theme','#1b191e',C.cyan,12,true,'#3f656f')+pl(768,272,'/keys','#1b191e',C.cyan,12,true,'#3f656f')+pl(828,272,'/version','#1b191e',C.cyan,12,true,'#3f656f');
    p3+=T(700,312,'stays local to your own terminal',12.5,C.sub);
    o.push(Part(3,p3,AC(680,236,364,86,12,C.cyan)));
    let p4=Ar(656,384,676,384,C.red,2.5)+R(680,332,364,104,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
    p4+=T(700,360,'Blocked · fails closed',16,C.red,700);
    p4+=pl(700,368,'/telegram-bot','#1b191e',C.red,12,true,'#7a4351')+pl(822,368,'/ssh','#1b191e',C.red,12,true,'#7a4351')+Xx(898,380,11,C.red);
    p4+=T(700,410,'Host-local-only commands fail closed over SSH —',12.5,C.sub)+T(700,426,'they never silently act on your laptop.',12.5,C.sub);
    o.push(Part(4,p4,AC(680,332,364,104,12,C.red)));
    return {h:456,svg:o.join('')};
  };

  S['operations-claude-bridge-flags']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,118,'#222026',12,'stroke="#6c5aa5" stroke-width="1.6"');
      p0+=T(28,46,'rayu --claude-code',15,'#baaaee',700,'start',true);
      p0+=T(28,70,'Claude Code → loopback bridge → Rayu',13,C.ink,600);
      p0+=T(28,92,'Anthropic-compatible · your account + catalog',12.5,C.sub);
      p0+=T(28,114,'bridge tokens never written to disk',12,C.mut);
      o.push(Part(0,p0,AC(12,18,336,118,12,'#a18ce6')));
      const c=(i,y,col,title,cmd,desc)=>Part(i,R(12,y,336,88,'#1f1d23',12,'stroke="'+col+'" stroke-width="1.6"')+T(28,y+28,title,15.5,C.ink,700)+T(28,y+50,cmd,13.5,col,700,'start',true)+T(28,y+72,desc,12.5,C.sub),AC(12,y,336,88,12,col));
      o.push(c(1,144,C.cyan,'Pick a model','-m deepseek-v4-pro','preselect a model from your Rayu catalog'));
      o.push(c(2,240,'#9ca6de','Forward flags','-- <extra args>','passed verbatim through to claude'));
      o.push(c(3,336,C.grn,'Skip confirmations','-y  ·  --yes','skip interactive launch confirmations'));
      o.push(c(4,432,C.amb,'Claude Desktop app','--claude-app','configure & launch Claude Desktop'));
      o.push(c(5,528,C.vio,'Restore Anthropic 1p','--claude-app-restore','put Claude Desktop back to first-party'));
      return {h:636,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,40,1008,150,'#222026',16,'stroke="#6c5aa5" stroke-width="1.6"');
    p0+=R(56,62,180,94,'#302e37',12,'stroke="#7862bd" stroke-width="1.6"')+A('code',68,72,34)+T(110,98,'Claude Code',15.5,C.ink,700)+T(110,120,'CLI',12.5,C.sub);
    p0+=L(236,108,272,108,'#7a9dd3',2.5);
    p0+=R(272,80,360,58,'#232128',29,'stroke="#7a9dd3" stroke-width="1.8"')+T(452,114,'loopback bridge · Anthropic-compatible',13.5,C.ice,700,'middle');
    p0+=L(632,108,672,108,'#7a9dd3',2.5);
    p0+=R(672,62,240,94,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"')+A('cloud',682,74,36)+T(726,98,'Rayu account',15.5,C.ink,700)+T(726,120,'+ full model catalog',12.5,C.sub);
    p0+=pl(336,142,'rayu --claude-code','#1b191e','#baaaee',13.5,true,'#6c5aa5')+T(508,160,'launches claude CLI against the local bridge',12.5,C.sub);
    o.push(Part(0,p0,AC(36,40,1008,150,16,'#a18ce6')));
    const P1=(i,x,col,title,cmd,draw,l1,l2)=>{
      let p=R(x,208,190,238,'#1f1d23',14,'stroke="'+col+'" stroke-width="1.6"');
      p+=T(x+18,240,title,15,C.ink,700)+T(x+18,268,cmd,12.5,col,700,'start',true)+draw+T(x+18,404,l1,12,C.sub)+T(x+18,424,l2,12,C.sub);
      return Part(i,p,AC(x,208,190,238,14,col));
    };
    o.push(P1(1,36,C.cyan,'Pick a model','-m deepseek-v4-pro',
      `<circle cx="131" cy="330" r="40" fill="none" stroke="#36333d" stroke-width="8"/>`+P('M131 290 A40 40 0 0 1 168 313',C.cyan,8)+L(131,330,157,304,C.cyan,3.5)+Ci(131,330,6,'#f7f6f3'),
      'preselect a model','from your Rayu catalog'));
    o.push(P1(2,238,'#9ca6de','Forward flags','-- <extra args>',
      R(256,304,154,42,'#1b191e',21,'stroke="#5a75aa" stroke-width="1.6"')+T(274,330,'-- <extra args>',12.5,'#f1eee9',600,'start',true)+T(256,370,'after --claude-code',12,C.mut,500,'start',true),
      'forwarded verbatim','to the claude CLI'));
    o.push(P1(3,440,C.grn,'Skip confirmations','-y  ·  --yes',
      R(458,310,104,42,'#16241e',21,'stroke="#3d634f" stroke-width="1.6"')+Ci(540,331,15,'#61be83')+Ck(533,331,11,'#16241e')+T(458,378,'toggle on',12,C.mut,500,'start',true),
      'skip interactive launch','confirmations'));
    o.push(P1(4,642,C.amb,'Claude Desktop','--claude-app',
      R(660,292,154,78,'#1b191e',9,'stroke="#36333d" stroke-width="1.5"')+dots(676,308,['#dd828f','#cea948','#61be83'])+A('laptop',711,306,52),
      'configure & launch','macOS / Windows'));
    o.push(P1(5,844,C.vio,'Restore Anthropic 1p','--claude-app-restore',
      P('M884 344 A34 34 0 1 1 932 314','#cea948',4)+Hd(920,306,940,302,'#cea948',11)+T(863,364,'undo',12,C.mut,600,'start',true),
      'restore Claude Desktop','back to first-party Anthropic'));
    return {h:466,svg:o.join('')};
  };

  S['operations-claude-desktop-routing']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,102,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+A('laptop',24,30,42);
      p0+=T(76,58,'Claude Desktop',16,C.ink,700)+T(76,80,'managed bridge profile',13,C.vio,700)+T(28,104,'routes via the Rayu-managed profile',12.5,C.sub);
      o.push(Part(0,p0,AC(12,18,336,102,12,C.vio)));
      let p1=Ar(180,120,180,126,'#a18ce6',2.5)+R(12,128,336,146,'#212026',12,'stroke="#7862bd" stroke-width="1.6"');
      p1+=T(28,156,'Five fixed non-Claude slots',15.5,C.ink,700);
      for(let i=0;i<5;i++){const cx=56+i*62;p1+=R(cx-24,168,48,52,'#302e37',9,'stroke="#7862bd" stroke-width="1.5"')+T(cx,188,'SLOT',9.5,C.vio,700,'middle')+T(cx,210,String(i+1),17,C.ink,700,'middle',true);}
      p1+=T(28,244,'each slot maps to a non-Claude model',12.5,C.sub)+T(28,264,'from your Rayu catalog',12.5,C.sub);
      o.push(Part(1,p1,AC(12,128,336,146,12,C.vio)));
      let p2=Ar(180,274,180,280,'#a18ce6',2.5)+R(12,282,336,120,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"');
      p2+=T(28,310,'[claude_bridge.desktop_routes]',12.5,C.ice,600,'start',true);
      p2+=T(28,334,'# in ~/.rayu/config.toml',12,C.mut,500,'start',true)+T(28,356,'# five fixed slots, one model each',12,C.mut,500,'start',true)+T(28,378,'# edit config to change a route',12,C.mut,500,'start',true);
      o.push(Part(2,p2,AC(12,282,336,120,12,C.ice)));
      let p3=Ar(180,402,180,408,'#92c1d8',2.5)+R(12,410,336,90,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
      p3+=T(28,438,'Claude-named passthrough',15.5,C.ink,700)+T(28,462,'gateway Claude models skip the five slots',12.5,C.sub)+T(28,484,'and pass straight to the gateway',12.5,C.mut);
      o.push(Part(3,p3,AC(12,410,336,90,12,C.sky)));
      o.push(Part(4,R(12,508,336,82,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+T(28,536,'Live catalog',15.5,C.ink,700)+T(28,560,'/model in Claude Code',13,C.cyan,600,'start',true)+T(204,560,'shows Rayu models',12.5,C.sub),AC(12,508,336,82,12,C.cyan)));
      o.push(Part(5,R(12,598,336,98,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"')+Ci(46,634,20,'#22412e','stroke="#3d634f" stroke-width="1.6"')+A('shield',30,618,32)+T(78,630,'Bridge tokens',15.5,C.ink,700)+T(78,652,'never written to disk',13,C.grn,700)+T(28,682,'held in memory by the loopback bridge',12.5,C.sub),AC(12,598,336,98,12,C.grn)));
      return {h:712,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,60,250,190,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=A('laptop',48,72,46)+T(104,98,'Claude Desktop',15.5,C.ink,700);
    p0+=T(54,146,'Managed bridge profile',15,C.vio,700)+T(54,172,'Rayu switches Desktop to a',12.5,C.sub)+T(54,192,'managed third-party profile',12.5,C.sub)+T(54,212,'that routes models via the bridge',12.5,C.sub);
    p0+=T(54,238,'launch via --claude-app',12,C.mut,500,'start',true);
    o.push(Part(0,p0,AC(36,60,250,190,14,C.vio)));
    let p1=Ar(290,150,336,150,C.vio,2.5)+R(340,48,380,206,'#212026',14,'stroke="#7862bd" stroke-width="1.6"');
    p1+=T(360,84,'Five fixed non-Claude slots',16.5,C.ink,700);
    for(let i=0;i<5;i++){const cx=390+i*68;p1+=R(cx-30,102,60,64,'#302e37',10,'stroke="#7862bd" stroke-width="1.6"')+T(cx,122,'SLOT',10.5,C.vio,700,'middle')+T(cx,150,String(i+1),19,C.ink,700,'middle',true);}
    p1+=T(360,192,'each slot maps to a non-Claude model',12.5,C.sub)+T(360,212,'from your Rayu catalog',12.5,C.sub)+T(360,236,'set in [claude_bridge.desktop_routes]',12,C.mut,500,'start',true);
    o.push(Part(1,p1,AC(340,48,380,206,14,C.vio)));
    let p2=Ar(724,150,756,150,'#9ca6de',2.5)+R(760,48,284,206,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"');
    p2+=T(778,82,'[claude_bridge.desktop_routes]',12,C.ice,600,'start',true);
    p2+=T(778,112,'# in ~/.rayu/config.toml',12,C.mut,500,'start',true)+T(778,140,'# five fixed slots',12,C.mut,500,'start',true)+T(778,164,'# one non-Claude model each',12,C.mut,500,'start',true)+T(778,188,'# edit to change a route',12,C.mut,500,'start',true);
    p2+=pl(778,206,'config.toml','#1f1d23',C.ice,12,true,'#36333d');
    o.push(Part(2,p2,AC(760,48,284,206,12,C.ice)));
    let p3=R(760,270,284,88,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
    p3+=T(778,298,'Claude-named passthrough',15,C.ink,700)+T(778,322,'gateway Claude models skip the five slots',12.5,C.sub)+T(778,344,'and go straight to the gateway',12.5,C.sub);
    o.push(Part(3,p3,AC(760,270,284,88,12,C.sky)));
    let p4=R(340,300,200,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.6"');
    p4+=T(358,330,'Live catalog',15.5,C.ink,700)+T(358,354,'/model in Claude Code',12.5,C.cyan,600,'start',true)+T(358,376,'shows your Rayu models',12,C.sub);
    o.push(Part(4,p4,AC(340,300,200,90,12,C.cyan)));
    let p5=R(36,304,272,112,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
    p5+=Ci(68,340,22,'#22412e','stroke="#3d634f" stroke-width="1.6"')+A('shield',50,322,36);
    p5+=T(100,336,'Bridge tokens',15.5,C.ink,700)+T(100,358,'never written to disk',13,C.grn,700)+T(54,398,'held in memory by the loopback bridge',11.5,C.sub);
    o.push(Part(5,p5,AC(36,304,272,112,12,C.grn)));
    return {h:440,svg:o.join('')};
  };

  S['operations-claude-guided-setup']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,96,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83']);
      p0+=T(68,42,'In-chat Claude setup',14,C.sub,700)+T(28,70,'Guided slash commands — no flags to remember.',12.5,C.sub)+R(28,78,304,26,'#1b191e',8,'stroke="#36333d"')+T(40,96,'/claude-…',12.5,C.mut,500,'start',true);
      o.push(Part(0,p0,AC(12,18,336,96,12,'#92b1db')));
      o.push(Part(1,R(12,124,336,74,'#222127',12,'stroke="#566590" stroke-width="1.6"')+T(28,152,'/claude-code <model>',14.5,C.ice,700,'start',true)+T(28,176,'guided Claude Code setup',12.5,C.sub),AC(12,124,336,74,12,C.blue)));
      o.push(Part(2,R(12,206,336,74,'#222127',12,'stroke="#566590" stroke-width="1.6"')+T(28,234,'/claude-desktop',14.5,C.ice,700,'start',true)+T(28,258,'guided Claude Desktop setup',12.5,C.sub),AC(12,206,336,74,12,'#9ca6de')));
      let p3=Ar(180,282,180,288,C.sky,2.5)+R(12,290,336,140,'#18272f',12,'stroke="#3f656f" stroke-width="1.6"');
      p3+=T(28,318,'Direct gateway route',16,C.ink,700)+R(28,328,304,40,'#233e48',10,'stroke="#3f656f"')+T(40,353,'gateway.rayucode.com/anthropic',13,C.ink,700,'start',true);
      p3+=T(28,392,'uses RAYU_API_KEY · or local bridge profiles',12.5,C.sub)+T(28,414,'works for Claude Code + Claude Desktop',12.5,C.sub);
      o.push(Part(3,p3,AC(12,290,336,140,12,C.sky)));
      o.push(Part(4,Ar(180,432,180,438,C.amb,2.5)+R(12,440,336,98,'#201d15',12,'stroke="#695a35" stroke-width="1.6"')+T(28,468,'Restore defaults',15.5,C.ink,700)+T(28,492,'/claude-code restore',13,C.ice,700,'start',true)+T(28,514,'put any surface back to defaults',12.5,C.sub),AC(12,440,336,98,12,C.amb)));
      let p5=Ar(180,540,180,546,'#7a9dd3',2.5)+R(12,548,336,104,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p5+=T(28,576,'Every surface',16,C.ink,700)+pl(28,586,'CLI / TUI','#1b191e',C.ice,12,true,'#5a75aa')+pl(126,586,'RayuCode Desktop','#1b191e',C.ice,12,true,'#5a75aa');
      p5+=T(28,632,'VS Code works the same way',12.5,C.sub);
      o.push(Part(5,p5,AC(12,548,336,104,12,C.ice)));
      return {h:668,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,400,200,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"')+dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'In-chat Claude setup',14,C.sub,700);
    p0+=R(54,174,360,40,'#1b191e',12,'stroke="#36333d"')+T(72,199,'type /claude-…',13,C.mut,500,'start',true)+T(58,238,'guided slash commands — no terminal flags needed',12.5,C.mut);
    o.push(Part(0,p0,AC(36,54,400,200,14,'#92b1db')));
    let p1=R(54,92,360,32,'#222127',8,'stroke="#566590" stroke-width="1.6"')+T(70,114,'/claude-code <model>',14,C.ice,700,'start',true)+T(286,114,'guided Claude Code',12,C.sub);
    o.push(Part(1,p1,AC(54,92,360,32,8,C.blue)));
    let p2=R(54,132,360,32,'#222127',8,'stroke="#566590" stroke-width="1.6"')+T(70,154,'/claude-desktop',14,C.ice,700,'start',true)+T(286,154,'guided Claude Desktop',12,C.sub);
    o.push(Part(2,p2,AC(54,132,360,32,8,'#9ca6de')));
    let p3=Cu(436,178,452,178,452,140,470,136,C.sky,2.5)+R(470,66,330,200,'#18272f',14,'stroke="#3f656f" stroke-width="1.6"');
    p3+=T(492,98,'Direct gateway route',16.5,C.ink,700);
    p3+=R(492,112,286,54,'#233e48',10,'stroke="#3f656f" stroke-width="1.6"')+T(506,134,'gateway.rayucode.com',14.5,C.ink,700,'start',true)+T(506,154,'/anthropic',13,C.cyan,600,'start',true);
    p3+=T(492,194,'uses RAYU_API_KEY',13,C.amb,700,'start',true)+T(492,218,'or configures local bridge profiles',12.5,C.sub)+T(492,240,'for Claude Code and Claude Desktop',12.5,C.sub);
    o.push(Part(3,p3,AC(470,66,330,200,14,C.sky)));
    let p4=R(830,66,214,200,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p4+=T(850,98,'Restore defaults',16,C.ink,700);
    p4+=P('M880 156 A36 36 0 1 1 932 128','#cea948',4.5)+Hd(920,122,940,116,'#cea948',11);
    p4+=T(850,214,'/claude-code restore',12.5,C.ice,700,'start',true)+T(850,238,'/claude-desktop restore',12,C.sub,500,'start',true)+T(850,256,'back to defaults anytime',11.5,C.mut,500);
    o.push(Part(4,p4,AC(830,66,214,200,14,C.amb)));
    let p5=R(36,300,1008,130,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"');
    p5+=T(58,336,'Guided commands work on every surface',16.5,C.ink,700);
    p5+=pl(58,350,'CLI / TUI','#1b191e',C.ice,13,true,'#5a75aa')+pl(176,350,'RayuCode Desktop','#1b191e',C.ice,13,true,'#5a75aa')+pl(354,350,'VS Code','#1b191e',C.ice,13,true,'#5a75aa');
    p5+=T(58,404,'Configure routing or restore defaults from CLI, RayuCode Desktop, or VS Code.',13,C.sub);
    p5+=A('terminal',852,338,42)+A('laptop',904,338,42)+A('code',956,338,42)+R(976,382,20,8,'#7192d0',2);
    o.push(Part(5,p5,AC(36,300,1008,130,14,C.ice)));
    return {h:458,svg:o.join('')};
  };

  /* ================= CHAPTER 16 — Telegram ================= */
  S['telegram-pairing']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,92,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83'])+T(68,42,'rayu',12,C.sub,500);
      p0+=T(28,72,'$ rayu',14.5,'#f1eee9',700,'start',true)+T(120,72,'daemon polling Telegram',13,C.grn,600)+T(28,96,'no port to open · no extra bridge process',12,C.sub);
      o.push(Part(0,p0,AC(12,18,336,92,12,C.blue)));
      let p1=Ar(180,110,180,122,C.blue,2.5)+R(12,124,336,136,'#1f1d23',12,'stroke="#5a75aa" stroke-width="1.6"');
      p1+=T(28,152,'$ rayu telegram link',14,'#f1eee9',700,'start',true);
      p1+=R(28,162,70,70,'#f5f3ef',6)+R(34,168,18,18,'#1b191e',3)+R(36,170,12,12,'#f5f3ef',1)+R(74,168,18,18,'#1b191e',3)+R(76,170,12,12,'#f5f3ef',1)+R(34,208,18,18,'#1b191e',3)+R(36,210,12,12,'#f5f3ef',1)+R(60,184,10,10,'#1b191e',2)+R(58,202,12,12,'#1b191e',2)+R(80,200,10,10,'#1b191e',2);
      p1+=T(112,184,'t.me/<bot>?start=<code>',12,C.cyan,600,'start',true)+T(112,206,'single-use code · 10 min',12.5,C.sub)+T(112,226,'accepted only in a private chat',12.5,C.sub)+T(28,250,'the link looks like a password — keep it private',12,C.mut);
      o.push(Part(1,p1,AC(12,124,336,136,12,C.blue)));
      o.push(R(40,270,280,320,'#1c1b20',26,'stroke="#393742" stroke-width="3"')+R(52,292,256,290,'#1a191e',16)+R(160,280,40,6,'#242229',3));
      o.push(T(68,322,'Rayu bot',14.5,C.ink,700)+T(292,322,'private chat',12,C.sub,500,'end')+L(52,334,308,334,'#242229',1.5));
      let p2=Ar(180,256,180,268,C.blue,2.5)+R(190,348,100,30,'#35323c',15)+T(240,368,'Start',13,'#f5f3ef',700,'middle')+Ci(300,363,15,'none','stroke="#5fa6c5" stroke-width="2"');
      p2+=T(64,364,'tap Start',13,C.ink,700)+T(64,384,'in the private chat',12,C.sub);
      o.push(Part(2,p2,AC(186,344,108,38,19,C.blue)));
      let p3=R(64,396,232,96,'#1e2d3b',12,'stroke="#393742" stroke-width="1.5"');
      p3+=T(78,420,'/sessions',13,C.cyan,700,'start',true)+T(78,438,'pick an open session',12,C.sub);
      p3+=R(76,446,208,20,'#323039',6)+T(84,460,'api-refactor · ~/app · busy',11.5,'#f5f3ef',600,'start',true)+R(76,470,208,18,'#223543',6)+T(84,483,'docs-pass · ~/docs · idle',11.5,C.sub,600,'start',true);
      o.push(Part(3,p3,AC(64,396,232,96,12,C.sky)));
      let p4=R(64,500,232,72,'#1e2d3b',12,'stroke="#695a35" stroke-width="1.5"');
      p4+=T(78,522,'Allow or Deny card',12.5,'#d7bc67',700,'start',true)+R(76,530,96,24,'#22412e',7,'stroke="#3d634f"')+T(124,546,'Allow',12,'#91d6aa',700,'middle')+R(180,530,96,24,'#301e24',7,'stroke="#7a4351"')+T(228,546,'Deny',12,C.red,700,'middle');
      o.push(Part(4,p4,AC(64,500,232,72,12,C.amb)));
      return {h:602,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,340,150,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'rayu',12.5,C.sub,500);
    p0+=T(56,116,'$ rayu',15,'#f1eee9',700,'start',true)+T(140,116,'daemon polling Telegram',13,C.grn,600);
    p0+=T(56,144,'no port to open · no extra bridge process',12.5,C.sub)+T(56,170,'start it first, by running rayu normally',12.5,C.mut)+R(56,182,300,8,'#222127',4)+Ci(70,186,3,'#61be83');
    o.push(Part(0,p0,AC(36,54,340,150,12,C.blue)));
    let p1=Ar(378,300,416,300,C.blue,2.5)+R(36,218,340,156,'#1f1d23',12,'stroke="#5a75aa" stroke-width="1.6"');
    p1+=T(56,246,'$ rayu telegram link',14.5,'#f1eee9',700,'start',true);
    p1+=R(56,258,64,64,'#f5f3ef',6)+R(62,264,16,16,'#1b191e',3)+R(64,266,10,10,'#f5f3ef',1)+R(98,264,16,16,'#1b191e',3)+R(100,266,10,10,'#f5f3ef',1)+R(62,300,16,16,'#1b191e',3)+R(64,302,10,10,'#f5f3ef',1)+R(84,282,9,9,'#1b191e',2)+R(84,296,10,10,'#1b191e',2)+R(100,300,9,9,'#1b191e',2);
    p1+=T(134,284,'https://t.me/<bot>?start=<code>',12,C.cyan,600,'start',true)+T(134,308,'single-use code · valid 10 minutes',12.5,C.sub)+T(134,330,'accepted only in a private chat',12.5,C.sub)+T(56,352,'the pairing link is a password — keep it private',12,C.mut);
    o.push(Part(1,p1,AC(36,218,340,156,12,C.blue)));
    // phone shell (scenery)
    o.push(R(420,36,280,424,'#1c1b20',30,'stroke="#393742" stroke-width="3"')+R(432,62,256,382,'#1a191e',18)+R(512,46,96,6,'#242229',3));
    o.push(T(450,94,'Rayu bot',15.5,C.ink,700)+T(672,94,'private chat',12,C.sub,500,'end')+L(432,106,688,106,'#242229',1.5));
    let p2=R(560,118,112,34,'#35323c',16)+T(616,140,'Start',13,'#f5f3ef',700,'middle')+Ci(678,133,15,'none','stroke="#5fa6c5" stroke-width="2"');
    p2+=T(446,142,'tap Start',13.5,C.ink,700)+T(446,164,'to pair this chat',12.5,C.sub);
    o.push(Part(2,p2,AC(556,114,120,42,17,C.blue)));
    let p3=R(446,196,228,104,'#1e2d3b',14,'stroke="#393742" stroke-width="1.5"');
    p3+=T(460,220,'/sessions',13,C.cyan,700,'start',true)+T(460,238,'pick an open session',12,C.sub);
    p3+=R(458,246,206,22,'#323039',7)+T(466,261,'api-refactor · ~/app · busy',11.5,'#f5f3ef',600,'start',true)+R(458,272,206,20,'#223543',7)+T(466,286,'docs-pass · ~/docs · idle',11.5,C.sub,600,'start',true);
    o.push(Part(3,p3,AC(446,196,228,104,14,C.sky)));
    let p4=R(446,310,228,112,'#1e2d3b',14,'stroke="#695a35" stroke-width="1.5"');
    p4+=T(460,334,'Allow or Deny card',13,'#d7bc67',700,'start',true)+T(460,354,'bash · npm test',12.5,C.ice,600,'start',true);
    p4+=R(458,364,100,26,'#22412e',8,'stroke="#3d634f"')+T(508,381,'Allow',12.5,'#91d6aa',700,'middle')+R(566,364,96,26,'#301e24',8,'stroke="#7a4351"')+T(614,381,'Deny',12.5,C.red,700,'middle');
    p4+=T(460,408,'agent tool calls wait for your tap',12,C.sub);
    o.push(Part(4,p4,AC(446,310,228,112,14,C.amb)));
    return {h:486,svg:o.join('')};
  };

  S['services-switch-telegram-session']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,100,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'Send /sessions',16,C.ink,700)+R(28,58,136,32,'#35323c',16)+T(96,79,'/sessions',13.5,'#f5f3ef',700,'middle',true)+T(180,79,'opens the session picker',12.5,C.sub);
      let ph=R(12,128,336,238,'#1e2d3b',14,'stroke="#393742" stroke-width="1.5"');
      ph+=T(28,156,'Open sessions',15.5,C.ink,700)+T(332,156,'one chat → one session',12,C.sub,500,'end');
      ph+=R(28,168,304,52,'#223543',10)+T(42,190,'api-refactor',14,C.ink,700)+T(42,208,'~/app · busy',12,C.sub)+T(320,192,'attached',11.5,'#92c1d8',700,'end');
      ph+=R(28,292,304,52,'#223543',10)+T(42,314,'ci-fix',14,C.ink,700)+T(42,332,'~/infra · waiting',12,C.sub);
      o.push(Part(0,p0+ph,AC(12,18,336,100,12,C.blue)));
      let p1=R(28,228,304,56,'#35323c',10,'stroke="#5fa6c5" stroke-width="2"')+T(42,252,'docs-pass',14.5,'#f5f3ef',700)+T(42,272,'~/docs · idle',12,'#e4e1da');
      p1+=R(238,244,66,24,'#1e3647',12)+T(271,261,'switch',12,'#92c1d8',700,'middle')+Ci(306,256,14,'none','stroke="#5fa6c5" stroke-width="2"');
      o.push(Part(1,p1,AC(28,228,304,56,10,C.blue)));
      o.push(Ar(180,366,180,374,C.grn,2.5));
      let p2=R(12,376,336,92,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p2+=T(28,404,'Chat drives it',15.5,C.ink,700)+pl(168,386,'docs-pass','#1b191e','#91d6aa',12.5,true,'#3d634f')+T(28,434,'switches immediately · same chat, new target',12.5,C.sub);
      o.push(Part(2,p2,AC(12,376,336,92,12,C.grn)));
      let p3=R(12,478,336,96,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p3+=R(28,496,22,30,'#cea948',4)+'<polygon points="34,518 44,518 39,526" fill="#201d15"/>';
      p3+=T(62,512,'Choice remembered',15.5,C.ink,700)+T(28,540,'reopening the link needs no re-pairing',12.5,C.sub)+T(28,560,'the chat resumes the same session',12,C.mut);
      o.push(Part(3,p3,AC(12,478,336,96,12,C.amb)));
      return {h:590,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,56,320,120,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=T(54,86,'Send /sessions',16,C.ink,700)+R(54,100,140,34,'#35323c',17)+T(124,122,'/sessions',13.5,'#f5f3ef',700,'middle',true)+T(54,156,'opens the session picker card',12.5,C.sub);
    o.push(Part(0,p0,AC(36,56,320,120,14,C.blue)));
    // picker card shell + rows 1 & 3 scenery
    let shell=R(400,48,340,300,'#1e2d3b',16,'stroke="#393742" stroke-width="1.6"');
    shell+=T(420,82,'Open sessions',15.5,C.ink,700)+T(720,82,'one chat, one session',12,C.sub,500,'end');
    shell+=R(418,96,304,64,'#223543',12)+T(434,124,'api-refactor',15,C.ink,700)+T(434,146,'~/app · busy',12.5,C.sub)+pl(638,108,'attached','#1e3647','#92c1d8',11.5,true,'#393742');
    shell+=R(418,246,304,64,'#223543',12)+T(434,274,'ci-fix',15,C.ink,700)+T(434,296,'~/infra · waiting',12.5,C.sub);
    shell+=T(434,332,'Tap a button to switch — the chat takes over.',12,C.sub);
    o.push(shell);
    let p1=Ar(360,116,394,116,C.blue,2.5)+R(418,168,304,68,'#35323c',12,'stroke="#5fa6c5" stroke-width="2"');
    p1+=T(434,196,'docs-pass',15,'#f5f3ef',700)+T(434,218,'~/docs · idle',12.5,'#e4e1da');
    p1+=R(630,186,70,26,'#1e3647',13)+T(665,203,'switch',12,'#92c1d8',700,'middle')+Ci(712,199,18,'none','stroke="#5fa6c5" stroke-width="2"')+Ci(712,199,10,'none','stroke="#5fa6c5" stroke-width="1.5"');
    o.push(Part(1,p1,AC(418,168,304,68,12,C.blue)));
    let p2=Cu(724,190,764,190,784,132,826,128,C.grn,2.5)+R(830,64,214,128,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p2+=T(848,94,'Chat drives it',16,C.ink,700)+pl(848,106,'docs-pass','#1b191e','#91d6aa',12.5,true,'#3d634f')+T(848,160,'switches immediately',12.5,C.sub)+T(848,180,'same chat, new target',12,C.mut);
    o.push(Part(2,p2,AC(830,64,214,128,14,C.grn)));
    let p3=L(570,350,570,358,'#cea948',2.5)+R(36,360,1008,76,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p3+=R(56,382,24,30,'#cea948',4)+'<polygon points="62,404 74,404 68,412" fill="#201d15"/>';
    p3+=T(98,390,'Choice remembered',16,C.ink,700)+T(98,414,'Reopening the link later needs no re-pairing — the chat resumes driving the same session.',13,C.sub);
    o.push(Part(3,p3,AC(36,360,1008,76,14,C.amb)));
    return {h:452,svg:o.join('')};
  };

  S['services-telegram-disconnect']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,106,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'$ rayu telegram status',13.5,C.cyan,700,'start',true)+T(28,72,'bot · link mode · daemon state',13,C.sub)+T(28,96,'"linked but not listening" = daemon offline',12,C.mut);
      o.push(Part(0,p0,AC(12,18,336,106,12,C.cyan)));
      let p1=Ar(180,124,180,136,C.blue,2.5)+R(12,138,336,118,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p1+=T(28,166,'Disconnect link',16,C.ink,700)+T(28,190,'$ rayu telegram disconnect',12.5,'#f1eee9',700,'start',true);
      p1+=T(28,214,'unlinks the chat',12.5,C.sub)+T(28,234,'forgets the local record',12.5,C.sub);
      p1+=Ci(284,206,9,'none','stroke="#dd828f" stroke-width="2.5"')+Ci(306,206,9,'none','stroke="#dd828f" stroke-width="2.5"')+L(284,214,316,188,C.red,2.5)+L(284,196,316,222,C.red,2.5);
      o.push(Part(1,p1,AC(12,138,336,118,12,C.blue)));
      let p2=Ar(180,256,180,268,C.amb,2.5)+R(12,270,336,112,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p2+=T(28,298,'Local cleanup',15.5,C.ink,700)+pl(28,306,'--local-only','#1b191e','#d7bc67',12.5,true,'#695a35');
      p2+=T(28,352,'skips the server call — for an unreachable',12.5,C.sub)+T(28,370,'account or a half-finished pairing',12.5,C.sub);
      o.push(Part(2,p2,AC(12,270,336,112,12,C.amb)));
      let p3=Ar(180,386,180,398,C.sky,2.5)+R(12,400,336,108,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p3+=R(28,416,148,34,'#35323c',17)+T(102,439,'/stop',14,'#f5f3ef',700,'middle',true)+T(196,432,'or from chat',13,C.ink,700)+T(196,452,'send /stop',12.5,C.cyan,600);
      p3+=T(28,484,'does the same thing as disconnect',12.5,C.sub);
      o.push(Part(3,p3,AC(12,400,336,108,12,C.sky)));
      return {h:520,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,340,170,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=T(56,86,'Check the link first',16,C.ink,700)+R(56,100,300,34,'#1b191e',8,'stroke="#36333d"')+T(70,123,'$ rayu telegram status',14,C.cyan,600,'start',true);
    p0+=T(56,158,'prints the bot, link mode, and daemon state',12.5,C.sub);
    p0+=T(56,184,'linked but not listening → messages are not answered',12.5,C.mut)+T(56,206,'start rayu to bring the daemon back',12.5,C.mut);
    o.push(Part(0,p0,AC(36,54,340,170,14,C.cyan)));
    // cable graph between? draw cable from p0 to p1
    let p1=Ar(380,120,416,120,C.blue,2.5)+R(420,54,360,170,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"');
    p1+=T(440,86,'Disconnect the link',16,C.ink,700)+R(440,100,320,34,'#1b191e',8,'stroke="#5a75aa"')+T(454,123,'$ rayu telegram disconnect',14,'#f1eee9',600,'start',true);
    p1+=T(440,158,'unlinks the chat and forgets the local record',13,C.sub)+T(440,182,'a clean slate for the next pairing',12.5,C.mut);
    p1+=Ci(716,144,9,'none','stroke="#dd828f" stroke-width="2.5"')+Ci(738,144,9,'none','stroke="#dd828f" stroke-width="2.5"')+L(716,152,748,126,C.red,2.5)+L(716,134,748,160,C.red,2.5);
    o.push(Part(1,p1,AC(420,54,360,170,14,C.blue)));
    let p2=L(600,226,600,254,'#cea948',2.5)+R(420,240,360,140,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p2+=T(440,272,'Skip the server call',16,C.ink,700)+pl(440,284,'--local-only','#1b191e','#d7bc67',13,true,'#695a35');
    p2+=T(580,302,'no server call · local cleanup only',12.5,C.sub);
    p2+=T(440,334,'use it when the hosted account is unreachable,',12.5,C.sub)+T(440,356,'or to clean up a half-finished pairing.',12.5,C.sub);
    o.push(Part(2,p2,AC(420,240,360,140,14,C.amb)));
    let p3=R(820,54,224,370,'#1e2d3b',16,'stroke="#393742" stroke-width="1.6"');
    p3+=R(878,74,124,180,'#1c1b20',20,'stroke="#393742" stroke-width="2.5"')+R(886,90,108,150,'#1a191e',12);
    p3+=R(896,104,88,28,'#35323c',13)+T(940,123,'/stop',13,'#f5f3ef',700,'middle',true)+Ci(976,132,14,'none','stroke="#5fa6c5" stroke-width="2"');
    p3+=T(842,292,'…or send /stop in the chat',13.5,C.ink,700)+T(842,316,'does the same thing',13,C.sub)+T(842,338,'from the private chat',12.5,C.mut)+T(842,360,'no terminal needed',12.5,C.mut);
    o.push(Part(3,p3,AC(820,54,224,370,16,C.sky)));
    return {h:440,svg:o.join('')};
  };

  S['services-telegram-botfather']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,114,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p0+=T(28,48,'Create a bot · @BotFather',15.5,C.ink,700)+T(28,72,'in Telegram, create your own bot with @BotFather',12.5,C.sub);
      p0+=R(28,82,300,34,'#223543',9,'stroke="#393742"')+T(40,104,'token looks like <bot-id>:<secret>',12.5,C.ice,600,'start',true);
      o.push(Part(0,p0,AC(12,18,336,114,12,C.blue)));
      let p1=Ar(180,140,180,152,C.blue,2.5)+R(12,154,336,92,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"');
      p1+=T(28,184,'$ rayu telegram link --botfather',13,'#f1eee9',700,'start',true)+T(28,208,'stops if a link already exists — disconnect first',12.5,C.sub)+T(28,230,'--replace-existing swaps a hosted link in place',12,C.mut);
      o.push(Part(1,p1,AC(12,154,336,92,12,C.blue)));
      let p2=Ar(180,254,180,266,C.amb,2.5)+R(12,268,336,128,'#1f1d23',12,'stroke="#695a35" stroke-width="1.6"');
      p2+=T(28,296,'Paste the token',15.5,C.ink,700)+R(28,306,300,30,'#1b191e',8,'stroke="#36333d"')+T(40,327,'Bot token: ••••••••••••••••••',13,C.ice,600,'start',true);
      p2+=T(28,354,'masked prompt when interactive',12.5,C.sub)+T(28,376,'or pipe the token via stdin in a script',12,C.mut);
      o.push(Part(2,p2,AC(12,268,336,128,12,C.amb)));
      let p3=Ar(180,404,180,416,C.grn,2.5)+R(12,418,336,152,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p3+=T(28,446,'Validate and pair',15.5,C.ink,700)+T(28,470,'Telegram API check · registers the command menu',12.5,C.ink,600)+T(28,494,'→ walks through the same pairing link',13,C.sub)+T(28,520,'the token only goes to the Telegram API',12,C.sub)+T(28,544,'same BotFather link → Start → paired',12,C.grn,600);
      o.push(Part(3,p3,AC(12,418,336,152,12,C.grn)));
      return {h:590,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,300,300,'#1e2d3b',14,'stroke="#393742" stroke-width="1.6"');
    p0+=T(56,86,'@BotFather',16,C.ink,700)+T(56,108,'create your own bot',12.5,C.sub)+L(56,120,316,120,'#322f39',1.5);
    p0+=R(56,136,236,38,'#35323c',12)+T(68,160,'create a bot with @BotFather',13,'#f5f3ef',600,'start',true);
    p0+=R(56,186,244,52,'#223543',12)+T(68,206,'BotFather token shape',11.5,C.sub,500)+T(68,226,'<bot-id>:<secret>',14,C.ice,700,'start',true);
    p0+=T(56,268,'re-copy the token if Telegram rejects it',12.5,C.sub)+T(56,292,'and check the bot is not linked elsewhere',12.5,C.sub);
    p0+=R(56,310,236,26,'#1f1d23',8)+T(68,328,'only ever sent to Telegram\'s API',11.5,C.mut,500);
    o.push(Part(0,p0,AC(36,54,300,300,14,C.blue)));
    let p1=Ar(340,148,356,148,C.blue,2.5)+R(360,60,330,124,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(380,82,['#dd828f','#cea948','#61be83']);
    p1+=T(380,110,'$ rayu telegram link --botfather',13.5,'#f1eee9',700,'start',true)+T(380,136,'stops if a link already exists',12.5,C.sub)+T(380,160,'--replace-existing swaps a hosted link in place',12,C.mut);
    o.push(Part(1,p1,AC(360,60,330,124,12,C.blue)));
    let p2=L(525,184,525,198,'#cea948',2.5)+R(360,200,330,154,'#1f1d23',12,'stroke="#695a35" stroke-width="1.6"');
    p2+=T(380,230,'Paste the token',15.5,C.ink,700);
    p2+=R(380,242,290,32,'#1b191e',8,'stroke="#36333d"')+T(394,264,'Bot token: ••••••••••••••••••',13.5,C.ice,600,'start',true);
    p2+=T(380,296,'masked when stdin is a terminal',12.5,C.sub);
    p2+=T(380,314,"printf '%s' \"$BOTFATHER_TOKEN\" |",11.5,'#f1eee9',500,'start',true)+T(380,334,'rayu telegram link --botfather',11.5,'#f1eee9',500,'start',true);
    o.push(Part(2,p2,AC(360,200,330,154,12,C.amb)));
    let p3=Ar(690,300,726,250,C.grn,2.5)+R(730,54,314,370,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p3+=T(750,86,'Validate and pair',16.5,C.ink,700);
    p3+=pl(750,102,'bot token','#1b191e','#91d6aa',12.5,true,'#3d634f')+L(860,114,880,114,'#3d634f',2)+Hd(874,114,884,114,'#91d6aa',8);
    p3+=R(750,140,274,56,'#1b191e',9,'stroke="#3d634f" stroke-width="1.5"')+T(766,164,'Telegram API check',14,C.ink,700)+T(766,184,'validates the bot token',12.5,C.sub);
    p3+=Ar(887,200,887,222,C.grn,2.5);
    p3+=R(750,228,274,56,'#1b191e',9,'stroke="#3d634f" stroke-width="1.5"')+Ck(766,252,14,C.grn)+T(790,258,'registers the command menu',13,C.ink,700);
    p3+=Ar(887,288,887,310,C.grn,2.5);
    p3+=R(750,316,274,52,'#232128',9,'stroke="#5a75aa" stroke-width="1.5"')+T(766,340,'walks through the same pairing link',13,C.ice,700)+T(766,358,'t.me/<bot>?start=<code>',12,C.cyan,600,'start',true);
    p3+=T(750,394,'the token only goes to Telegram\'s API',12.5,C.mut);
    o.push(Part(3,p3,AC(730,54,314,370,14,C.grn)));
    return {h:440,svg:o.join('')};
  };

  S['services-telegram-approvals']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,106,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(28,38,['#dd828f','#cea948','#61be83'])+T(68,42,'rayu — agent turn',12,C.sub,500);
      p0+=T(28,72,'agent calls a tool',12.5,C.mut,700,'start',true)+R(28,82,300,34,'#222127',9,'stroke="#5a75aa"')+T(40,104,'bash · npm test',13.5,C.ice,700,'start',true)+T(300,104,'edit · write · send_media…',11.5,C.sub,500,'end');
      o.push(Part(0,p0,AC(12,18,336,106,12,C.blue)));
      let p2=Ar(180,132,180,144,C.amb,2.5)+R(12,146,336,116,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p2+=Ci(70,204,34,'#231b13','stroke="#695a35" stroke-width="9"')+P('M70 170 A34 34 0 1 1 36 204','#cea948',9)+T(70,210,'2:00',18,C.ink,700,'middle',true);
      p2+=T(126,180,'Turn waits',16,C.ink,700)+T(126,204,'up to two minutes',13,C.amb,700)+T(126,228,'the agent is blocked until you answer',12,C.sub);
      o.push(Part(2,p2,AC(12,146,336,116,12,C.amb)));
      let p1=Ar(180,270,180,282,C.sky,2.5)+R(12,284,336,150,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p1+=T(28,312,'Allow or Deny card',16,C.ink,700)+T(28,336,'in your private chat',12.5,C.sub);
      p1+=R(28,346,304,74,'#223543',10,'stroke="#393742"')+T(42,370,'Tool: bash',13.5,C.ice,700)+R(40,382,136,28,'#22412e',8,'stroke="#3d634f"')+T(108,401,'Allow',13,'#91d6aa',700,'middle')+R(186,382,130,28,'#301e24',8,'stroke="#7a4351"')+T(251,401,'Deny',13,C.red,700,'middle');
      o.push(Part(1,p1,AC(12,284,336,150,12,C.sky)));
      let p3=Ar(180,442,180,454,C.red,2.5)+R(12,456,336,116,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      p3+=T(28,484,'No answer within 2:00?',15.5,C.ink,700)+T(28,508,'silence counts as denial — the call fails',12.5,C.sub)+T(28,530,'and the agent sees the denial',12.5,C.sub)+T(28,554,'stale button → request already closed',12,C.mut);
      o.push(Part(3,p3,AC(12,456,336,116,12,C.red)));
      return {h:586,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,340,200,'#1b191e',12,'stroke="#34313b" stroke-width="1.5"')+dots(56,76,['#dd828f','#cea948','#61be83'])+T(98,80,'rayu — agent turn',12.5,C.sub,500);
    p0+=T(56,120,'agent calls a tool',12.5,C.mut,700,'start',true);
    p0+=R(56,132,300,48,'#222127',10,'stroke="#5a75aa" stroke-width="1.5"')+T(70,162,'bash · npm test',14.5,C.ice,700,'start',true)+P('M324 150 A10 10 0 1 1 314 160','#cea948',3)+T(56,206,'edit · write · apply_patch · send_media',12.5,C.sub)+T(56,230,'every call waits here for chat approval',12.5,C.mut);
    o.push(Part(0,p0,AC(36,54,340,200,12,C.blue)));
    let p2=Ar(380,156,416,156,C.amb,2.5)+R(420,54,220,250,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p2+=T(530,88,'Turn waits',15.5,C.ink,700,'middle');
    p2+=Ci(530,160,56,'#231b13','stroke="#695a35" stroke-width="12"')+P('M530 104 A56 56 0 1 1 474 160','#cea948',12)+T(530,152,'2:00',30,C.ink,700,'middle',true)+T(530,176,'max wait',12,C.sub,500,'middle');
    p2+=T(530,246,'up to two minutes',13.5,C.amb,700,'middle')+T(530,270,'the agent is blocked',12.5,C.sub,500,'middle')+T(530,290,'until you answer',12.5,C.sub,500,'middle');
    o.push(Part(2,p2,AC(420,54,220,250,14,C.amb)));
    let p1=Ar(644,160,696,160,C.sky,2.5)+R(700,54,344,250,'#1e2d3b',16,'stroke="#393742" stroke-width="1.6"');
    p1+=T(724,90,'Allow or Deny card',16,C.ink,700)+T(724,112,'in your private chat',12.5,C.sub);
    p1+=R(724,128,296,112,'#223543',12,'stroke="#393742"')+T(740,154,'Tool: bash',13.5,C.ice,700,'start',true)+T(740,174,'npm test',12.5,C.sub);
    p1+=R(738,190,132,34,'#22412e',9,'stroke="#3d634f"')+T(804,212,'Allow',14,'#91d6aa',700,'middle')+R(882,190,122,34,'#301e24',9,'stroke="#7a4351"')+T(943,212,'Deny',14,C.red,700,'middle');
    p1+=T(724,270,'the chat is the approval surface',13,C.sub)+T(724,292,'while Telegram drives the session',12.5,C.mut);
    o.push(Part(1,p1,AC(700,54,344,250,16,C.sky)));
    let p3=P('M530 304 L530 342','#dd828f',2.5,'none','stroke-dasharray="5 5"')+Hd(530,336,530,344,C.red,9)+R(36,344,1008,100,'#24181f',14,'stroke="#7a4351" stroke-width="1.6"');
    p3+=T(58,378,'No answer within 2:00?',15.5,C.ink,700)+T(58,404,'silence counts as a denial — the call fails and the agent sees the denial',13,C.sub)+T(58,428,'tapping a stale button replies that the request already closed',12.5,C.mut);
    p3+=Ci(900,394,22,'#301e24','stroke="#7a4351" stroke-width="2"')+A('clock',884,378,32)+Ar(936,394,966,394,C.red,2.5)+R(974,372,54,44,'#301e24',8,'stroke="#7a4351"')+T(1001,401,'DENY',13,C.red,700,'middle',true);
    o.push(Part(3,p3,AC(36,344,1008,100,14,C.red)));
    return {h:460,svg:o.join('')};
  };

  S['services-telegram-media']=()=>{
    const pic=(x,y,w,h,c1,c2,accent)=>{
      let s=R(x,y,w,h,c1,6);
      s+=Ci(x+w*0.72,y+h*0.3,Math.min(w,h)*0.11,c2);
      s+='<polygon points="'+(x+3)+','+(y+h-3)+' '+(x+w*0.42)+','+(y+h*0.36)+' '+(x+w*0.7)+','+(y+h-3)+'" fill="'+accent+'"/>';
      s+='<polygon points="'+(x+w*0.5)+','+(y+h-3)+' '+(x+w*0.76)+','+(y+h*0.52)+' '+(x+w-3)+','+(y+h-3)+'" fill="'+c2+'" opacity="0.7"/>';
      return s;
    };
    if(m){
      const o=[];
      let p0=R(12,18,336,112,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p0+=T(28,46,'Send photos in',15.5,C.ink,700)+pic(28,58,72,52,'#35323c','#e3d396','#8366e4')+pic(108,58,72,52,'#322f39','#e5accb','#d782af')+T(196,78,'turn context',13.5,C.ink,700)+T(196,100,'photos & files',12.5,C.sub);
      o.push(Part(0,p0,AC(12,18,336,112,12,C.blue)));
      let p1=Ar(180,138,180,148,C.blue,2.5)+R(12,150,336,106,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p1+=R(28,164,46,52,'#222127',6,'stroke="#5a75aa"')+R(40,156,46,52,'#302d36',6,'stroke="#5a75aa"')+R(52,148,46,52,'#36333d',6,'stroke="#87a7d7"')+pic(58,156,34,32,'#35323c','#e3d396','#8366e4');
      p1+=pl(116,148,'up to 10','#22412e','#91d6aa',12,true,'#3d634f')+T(116,190,'albums grouped together',13,C.sub)+T(116,214,'delivered as one context',12.5,C.mut)+T(28,242,'media sent to the chat becomes turn context',12.5,C.sub);
      o.push(Part(1,p1,AC(12,150,336,106,12,C.blue)));
      let p2=Ar(180,264,180,274,C.amb,2.5)+R(12,276,336,106,'#232128',12,'stroke="#5a75aa" stroke-width="1.6"');
      p2+=T(28,304,'Agent calls send_media',15.5,C.ink,700)+pl(28,314,'PNG','#1b191e',C.ice,12,true,'#5a75aa')+pl(82,314,'JPEG','#1b191e',C.ice,12,true,'#5a75aa')+pl(142,314,'MP4','#1b191e',C.ice,12,true,'#5a75aa');
      p2+=T(28,362,'only after you approve it in the chat',12.5,C.sub);
      o.push(Part(2,p2,AC(12,276,336,106,12,C.blue)));
      let p3=Ar(180,390,180,400,C.grn,2.5)+R(12,402,336,208,'#16241e',12,'stroke="#3d634f" stroke-width="1.6"');
      p3+=T(28,430,'Approve → receive',15.5,C.ink,700);
      p3+=R(28,442,140,60,'#1e2d3b',10,'stroke="#393742"')+T(40,466,'send_media',12.5,C.ice,700)+R(38,474,58,22,'#22412e',6,'stroke="#3d634f"')+T(67,490,'Allow',11.5,'#91d6aa',700,'middle')+R(102,474,58,22,'#301e24',6,'stroke="#7a4351"')+T(131,490,'Deny',11.5,C.red,700,'middle');
      p3+=Ar(176,474,196,474,C.grn,2.5)+pic(204,442,120,66,'#35323c','#e3d396','#8366e4');
      p3+=R(28,516,22,26,'#22412e',5,'stroke="#3d634f"')+P('M33 524 v-5 a6 6 0 0 1 12 0 v5','#61be83',2.5);
      p3+=T(60,534,'Project files only',14.5,C.ink,700)+T(28,562,'send_media only reads files inside the project',12.5,C.sub)+T(28,584,'never reads passwords',12.5,C.sub);
      o.push(Part(3,p3,AC(12,402,336,208,12,C.grn)));
      return {h:624,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,300,160,'#1e2d3b',14,'stroke="#393742" stroke-width="1.6"');
    p0+=T(56,86,'Send photos in',16,C.ink,700);
    p0+=R(56,100,116,98,'#35323c',14,'stroke="#393742"')+pic(64,108,44,34,'#35323c','#e3d396','#8366e4')+pic(116,108,44,34,'#322f39','#e5accb','#d782af')+R(64,150,88,6,'#1e3647',3)+R(64,162,60,6,'#1e3647',3);
    p0+=T(190,132,'photos and files',13.5,C.ink,700)+T(190,154,'become turn context',13,C.sub)+T(190,176,'visual or textual',12.5,C.mut);
    o.push(Part(0,p0,AC(36,54,300,160,14,C.blue)));
    let p1=Ar(336,120,356,120,C.blue,2.5)+R(360,54,260,160,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p1+=T(380,86,'Albums grouped',16,C.ink,700);
    p1+=R(380,110,52,56,'#222127',6,'stroke="#5a75aa"')+R(392,102,52,56,'#302d36',6,'stroke="#5a75aa"')+R(404,94,52,56,'#36333d',6,'stroke="#87a7d7"')+pic(410,100,40,42,'#35323c','#e3d396','#8366e4');
    p1+=pl(470,96,'up to 10','#22412e','#91d6aa',12.5,true,'#3d634f')+T(470,146,'items in one album',12.5,C.sub)+T(380,194,'delivered together as one context',12.5,C.sub);
    o.push(Part(1,p1,AC(360,54,260,160,14,C.blue)));
    let p2=Ar(620,120,644,120,C.amb,2.5)+R(648,54,396,160,'#232128',14,'stroke="#5a75aa" stroke-width="1.6"');
    p2+=T(668,86,'Agent calls send_media',16,C.ink,700);
    p2+=pl(668,98,'PNG','#1b191e',C.ice,12.5,true,'#5a75aa')+pl(724,98,'JPEG','#1b191e',C.ice,12.5,true,'#5a75aa')+pl(790,98,'MP4','#1b191e',C.ice,12.5,true,'#5a75aa');
    p2+=T(668,152,'after you approve it in the chat',13,C.sub)+T(668,176,'a PNG, JPEG, WebP or MP4 from the project',12.5,C.sub)+T(668,200,'waits on your Allow card',12,C.mut);
    o.push(Part(2,p2,AC(648,54,396,160,14,C.amb)));
    let p3=Ar(180,214,180,238,C.grn,2.5)+R(36,240,1008,200,'#16241e',14,'stroke="#3d634f" stroke-width="1.6"');
    p3+=T(58,274,'Approve, then receive',16.5,C.ink,700);
    p3+=R(58,290,210,124,'#1e2d3b',12,'stroke="#393742"')+T(72,316,'send_media',13.5,C.ice,700,'start',true)+T(72,336,'src/assets/demo.png',11.5,C.sub,500,'start',true)+R(70,352,84,30,'#22412e',8,'stroke="#3d634f"')+T(112,372,'Allow',12.5,'#91d6aa',700,'middle')+R(162,352,84,30,'#301e24',8,'stroke="#7a4351"')+T(204,372,'Deny',12.5,C.red,700,'middle');
    p3+=Ar(280,352,330,352,C.grn,2.5);
    p3+=R(344,286,190,132,'#35323c',16,'stroke="#393742"')+pic(356,298,166,86,'#37343f','#e3d396','#8366e4')+R(356,392,110,7,'#e4e1da',3)+T(356,414,'project image arrives',11.5,'#e4e1da',600);
    p3+=R(580,300,64,64,'#22412e',12,'stroke="#3d634f" stroke-width="1.5"')+P('M594 320 v-9 a18 18 0 0 1 36 0 v9','#61be83',3.5)+Ci(612,332,5,'#91d6aa');
    p3+=T(664,318,'Project files only',16,C.ink,700)+T(664,344,'send_media only sends files inside the project',13,C.sub)+T(664,368,'and never reads passwords',12.5,C.sub)+T(664,398,'approval happens in the chat, like any other tool',12.5,C.mut);
    o.push(Part(3,p3,AC(36,240,1008,200,14,C.grn)));
    return {h:460,svg:o.join('')};
  };

  S['services-telegram-state-files']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,74,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+T(28,48,'~/.rayu/',16,C.ice,700,'start',true)+T(28,72,'Telegram link state — three files, three jobs',12.5,C.sub);
      o.push(Part(0,p0,AC(12,18,336,74,12,C.ice)));
      const c=(i,y,col,file,desc,l1,l2)=>Part(i,R(12,y,336,128,'#1b191e',12,'stroke="'+col+'" stroke-width="1.6"')+T(28,y+32,file,13.5,C.ice,700,'start',true)+T(28,y+56,desc,14.5,C.ink,700)+T(28,y+84,l1,12.5,C.sub)+T(28,y+106,l2,12.5,C.sub),AC(12,y,336,128,12,col));
      o.push(c(1,102,C.blue,'telegram-remote.json','the link record','bot · mode · owner · generation','written with owner-only permissions'));
      o.push(c(2,240,'#5fa6c5','telegram-remote.cursor.json','the update offset','restarts resume at the stored offset','so messages are not replayed'));
      o.push(c(3,378,C.amb,'telegram-remote.poll.lock','the single-poller lock','exactly one process polls Telegram','the rest stay reachable via the picker'));
      return {h:524,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,38,1008,74,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+='<polygon points="58,54 84,54 92,62 112,62 112,96 58,96" fill="#5fa6c5" opacity="0.9"/>';
    p0+=T(130,84,'~/.rayu/',18,C.ice,700,'start',true)+T(246,84,'Telegram link state — three files, three jobs',14.5,C.sub)+T(1024,84,'owner-only perms',12.5,C.mut,500,'end');
    o.push(Part(0,p0,AC(36,38,1008,74,14,C.ice)));
    const file=(x,y,w,col)=>R(x,y,w,90,'#1b191e',12,'stroke="'+col+'" stroke-width="1.6"');
    let p1=file(36,130,420,C.blue)+T(56,166,'telegram-remote.json',15.5,C.ice,700,'start',true)+T(56,194,'the link record',13.5,C.sub);
    p1+=R(476,130,568,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+Ci(512,168,22,'#222127','stroke="#5a75aa" stroke-width="1.6"')+A('key',496,152,32);
    p1+=T(548,160,'bot · mode · owner · generation',14,C.ink,700,'start',true)+T(548,186,'stored under ~/.rayu/ with owner-only permissions',12.5,C.sub);
    o.push(Part(1,p1,AC(36,130,420,90,12,C.blue)));
    let p2=file(36,234,420,'#5fa6c5')+T(56,270,'telegram-remote.cursor.json',15,C.ice,700,'start',true)+T(56,298,'the update offset',13.5,C.sub);
    p2+=R(476,234,568,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+T(500,264,'Telegram update offset',14,C.ink,700,'start',true)+T(500,286,'so restarts do not replay old messages',12.5,C.sub);
    p2+=L(500,306,1020,306,'#36333d',6)+Ci(806,306,8,C.sky)+L(806,290,806,322,C.sky,3)+Ci(590,306,4,'#3e3b46')+Ci(680,306,4,'#3e3b46')+Ci(900,306,4,'#3e3b46')+Ci(980,306,4,'#3e3b46');
    o.push(Part(2,p2,AC(36,234,420,90,12,C.sky)));
    let p3=file(36,338,420,C.amb)+T(56,374,'telegram-remote.poll.lock',15,C.ice,700,'start',true)+T(56,402,'the single-poller lock',13.5,C.sub);
    p3+=R(476,338,568,90,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+A('lock',492,358,36);
    p3+=R(524,360,88,42,'#22412e',9,'stroke="#3d634f" stroke-width="1.6"')+T(568,386,'poller',13,'#91d6aa',700,'middle',true);
    p3+=R(620,360,88,42,'#222127',9,'stroke="#36333d"')+T(664,386,'rayu #2',12.5,C.sub,600,'middle')+R(716,360,88,42,'#222127',9,'stroke="#36333d"')+T(760,386,'rayu #3',12.5,C.sub,600,'middle');
    p3+=T(818,380,'exactly one polls Telegram',13.5,C.ink,700,'start',true)+T(818,402,'the rest stay reachable via the picker',12,C.sub);
    o.push(Part(3,p3,AC(36,338,420,90,12,C.amb)));
    return {h:452,svg:o.join('')};
  };

  S['services-telegram-troubleshooting']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,146,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p0+=R(28,34,104,42,'#35323c',12)+T(80,62,'…',22,'#e4e1da',700,'middle')+Xx(146,42,10,C.red);
      p0+=T(170,48,'Chat is silent?',16,C.ink,700)+T(170,70,'Run this first',12.5,C.sub);
      p0+=R(28,90,304,34,'#1a191e',8,'stroke="#393742"')+T(40,112,'$ rayu telegram status',13.5,C.cyan,700,'start',true);
      p0+=T(28,146,'names the bot, link mode, and daemon state',12,C.sub);
      o.push(Part(0,p0,AC(12,18,336,146,12,C.blue)));
      const c=(i,y,title,l1,l2)=>Part(i,R(12,y,336,108,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"')+T(28,y+30,title,15.5,C.ink,700)+T(28,y+56,l1,12.5,C.sub)+T(28,y+78,l2,12.5,C.sub)+T(28,y+98,'rayu telegram status',11.5,C.cyan,600,'start',true),AC(12,y,336,108,12,C.cyan));
      o.push(c(1,178,'Daemon offline','"Daemon offline" means no daemon is polling','start rayu on the host'));
      o.push(c(2,298,'Pairing code expired','codes last ten minutes','disconnect --local-only, then link again'));
      o.push(c(3,418,'Group chat','only private chats can pair — groups are ignored','other chats and bots get no reply'));
      o.push(c(4,538,'Approval missed','the turn may have moved on; send /status','if idle, the tool finished or expired'));
      return {h:656,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,54,320,356,'#1e2d3b',16,'stroke="#393742" stroke-width="1.6"');
    p0+=R(60,80,140,64,'#35323c',18)+T(88,120,'…',28,'#e4e1da',700,'middle')+Xx(196,96,12,C.red);
    p0+=T(230,106,'No reply?',20,C.ink,700)+T(230,130,'run status first',13,C.sub);
    p0+=T(56,190,'Start with the status command.',15,C.ink,700);
    p0+=R(56,204,280,36,'#1a191e',8,'stroke="#393742"')+T(70,227,'$ rayu telegram status',14,C.cyan,700,'start',true);
    p0+=T(56,270,'It names the bot, the link mode',13,C.sub)+T(56,292,'(Rayu account or BotFather), and',13,C.sub)+T(56,314,'whether the daemon is running.',13,C.sub);
    p0+=T(56,350,'Daemon offline → start rayu.',14,C.grn,700);
    p0+=T(56,382,'The four common causes are listed',12.5,C.mut)+T(56,400,'on the right — each has a fix.',12.5,C.mut);
    o.push(Part(0,p0,AC(36,54,320,356,16,C.blue)));
    let p1=R(390,54,310,166,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p1+=T(410,86,'Daemon offline',16.5,C.ink,700)+T(410,116,'rayu telegram status',13,C.cyan,600,'start',true)+T(410,144,'"Daemon offline" means no daemon',12.5,C.sub)+T(410,164,'is polling — messages go unanswered.',12.5,C.sub);
    p1+=pl(410,180,'fix: start rayu','#22412e','#91d6aa',12,true,'#3d634f');
    o.push(Part(1,p1,AC(390,54,310,166,14,C.cyan)));
    let p2=R(720,54,310,166,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p2+=T(740,86,'Pairing code expired',16.5,C.ink,700);
    p2+=R(740,100,66,28,'#2f2617',14,'stroke="#695a35"')+T(773,120,'10:00',13,C.amb,700,'middle',true)+T(818,120,'codes last ten minutes',12.5,C.sub);
    p2+=T(740,152,'rayu telegram disconnect --local-only',12,C.ice,600,'start',true);
    p2+=T(740,174,'then rayu telegram link again',12.5,C.ice,600,'start',true);
    p2+=T(740,200,'A fresh single-use code is printed.',12,C.mut);
    o.push(Part(2,p2,AC(720,54,310,166,14,C.amb)));
    let p3=R(390,236,310,166,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p3+=T(410,268,'Group chat',16.5,C.ink,700);
    p3+=Ci(424,298,10,'#3d3a46')+Ci(446,298,10,'#5a75aa')+Ci(435,286,10,'#222127','stroke="#87a7d7" stroke-width="2"')+Xx(472,300,11,C.red)+T(494,304,'private chats only',12.5,C.sub);
    p3+=T(410,334,'Only the linked private chat is answered.',12.5,C.mut)+T(410,354,'Groups, other chats and bots are ignored',12.5,C.mut)+T(410,374,'by design — never retry from a group.',12.5,C.mut);
    o.push(Part(3,p3,AC(390,236,310,166,14,'#9ca6de')));
    let p4=R(720,236,310,166,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p4+=T(740,268,'Approval missed',16.5,C.ink,700);
    p4+=R(740,282,124,30,'#222127',8,'stroke="#36333d"')+T(802,302,'Allow (stale)',12,C.mut,600,'middle')+T(880,302,'→ already closed',12.5,C.red,600);
    p4+=T(740,336,'The turn may have moved on. Send /status:',12.5,C.sub)+T(740,356,'if the session is idle, the tool already',12.5,C.sub)+T(740,376,'finished or the approval expired.',12.5,C.sub);
    o.push(Part(4,p4,AC(720,236,310,166,14,C.red)));
    return {h:436,svg:o.join('')};
  };

  S['services-telegram-remote-uninstall']=()=>{
    if(m){
      const o=[];
      let p0=R(12,18,336,108,'#1f1d23',12,'stroke="#36333d" stroke-width="1.5"');
      p0+=T(28,46,'Uninstall gate · OFF by default',15.5,C.ink,700)+R(28,58,96,44,'#201e24',22,'stroke="#36333d" stroke-width="2"')+Ci(50,80,18,'#3f3c48')+T(140,86,'OFF',20,C.mut,700)+T(28,120,'leave it off on a machine you care about',12,C.mut);
      o.push(Part(0,p0,AC(12,18,336,108,12,C.sub)));
      let p1=Ar(180,128,180,140,C.amb,2.5)+R(12,142,336,108,'#201d15',12,'stroke="#695a35" stroke-width="1.6"');
      p1+=T(28,170,'Enable it deliberately',15.5,C.ink,700)+R(228,156,96,44,'#22412e',22,'stroke="#3d634f" stroke-width="2"')+Ci(302,178,18,'#61be83')+Ck(296,178,11,'#16241e');
      p1+=T(28,198,'rayu telegram uninstall enable',12.5,C.amb,700,'start',true)+T(28,222,'status shows the gate; disable turns it off',12,C.sub);
      o.push(Part(1,p1,AC(12,142,336,108,12,C.amb)));
      let p2=Ar(180,252,180,264,C.sky,2.5)+R(12,266,336,108,'#1e2d3b',12,'stroke="#393742" stroke-width="1.6"');
      p2+=R(28,282,112,34,'#35323c',17)+T(84,305,'/uninstall',13.5,'#f5f3ef',700,'middle',true)+T(160,296,'from the private chat',13,C.ink,700)+T(160,318,'only when the gate is on',12.5,C.sub)+T(28,350,'the request reaches the host from the chat',12,C.sub);
      o.push(Part(2,p2,AC(12,266,336,108,12,C.sky)));
      let p3=Ar(180,376,180,388,C.red,2.5)+R(12,390,336,150,'#24181f',12,'stroke="#7a4351" stroke-width="1.6"');
      for(let i=0;i<11;i++)p3+=R(24+i*28,400,16,7,C.amb,2);
      p3+=T(28,436,'Confirm device',15.5,C.ink,700)+R(28,448,150,34,'#1b191e',8,'stroke="#7a4351"')+T(40,470,'device name',13,C.ice,600,'start',true)+R(186,448,142,34,'#1b191e',8,'stroke="#7a4351"')+T(198,470,'code',13,C.ice,600,'start',true);
      p3+=T(28,506,'device name + confirmation code required',12.5,C.sub)+T(28,526,'before anything is removed',12.5,C.mut);
      o.push(Part(3,p3,AC(12,390,336,150,12,C.red)));
      return {h:552,svg:o.join('')};
    }
    const o=[];
    let p0=R(36,60,320,190,'#1f1d23',14,'stroke="#36333d" stroke-width="1.6"');
    p0+=T(56,92,'Uninstall gate',16.5,C.ink,700)+T(56,118,'Remote uninstall is off by default',13,C.sub);
    p0+=R(56,136,120,52,'#201e24',26,'stroke="#36333d" stroke-width="2"')+Ci(82,162,21,'#3f3c48')+T(226,168,'OFF',22,C.mut,700,'start',true);
    p0+=T(56,218,'rayu telegram uninstall status',12.5,C.cyan,600,'start',true)+T(56,240,'leave it off on a machine you care about',12,C.mut);
    o.push(Part(0,p0,AC(36,60,320,190,14,C.sub)));
    let p1=Ar(360,150,386,150,C.amb,2.5)+R(390,60,320,190,'#201d15',14,'stroke="#695a35" stroke-width="1.6"');
    p1+=T(410,92,'Enable it deliberately',16.5,C.ink,700)+T(410,118,'an explicit opt-in on this host',13,C.sub);
    p1+=R(410,136,120,52,'#22412e',26,'stroke="#3d634f" stroke-width="2"')+Ci(504,162,21,'#61be83')+Ck(497,162,12,'#16241e')+T(580,168,'ON',22,C.grn,700,'start',true);
    p1+=T(410,218,'rayu telegram uninstall enable',12.5,C.amb,600,'start',true)+T(410,240,'disable it again any time',12,C.mut);
    o.push(Part(1,p1,AC(390,60,320,190,14,C.amb)));
    let p2=Ar(714,150,740,150,C.sky,2.5)+R(744,60,300,190,'#1e2d3b',16,'stroke="#393742" stroke-width="1.6"');
    p2+=R(764,82,92,146,'#1c1b20',18,'stroke="#393742" stroke-width="2"')+R(772,98,76,118,'#1a191e',10)+R(780,112,60,26,'#35323c',12)+T(810,129,'/uninstall',11.5,'#f5f3ef',700,'middle',true);
    p2+=T(876,110,'Send /uninstall',15.5,C.ink,700)+T(876,134,'from the private chat',13,C.sub)+T(876,158,'only when the gate is on',12.5,C.sub)+T(876,184,'then confirm the device',12.5,C.amb,600);
    o.push(Part(2,p2,AC(744,60,300,190,16,C.sky)));
    let p3=Ar(717,330,654,300,C.red,2.5)+R(390,276,654,134,'#24181f',14,'stroke="#7a4351" stroke-width="1.6"');
    for(let i=0;i<20;i++)p3+=R(404+i*31,285,18,8,C.amb,2);
    p3+=T(410,324,'Confirm the device before anything is removed',16,C.ink,700);
    p3+=R(410,338,216,34,'#1b191e',8,'stroke="#7a4351"')+T(424,360,'device name',13,C.ice,600,'start',true)+R(640,338,144,34,'#1b191e',8,'stroke="#7a4351"')+T(654,360,'code',13,C.ice,600,'start',true)+R(798,338,116,34,'#773846',8)+T(856,360,'Uninstall',13,'#f6d9dc',700,'middle');
    p3+=T(410,394,'naming the device plus a confirmation code is required before the managed CLI is removed',12.5,C.sub);
    o.push(Part(3,p3,AC(390,276,654,134,14,C.red)));
    return {h:440,svg:o.join('')};
  };

const FN=S[d&&d.id];
  if(FN){
    const r=FN();
    return {kind:'story-network hand-composed scenes v1 · api-explorer, provider-auth, ssh-bridges, telegram',svg:r.svg,height:r.h};
  }
  // generic fallback (keeps every record usable even if a new id appears)
  const nodes=(d&&d.nodes&&d.nodes.length)?d.nodes:[];
  const n=nodes.length;
  const outs=[];
  if(m){
    let y=18;
    for(let i=0;i<n;i++){
      const nd=nodes[i],col=[C.blue,C.cyan,C.vio,C.amb,C.pink,C.grn][i%6];
      let p=R(12,y,336,86,'#1f1d23',12,'stroke="'+col+'" stroke-width="1.5"');
      p+=Ci(40,y+28,15,'#1b191e','stroke="'+col+'" stroke-width="2"')+T(40,y+33,String(i),13,col,700,'middle',true);
      p+=T(66,y+28,nd.title||'',15,C.ink,700);
      const sub=Wrap(nd.subtitle||'',12.5,268);
      for(let k=0;k<sub.length&&k<2;k++)p+=T(66,y+50+k*18,sub[k],12.5,C.sub,500);
      outs.push(Part(i,p,AC(12,y,336,86,12,col)));
      y+=94;
    }
    return {kind:'story-network fallback v1',svg:outs.join(''),height:Math.max(220,y+6)};
  }
  let x=36,y=48;
  for(let i=0;i<n;i++){
    const nd=nodes[i],col=[C.blue,C.cyan,C.vio,C.amb,C.pink,C.grn][i%6];
    const w=n<=4?236:190;
    let p=R(x,y,w,120,'#1f1d23',12,'stroke="'+col+'" stroke-width="1.5"');
    p+=Ci(x+24,y+28,15,'#1b191e','stroke="'+col+'" stroke-width="2"')+T(x+24,y+33,String(i),13,col,700,'middle',true);
    p+=T(x+14,y+66,nd.title||'',15,C.ink,700);
    const sub=Wrap(nd.subtitle||'',12, w-24);
    for(let k=0;k<sub.length&&k<2;k++)p+=T(x+14,y+88+k*17,sub[k],12,C.sub,500);
    outs.push(Part(i,p,AC(x,y,w,120,12,col)));
    if(i<n-1)outs.push(Ar(x+w+4,y+60,x+w+16,y+60,col,2.5));
    x+=w+22; if(x+w>1044){x=36;y+=142;}
  }
  return {kind:'story-network fallback v1',svg:outs.join(''),height:Math.max(300,y+150)};
};

export default scene;
