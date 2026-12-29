/* Adapted from the RayuCode Field guide scene module "finance"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
var esc=u.esc,art=u.art,text=u.text,box=u.box;
var W=m?360:1080;
var C={ink:'#f5f3ef',mut:'#cdcac4',dim:'#a09c92',card:'#1e1d23',line:'#35323c',V:'#a18ce6',M:'#72cbbd',G:'#cea948',R:'#dd828f',S:'#5fa6c5',L:'#96c052',O:'#d3905a',P:'#d782af'};
function n(v){return Math.round(v*10)/10;}
function B(x,y,w,h,f,r,s){return box(n(x),n(y),n(w),n(h),f,r==null?12:r,s||'none');}
function L(x1,y1,x2,y2,c,w,dash){return '<line x1="'+n(x1)+'" y1="'+n(y1)+'" x2="'+n(x2)+'" y2="'+n(y2)+'" stroke="'+c+'" stroke-width="'+(w||2)+'" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';}
function P(d,c,w,f,dash){return '<path d="'+d+'" fill="'+(f||'none')+'" stroke="'+(c||'none')+'" stroke-width="'+(w==null?2:w)+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';}
function Ci(x,y,r,f,s,sw){return '<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(sw||2)+'"':'')+'/>';}
function AR(x,y,w,h,c,r,dash){return '<rect class="story-accent" x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" rx="'+(r==null?12:r)+'" fill="none" stroke="'+c+'" stroke-width="2"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';}
function AL(x1,y1,x2,y2,c,w,dash){return '<line class="story-accent" x1="'+n(x1)+'" y1="'+n(y1)+'" x2="'+n(x2)+'" y2="'+n(y2)+'" stroke="'+c+'" stroke-width="'+(w||2.5)+'" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';}
function AP(d,c,w,dash){return '<path class="story-accent" d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+(w||2.5)+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';}
function ACi(x,y,r,c,sw){return '<circle class="story-accent" cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" fill="none" stroke="'+c+'" stroke-width="'+(sw||2.5)+'"/>';}
function head(x,y,a,c,s){s=s||9;var lx=x-Math.cos(a)*s,ly=y-Math.sin(a)*s,nx=Math.cos(a+Math.PI/2)*s*0.55,ny=Math.sin(a+Math.PI/2)*s*0.55;return '<path d="M'+n(x)+' '+n(y)+' L'+n(lx+nx)+' '+n(ly+ny)+' L'+n(lx-nx)+' '+n(ly-ny)+' Z" fill="'+c+'"/>';}
function A(x1,y1,x2,y2,c,w,hd,dash){var a=Math.atan2(y2-y1,x2-x1),h=hd||8;return '<line x1="'+n(x1)+'" y1="'+n(y1)+'" x2="'+n(x2-Math.cos(a)*h*0.5)+'" y2="'+n(y2-Math.sin(a)*h*0.5)+'" stroke="'+c+'" stroke-width="'+(w||3)+'" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'+head(x2,y2,a,c,h);}
function tw(s,size,mono){s=String(s);var t=0;if(mono)return s.length*size*0.6;for(var i=0;i<s.length;i++){var ch=s.charAt(i);if(ch===' ')t+=0.3;else if("il.,:;|!'`".indexOf(ch)>=0)t+=0.28;else if('fjrt()[]-–'.indexOf(ch)>=0)t+=0.37;else if('mwMW'.indexOf(ch)>=0)t+=0.86;else if(ch>='A'&&ch<='Z')t+=0.68;else if(ch>='0'&&ch<='9')t+=0.57;else t+=0.53;}return t*size;}
function pillW(s,size,mono,pad){pad=pad==null?Math.round(size*0.6):pad;return Math.ceil(tw(s,size,mono)+pad*2);}
function T(x,y,w,h,label,size,fill,fg,stroke,mono,weight,r){return B(x,y,w,h,fill,r==null?Math.min(10,h/2):r,stroke||'none')+text(x+w/2,y+h/2+size*0.35,label,size,fg||C.ink,weight||700,'middle',!!mono);}
function pill(x,y,label,size,fill,fg,stroke,mono,weight){var w=pillW(label,size,mono),h=Math.round(size*1.8);return T(x,y,w,h,label,size,fill,fg,stroke,mono,weight);}
function chk(x,y,s,c,w){return P('M'+n(x)+' '+n(y+s*0.55)+' L'+n(x+s*0.36)+' '+n(y+s*0.88)+' L'+n(x+s)+' '+n(y),c,w||Math.max(2.5,s*0.2));}
function ex(x,y,s,c,w){w=w||Math.max(2.5,s*0.2);return L(x,y,x+s,y+s,c,w)+L(x+s,y,x,y+s,c,w);}
function coin(x,y,r,fill,ring){ring=ring||'#00000055';return Ci(x,y,r,fill,ring,2)+Ci(x,y,r*0.68,'none',ring,1.5)+P('M'+n(x)+' '+n(y-r*0.38)+' L'+n(x+r*0.34)+' '+n(y)+' L'+n(x)+' '+n(y+r*0.38)+' L'+n(x-r*0.34)+' '+n(y)+' Z',ring,1.5,ring);}
function G(i,inner){return '<g data-part="'+i+'">'+inner+'</g>';}
function fit(s,base,min,k,avail){var z=base;while(z>min&&tw(s,z,false)*k>avail)z-=0.5;return z;}
function headBlock(kick,title,sub,c){
  c=c||C.V;var ls=typeof sub==='string'?[sub]:sub,hx=m?18:28,av=W-hx*2;
  var o=L(hx,m?14:20,hx+(m?26:34),m?14:20,c,3)+text(hx,m?34:48,kick.toUpperCase(),m?11.5:13,c,800,'start',true)+text(hx,m?62:80,title,fit(title,m?23:31,m?15:24,1.1,av),C.ink,800);
  var sy=m?85:105;
  o+=text(hx,sy,ls[0],fit(ls[0],m?14:17,m?12.5:13.5,1.04,av),C.mut,500);
  for(var i=1;i<ls.length;i++)o+=text(hx,sy+i*(m?19:23),ls[i],fit(ls[i],m?14:17,m?12.5:13.5,1.04,av),C.mut,500);
  return o;
}
function note(x,y,w,h,s,c,size,lines){var o=B(x,y,w,h,'#1d1c22',12,'#322f39')+text(x+16,y+22,s,size||14.5,c||C.mut,500);for(var i=1;i<lines.length;i++)o+=text(x+16,y+22+i*20,lines[i],size||14.5,c||C.mut,500);return o;}
var SC={};

/* ============ CH 18 — TEAMS & PLANS ============ */

SC['buy-a-team-plan']=function(){
  if(!m){
    var s=headBlock('Team plan · how the pool opens','The team pool opens','Creating a team is free; the pool stays empty until the owner buys a plan.',C.V);
    s+=G(0,B(392,196,296,200,'#1d1c21',20,'#403d49')+AR(392,196,296,200,C.mut,20,'8 7')+text(412,226,'SHARED POOL',13,C.mut,700,'start',true)+text(672,226,'0 credits · empty',15,C.mut,700,'end'));
    s+=G(1,B(440,138,200,52,C.V,14)+AR(440,138,200,52,C.V,14)+text(540,171,'TEAM PLAN',16,'#1e1c22',800,'middle',true)+text(424,171,'owner buys',16,C.mut,600,'end')+A(540,193,540,240,C.V,3.5,9)
      +B(404,304,272,80,'#302d36',12,C.V)+AR(404,304,272,80,C.V,12)+text(540,350,'plan allowance seeded',17,C.ink,700,'middle'));
    s+=G(2,B(28,280,250,124,C.card,16,C.line)+AR(28,280,250,124,C.G,16)+art('coins',44,300,52)+text(108,316,"Owner's wallet",19,C.ink,700)+text(108,340,'unspent plan + PAYG',14.5,C.mut)
      +P('M278 330 H 332 V 272 H 396',C.G,3.5)+head(404,272,0,C.G,9)+text(332,262,'moves in',15,C.G,700,'middle')
      +B(404,244,272,56,'#302a19',12,C.G)+AR(404,244,272,56,C.G,12)+text(540,278,'owner credit joins the pool',16,C.G,700,'middle'));
    s+=G(3,A(688,300,730,300,C.M,3.5,9)+B(736,196,316,200,C.card,18,C.line)+AR(736,196,316,200,C.M,18)+text(756,230,'Members get a share',18,C.ink,800)+text(756,254,'even split by default',15,C.M,600)
      +[0,1,2].map(function(j){var cy=290+j*30,ch='ABC'.charAt(j);return Ci(770,cy,11,C.M)+text(770,cy+5,ch,14,'#112824',800,'middle')+text(792,cy+5,'Member '+ch,15,C.ink,500)+B(884,cy-6,146,12,C.M,6);}).join('')
      +text(756,382,'pool ÷ member count',14,C.dim,500));
    s+=G(4,B(28,420,1024,68,'#1f1e24',16,C.L)+AR(28,420,1024,68,C.L,16)+art('layers',44,430,48)+text(110,448,'Plan features unlock',20,C.ink,800)+text(110,474,"every active member gets the plan's features and models — even members on Free",16,C.mut)+T(864,438,170,34,'all members',15,'#242c21',C.L,C.L,false,700,17));
    return {k:'finance-pool-opening',h:505,s:s};
  }
  var s=headBlock('Team plan · how the pool opens','The team pool opens',['Free to create — the pool starts empty.','Buying a plan seeds it + owner credit.'],C.V);
  s+=G(0,B(20,128,320,78,'#1d1c21',14,'#403d49')+AR(20,128,320,78,C.mut,14,'7 6')+art('user',32,140,40)+text(84,158,'TEAM CREATED · FREE',13,C.mut,700,'start',true)+text(84,184,'Pool = 0 credits · empty',16.5,C.ink,700));
  s+=G(1,B(20,222,142,92,C.V,14)+AR(20,222,142,92,C.V,14)+text(34,252,'TEAM PLAN',14.5,'#1e1c22',800,'start',true)+text(34,278,'owner buys',15,'#1e1c22',600)+text(34,298,'seeds the pool',14,'#242329',600)
    +A(162,268,194,268,C.V,3.5,9)+B(196,222,144,92,'#302d36',14,C.V)+AR(196,222,144,92,C.V,14)+text(210,258,'Plan allowance',15,C.ink,700)+text(210,282,'seeded for the',15,C.mut)+text(210,302,'new period',15,C.mut));
  s+=G(2,B(20,330,144,104,C.card,14,C.line)+AR(20,330,144,104,C.G,14)+art('coins',32,340,36)+text(32,398,"Owner's wallet",15,C.ink,700)+text(32,418,'unspent credit',14,C.mut)
    +A(164,382,194,382,C.G,3.5,9)+B(196,330,144,104,'#302a19',14,C.G)+AR(196,330,144,104,C.G,14)+text(210,366,'Owner credit',15.5,C.ink,700)+text(210,388,'joins the',15,C.G,600)+text(210,408,'team pool',15,C.G,600));
  s+=G(3,B(20,450,320,148,C.card,14,C.line)+AR(20,450,320,148,C.M,14)+text(36,480,'Members get a share',17,C.ink,800)+text(36,502,'even split by default',14,C.M,600)
    +[0,1,2].map(function(j){var cy=524+j*20,ch='ABC'.charAt(j);return Ci(48,cy,9,C.M)+text(48,cy+4.5,ch,13,'#112824',800,'middle')+text(66,cy+5,'Member '+ch,14,C.ink,500)+B(196,cy-5,128,10,C.M,5);}).join('')
    +text(36,588,'pool ÷ member count',14,C.dim,500));
  s+=G(4,B(20,614,320,160,'#1f1e24',14,C.L)+AR(20,614,320,160,C.L,14)+art('layers',32,626,42)+text(84,646,'Plan features unlock',17.5,C.ink,800)+text(36,682,'Every active member gets the',15,C.mut)+text(36,704,"plan's features and models —",15,C.mut)+text(36,726,'even if their own plan is Free.',15,C.mut)+T(36,744,150,22,'personal OR team',13.5,'#242c21',C.L,C.L,false,700,11));
  return {k:'finance-pool-opening',h:786,s:s};
};

SC['when-a-team-plan-ends']=function(){
  if(!m){
    var s=headBlock('Team plan · when the period ends','When a team plan ends',"No auto-renewal: the allowance clears, the owner's unspent transfer returns, team PAYG stays.",C.R);
    s+=G(0,B(28,152,600,40,'#302d36',20,C.V)+AR(28,152,600,40,C.V,20)+text(48,178,'purchased period',16,C.ink,700)+text(612,178,'no auto-renew',15,C.R,700,'end')+AL(632,138,632,206,C.R,3,'5 5')+art('clock',652,146,48)+text(716,170,'Period ends',19,C.ink,800)+text(716,194,'payment is one-shot',15,C.mut));
    s+=G(1,B(28,232,248,150,C.card,16,C.line)+AR(28,232,248,150,C.R,16)+text(44,260,'Team allowance clears',17,C.ink,800)
      +B(44,276,216,78,'#271f28',10,C.R)+P('M44 306 Q 70 294 96 306 T 148 306 T 200 306 T 260 306',C.R,2,'none','5 5')+text(152,326,'remaining allowance',15,C.mut,600,'middle')+text(152,346,'+ quotas → cleared',15,C.R,700,'middle'));
    s+=G(2,B(292,232,304,150,C.card,16,C.line)+AR(292,232,304,150,C.M,16)+text(308,260,'Owner credit returns',17,C.ink,800)+art('coins',308,282,44)+text(364,304,'unspent transfer',15,C.mut)+text(364,328,'returns as personal credit',14.5,C.M,700)+text(308,368,'capped by what remains',13.5,C.dim));
    s+=G(3,B(612,232,224,150,C.card,16,C.line)+AR(612,232,224,150,C.V,16)+text(626,260,'Personal plans resume',16.5,C.ink,800)+chk(628,280,12,C.V)+text(648,292,'Owner: old plan restored',14.5,C.ink,500)+text(648,312,'to original end, or Free',13.5,C.mut)+chk(628,328,12,C.V)+text(648,340,'Members: own plans return',14.5,C.ink,500));
    s+=G(4,B(852,136,200,246,'#242116',16,C.G)+AR(852,136,200,246,C.G,16)+art('database',866,150,44)+text(866,230,'Team PAYG is kept',16.5,C.G,800)+text(866,262,'separate balance',15,C.ink,500)+text(866,288,'never expires',15,C.G,700)+text(866,314,'survives plan ending',14.5,C.mut)+text(866,340,'not part of the',14,C.dim)+text(866,360,"owner's transfer",14,C.dim));
    s+=note(28,408,1024,54,'After expiry the team is unfunded — buy a plan again to restore credit. (Renewing an active plan early carries unused credit forward.)',C.mut,14.5,1);
    return {k:'finance-plan-sunset',h:478,s:s};
  }
  var s=headBlock('Team plan · when the period ends','When a team plan ends',['No auto-renewal. The allowance clears,','owner credit returns, team PAYG stays.'],C.R);
  s+=G(0,B(20,138,140,28,'#302d36',14,C.V)+AR(20,138,140,28,C.V,14)+text(32,157,'purchased period',13.5,C.ink,700)+AL(164,128,164,178,C.R,3,'5 5')+text(176,150,'EXPIRED',14,C.R,800,'start',true)+text(176,172,'no auto-renew',14,C.mut)+art('clock',300,134,40));
  s+=G(1,B(20,206,320,124,C.card,14,C.line)+AR(20,206,320,124,C.R,14)+text(36,234,'Team allowance clears',17,C.ink,800)+B(36,250,288,58,'#271f28',10,C.R)+P('M36 274 Q 64 262 92 274 T 148 274 T 204 274 T 260 274 T 316 274',C.R,2,'none','5 5')+text(48,284,'remaining allowance',15,C.mut,600)+text(48,302,'+ member quotas → cleared',14.5,C.R,700));
  s+=G(2,B(20,344,320,110,C.card,14,C.line)+AR(20,344,320,110,C.M,14)+text(36,372,'Owner credit returns',17,C.ink,800)+art('coins',34,390,40)+text(88,402,'unspent transfer →',15,C.mut)+text(88,424,'personal credit',15,C.M,700)+text(236,402,'capped by',13.5,C.dim)+text(236,420,'what remains',13.5,C.dim));
  s+=G(3,B(20,468,320,120,C.card,14,C.line)+AR(20,468,320,120,C.V,14)+text(36,496,'Personal plans resume',17,C.ink,800)+chk(38,516,12,C.V)+text(58,528,'Owner: old plan restored to its',14.5,C.ink,500)+text(58,548,'original end — or Free.',14.5,C.mut)+chk(38,564,12,C.V)+text(58,576,'Members: back to their own plans.',14.5,C.ink,500));
  s+=G(4,B(20,602,320,128,'#242116',14,C.G)+AR(20,602,320,128,C.G,14)+text(36,630,'Team PAYG is kept',17,C.G,800)+text(36,658,'Separate balance, never expires,',15,C.ink,500)+text(36,680,'survives the plan ending.',15,C.ink,500)+text(36,704,"Not part of the owner's transfer.",14.5,C.mut));
  s+=B(20,744,320,52,'#1d1c22',12,'#322f39')+text(34,766,'After expiry: buy a plan again. Renewing',13.5,C.mut)+text(34,784,'early instead carries unused credit forward.',13.5,C.mut);
  return {k:'finance-plan-sunset',h:808,s:s};
};

SC['how-a-request-is-paid']=function(){
  if(!m){
    var s=headBlock('Credits & limits · spending order','How a request is paid','Plan credits first, then PAYG for the rest. If both fall short, the request is refused up front.',C.V);
    s+=G(0,A(334,182,362,182,C.mut,3,8)+B(28,136,302,110,C.card,14,C.line)+AR(28,136,302,110,C.V,14)+art('server',42,148,44)+text(98,168,'Request arrives',19,C.ink,800)+text(98,190,'cost checked up front',14.5,C.mut)+pill(42,212,'checked before spending',13.5,'#222127',C.V,C.V));
    s+=G(1,A(732,191,712,191,C.V,3.5,9)+A(536,248,536,270,C.V,3,8)+B(366,136,340,110,'#222127',14,C.V)+AR(366,136,340,110,C.V,14)+text(384,198,'1',32,C.V,800)+text(418,170,'Plan credits first',19,C.ink,800)+text(418,196,"this period's allowance is",14.5,C.mut)+text(418,218,'drawn down to zero first',14.5,C.mut)
      +B(736,136,316,110,C.card,14,C.line)+AR(736,136,316,110,C.V,14)+B(752,158,92,62,'#1f1d23',10,C.V)+B(758,190,80,24,'#3e3b46',6)+text(798,176,'plan',13,C.mut,600,'middle')+text(862,174,'this period',13.5,C.dim)+text(862,196,'resets at renewal',14,C.ink,500)+text(862,218,"unused doesn't",14,C.mut)+text(862,238,'roll over',14,C.mut));
    s+=G(2,A(732,317,712,317,C.G,3.5,9)+B(366,262,340,110,'#25251c',14,C.G)+AR(366,262,340,110,C.G,14)+text(384,324,'2',32,C.G,800)+text(418,296,'PAYG covers the rest',19,C.ink,800)+text(418,322,"whatever the plan couldn't cover",14.5,C.mut)+text(418,344,'comes from the permanent wallet',14.5,C.mut)
      +B(736,262,316,110,C.card,14,C.line)+AR(736,262,316,110,C.G,14)+art('coins',750,274,46)+text(808,298,'PAYG wallet',18,C.ink,800)+text(808,322,'permanent top-up credits',14.5,C.mut)+text(808,344,'never merges with plan credits',14,C.mut));
    s+=G(3,A(536,373,536,385,C.R,3,8)+B(366,388,340,72,'#281e24',14,C.R)+AR(366,388,340,72,C.R,14)+text(384,434,'3',30,C.R,800)+text(418,418,'Shortfall is refused',19,C.ink,800)+text(418,442,'no half-funded calls · 0 credits spent',14.5,C.mut)
      +B(28,388,302,72,C.card,14,C.line)+AR(28,388,302,72,C.R,14)+art('shield',40,398,46)+text(98,414,'Shortfall check',17.5,C.ink,800)+text(98,438,'plan + PAYG < cost → refuse',14,C.mut));
    s+=B(28,474,1024,36,'#1d1c22',10,'#322f39')+text(44,498,'The split happens inside one request, yet both balances together must cover the full cost — otherwise nothing is spent.',14.5,C.mut);
    return {k:'finance-split-payment',h:520,s:s};
  }
  var s=headBlock('Credits & limits · spending order','How a request is paid',['Plan credits first, then PAYG. If both fall','short, the request is refused up front.'],C.V);
  s+=G(0,B(20,126,320,88,C.card,14,C.line)+AR(20,126,320,88,C.V,14)+art('server',32,138,42)+text(86,156,'Request arrives',18,C.ink,800)+text(86,180,'cost checked up front',14.5,C.mut)+text(32,202,'checked before any spending',13.5,C.V,600));
  s+=G(1,B(20,228,320,110,'#222127',14,C.V)+AR(20,228,320,110,C.V,14)+text(34,270,'1',28,C.V,800)+text(68,258,'Plan credits first',18,C.ink,800)+text(36,288,"This period's allowance is",14.5,C.mut)+text(36,310,'drawn down to zero first.',14.5,C.mut)+B(270,258,52,48,'#1f1d23',8,C.V)+B(275,284,42,17,'#3e3b46',4));
  s+=G(2,B(20,350,320,110,'#25251c',14,C.G)+AR(20,350,320,110,C.G,14)+text(34,392,'2',28,C.G,800)+text(68,380,'PAYG covers the rest',18,C.ink,800)+text(36,410,"Whatever the plan couldn't cover",14.5,C.mut)+text(36,432,'comes from permanent PAYG.',14.5,C.mut)+art('coins',278,394,44)+text(36,452,'A separate wallet that never merges.',13.5,C.dim));
  s+=G(3,B(20,472,320,110,'#281e24',14,C.R)+AR(20,472,320,110,C.R,14)+art('shield',32,488,42)+text(88,504,'Shortfall → refused',18,C.ink,800)+text(88,528,'if plan + PAYG < cost',14.5,C.mut)+text(36,564,'No half-funded calls. Nothing is spent.',14,C.R,600));
  s+=B(20,598,320,88,'#1d1c22',12,'#322f39')+text(34,624,'One request can draw from both balances,',14,C.mut)+text(34,646,'but together they must cover its cost.',14,C.mut)+text(34,668,'Otherwise it is refused — 0 credits spent.',14,C.mut);
  return {k:'finance-split-payment',h:702,s:s};
};

SC['limits-on-hosted-traffic']=function(){
  var cols=[C.V,C.S,C.M,C.O,C.P];
  if(!m){
    var s=headBlock('Credits & limits · hosted traffic','Five gates on hosted traffic',"Hosted requests pass an allowance, pacing caps, Free's daily turns and a stream cap — each can say when to retry.",C.S);
    s+=G(0,B(28,134,1024,64,C.card,16,C.line)+AR(28,134,1024,64,C.S,16)+art('api',42,142,44)+text(98,160,'Hosted request',20,C.ink,800)+text(98,183,'Rayu account across CLI, Desktop and VS Code — or RAYU_API_KEY',15,C.mut)+T(824,150,212,32,'every hosted call',14,'#1f2d38',C.S,C.S,false,700,16));
    var gx=[28,233,438,643,848],subs=[['The money limit for','this period · resets','at each renewal'],['Billable usage since','Mon 00:00 UTC · resets','at that mark'],['5% of the weekly cap,','rolling 5-hour window','· oldest spend ages out'],['50 turns per UTC day ·','resets at midnight UTC','· Free only'],['50 streams at once','per account · over the','cap costs nothing']];
    var titles=['Plan allowance','Weekly pacing cap','Session cap','Free daily cap','Concurrent streams'];
    for(var k=0;k<5;k++){
      var x=gx[k],c=cols[k],g='';
      g+=B(x,220,204,248,C.card,16,C.line)+AR(x,220,204,248,c,16)+text(x+14,244,'GATE '+(k+1),12,c,700,'start',true);
      if(k===0){g+=B(x+50,256,104,56,'#1f1d23',10,c)+P('M'+(x+56)+' 292 Q '+(x+74)+' 280 '+(x+92)+' 292 T '+(x+128)+' 292 T '+(x+148)+' 292',c,3)+text(x+102,336,'resets at renewal',13.5,c,600,'middle');}
      if(k===1){for(var j=0;j<7;j++)g+=B(x+26+j*22,270,18,22,j===0?c:'#302e37',5);g+=text(x+26,318,'Mon 00:00 UTC',13.5,c,600);g+=text(x+102,338,'resets every Monday',13.5,C.mut,500,'middle');}
      if(k===2){g+=Ci(x+102,288,34,'none','#393741',9)+P('M'+(x+102)+' '+(288-34)+' A34 34 0 0 1 '+(x+102+34*Math.sin(0.314))+' '+(288-34*Math.cos(0.314))+' L'+(x+102)+' 288 Z',c,0,c)+text(x+102,294,'5%',15,c,800,'middle')+text(x+102,338,'5-hour rolling window',13.5,c,600,'middle');}
      if(k===3){for(var r=0;r<5;r++)for(var q=0;q<10;q++)g+=Ci(x+46+q*13,262+r*13,2.8,c);g+=text(x+102,338,'50 turns / UTC day',13.5,c,600,'middle');}
      if(k===4){for(var r2=0;r2<5;r2++){g+=L(x+24,262+r2*16,x+128,262+r2*16,'#312f38',6);if(r2<3)g+=L(x+30,262+r2*16,x+30+40+r2*14,262+r2*16,c,6);}g+=text(x+150,292,'50',25,c,800)+text(x+150,312,'live',13,C.mut,600);}
      g+=text(x+14,374,titles[k],18,C.ink,800);
      for(var l=0;l<subs[k].length;l++)g+=text(x+14,398+l*20,subs[k][l],13.5,C.mut,500);
      s+=G(k+1,g);
    }
    for(var a=0;a<4;a++)s+=P('M'+(gx[a]+207)+' 292 L'+(gx[a]+213)+' 300 L'+(gx[a]+207)+' 308',C.dim,2.5);
    s+=text(28,492,'Pacing only delays spending, never shrinks the allowance. On a team, both pacing windows apply per member.',15,C.mut);
    return {k:'finance-checkpoint-strip',h:510,s:s};
  }
  var s=headBlock('Credits & limits · hosted traffic','Five gates on hosted traffic',['Hosted calls pass an allowance, two pacing','caps, daily turns and a stream limit.'],C.S);
  s+=G(0,B(20,126,320,80,C.card,14,C.line)+AR(20,126,320,80,C.S,14)+art('api',30,140,40)+text(82,156,'Hosted request',18,C.ink,800)+text(82,180,'OAuth apps or RAYU_API_KEY',14.5,C.mut)+text(82,198,'every hosted call passes below',13,C.dim));
  var ys=[218,335,452,569,686];
  var mt=['Plan allowance','Weekly pacing cap','Session cap','Free daily cap · 50','50 live streams'];
  var ms=[['This period\'s credits;','resets at renewal.'],['Usage since Mon 00:00','UTC; resets Monday.'],['5% of weekly, rolling','5-hour window.'],['50 turns per UTC day;','resets midnight UTC.'],['50 simultaneous per','account · refused = free.']];
  for(var k=0;k<5;k++){
    var y=ys[k],c=cols[k],g=B(20,y,320,107,C.card,14,C.line)+AR(20,y,320,107,c,14);
    if(k===0)g+=B(36,y+22,72,48,'#1f1d23',8,c)+P('M41 '+(y+50)+' Q 50 '+(y+40)+' 59 '+(y+50)+' T 77 '+(y+50)+' T 95 '+(y+50)+' T 103 '+(y+50),c,2.5)+text(72,y+90,'resets',13,c,600,'middle');
    if(k===1){for(var j=0;j<7;j++)g+=B(32+j*12,y+34,10,20,j===0?c:'#302e37',3);g+=text(72,y+76,'Mon 00:00',12.5,c,600,'middle');g+=text(72,y+92,'UTC',12.5,C.mut,500,'middle');}
    if(k===2){g+=Ci(72,y+48,26,'none','#393741',8)+P('M72 '+(y+48-26)+' A26 26 0 0 1 '+(72+26*Math.sin(0.314))+' '+(y+48-26*Math.cos(0.314))+' L72 '+(y+48)+' Z',c,0,c)+text(72,y+53,'5%',14,c,800,'middle')+text(72,y+92,'5h rolling',12.5,c,600,'middle');}
    if(k===3){for(var r=0;r<5;r++)for(var q=0;q<10;q++)g+=Ci(36+q*8.6,y+22+r*9,2,c);g+=text(72,y+90,'50 / UTC day',12.5,c,600,'middle');}
    if(k===4){for(var r2=0;r2<3;r2++){g+=L(32,y+30+r2*16,82,y+30+r2*16,'#312f38',6);if(r2<2)g+=L(36,y+30+r2*16,60+r2*8,y+30+r2*16,c,6);}g+=text(102,y+52,'50',21,c,800,'middle')+text(102,y+72,'live',12.5,C.mut,600,'middle');}
    g+=text(132,y+28,mt[k],16.5,C.ink,800);
    g+=text(132,y+52,ms[k][0],14,C.mut)+text(132,y+72,ms[k][1],14,C.mut);
    g+=text(132,y+94,['paid plans','paid plans','paid plans','Free only','all accounts'][k],12.5,c,600);
    s+=G(k+1,g);
  }
  return {k:'finance-checkpoint-strip',h:806,s:s};
};
SC['how-a-turn-is-charged']=function(){
  var cols=[C.V,C.S,C.G,C.O,C.M];
  if(!m){
    var s=headBlock('Token billing · one turn','How one hosted turn is charged','Check balance → real usage → price four buckets → ÷ 1,000,000 → bill the actual charge, never the estimate.',C.V);
    s+=B(28,132,1024,300,'#1e1d22',14,'#33303a');
    for(var j=1;j<5;j++)s+=L(28+j*205,150,28+j*205,416,'#36343e',1.5,'4 6');
    var xs=[28,233,438,643,848],kicks=['CHECK','USAGE','PRICE','ROUND','BILL'];
    var titles=['Balance covers it','Model responds','Price four buckets','Divide & round','Final actual charge'];
    var bodies=[['Request checked before','it starts — a hold on','your balance, not a bill.'],['Reports actual token','usage in four buckets —','the real split.'],['Each bucket × its own','credits-per-1M rate —','an absolute price.'],['Sum ÷ 1,000,000, kept','to six decimals; ties','round half-up.'],['Billed on real usage,','never the estimate;','failed requests cost 0.']];
    var icons=['shield','model','chart','code','checks'];
    for(var k=0;k<5;k++){
      var x=xs[k],cx=x+102,c=cols[k],g=AR(x+10,144,184,276,c,12,'5 6')+text(x+22,182,''+(k+1),30,c,800)+text(x+52,178,kicks[k],11.5,c,700,'start',true)+art(icons[k],x+72,196,60)+text(cx,286,titles[k],17.5,C.ink,800,'middle');
      for(var l=0;l<3;l++)g+=text(cx,310+l*21,bodies[k][l],14,C.mut,500,'middle');
      if(k===0){var pw=pillW('held, not billed',13.5);g+=T(cx-pw/2,364,pw,26,'held, not billed',13.5,'#222127',c,c,false,700,13);g+=text(cx,410,'not charged yet',13,C.dim,600,'middle');}
      if(k===1){var pw1=pillW('actual usage',13.5);g+=T(cx-pw1/2,362,pw1,26,'actual usage',13.5,'#1b2b2f',c,c,false,700,13);g+=[10,20,16,8].map(function(hh,ii){return B(cx-42+ii*24,406-hh,14,hh,cols[ii],3);}).join('');}
      if(k===2){['× rIn','× rOut','× rRead','× rWrite'].forEach(function(lb,ii){g+=T(cx-80+(ii%2)*78,362+Math.floor(ii/2)*30,76,24,lb,12.5,'#252319',C.G,'#534b2c',false,700,8);});}
      if(k===3){var pw3=pillW('Σ ÷ 1,000,000',14.5,true);g+=T(cx-pw3/2,364,pw3,28,'Σ ÷ 1,000,000',14.5,'#26211b',c,c,true,700,12);g+=text(cx,410,'0.000001 credit precision',12.5,C.dim,600,'middle');}
      if(k===4){g+=B(cx-82,362,164,42,'#1f312d',8,c)+text(cx,389,'BILLED: ACTUAL',15,c,800,'middle',true)+text(cx,414,'failed = 0 credits',13,C.mut,600,'middle');}
      s+=G(k,g);
    }
    s+=text(28,458,"The up-front check only ensures coverage; the charge that lands always uses the provider's reported usage.",16,C.mut)+text(28,484,'A tiny turn costs a tiny fraction of a credit — nothing is rounded up to a whole credit.',15,C.dim);
    return {k:'finance-metered-receipt',h:504,s:s};
  }
  var s=headBlock('Token billing · one turn','How one hosted turn is charged',['Check balance → real usage → four rates','→ ÷ 1,000,000 → bill the actual charge.'],C.V);
  var data=[['Balance covers it','Request checked before it starts —','a hold on balance, not a bill yet.','held, not billed'],['Model responds','Reports actual token usage for','each of the four buckets.','actual usage'],['Price four buckets','Each bucket × its own per-1M rate','— an absolute price, not a multiplier.','× rIn  × rOut  × rRead  × rWrite'],['Divide & round','Sum ÷ 1,000,000, kept to six','decimals; ties round half-up.','Σ ÷ 1,000,000 → 6 dp'],['Final actual charge','Billed on actual usage, never the','estimate; failed requests cost 0.','BILLED: ACTUAL · fail = 0']];
  var mic=['shield','model','chart','code','checks'];
  for(var q=0;q<5;q++){
    var y=128+q*132,c=cols[q],g=B(20,y,320,122,C.card,14,C.line)+AR(20,y,320,122,c,14)+Ci(46,y+28,15,c)+text(46,y+33,''+(q+1),15,'#19181d',800,'middle')+art(mic[q],262,y+12,42)+text(72,y+34,data[q][0],17,C.ink,800)+text(36,y+64,data[q][1],14,C.mut)+text(36,y+84,data[q][2],14,C.mut);
    var pw2=pillW(data[q][3],q===2?12:12.5,q===3||q===4);
    g+=T(36,y+94,Math.min(pw2,288),24,data[q][3],q===2?12:12.5,'#1f1d23',c,c,q===3||q===4,700,9);
    s+=G(q,g);
  }
  s+=text(20,796,'The up-front check only ensures coverage; the bill uses',13.5,C.mut)+text(20,816,"the provider's reported usage — never an estimate.",13.5,C.mut);
  return {k:'finance-metered-receipt',h:830,s:s};
};

SC['four-token-buckets']=function(){
  if(!m){
    var s=headBlock('Token billing · the four buckets','Four token buckets, one summed charge','Every hosted response reports real usage in four buckets — each priced at its own per-1M rate, then summed.',C.S);
    s+=G(0,B(390,132,300,68,'#211f25',14,C.S)+AR(390,132,300,68,C.S,14)+art('model',400,140,44)+text(452,158,'Hosted response',18.5,C.ink,800)+text(452,180,'reports actual token usage',14.5,C.mut)+A(540,203,540,226,C.S,3.5,9)
      +P('M430 236 L650 236 L568 322 L568 350 L512 350 L512 322 Z','#393742',2.5,'#222127')+text(540,266,'× each bucket\'s own rate',14,C.mut,600,'middle')+text(540,314,'summed',14,C.mut,600,'middle')+L(540,350,540,362,C.M,7)
      +B(420,364,240,58,'#1a2925',12,C.M)+AR(420,364,240,58,C.M,12)+text(540,390,'one summed charge',16.5,C.M,800,'middle')+text(540,410,'usage × each rate, then summed',13.5,C.mut,500,'middle'));
    s+=G(1,A(354,190,436,242,C.S,3.5,9)+B(28,142,326,100,'#1f1e23',14,C.S)+AR(28,142,326,100,C.S,14)+art('document',40,152,42)+text(94,168,'Fresh input',18.5,C.ink,800)+text(94,190,'Fresh prompt tokens — cache miss',14.5,C.mut)+T(94,202,74,24,'× rIn',13.5,'#1c2c33',C.S,C.S,false,700,9));
    s+=G(2,A(726,190,644,242,C.M,3.5,9)+B(726,142,326,100,'#192525',14,C.M)+AR(726,142,326,100,C.M,14)+art('chat',738,152,42)+text(792,168,'Output tokens',18.5,C.ink,800)+text(792,190,'Completion tokens the model wrote',14.5,C.mut)+T(792,202,84,24,'× rOut',13.5,'#162424',C.M,C.M,false,700,9));
    s+=G(3,A(354,314,468,292,C.V,3.5,9)+B(28,262,326,100,'#222127',14,C.V)+AR(28,262,326,100,C.V,14)+art('database',40,272,42)+text(94,288,'Cache reads',18.5,C.ink,800)+text(94,310,'Prompt served from provider cache',14.5,C.mut)+T(94,322,96,24,'× rRead',13.5,'#222127',C.V,C.V,false,700,9));
    s+=G(4,A(726,314,612,292,C.G,3.5,9)+B(726,262,326,100,'#25251b',14,C.G)+AR(726,262,326,100,C.G,14)+art('upload',738,272,42)+text(792,288,'Cache writes',18.5,C.ink,800)+text(792,310,'Prefix written into the cache',14.5,C.mut)+T(792,322,94,24,'× rWrite',13.5,'#252319',C.G,C.G,false,700,9));
    s+=B(28,448,1024,38,'#1d1c22',10,'#322f39')+text(44,472,'Cache reads are the discount bucket: on DeepSeek V4 Pro they cost 100 per 1M — a tenth of fresh input.',15,C.mut);
    return {k:'finance-four-hoppers',h:500,s:s};
  }
  var s=headBlock('Token billing · the four buckets','Four token buckets, one charge',['Every hosted response reports real usage','in four buckets — each priced at its own','per-1M rate, then summed.'],C.S);
  s+=G(0,B(20,146,320,66,'#211f25',14,C.S)+AR(20,146,320,66,C.S,14)+art('model',30,154,40)+text(78,170,'Hosted response',17.5,C.ink,800)+text(78,194,'reports actual token usage',14,C.mut)+P('M136 212 L224 212 L192 236 L192 244 L168 244 L168 236 Z','#393742',2,'#222127')+B(20,246,320,48,'#1a2925',10,C.M)+AR(20,246,320,48,C.M,10)+text(180,269,'one summed charge',15.5,C.M,800,'middle')+text(180,287,'each bucket × its own rate, summed',12.5,C.mut,500,'middle'));
  var rows=[['Fresh input','Fresh prompt, cache miss —','the uncached part of the prompt.','× rIn',C.S,'#1f1e23','document'],['Output tokens','Completion tokens the model','generated in its reply.','× rOut',C.M,'#192525','chat'],['Cache reads','Prompt served from the','provider\'s prompt cache.','× rRead',C.V,'#222127','database'],['Cache writes','Prefix tokens written into','the cache when created.','× rWrite',C.G,'#25251b','upload']];
  for(var q=0;q<4;q++){
    var y=304+q*110,r=rows[q],c=r[4],g=B(20,y,320,102,C.card,14,C.line)+AR(20,y,320,102,c,14)+art(r[6],32,y+14,42)+text(86,y+30,r[0],17,C.ink,800)+text(86,y+52,r[1],14,C.mut)+text(86,y+72,r[2],14,C.mut);
    var pw=pillW(r[3],13.5);
    g+=T(238,y+12,pw,22,r[3],13,r[5],c,c,false,700,8);
    s+=G(q+1,g);
  }
  s+=text(20,768,'Cache reads are discounted — about a tenth',13.5,C.mut)+text(20,787,'of fresh input on DeepSeek V4 Pro.',13.5,C.mut);
  return {k:'finance-four-hoppers',h:800,s:s};
};

/* ============ CH 21 helpers will follow ============ */
/* ============ TEAM & POLICY SCENES ============ */

SC['local-payment-activation']=function(){
  if(!m){
    var s=headBlock('Policies · local payments','Pay locally, activate after verification','Pay with the local methods offered at checkout — a subscription activates only after RayuCode verifies the payment.',C.S);
    var xs=[28,230,432,634,836],cols=[C.V,C.S,C.M,C.L,C.G];
    s+=A(218,205,228,205,C.dim,2.5,7)+A(420,205,430,205,C.dim,2.5,7)+A(622,205,632,205,C.dim,2.5,7)+A(824,205,834,205,C.dim,2.5,7);
    s+=G(0,AR(28,146,188,118,C.V,14)+B(28,146,188,118,'#212026',14,C.V)+text(42,170,'CHECKOUT',12,C.V,700,'start',true)+B(42,182,160,20,'#312f38',5)+text(52,197,'selected plan',12.5,C.ink,600)+B(42,208,104,20,'#312e38',5)+text(52,223,'discount first',12.5,C.M,600)+text(156,223,'shown',12.5,C.dim,500)+text(28,304,'Choose a plan',18.5,C.ink,800)+text(28,328,'Plan, discounts and',14.5,C.mut)+text(28,348,'promos are shown before',14.5,C.mut)+text(28,368,'you confirm payment.',14.5,C.mut)+T(28,386,118,24,'shown first',13,'#222127',C.V,C.V,false,700,9));
    s+=G(1,AR(230,146,188,118,C.S,14)+B(230,146,188,118,'#1d1c22',14,C.S)+art('coins',242,158,40)+[0,1,2,3,4].map(function(r){return [0,1,2,3,4].map(function(q){return ((r*3+q*5+r*q)%3!==0)?B(342+q*11,164+r*11,8,8,C.ink,2):'';}).join('');}).join('')+text(244,234,'KHQR',16,C.S,800,'start',true)+text(244,252,'or card / local rail',12.5,C.mut)+text(230,304,'Pay at checkout',18.5,C.ink,800)+text(230,328,'Use a local method',14.5,C.mut)+text(230,348,'offered at checkout —',14.5,C.mut)+text(230,368,'KHQR where available.',14.5,C.mut)+T(230,386,110,24,'local rail',13,'#1c2c33',C.S,C.S,false,700,9));
    s+=G(2,AR(432,146,188,118,C.M,14)+B(432,146,188,118,'#201e24',14,C.M)+art('shield',462,170,68)+Ci(534,228,15,C.M)+chk(527,221,15,'#112824',3.5)+text(526,258,'verified by RayuCode',13,C.M,600,'middle')+text(432,304,'Payment verified',18.5,C.ink,800)+text(432,328,'RayuCode or its payment',14.5,C.mut)+text(432,348,'provider confirms the',14.5,C.mut)+text(432,368,'payment first.',14.5,C.mut)+T(432,386,150,24,'screenshot ≠ activation',12.5,'#192925',C.M,C.M,false,700,9));
    s+=G(3,AR(634,146,188,118,C.L,14)+B(634,146,188,118,'#1a2925',14,C.L)+B(666,190,104,44,'#2e544a',22,C.L)+Ci(748,212,16,C.L)+text(686,217,'ON',14,'#0e1f1a',800)+text(718,258,'paid benefits begin',13.5,C.M,600,'middle')+text(634,304,'Benefits activate',18.5,C.ink,800)+text(634,328,'Paid benefits start only',14.5,C.mut)+text(634,348,'after the payment has',14.5,C.mut)+text(634,368,'been verified.',14.5,C.mut)+T(634,386,132,24,'verified → active',13,'#1d261a',C.L,C.L,false,700,9));
    s+=G(4,AR(856,142,148,126,C.G,8)+B(856,142,148,126,'#e6e0d1',8)+text(870,166,'RECEIPT',13,'#312c22',800,'start',true)+L(870,176,990,176,'#aaa28e',1.5)+L(870,190,946,190,'#7e7665',6)+L(870,204,970,204,'#978e7d',6)+L(870,218,930,218,'#978e7d',6)+chk(956,226,18,'#2b5c4d',3.5)+text(870,254,'unique number',12.5,'#4d463a',700)+text(836,304,'Receipt issued',18.5,C.ink,800)+text(836,328,'Every verified purchase',14.5,C.mut)+text(836,348,'gets a unique receipt',14.5,C.mut)+text(836,368,'with plan details.',14.5,C.mut)+T(836,386,116,24,'unique no.',13,'#252319',C.G,C.G,false,700,9));
    s+=B(28,440,1024,40,'#1d1c22',10,'#322f39')+text(44,465,'No screenshot or payment notification activates a subscription — verification comes first, then benefits and the receipt.',15,C.mut);
    return {k:'finance-khqr-receipt',h:496,s:s};
  }
  var s=headBlock('Policies · local payments','Pay locally, activate after verification',['Local payments activate only after','RayuCode verifies the payment.'],C.S);
  var ys=[128,260,392,524,656],cols=[C.V,C.S,C.M,C.L,C.G];
  s+=G(0,B(20,128,320,118,C.card,14,C.line)+AR(20,128,320,118,C.V,14)+art('credit',32,140,40)+text(86,158,'Choose a plan',17,C.ink,800)+text(36,192,'Plan, discounts and promo codes',14,C.mut)+text(36,212,'are shown before you pay.',14,C.mut)+T(228,142,98,24,'shown first',12.5,'#222127',C.V,C.V,false,700,9));
  s+=G(1,B(20,260,320,118,C.card,14,C.line)+AR(20,260,320,118,C.S,14)+art('coins',32,272,40)+text(86,290,'Pay at checkout',17,C.ink,800)+text(36,324,'Pay the amount shown using a',14,C.mut)+text(36,344,'local method, including KHQR.',14,C.mut)+[0,1,2,3].map(function(r){return [0,1,2,3].map(function(q){return ((r+q*3+r*q)%3!==0)?B(282+q*11,332+r*11,8,8,C.S,2):'';}).join('');}).join('')+'<rect x="278" y="328" width="50" height="50" rx="4" fill="none" stroke="'+C.S+'" stroke-width="1.5"/>');
  s+=G(2,B(20,392,320,118,C.card,14,C.line)+AR(20,392,320,118,C.M,14)+art('shield',32,404,40)+Ci(300,428,16,C.M)+chk(293,421,15,'#112824',3.5)+text(86,422,'Payment verified',17,C.ink,800)+text(36,456,'RayuCode confirms the payment first.',14,C.mut)+text(36,476,'A screenshot alone is not enough.',14,C.mut));
  s+=G(3,B(20,524,320,118,C.card,14,C.line)+AR(20,524,320,118,C.L,14)+B(274,542,52,28,'#2e544a',14,C.L)+Ci(312,556,10,C.L)+text(86,554,'Subscription activates',17,C.ink,800)+text(36,588,'Paid benefits begin only once the',14,C.mut)+text(36,608,'payment is verified.',14,C.mut)+text(36,626,'Then your plan is live.',13.5,C.L,600));
  s+=G(4,B(20,656,320,118,C.card,14,C.line)+AR(20,656,320,118,C.G,14)+B(280,668,36,46,'#e6e0d1',5)+L(288,680,308,680,'#aaa28e',3)+L(288,690,304,690,'#aaa28e',3)+L(288,700,300,700,'#aaa28e',3)+text(86,686,'Receipt issued',17,C.ink,800)+text(36,720,'Every verified purchase gets a',14,C.mut)+text(36,740,'unique receipt number with',14,C.mut)+text(36,760,'its plan details.',14,C.mut));
  s+=text(20,800,'Verification comes first; the receipt records',13.5,C.mut)+text(20,818,'the completed purchase.',13.5,C.mut);
  return {k:'finance-khqr-receipt',h:834,s:s};
};

SC['payment-help']=function(){
  if(!m){
    var s=headBlock('Policies · payment help','Payment problem? Bring the receipt','A screenshot alone never activates a plan — support needs the receipt number and payment reference.',C.G);
    s+=G(0,B(28,140,330,348,'#1f1e24',16,C.line)+AR(28,140,330,348,C.G,16)+B(58,154,190,222,'#e6e0d1',8)+text(74,180,'PAYMENT RECORD',12.5,'#595141',800,'start',true)+L(74,190,232,190,'#bbb29d',1.5)+B(74,202,74,8,'#978e7d',4)+B(156,202,52,8,'#bbb29d',4)+B(74,220,112,8,'#bbb29d',4)+B(74,238,82,8,'#978e7d',4)
      +B(68,256,170,32,'#e3d396',7,'#82532f')+text(78,277,'receipt number',14,'#443319',800)+B(68,294,170,32,'#e3d396',7,'#82532f')+text(78,315,'payment reference',14,'#443319',800)+chk(212,336,18,'#2b5c4d',3.5)+text(74,364,'keep this record',12,'#595141',700)
      +text(44,414,'A screenshot alone never',16.5,C.ink,700)+text(44,438,'activates a plan. Report with',16.5,C.ink,700)+text(44,462,'the receipt number + reference.',16.5,C.ink,700));
    var rows=[['Not activated?','Money left, plan still inactive — contact support with receipt + reference.','chat',C.S],['Duplicate payment','Paid more than once? Support investigates with your receipt.','search',C.V],['Refund request','Reviewed case by case — no fixed number of days is promised.','coins',C.G],['Renewal is manual','No auto-charge at expiry — cancellation is simply not renewing.','clock',C.P]];
    for(var k=0;k<4;k++){
      var y=140+k*68,r=rows[k];
      s+=G(k+1,B(386,y,666,60,C.card,14,C.line)+AR(386,y,666,60,r[3],14)+art(r[2],400,y+10,40)+text(452,y+26,r[0],18,C.ink,800)+text(452,y+48,r[1],14.5,C.mut));
    }
    s+=G(5,B(386,412,666,68,'#1a2925',14,C.M)+AR(386,412,666,68,C.M,14)+art('mail',400,422,46)+text(456,438,'Contact support',18.5,C.ink,800)+text(456,462,'t.me/rayucode  ·  rayucode@gmail.com  ·  rayucode.com',15,C.M,500,'start',true));
    return {k:'finance-support-triage',h:500,s:s};
  }
  var s=headBlock('Policies · payment help','Payment problem? Bring the receipt',['A screenshot never activates a plan.','Report problems with receipt + reference.'],C.G);
  s+=G(0,B(20,128,320,190,'#1f1e24',14,C.line)+AR(20,128,320,190,C.G,14)+B(36,140,112,166,'#e6e0d1',6)+text(46,158,'RECORD',11.5,'#595141',800,'start',true)+L(46,166,138,166,'#bbb29d',1.2)+B(46,176,60,6,'#978e7d',3)+B(46,188,80,6,'#bbb29d',3)+B(46,200,52,6,'#bbb29d',3)+B(42,218,100,24,'#e3d396',5,'#82532f')+text(48,234,'receipt number',12,'#443319',800)+B(42,250,100,24,'#e3d396',5,'#82532f')+text(48,266,'payment ref.',12,'#443319',800)+chk(122,282,14,'#2b5c4d',3)+text(172,170,'A screenshot alone',15,C.ink,700)+text(172,191,'never activates',15,C.ink,700)+text(172,212,'a plan.',15,C.ink,700)+text(172,246,'Bring the receipt',15,C.G,700)+text(172,267,'number and payment',15,C.G,700)+text(172,288,'reference.',15,C.G,700));
  var rows2=[['Not activated?','Contact support with your','receipt number + reference.','chat',C.S],['Duplicate payment','Investigated with your','receipt and reference.','search',C.V],['Refund request','Reviewed case by case —','no fixed day count promised.','coins',C.G],['Renewal is manual','No auto-charge at expiry;','cancel by not renewing.','clock',C.P]];
  for(var k=0;k<4;k++){
    var y=332+k*88,r=rows2[k];
    s+=G(k+1,B(20,y,320,80,C.card,14,C.line)+AR(20,y,320,80,r[4],14)+art(r[3],30,y+12,38)+text(82,y+30,r[0],16.5,C.ink,800)+text(82,y+52,r[1],14,C.mut)+text(82,y+70,r[2],14,C.mut));
  }
  s+=G(5,B(20,684,320,74,'#1a2925',14,C.M)+AR(20,684,320,74,C.M,14)+art('mail',30,698,42)+text(84,708,'Contact support',17,C.ink,800)+text(84,730,'t.me/rayucode',14.5,C.M,600)+text(84,748,'rayucode@gmail.com',13.5,C.M,500));
  return {k:'finance-support-triage',h:778,s:s};
};

SC['services-owner-credit-rules']=function(){
  if(!m){
    var s=headBlock('Team plan · owner credit rules',"One transfer in, with guard rails","Only the owner's credit moves in when a team plan is bought — previewed, idempotent, and returned if the plan is removed.",C.G);
    s+=G(0,B(28,136,244,110,C.card,14,C.line)+AR(28,136,244,110,C.G,14)+art('coins',42,148,46)+text(104,166,"Owner's wallet",18,C.ink,800)+text(104,190,'personal plan + PAYG',14.5,C.mut)+text(42,228,'moves in on purchase',14,C.G,700)
      +P('M150 248 V 280 H 946 V 252',C.G,4)+head(946,244,-Math.PI/2,C.G,10)+B(486,266,128,28,'#201d17',14,'#49402a')+text(550,285,'moves in',14,C.G,700,'middle')
      +B(840,136,212,110,'#242116',14,C.G)+AR(840,136,212,110,C.G,14)+art('database',852,146,42)+text(900,164,'Team pool',18,C.ink,800)+text(900,188,'owner credit added',14.5,C.G,600)+text(900,212,'joins the allowance',14,C.mut));
    s+=G(2,B(300,136,480,110,'#1f1e24',14,C.S)+AR(300,136,480,110,C.S,14)+art('search',312,146,42)+text(364,164,'CHECKOUT PREVIEW',12,C.S,700,'start',true)+text(312,194,'"N credits from your <plan> move in"',16,C.ink,700)+text(312,218,'and come back if you remove the plan.',15,C.mut));
    s+=G(1,B(28,312,322,118,C.card,14,C.line)+AR(28,312,322,118,C.G,14)+text(44,338,"Only the owner's credit",17.5,C.ink,800)+text(44,362,'Members keep their own plans',15,C.mut)+text(44,384,'and PAYG — nothing moves.',15,C.mut)+text(44,408,'Only owner credit transfers.',14,C.G,600)+art('lock',294,326,40));
    s+=G(3,B(370,312,330,118,C.card,14,C.line)+AR(370,312,330,118,C.S,14)+text(386,338,'Idempotent transfer',17.5,C.ink,800)+text(386,362,'A retried payment or reloaded',14.5,C.mut)+text(386,384,'checkout cannot move the same',14.5,C.mut)+text(386,406,'credit twice.',14.5,C.mut)+art('checks',650,326,40));
    s+=G(4,B(720,312,332,118,C.card,14,C.line)+AR(720,312,332,118,C.M,14)+text(736,338,'Comes back on removal',17.5,C.ink,800)+text(736,362,'Unspent part returns as personal',14.5,C.mut)+text(736,384,'credit, capped by what was moved in.',14.5,C.mut)+text(736,406,'Team-bought PAYG is separate.',14,C.dim));
    return {k:'finance-one-way-transfer',h:452,s:s};
  }
  var s=headBlock('Team plan · owner credit rules',"One transfer in, with guard rails",["Only the owner's credit moves in on purchase —","members keep their own plans and PAYG."],C.G);
  s+=G(0,B(20,128,150,98,C.card,14,C.line)+AR(20,128,150,98,C.G,14)+art('coins',30,136,36)+text(30,190,"Owner's wallet",15,C.ink,700)+text(30,208,'moves in',13.5,C.G,700)+A(172,176,194,176,C.G,3.5,8)+B(198,128,142,98,'#242116',14,C.G)+AR(198,128,142,98,C.G,14)+art('database',208,136,36)+text(208,190,'Team pool',15,C.ink,700)+text(208,208,'owner credit added',12.5,C.G,600));
  s+=G(2,B(20,244,320,108,'#1f1e24',14,C.S)+AR(20,244,320,108,C.S,14)+art('search',30,254,34)+text(74,270,'CHECKOUT PREVIEW',11.5,C.S,700,'start',true)+text(34,300,'"N credits from your <plan>"',15.5,C.ink,700)+text(34,322,'move in — and come back if you',14,C.mut)+text(34,340,'remove the plan.',14,C.mut));
  s+=G(1,B(20,368,320,100,C.card,14,C.line)+AR(20,368,320,100,C.M,14)+text(36,394,"Only the owner's credit",16.5,C.ink,800)+text(36,418,'Members keep their own plans &',14,C.mut)+text(36,438,'PAYG — nothing moves.',14,C.mut)+art('lock',282,388,36));
  s+=G(3,B(20,484,320,100,C.card,14,C.line)+AR(20,484,320,100,C.S,14)+text(36,510,'Idempotent transfer',16.5,C.ink,800)+text(36,534,'A retry or reloaded checkout',14,C.mut)+text(36,554,'cannot move credit twice.',14,C.mut)+art('checks',282,504,36));
  s+=G(4,B(20,600,320,108,C.card,14,C.line)+AR(20,600,320,108,C.M,14)+text(36,626,'Comes back on removal',16.5,C.ink,800)+text(36,650,'Unspent part returns as personal',14,C.mut)+text(36,670,'credit — capped by what moved in.',14,C.mut)+text(36,692,'Team-bought PAYG stays separate.',13.5,C.dim));
  s+=text(20,736,'If the owner had no paid personal plan',13.5,C.mut)+text(20,754,'or PAYG, nothing moves in — only the',13.5,C.mut)+text(20,772,"plan's allowance is seeded.",13.5,C.mut);
  return {k:'finance-one-way-transfer',h:792,s:s};
};

SC['services-team-remove-delete']=function(){
  if(!m){
    var s=headBlock('Team · deleting a team','Deleting a team is soft','Seats stop working and the team leaves dashboards, but invoices stay for accounting and unspent owner credit returns.',C.V);
    s+=G(0,B(28,136,264,200,C.card,14,C.line)+AR(28,136,264,200,C.R,14)+art('shield',42,148,44)+text(98,166,'Delete a team',19,C.ink,800)+text(98,190,'from the team page',14.5,C.mut)+B(48,218,150,38,'#312229',10,C.R)+text(123,243,'Delete team',15,C.R,700,'middle')+text(48,284,'Soft delete keeps the',15,C.mut)+text(48,306,'paper trail intact.',15,C.mut));
    s+=G(1,B(320,136,420,200,'#1f1d23',14,C.line)+AR(320,136,420,200,C.V,14)+text(340,164,'SOFT DELETE',13,C.V,700,'start',true)+B(340,180,240,136,'#242229',12,'#403d49')+art('cloud',352,192,40)+text(404,210,'Team',20,'#e6e3dd',800)+text(404,232,'removed from dashboards',14,'#b9b5ad')+text(362,268,'record stays in storage',14.5,'#b9b5ad')+B(362,282,192,18,'#33313a',9)+B(362,282,120,18,'#888277',9)+B(598,196,124,36,'#1a2925',8,C.M)+text(660,220,'RETAINED',14,C.M,800,'middle',true)+text(600,258,'not erased',15,C.mut)+text(600,278,'from the system',13.5,C.dim));
    var ps=[['Seats revoked','team features end now','for every member.','immediate',C.R,'user'],['Join links stop','Invites are invalidated','— links stop working.','pending too',C.S,'link'],['Invoices kept','Payment records stay','for accounting.','billing history',C.G,'document'],['Credit returns','Unspent owner credit','goes back — capped by','what moved in.',C.M,'coins']];
    for(var k=0;k<4;k++){
      var x=[28,286,544,802][k],p=ps[k],r=k===3?104:104;
      var g=B(x,352,250,104,C.card,14,C.line)+AR(x,352,250,104,p[4],14)+art(p[5],x+10,360,38)+text(x+58,382,p[0],16.5,C.ink,800)+text(x+58,406,p[1],14,C.mut)+text(x+58,426,p[2],14,C.mut);
      g+=k===3?text(x+58,448,p[3],14,C.mut):text(x+58,446,p[3],12.5,p[4],600);
      s+=G(k+2,g);
    }
    s+=text(28,482,'Deleting stops access immediately — only credit the owner brought in returns, capped by what is still unspent and what was transferred.',15,C.mut);
    return {k:'finance-soft-delete-archive',h:494,s:s};
  }
  var s=headBlock('Team · deleting a team','Deleting a team is soft',['Deleting hides the team and stops seats,','but invoices and records are kept.'],C.V);
  s+=G(0,B(20,128,320,86,C.card,14,C.line)+AR(20,128,320,86,C.R,14)+art('shield',32,140,38)+text(84,156,'Delete a team',17,C.ink,800)+text(84,180,'from the team page',14,C.mut)+T(84,188,120,22,'owner action',12.5,'#281e24',C.R,C.R,false,700,11));
  s+=G(1,B(20,228,320,138,'#1f1d23',14,C.line)+AR(20,228,320,138,C.V,14)+text(36,256,'Soft delete',17,C.ink,800)+text(36,278,'Gone from dashboards — still in storage.',14,C.mut)+B(36,292,288,58,'#242229',10,'#403d49')+art('cloud',46,302,36)+text(92,320,'Team archived',15,'#e6e3dd',700)+text(92,340,'records retained',13.5,'#b9b5ad')+T(238,300,76,24,'kept',12.5,'#1a2925',C.M,C.M,false,700,11));
  var rows=[['Seats revoked','Team features end now','for every member.',C.R,'user'],['Join links stop','Invites are invalidated —','links stop working.',C.S,'link'],['Invoices kept','Payment records stay','for accounting.',C.G,'document'],['Unspent credit returns',"Owner's unspent credit goes",'back — capped by what moved in.','','coins']];
  var ys=[382,482,582,682];
  for(var k=0;k<4;k++){
    var y=ys[k],r=rows[k],h=k===3?120:86,cod=k===3?C.M:r[3];
    var g=B(20,y,320,h,C.card,14,C.line)+AR(20,y,320,h,cod,14)+art(r[4],30,y+12,38)+text(82,y+30,r[0],16.5,C.ink,800)+text(82,y+52,r[1],14,C.mut)+text(82,y+70,r[2],14,C.mut);
    if(k===3)g+=text(82,y+96,'Team-bought PAYG is separate.',13.5,C.dim);
    s+=G(k+2,g);
  }
  return {k:'finance-soft-delete-archive',h:822,s:s};
};
SC['services-team-member-billing-choice']=function(){
  if(!m){
    var s=headBlock('Team · who pays for requests','Who pays for my requests?','Each member chooses: the team pool (default) or their own plan + PAYG. No admin can switch it for them.',C.S);
    s+=G(0,B(390,136,300,96,C.card,14,C.line)+AR(390,136,300,96,C.S,14)+art('user',404,148,44)+text(460,166,'Member A',19,C.ink,800)+text(460,188,'each member chooses',14.5,C.mut)+B(460,204,180,26,'#222127',13,'#393741')+B(464,208,84,18,C.S,9)+text(506,221,'TEAM',11.5,'#111f28',800,'middle',true)+text(594,221,'OWN',11.5,C.mut,700,'middle',true));
    s+=G(1,A(420,236,320,258,C.V,3.5,9)+B(28,264,470,166,'#222127',14,C.V)+AR(28,264,470,166,C.V,14)+text(48,296,"My team's credits",19,C.V,800)+T(342,274,138,28,'default',13,'#323039',C.V,C.V,false,700,14)+art('credit',48,312,58)+text(122,332,'The team pool pays for the request',16.5,C.ink,700)+text(122,356,'Refused with team_plan_required',14.5,C.mut)+text(122,378,'if the team has no plan yet.',14.5,C.mut)+text(122,402,'Team usage reports count it as team spend.',13.5,C.dim));
    s+=G(2,A(660,236,760,258,C.G,3.5,9)+B(582,264,470,166,'#25251b',14,C.G)+AR(582,264,470,166,C.G,14)+text(602,296,'My own credits',19,C.G,800)+T(888,274,146,28,'self-service',13,'#242116',C.G,C.G,false,700,14)+art('coins',604,312,58)+text(678,332,'Own plan and PAYG are billed',16.5,C.ink,700)+text(678,356,'Team model access is still kept —',14.5,C.mut)+text(678,378,'entitlements are personal OR team.',14.5,C.mut)+text(678,402,'No own plan or balance → refused.',13.5,C.dim));
    s+=G(3,B(28,448,470,62,'#281e24',14,C.line)+AR(28,448,470,62,C.R,14)+art('lock',40,458,40)+text(90,472,'No admin override',17,C.ink,800)+text(90,495,'Every member sets their own billing — including the owner.',14.5,C.mut));
    s+=G(4,B(582,448,470,62,'#1f1e24',14,C.line)+AR(582,448,470,62,C.S,14)+art('layers',594,458,40)+text(644,472,'Every product obeys it',17,C.ink,800)+text(644,495,'chat · image · video · audio · OCR · realtime',14.5,C.mut));
    return {k:'finance-wallet-switch',h:522,s:s};
  }
  var s=headBlock('Team · who pays for requests','Who pays for my requests?',['Each member picks the team pool (default)','or their own plan + PAYG. No admin override.'],C.S);
  s+=G(0,B(20,128,320,92,C.card,14,C.line)+AR(20,128,320,92,C.S,14)+art('user',32,140,40)+text(84,156,'Member A',17,C.ink,800)+text(84,178,'each member chooses',14,C.mut)+B(200,194,124,20,'#222127',10,'#393741')+B(203,197,58,14,C.S,7)+text(232,207,'TEAM',10.5,'#111f28',800,'middle',true)+text(292,207,'OWN',10.5,C.mut,700,'middle',true));
  s+=G(1,B(20,234,320,144,'#222127',14,C.V)+AR(20,234,320,144,C.V,14)+text(36,262,"My team's credits",17,C.M,800)+T(238,242,86,24,'default',12.5,'#323039',C.V,C.V,false,700,10)+text(36,288,'The team pool pays for the request.',14.5,C.mut)+text(36,310,'Refused with team_plan_required if',14,C.mut)+text(36,330,'the team has no plan yet.',14,C.mut)+text(36,356,'Team usage reports show it as team spend.',13.5,C.dim));
  s+=G(2,B(20,394,320,144,'#25251b',14,C.G)+AR(20,394,320,144,C.G,14)+text(36,422,'My own credits',17,C.G,800)+T(238,402,86,24,'optional',12.5,'#242116',C.G,C.G,false,700,10)+text(36,448,'Own plan and PAYG are billed.',14.5,C.mut)+text(36,470,'Team model access is still kept —',14,C.mut)+text(36,490,'entitlements are personal OR team.',14,C.mut)+text(36,516,'No own plan or balance → refused.',13.5,C.dim));
  s+=G(3,B(20,554,320,78,'#281e24',14,C.line)+AR(20,554,320,78,C.R,14)+art('lock',30,568,38)+text(80,582,'No admin override',16.5,C.ink,800)+text(80,606,'Every member sets their own billing —',14,C.mut)+text(80,624,'including the team owner.',14,C.mut));
  s+=G(4,B(20,648,320,80,'#1f1e24',14,C.line)+AR(20,648,320,80,C.S,14)+art('layers',30,662,38)+text(80,676,'Every product obeys it',16.5,C.ink,800)+text(80,700,'chat · image · video · audio ·',14,C.mut)+text(80,718,'OCR · realtime sessions.',14,C.mut));
  s+=text(20,762,'The switch takes effect on the next request',13.5,C.dim)+text(20,780,'(a ~30 second cache; the dashboard refreshes at once).',13.5,C.dim);
  return {k:'finance-wallet-switch',h:794,s:s};
};

SC['services-team-join-flow']=function(){
  if(!m){
    var s=headBlock('Team · joining a team','Joining a team: links ask, admins approve','A join link only lets someone ask; an admin approves, while company-domain Google accounts join the team automatically.',C.M);
    var xs=[28,284,540,796],cols=[C.V,C.S,C.M,C.G];
    for(var a=0;a<3;a++)s+=A(xs[a]+242,218,xs[a]+254,218,C.dim,2.5,7);
    s+=G(0,B(38,146,220,144,'#222127',14,C.V)+AR(38,146,220,144,C.V,14)+art('user',50,156,42)+text(100,176,'ADMIN',12,C.V,700,'start',true)+text(100,198,'Team page',17.5,C.ink,800)+art('link',50,226,42)+text(100,252,'Create join link',15,C.ink,600)+text(50,276,'Shareable link · admin-made',13.5,C.mut)+text(38,322,'Admin creates link',18.5,C.ink,800)+text(38,346,'From the team page, the',14.5,C.mut)+text(38,366,'admin generates a shareable',14.5,C.mut)+text(38,386,'join link.',14.5,C.mut)+T(38,404,120,24,'admin action',13,'#222127',C.V,C.V,false,700,9));
    s+=G(1,B(294,146,220,144,'#1d1c22',14,C.S)+AR(294,146,220,144,C.S,14)+art('globe',306,156,42)+text(356,180,'Shared link',17.5,C.ink,800)+B(306,206,84,40,'#1f1e24',10,C.S)+text(348,231,'0 seats',14,C.mut,700,'middle')+text(404,222,'Ask to join',15,C.ink,600)+text(306,274,'No seat or credits from it.',13.5,C.dim)+text(294,322,'Share the link',18.5,C.ink,800)+text(294,346,'Anyone who opens it can',14.5,C.mut)+text(294,366,'ask to join — holding it',14.5,C.mut)+text(294,386,'grants no seat or credits.',14.5,C.mut)+T(294,404,112,24,'no seat yet',13,'#1c2c33',C.S,C.S,false,700,9));
    s+=G(2,AR(550,146,220,144,C.M,14)+B(550,146,220,144,'#201e24',14,C.M)+art('user',562,156,40)+A(608,178,632,178,C.M,3,7)+B(638,160,110,38,'#302e37',8,C.M)+text(693,185,'admin approves',13.5,C.M,700,'middle')+text(562,240,'Member asks first; an admin',13.5,C.mut)+text(562,260,'approves. Company-domain',13.5,C.mut)+text(562,280,'Google accounts auto-join.',13.5,C.S,600)+text(550,322,'Member asks to join',18.5,C.ink,800)+text(550,346,'An admin approves the',14.5,C.mut)+text(550,366,'request. Company-domain',14.5,C.mut)+text(550,386,'Google accounts auto-join.',14.5,C.mut)+T(550,404,116,24,'admin approves',13,'#192925',C.M,C.M,false,700,9));
    s+=G(3,B(806,146,220,144,'#242116',14,C.G)+AR(806,146,220,144,C.G,14)+art('credit',818,156,42)+text(868,180,'Seat granted',17.5,C.ink,800)+Ci(832,226,14,C.G)+text(832,231,'A',14,'#221a0c',800,'middle')+text(856,231,'pool ÷ member count',14,C.ink,600)+B(818,252,196,10,'#312d1f',5)+B(818,252,112,10,C.G,5)+text(818,282,'a share of the team pool',13.5,C.mut)+text(796,322,'Seat + pool share',18.5,C.ink,800)+text(796,346,'One seat, plus a share of',14.5,C.mut)+text(796,366,'the pool — pool ÷ member',14.5,C.mut)+text(796,386,'count by default.',14.5,C.mut)+T(796,404,108,24,'seat unlocked',13,'#252319',C.G,C.G,false,700,9));
    s+=B(28,432,1024,46,'#1d1c22',12,'#322f39')+text(44,460,'Regenerating the link invalidates the previous one · One team per account at a time — leave before joining another.',14.5,C.mut);
    return {k:'finance-join-doorway',h:496,s:s};
  }
  var s=headBlock('Team · joining a team','Joining a team: links ask, admins approve',['A join link lets someone ask to join;','an admin approves, then seats are given.'],C.M);
  var cards=[['Admin creates link','From the team page, the admin','generates a shareable join link.','admin action',C.V,'link'],['Share the link','Anyone who opens it can ask to','join — holding it grants nothing.','0 seats yet',C.S,'globe'],['Member asks to join','An admin approves requests.','Company-domain Google accounts auto-join.','admin approves',C.M,'user'],['Seat + pool share','One seat, and a share of the pool:','pool ÷ member count by default.','share unlocked',C.G,'credit']];
  for(var k=0;k<4;k++){
    var y=128+k*160,c=cards[k];
    var g=B(20,y,320,150,C.card,14,C.line)+AR(20,y,320,150,c[4],14)+art(c[5],32,y+14,40)+text(84,y+32,c[0],17,C.ink,800);
    if(k===0){g+=text(36,y+76,c[1],14.5,C.mut)+text(36,y+98,c[2],14.5,C.mut)+T(36,y+114,120,24,c[3],12.5,'#222127',c[4],c[4],false,700,10);}
    if(k===1){g+=text(36,y+76,c[1],14.5,C.mut)+text(36,y+98,c[2],14.5,C.mut)+T(36,y+114,112,24,c[3],12.5,'#1c2c33',c[4],c[4],false,700,10);}
    if(k===2){g+=text(36,y+76,c[1],14.5,C.mut)+text(36,y+98,'Company-domain Google accounts',14.5,C.mut)+text(36,y+119,'join automatically.',14.5,C.S,600);}
    if(k===3){g+=text(36,y+76,c[1],14.5,C.mut)+text(36,y+98,c[2],14.5,C.mut)+B(262,y+62,64,10,'#312d1f',5)+B(262,y+62,40,10,C.G,5);}
    s+=G(k,g);
  }
  s+=text(20,792,'Regenerating the link invalidates the old one.',13.5,C.mut)+text(20,812,'One team per account at a time.',13.5,C.mut);
  return {k:'finance-join-doorway',h:826,s:s};
};

SC['services-team-buy-payg']=function(){
  if(!m){
    var s=headBlock('Team · buying team credits','Buying team PAYG credits','Buy team PAYG by card or QR, for the whole pool or one member. It never expires and is spent after plan credits.',C.G);
    s+=G(0,B(28,140,236,150,C.card,14,C.line)+AR(28,140,236,150,C.V,14)+text(44,168,'Open team page',18,C.ink,800)+art('credit',44,180,42)+text(98,200,'Buy credits panel',15.5,C.ink,600)+text(44,246,'Team page → Buy credits.',14.5,C.mut)+text(44,268,'Team needs a pool first.',13.5,C.dim));
    s+=G(1,A(264,215,296,215,C.S,3.5,9)+B(300,140,236,150,'#1d1c22',14,C.S)+AR(300,140,236,150,C.S,14)+text(316,168,'Pay card or QR',18,C.ink,800)+B(316,182,92,54,'#242229',8,C.S)+L(316,198,408,198,C.S,5)+text(362,224,'card',13,C.mut,600)+[0,1,2,3,4].map(function(r){return [0,1,2,3,4].map(function(q){return ((r+q*3+r*q)%3!==0)?B(428+q*10,186+r*10,7.5,7.5,C.M,1.5):'';}).join('');}).join('')+text(316,262,'Card or QR, paid for the',14.5,C.mut)+text(316,280,'team pool.',14.5,C.mut));
    s+=G(2,B(572,140,224,150,'#222127',14,C.V)+AR(572,140,224,150,C.V,14)+text(588,168,'One member or team',17.5,C.ink,800)+B(588,184,88,38,'#302d36',10,C.V)+text(632,208,'team pool',13.5,C.ink,700,'middle')+B(686,184,94,38,'#302d36',10,C.V)+text(733,208,'1 member',13.5,C.ink,700,'middle')+text(588,250,'Earmark is optional —',14.5,C.mut)+text(588,270,"coins land in a member's basket",13.5,C.mut));
    s+=G(3,A(796,215,816,215,C.G,3.5,9)+A(684,292,684,312,C.G,3,8)+B(820,140,232,316,'#242116',16,C.G)+AR(820,140,232,316,C.G,16)+text(840,172,'Team PAYG vault',18,C.G,800)+B(880,196,112,152,'#302a19',14,C.G)+[0,1,2,3].map(function(j){var cy=300-j*28;return coin(936,cy,20,C.G,'#66542b');}).join('')+text(936,372,'never reset by renewal',14.5,C.G,600,'middle')+text(936,394,'spent after plan credits',14.5,C.mut,500,'middle')+text(936,416,'team-bought · separate',13.5,C.dim,500,'middle')
      +B(28,316,768,140,C.card,14,C.line)+AR(28,316,768,140,C.G,14)+text(44,346,'Never expires — spent after plan credits',19,C.ink,800)+art('clock',44,356,40)+text(96,382,"Like every balance, the plan's allowance is spent first,",15,C.mut)+text(96,404,'then the team PAYG. It is never reset by a renewal,',15,C.mut)+text(96,426,'never expires, and survives the plan ending.',15,C.mut)+B(580,362,164,26,'#302d36',8,C.V)+text(662,380,'1 · plan credits first',13.5,C.ink,600,'middle')+A(662,392,662,402,C.G,3,7)+B(580,406,164,26,'#302a19',8,C.G)+text(662,424,'2 · team PAYG next',13.5,C.ink,600,'middle'));
    return {k:'finance-topup-kiosk',h:472,s:s};
  }
  var s=headBlock('Team · buying team credits','Buying team PAYG credits',['Buy team PAYG from the team page by card','or QR — pool or member. It never expires,','and plan credits are always spent first.'],C.G);
  s+=G(0,B(20,148,320,86,C.card,14,C.line)+AR(20,148,320,86,C.V,14)+art('credit',32,160,40)+text(84,178,'Open team page',17,C.ink,800)+text(84,200,'Use the Buy credits panel.',14,C.mut)+text(84,218,'New teams buy the plan first.',13,C.dim));
  s+=G(1,B(20,248,320,98,'#1d1c22',14,C.S)+AR(20,248,320,98,C.S,14)+art('coins',32,260,38)+text(82,278,'Pay card or QR',17,C.ink,800)+text(82,300,'For the team pool.',14.5,C.mut)+[0,1,2,3].map(function(r){return [0,1,2,3].map(function(q){return ((r+q*3+r*q)%3!==0)?B(282+q*10,272+r*10,7.5,7.5,C.M,1.5):'';}).join('');}).join('')+'<rect x="278" y="268" width="48" height="48" rx="4" fill="none" stroke="'+C.M+'" stroke-width="1.5"/>');
  s+=G(2,B(20,360,320,110,'#222127',14,C.V)+AR(20,360,320,110,C.V,14)+text(36,388,'One member or team',16.5,C.ink,800)+text(36,412,'Earmark is optional: the whole pool',14,C.mut)+text(36,432,"or one member's basket.",14,C.mut)+B(36,444,140,16,'#302d36',8,C.V)+text(106,456,'team pool',11.5,C.ink,700,'middle')+B(184,444,140,16,'#302d36',8,C.V)+text(254,456,'one member',11.5,C.ink,700,'middle'));
  s+=G(3,B(20,484,320,188,'#242116',14,C.G)+AR(20,484,320,188,C.G,14)+art('clock',32,496,38)+text(84,514,'Never expires',17,C.G,800)+text(36,546,"Never reset by renewal and survives the",14,C.mut)+text(36,566,"plan ending. Spending order: plan's",14,C.mut)+text(36,586,'allowance first, then team PAYG.',14,C.mut)+B(36,600,288,26,'#302d36',8,C.V)+text(180,618,'1 · plan credits first',13.5,C.ink,600,'middle')+A(180,628,180,636,C.G,3,6)+B(36,638,288,26,'#302a19',8,C.G)+text(180,656,'2 · team PAYG next',13.5,C.ink,600,'middle'));
  s+=text(20,698,'A team must have had a plan to buy PAYG —',13.5,C.mut)+text(20,716,'the pool has to exist first.',13.5,C.mut);
  return {k:'finance-topup-kiosk',h:736,s:s};
};

SC['services-team-quota-split']=function(){
  if(!m){
    var s=headBlock('Team · member quotas','How team quotas split','Seeded evenly (pool ÷ members). Joiners keep their shares; admins may override; removal zeroes a quota but keeps records.',C.V);
    s+=G(0,B(28,136,1024,100,C.card,14,C.line)+AR(28,136,1024,100,C.V,14)+text(46,166,'Pool seeded evenly',19,C.ink,800)+text(282,166,'pool ÷ member count',15,C.V,600)+text(46,186,'Default split when the team plan opens',13.5,C.dim)
      +[0,1,2,3].map(function(j){var bx=46+j*248;return B(bx,198,242,24,'#302d36',7,C.V)+text(bx+121,215,'Member '+'ABCD'.charAt(j)+' · equal share',13.5,C.ink,600,'middle');}).join(''));
    s+=G(1,B(28,252,492,184,'#1f1e24',14,C.line)+AR(28,252,492,184,C.S,14)+text(46,282,'Newcomer joins',18.5,C.ink,800)+text(46,306,'Existing quotas stay put',15,C.S,600)
      +['A','B','C','D','E'].map(function(lb,j){var ry=318+j*19;return text(48,ry+9,lb,13,C.mut,700)+B(70,ry,148,10,j===4?C.S:'#35333d',5)+ (j===4?text(228,ry+9,'new share',13,C.S,600):text(228,ry+9,'kept',13,C.dim));}).join('')
      +text(46,424,'Same allowance — nobody’s quota shrinks.',14,C.mut));
    s+=G(2,B(560,252,492,184,'#222127',14,C.line)+AR(560,252,492,184,C.V,14)+text(578,282,'Admin overrides any quota',18.5,C.ink,800)+text(578,306,'Raise or lower from the members table',14.5,C.mut)
      +text(590,330,'Member B quota',14.5,C.ink,600)+B(590,340,330,12,'#1f1e23',6,C.line)+B(590,340,196,12,C.V,6)+Ci(786,346,13,C.V)+text(786,351,'',1,C.ink)
      +text(578,382,'Raising also raises that member’s',14.5,C.mut)+text(578,402,'pacing ceiling. Lowering clamps',14.5,C.mut)+text(578,422,'future spend — history is untouched.',14,C.mut)+art('settings',976,270,44));
    s+=G(3,B(28,450,1024,54,'#281e24',14,C.line)+AR(28,450,1024,54,C.R,14)+art('report',40,459,36)+text(86,476,'Member removed',17,C.ink,800)+text(236,477,'quota → 0',15,C.R,700)+B(352,468,96,14,'#1f181c',7,C.R)+text(462,478,'0',15,C.R,800)+text(520,477,'Audit record kept — re-admitting restores a share.',14.5,C.mut));
    return {k:'finance-quota-pie',h:518,s:s};
  }
  var s=headBlock('Team · member quotas','How team quotas split',['Seeded quotas split evenly: pool ÷ members.','Joiners don’t shrink anyone’s share.'],C.V);
  s+=G(0,B(20,128,320,116,C.card,14,C.line)+AR(20,128,320,116,C.V,14)+text(36,156,'Pool seeded evenly',17,C.ink,800)+text(36,178,'pool ÷ member count',14.5,C.V,600)+[0,1,2,3].map(function(j){var bx=36+j*74;return B(bx,192,68,32,'#302d36',7,C.V)+text(bx+34,206,'Member '+'ABCD'.charAt(j),11.5,C.ink,700,'middle')+text(bx+34,220,'equal',11.5,C.mut,500,'middle');}).join('')+text(36,238,'Default split when the plan opens.',12.5,C.dim));
  s+=G(1,B(20,260,320,142,'#1f1e24',14,C.line)+AR(20,260,320,142,C.S,14)+text(36,288,'Newcomer joins',16.5,C.ink,800)+text(36,312,'Existing members keep their quotas;',14,C.mut)+text(36,332,'the newcomer gets a share of the',14,C.mut)+text(36,352,'same allowance.',14,C.mut)+[0,1,2,3].map(function(j){return B(36+j*42,366,36,12,'#35333d',4);}).join('')+B(206,366,118,12,C.S,5)+text(265,388,'newcomer’s share',11.5,C.S,600,'middle'));
  s+=G(2,B(20,418,320,128,'#222127',14,C.line)+AR(20,418,320,128,C.V,14)+text(36,446,'Admin overrides any quota',16.5,C.ink,800)+text(36,468,'Raise or lower from the members table.',13.5,C.mut)+B(36,482,288,10,'#1f1e23',5,C.line)+B(36,482,170,10,C.V,5)+Ci(206,487,11,C.V)+text(36,514,'Raising raises pacing too; lowering',13.5,C.mut)+text(36,532,'clamps future spend, not history.',13.5,C.mut));
  s+=G(3,B(20,562,320,114,'#281e24',14,C.line)+AR(20,562,320,114,C.R,14)+art('report',32,574,38)+text(82,592,'Member removed',16.5,C.ink,800)+text(82,616,'Quota zeroed, record kept.',14,C.mut)+text(82,638,'Re-admitting restores a share.',14,C.mut)+B(82,648,110,10,'#1f181c',5,C.R)+text(200,658,'0',12.5,C.R,800));
  return {k:'finance-quota-pie',h:694,s:s};
};

SC['services-team-renew-early']=function(){
  if(!m){
    var s=headBlock('Team · renewing early','Renew a team plan early','Renew while the plan is still active: unused plan credit carries forward, and the new period’s allowance is added on top.',C.G);
    s+=G(0,B(28,136,330,136,C.card,14,C.line)+AR(28,136,330,136,C.V,14)+text(44,166,'Plan still active',18.5,C.ink,800)+art('clock',44,182,50)+text(106,206,'Renew before the period ends',15,C.mut)+text(106,228,'— a team plan never renews',15,C.mut)+text(106,250,'automatically.',15,C.mut)+A(360,204,382,204,C.dim,3,8));
    s+=G(1,B(386,136,330,136,'#1f1e24',14,C.line)+AR(386,136,330,136,C.S,14)+text(402,166,'Unused credit kept',18.5,C.ink,800)+B(402,182,146,26,'#242229',7,C.S)+B(402,182,96,26,'#3d3a46',7,C.S)+text(560,200,'carried',13.5,C.S,600)+text(402,236,'The active period’s unused plan',14.5,C.mut)+text(402,256,'credit carries into the new period.',14.5,C.mut)+A(718,204,740,204,C.dim,3,8));
    s+=G(2,B(744,136,308,136,'#242116',14,C.line)+AR(744,136,308,136,C.G,14)+text(760,166,'New period added on top',17.5,C.ink,800)+B(760,182,150,26,'#302a19',7,C.G)+text(770,200,'new allowance',13,C.G,700)+B(760,214,150,26,'#302d36',7,C.V)+text(770,232,'carried unused',13,C.ink,600)+text(926,206,'+',24,C.G,800)+text(760,258,'new allowance + whatever was left',14,C.mut));
    s+=B(28,300,1024,116,'#1e1d23',16,'#34313b')+text(48,332,'What the renewed period holds',18,C.ink,800)+B(48,348,250,46,'#242229',10,C.S)+text(173,377,'unused from old period',14.5,C.ink,700,'middle')+text(318,378,'+',22,C.S,800,'middle')+B(340,348,250,46,'#242116',10,C.G)+text(465,377,'new period allowance',14.5,C.ink,700,'middle')+text(610,378,'→',22,C.M,800,'middle')+B(640,348,392,46,'#1f1e24',10,C.L)+text(836,377,'one combined team allowance',15,C.ink,800,'middle');
    s+=text(28,446,'Renewing only rolls an active plan forward — an expired team needs a fresh purchase to restore credit.',15,C.mut);
    return {k:'finance-carry-forward',h:466,s:s};
  }
  var s=headBlock('Team · renewing early','Renew a team plan early',['Renew while the plan is still active:','unused credit carries forward, and the','new period is added on top.'],C.G);
  s+=G(0,B(20,146,320,102,C.card,14,C.line)+AR(20,146,320,102,C.V,14)+text(36,174,'Plan still active',17,C.ink,800)+art('clock',34,188,40)+text(86,204,'Renew before the period ends',14,C.mut)+text(86,226,'— team plans never auto-renew.',14,C.mut));
  s+=G(1,B(20,262,320,128,'#1f1e24',14,C.line)+AR(20,262,320,128,C.S,14)+text(36,290,'Unused credit kept',17,C.ink,800)+B(36,302,124,22,'#242229',6,C.S)+B(36,302,78,22,'#3d3a46',6,C.S)+text(172,318,'carried forward',14,C.S,600)+text(36,348,'The active period’s unused plan',14,C.mut)+text(36,368,'credit is not thrown away.',14,C.mut));
  s+=G(2,B(20,404,320,160,'#242116',14,C.line)+AR(20,404,320,160,C.G,14)+text(36,432,'New period added on top',17,C.ink,800)+B(36,446,146,26,'#302a19',7,C.G)+text(46,464,'new allowance',13,C.G,700)+B(36,478,146,26,'#302d36',7,C.V)+text(46,496,'carried unused',13,C.ink,600)+text(196,466,'+',22,C.G,800)+text(222,464,'new + old',15,C.ink,600)+text(36,530,'The renewed period holds the new',14,C.mut)+text(36,550,'allowance plus the unused credit.',14,C.mut));
  s+=text(20,592,'Renewing only rolls an active plan forward;',13.5,C.dim)+text(20,610,'an expired team needs a fresh purchase.',13.5,C.dim);
  return {k:'finance-carry-forward',h:626,s:s};
};

SC['services-plan-ladder-inheritance']=function(){
  var cols=[C.dim,C.S,C.V,C.O,C.G],names=['Free','Basic','Pro','Plus','Max'];
  if(!m){
    var s=headBlock('Team & plans · the ladder','The plan ladder: features climb, credits don’t','From Free to Max, every tier includes the features and hosted models below it — but credits are never inherited.',C.G);
    s+=L(28,432,1052,432,'#36343e',2);
    var tops=[374,322,270,218,166],hs=[56,108,160,212,264];
    var lines=[['$0 · 50 turns per day'],['$3/mo · 15,000 credits','includes all of Free'],['$10/mo · 50,000 credits','includes all of Basic','+ API access'],['$20/mo · 115,000 credits','includes all of Pro','+ its models & features'],['$50/mo · 300,000 credits','includes all of Plus','+ its models & features','Team inherits Max']];
    var icons2=['user','credit','key','chart','rocket'];
    for(var k=0;k<5;k++){
      var x=44+k*196,top=tops[k],h=hs[k],c=cols[k],g=AR(x,top,188,h,c,10)+B(x,top,188,h,'#1f1d23',10,c)+B(x,top,188,9,c,5);
      g+=text(x+12,top+30,names[k],19,C.ink,800);
      for(var l=0;l<lines[k].length;l++)g+=text(x+12,top+52+l*20,lines[k][l],l===0?14.5:13.5,l===0?C.mut:(k===4&&l===3?C.G:c),l===0?500:600);
      if(h>=160)g+=art(icons2[k],x+142,top+h-56,36);
      s+=G(k,g);
    }
    s+=T(700,120,352,30,'Team inherits Max · credits don’t inherit',14,'#242116',C.G,C.G,false,700,15);
    s+=B(28,446,1024,44,'#1d1c22',12,'#322f39')+text(44,473,'Every tier inherits the features & models below it — Team inherits Max. Credits are not inherited: each amount is its own allowance.',14.5,C.mut);
    return {k:'finance-plan-staircase',h:504,s:s};
  }
  var s=headBlock('Team & plans · the ladder','Features climb — credits don’t',['Each tier includes the features and hosted','models below it. Credits never inherit.'],C.G);
  var data=[['Free','$0 · 50 turns per day','included base tier'],['Basic','$3/mo · 15,000 credits','includes everything in Free'],['Pro','$10/mo · 50,000 credits','includes Basic + API access'],['Plus','$20/mo · 115,000 credits','includes everything in Pro'],['Max','$50/mo · 300,000 credits','includes Plus · Team inherits Max']];
  for(var k=0;k<5;k++){
    var y=128+k*110,xx=20+k*13,w=320-k*13,c=cols[k],d=data[k];
    var g=B(xx,y,w,98,'#1f1d23',12,C.line)+AR(xx,y,w,98,c,12)+B(xx,y,w,6,c,3)+text(xx+16,y+30,d[0],18,C.ink,800)+text(xx+16,y+54,d[1],14.5,C.mut)+text(xx+16,y+78,d[2],13.5,k<4?c:C.G,600);
    s+=G(k,g);
  }
  s+=text(20,714,'Credits are never inherited — each amount is',13.5,C.mut)+text(20,734,'that tier’s own allowance. Team inherits Max.',13.5,C.mut);
  return {k:'finance-plan-staircase',h:750,s:s};
};

SC['services-turn-pacing-off']=function(){
  if(!m){
    var s=headBlock('Credits & limits · pacing switch','Turn pacing off — safely','Basic and above can spend the period allowance at once by switching pacing off. It never adds credit; windows keep counting.',C.G);
    s+=G(0,B(28,140,250,150,C.card,14,C.line)+AR(28,140,250,150,C.G,14)+text(44,168,'Dashboard setting',18,C.ink,800)+B(48,182,182,44,'#302a1c',22,C.G)+Ci(210,204,16,C.G)+text(84,210,'Use all credits',15,C.ink,700)+text(44,252,'“Use all credits” switch',14,C.mut)+text(44,274,'→ pacing off',14,C.G,700));
    s+=G(1,B(300,140,226,150,'#1f1d23',14,C.line)+AR(300,140,226,150,C.line,14)+text(316,168,'Needs Basic or above',17.5,C.ink,800)+B(324,184,110,40,'#242229',20,'#393741')+Ci(346,204,14,'#868279')+art('lock',438,176,36)+text(316,246,'Free has no credit pool',14.5,C.mut)+text(316,266,'to pace — the switch',14.5,C.mut)+text(316,286,'only explains why.',14.5,C.mut));
    s+=G(2,B(548,140,504,206,'#1f1e24',14,C.line)+AR(548,140,504,206,C.G,14)+text(566,170,'Spend the period at once',19,C.ink,800)+text(566,196,'Spend the whole period allowance and your',15,C.mut)+text(566,218,'PAYG at once — the valve is open.',15,C.mut)+B(576,238,372,34,'#302d36',17,C.G)+Ci(690,255,32,'#242116',C.G,4)+L(668,237,712,273,C.G,5)+L(712,237,668,273,C.G,5)+B(966,222,66,68,'#1f1d23',10,C.G)+B(972,254,54,30,'#302a19',6,C.G)+text(999,300,'tank unchanged',11.5,C.mut,600,'middle')+text(566,304,'valve open — nothing is added to the tank',14.5,C.G,600));
    s+=G(3,B(28,362,1024,96,'#1f1d23',14,C.line)+AR(28,362,1024,96,C.O,14)+text(44,392,'Windows still count in the background',18,C.ink,800)+text(44,416,'Weekly and 5-hour usage keeps being tracked while pacing is off — switching it back on does not buy a fresh window.',14.5,C.mut)+B(826,384,204,52,'#211f25',10,C.O)+text(840,402,'window meter · still counting',12.5,C.O,600,'start',true)+B(840,414,172,10,'#322f39',5)+B(840,414,116,10,C.O,5));
    return {k:'finance-valve-bypass',h:476,s:s};
  }
  var s=headBlock('Credits & limits · pacing switch','Turn pacing off — safely',['Basic and above can spend the period','allowance at once; pacing never adds credits.'],C.G);
  s+=G(0,B(20,128,320,92,C.card,14,C.line)+AR(20,128,320,92,C.G,14)+text(36,154,'Dashboard setting',16.5,C.ink,800)+B(184,146,116,28,'#302a1c',14,C.G)+Ci(284,160,10,C.G)+text(198,165,'Use all credits',12.5,C.ink,700)+text(36,186,'“Use all credits” switch →',14.5,C.mut)+text(36,206,'pacing off. Spend at your pace.',14.5,C.mut));
  s+=G(1,B(20,234,320,84,'#1f1d23',14,C.line)+AR(20,234,320,84,C.S,14)+art('lock',32,248,38)+text(82,264,'Needs Basic or above',16.5,C.ink,800)+text(82,288,'Free has no credit pool to pace —',14,C.mut)+text(82,306,'the switch just points to plans.',14,C.mut));
  s+=G(2,B(20,332,320,152,'#1f1e24',14,C.line)+AR(20,332,320,152,C.G,14)+text(36,360,'Spend the period at once',16.5,C.ink,800)+text(36,384,'The whole period allowance and PAYG',14,C.mut)+text(36,404,'become usable at once. The tank stays',14,C.mut)+text(36,424,'the same — no extra credits are granted.',14,C.mut)+B(36,438,200,20,'#302d36',10,C.G)+Ci(86,448,14,'#242116',C.G,3)+L(77,439,95,457,C.G,3)+L(95,439,77,457,C.G,3)+text(252,453,'valve open',13.5,C.G,600)+text(36,474,'nothing added to the tank',12.5,C.dim));
  s+=G(3,B(20,500,320,148,'#1f1d23',14,C.line)+AR(20,500,320,148,C.O,14)+text(36,528,'Windows still count',16.5,C.ink,800)+text(36,552,'Weekly and 5-hour usage is still tracked',14,C.mut)+text(36,572,'in the background. Switching pacing',14,C.mut)+text(36,592,'back on does not buy a fresh window.',14,C.mut)+B(36,606,288,26,'#211f25',8,C.O)+text(48,624,'window meter · still counting',12.5,C.O,600,'start',true));
  s+=text(20,676,'Switching pacing back on is always allowed,',13.5,C.dim)+text(20,694,'on any plan.',13.5,C.dim);
  return {k:'finance-valve-bypass',h:710,s:s};
};

SC['services-pacing-caps']=function(){
  if(!m){
    var s=headBlock('Credits & limits · pacing caps','Two pacing caps on paid plans','A weekly cap (resets Monday 00:00 UTC) and a rolling 5-hour cap of 5% gate the total hold — plan plus PAYG.',C.S);
    s+=G(0,B(28,140,180,210,'#1f1e24',16,C.line)+AR(28,140,180,210,C.S,16)+art('clock',44,156,56)+text(44,242,'Two caps',20,C.ink,800)+text(44,268,'paid plans only',15,C.S,600)+text(44,302,'They delay spending,',14.5,C.mut)+text(44,324,'never shrink it.',14.5,C.mut));
    s+=G(1,B(224,136,260,214,C.card,16,C.line)+AR(224,136,260,214,C.S,16)+text(240,164,'Weekly cap',18.5,C.ink,800)+Ci(354,232,46,'none','#393741',11)+P('M354 186 A46 46 0 1 1 332 273',C.S,7)+head(332,273,2.35,C.S,9)+text(354,238,'week',14,C.mut,600,'middle')+text(240,306,'Billable usage since Monday',14,C.mut)+text(240,326,'00:00 UTC — resets at that mark.',14,C.mut));
    s+=G(2,B(500,136,260,214,C.card,16,C.line)+AR(500,136,260,214,C.M,16)+text(516,164,'Session window',18.5,C.ink,800)+Ci(630,232,46,'none','#393741',11)+P('M630 186 A46 46 0 0 1 '+(630+46*Math.sin(0.314))+' '+(232-46*Math.cos(0.314))+' L630 232 Z',C.M,0,C.M)+text(630,238,'5%',18,C.M,800,'middle')+text(516,306,'Rolling 5-hour window — 5% of',14,C.mut)+text(516,326,'the weekly cap; oldest spend ages out.',14,C.mut));
    s+=G(3,B(776,136,276,214,'#222127',16,C.line)+AR(776,136,276,214,C.G,16)+text(792,164,'Gates both balances',18,C.ink,800)+B(792,180,152,26,'#302d36',8,C.V)+text(802,198,'plan credits',14,C.ink,600)+text(960,198,'+',18,C.mut,700)+B(792,214,152,26,'#302a19',8,C.G)+text(802,232,'PAYG credits',14,C.ink,600)+text(792,268,'One total hold: plan + PAYG together',14.5,C.mut)+text(792,290,'count against the same caps, so even',14.5,C.mut)+text(792,312,'funded PAYG may pause.',14.5,C.mut)+T(792,324,140,24,'plan + PAYG',13,'#1f1d23',C.G,C.G,false,700,9));
    s+=G(4,B(28,364,492,94,C.card,16,C.line)+AR(28,364,492,94,C.V,16)+text(46,392,'Per member on a team',17.5,C.ink,800)+text(46,416,'Caps apply to each member’s usage,',14.5,C.mut)+text(46,436,'not to the whole team pool.',14.5,C.mut)+Ci(424,404,12,C.V)+text(424,409,'A',12,'#1d1c21',800,'middle')+Ci(452,404,12,C.V)+text(452,409,'B',12,'#1d1c21',800,'middle')+Ci(480,404,12,C.V)+text(480,409,'C',12,'#1d1c21',800,'middle')+text(452,434,'own windows',12.5,C.dim,600,'middle'));
    s+=G(5,B(536,364,516,94,'#241f19',16,C.line)+AR(536,364,516,94,C.G,16)+text(554,392,'Pacing switch',17.5,C.ink,800)+text(554,416,'Basic and above can turn pacing off;',14.5,C.mut)+text(554,436,'on a team only the admin’s No pacing switch.',14.5,C.mut)+B(950,398,72,28,'#2e544a',14,C.G)+Ci(1006,412,10,C.G));
    return {k:'finance-two-dials',h:476,s:s};
  }
  var s=headBlock('Credits & limits · pacing caps','Two pacing caps on paid plans',['A weekly cap and a rolling 5-hour window','of 5% gate the total hold, plan + PAYG.'],C.S);
  s+=G(0,B(20,128,320,84,'#1f1e24',14,C.line)+AR(20,128,320,84,C.S,14)+art('clock',32,140,44)+text(86,158,'Two pacing caps',17,C.ink,800)+text(86,180,'Paid plans only — pacing delays',14,C.mut)+text(86,198,'spending, never shrinks it.',14,C.mut));
  s+=G(1,B(20,216,320,112,C.card,14,C.line)+AR(20,216,320,112,C.S,14)+Ci(70,272,28,'none','#393741',7)+P('M70 244 A28 28 0 1 1 57 297',C.S,4.5)+head(57,297,2.3,C.S,7)+text(70,277,'wk',12.5,C.mut,600,'middle')+text(114,248,'Weekly cap',16.5,C.ink,800)+text(114,272,'Billable usage since Monday',14,C.mut)+text(114,292,'00:00 UTC; resets at that mark.',14,C.mut)+text(114,312,'A Monday reset, not a rolling week.',13,C.dim));
  s+=G(2,B(20,344,320,112,C.card,14,C.line)+AR(20,344,320,112,C.M,14)+Ci(70,400,28,'none','#393741',7)+P('M70 372 A28 28 0 0 1 '+(70+28*Math.sin(0.314))+' '+(400-28*Math.cos(0.314))+' L70 400 Z',C.M,0,C.M)+text(70,405,'5%',13.5,C.M,800,'middle')+text(114,376,'Session window',16.5,C.ink,800)+text(114,400,'Rolling 5-hour window; 5% of',14,C.mut)+text(114,420,'the weekly cap. Oldest spend',14,C.mut)+text(114,438,'ages out — no fixed reset clock.',13.5,C.mut));
  s+=G(3,B(20,472,320,116,'#222127',14,C.line)+AR(20,472,320,116,C.G,14)+text(36,500,'Gates both balances',16.5,C.ink,800)+B(36,512,120,24,'#302d36',7,C.V)+text(96,529,'plan credits',13,C.ink,600,'middle')+text(168,529,'+',17,C.mut,700)+B(186,512,138,24,'#302a19',7,C.G)+text(255,529,'PAYG credits',13,C.ink,600,'middle')+text(36,558,'Both count against one total hold, so',14,C.mut)+text(36,576,'even funded PAYG may pause.',14,C.mut));
  s+=G(4,B(20,604,320,72,C.card,14,C.line)+AR(20,604,320,72,C.V,14)+text(36,630,'Per member on a team',16,C.ink,800)+text(36,654,'Caps apply to each member, not the pool.',14,C.mut)+Ci(284,628,10,C.V)+text(284,632,'A',11,'#1d1c21',800,'middle')+Ci(306,628,10,C.V)+text(306,632,'B',11,'#1d1c21',800,'middle'));
  s+=G(5,B(20,692,320,76,'#241f19',14,C.line)+AR(20,692,320,76,C.G,14)+text(36,718,'Pacing switch · Basic+',16,C.ink,800)+text(36,742,'Off lets you spend at once; teams: admin.',13.5,C.mut)+B(270,702,50,22,'#2e544a',11,C.G)+Ci(310,713,8,C.G));
  return {k:'finance-two-dials',h:786,s:s};
};

SC['services-limit-refusals']=function(){
  if(!m){
    var s=headBlock('Credits & limits · refusals','Refused? Each error names the exit','A refused request spends nothing. Every limit has its own way out — buy a team plan, wait a window, or close a stream.',C.R);
    s+=G(0,B(28,140,250,330,'#281e24',16,C.line)+AR(28,140,250,330,C.R,16)+P('M153 162 L187 186 L199 226 L187 266 L153 290 L119 266 L107 226 L119 186 Z',C.R,4,'#32242b')+text(153,238,'0',34,C.R,800,'middle')+text(153,262,'credits spent',13.5,C.mut,600,'middle')+text(46,322,'Request refused',19,C.ink,800)+text(46,346,'Nothing is spent and no',14.5,C.mut)+text(46,366,'daily turn is burned.',14.5,C.mut)+T(46,386,128,26,'refusal = free',13,'#32242b',C.R,C.R,false,700,12)+text(46,440,'Every error tells you what',14,C.mut)+text(46,460,'to do next.',14,C.mut));
    var lanes=[['402 team_plan_required','Ask the owner to buy a team plan','Or switch to your own credits. Needs a team plan first.',C.R,'shield','buy-a-team-plan'],['weekly cap','Wait for Monday 00:00 UTC reset','The error tells you when to retry — or switch pacing off.',C.S,'clock',''],['session cap','Wait out the rolling 5-hour window','Usage frees as old spend ages out — or switch pacing off.',C.M,'chart',''],['free daily cap','Wait for midnight UTC','50 hosted turns per UTC day; a paid plan removes the cap.',C.O,'user',''],['50 live streams','Close or wait for in-flight requests','50 streams per account; the refusal itself costs nothing.',C.P,'layers','']];
    for(var k=0;k<5;k++){
      var y=140+k*66,r=lanes[k],g=B(296,y,756,58,C.card,14,C.line)+AR(296,y,756,58,r[3],14)+T(308,y+13,186,32,r[0],12.5,'#1f1e24',r[3],r[3],true,700,9)+text(508,y+25,r[1],17,C.ink,800)+text(508,y+46,r[2],13.5,C.mut);
      s+='<g data-part="'+(k+1)+'"'+(r[6]?' data-jump="'+r[6]+'"':'')+'>'+g+'</g>';
    }
    return {k:'finance-refusal-detour',h:494,s:s};
  }
  var s=headBlock('Credits & limits · refusals','Refused? Each error names the exit',['A refusal spends nothing, and every limit','tells you how to recover.'],C.R);
  s+=G(0,B(20,128,320,94,'#281e24',14,C.line)+AR(20,128,320,94,C.R,14)+art('lock',32,140,38)+text(82,158,'Request refused',17,C.ink,800)+text(82,182,'0 credits spent · no turn burned.',14,C.mut)+text(32,208,'The error names your exit below.',13.5,C.R,600));
  var rows=[['402 team_plan_required','Ask the owner to buy a team plan',['— or switch to your own credits.','A new team has no credit yet.'],C.R],['weekly cap','Wait for Monday 00:00 UTC',['The error gives the retry time —','or switch pacing off.'],C.S],['session cap','Wait out the 5-hour window',['Usage frees as the oldest spend','ages out — or switch pacing off.'],C.M],['free daily cap','Wait for midnight UTC',['50 hosted turns per UTC day;','a paid plan removes the cap.'],C.O],['50 live streams','Close in-flight requests',['50 simultaneous streams per account —','the refusal itself costs nothing.'],C.P]];
  for(var k=0;k<5;k++){
    var y=236+k*110,r=rows[k],bw=r[0].length>12?176:118;
    var g=B(20,y,320,104,C.card,14,C.line)+AR(20,y,320,104,r[3],14)+T(32,y+12,bw,24,r[0],r[0].length>12?12:12.5,'#1f1e24',r[3],r[3],true,700,8)+text(32,y+54,r[1],16,C.ink,800)+text(32,y+76,r[2][0],14,C.mut)+text(32,y+94,r[2][1],14,C.mut);
    s+='<g data-part="'+(k+1)+'"'+(k===0?' data-jump="buy-a-team-plan"':'')+'>'+g+'</g>';
  }
  return {k:'finance-refusal-detour',h:806,s:s};
};
SC['services-model-rate-comparison']=function(){
  var rows=[['DeepSeek V4 Flash',C.L,[330,330,33],'330 in · 330 out · 33 cached'],['DeepSeek V4 Pro',C.V,[1000,1000,100],'1,000 in · 1,000 out · 100 cached'],['LongCat 2.0',C.O,[500,2000,10],'500 in · 2,000 out · 10 cached'],['GLM-5.2',C.G,[2500,2500,250],'2,500 in · 2,500 out · 250 cached']];
  if(!m){
    var s=headBlock('Token billing · hosted rates','Compare hosted model rates','Current default credits per 1M tokens. Bars are drawn to scale for input, output and cache-read rates; rates can change.',C.S);
    var x0=196,sc=760/2500,tick=[0,500,1000,1500,2000,2500];
    for(var t=0;t<tick.length;t++){var tx=x0+tick[t]*sc;s+=L(tx,182,tx,448,'#302e37',1.5,'4 6');}
    s+=G(0,AL(x0,178,x0+760,178,C.mut,2)+text(28,152,'credits per 1M tokens',15.5,C.ink,700)+[[C.V,'input'],[C.S,'output'],[C.M,'cache read']].map(function(lg,i){var lx=x0+i*156;return B(lx,140,12,12,lg[0],3)+text(lx+18,151,lg[1],13.5,C.mut,600);}).join('')+tick.map(function(v){return text(x0+v*sc,169,''+(v>=1000?(v/1000)+'k':v),12.5,C.dim,600,'middle');}).join(''));
    for(var k=0;k<4;k++){
      var r=rows[k],ry=198+k*64,g=AR(x0-8,ry-8,776,60,r[1],9);
      g+=text(28,ry+14,r[0],16.5,C.ink,800)+text(28,ry+34,'sample rate',12.5,C.dim,600);
      [0,1,2].forEach(function(j){var v=r[2][j],w=Math.max(3,v*sc),col=[C.V,C.S,C.M][j],by=ry+j*18;g+=B(x0,by,760,14,'#1f1e23',4)+B(x0,by,w,14,col,4)+text(x0+w+8,by+11,''+v,13.5,C.ink,700);});
      s+=G(k+1,g);
    }
    s+=text(28,482,'Bars use the sample table in the docs; every rate is a current default and can change — check live rates before budgeting.',14,C.mut);
    return {k:'finance-rate-bars',h:498,s:s};
  }
  var s=headBlock('Token billing · hosted rates','Compare hosted model rates',['Default credits per 1M tokens. Bars are','drawn to scale; rates can change.'],C.S);
  s+=G(0,AR(20,128,320,44,C.V,10)+[[C.V,'input'],[C.S,'output'],[C.M,'cache read']].map(function(lg,i){var lx=34+i*104;return B(lx,139,10,10,lg[0],3)+text(lx+15,149,lg[1],13,C.mut,600);}).join('')+text(34,166,'scale 0–2,500 credits per 1M tokens',12,C.dim,500));
  var mx=170/2500;
  for(var q=0;q<4;q++){
    var r=rows[q],y=184+q*154,g=B(20,y,320,146,C.card,14,C.line)+AR(20,y,320,146,r[1],14)+text(36,y+28,r[0],17,C.ink,800)+text(36,y+132,r[3],12.5,C.dim,500);
    ['input','output','cached'].forEach(function(lb,j){var v=r[2][j],w=Math.max(2,v*mx),ry=y+42+j*24,by=y+42+j*24,col=[C.V,C.S,C.M][j];g+=text(36,ry+12,lb,13,C.mut,600)+B(104,ry,170,15,'#1f1e23',4)+B(104,ry,w,15,col,4)+text(282,ry+12,''+(v>=1000?v.toLocaleString('en-US'):v),13,C.ink,700);});
    s+=G(q+1,g);
  }
  return {k:'finance-rate-bars',h:810,s:s};
};

SC['services-worked-charge-example']=function(){
  if(!m){
    var s=headBlock('Token billing · worked example','Work a 30-credit turn','DeepSeek V4 Pro (1,000 in / 1,000 out / 100 cache read per 1M): 20k fresh + 80k cache-read + 2k output tokens.',C.O);
    s+=B(28,124,650,332,'#e6e0d1',10)+text(52,158,'DEEPSEEK V4 PRO · CREDITS PER 1M',13,'#595141',700,'start',true);
    s+=G(0,text(52,194,'Fresh input',18,'#201c15',800)+text(52,216,'20,000 tokens × 1,000',14,'#4d463a',600)+text(652,202,'20,000,000',20,'#201c15',800,'end',true)+AL(52,230,652,230,'#6849cf',2.5,'4 4'));
    s+=G(1,text(52,252,'Cache read',18,'#201c15',800)+text(52,274,'80,000 tokens × 100',14,'#4d463a',600)+text(652,260,'8,000,000',20,'#201c15',800,'end',true)+AL(52,288,652,288,'#265854',2.5,'4 4'));
    s+=G(2,text(52,310,'Output',18,'#201c15',800)+text(52,332,'2,000 tokens × 1,000',14,'#4d463a',600)+text(652,318,'2,000,000',20,'#201c15',800,'end',true)+AL(52,346,652,346,'#82532f',2.5,'4 4'));
    s+=G(3,L(52,356,652,356,'#aaa28e',1.5)+text(52,384,'30,000,000 ÷ 1,000,000',18,'#201c15',700)+AR(52,392,600,42,'#2b5c4d',9)+text(652,422,'= 30 credits',28,'#2b5c4d',800,'end')+text(52,450,'actual reported usage → final charge',13,'#4d463a',600));
    s+=B(706,136,346,320,'#1e1d23',14,C.line)+text(724,170,'Reading the receipt',19,C.ink,800)+B(724,184,310,24,'#302d36',6)+B(724,184,207,24,'#6849cf',6)+B(931,184,83,24,'#265854',6)+B(1014,184,20,24,'#82532f',6)+text(724,234,'fresh 20M → 20 credits',14,C.mut,600)+text(724,256,'cache read 8M → 8 credits',14,C.mut,600)+text(724,278,'output 2M → 2 credits',14,C.mut,600)+L(724,296,1032,296,C.line,1.5)+text(724,322,'80k cached tokens are nearly the',14.5,C.ink,500)+text(724,342,'whole prompt, yet add only a',14.5,C.ink,500)+text(724,362,'quarter of the charge.',14.5,C.ink,500)+text(724,392,'Same turn on Flash: 9.9 credits.',14,C.S,600)+text(724,416,'Failed requests cost 0.',14,C.M,600)+text(724,440,'Rates are defaults and can change.',13,C.dim,500);
    s+=text(28,482,'DeepSeek V4 Pro defaults: 1,000 in · 1,000 out · 100 cache read · 1,000 cache write per 1M. Credits keep six decimals.',14,C.mut);
    return {k:'finance-annotated-receipt',h:500,s:s};
  }
  var s=headBlock('Token billing · worked example','Work a 30-credit turn',['DeepSeek V4 Pro: 20k fresh, 80k cache-read','and 2k output tokens. Per 1M: 1,000 in,','1,000 out, 100 cache read.'],C.O);
  s+=B(20,148,320,376,'#e6e0d1',10)+text(36,174,'DEEPSEEK V4 PRO · PER 1M',11.5,'#595141',700,'start',true);
  s+=G(0,text(36,202,'Fresh input',17,'#201c15',800)+text(36,224,'20,000 tokens × 1,000',14,'#4d463a',600)+text(320,206,'20,000,000',17,'#201c15',800,'end',true)+AL(36,236,324,236,'#6849cf',2.5,'4 4'));
  s+=G(1,text(36,270,'Cache read',17,'#201c15',800)+text(36,292,'80,000 tokens × 100',14,'#4d463a',600)+text(320,274,'8,000,000',17,'#201c15',800,'end',true)+AL(36,304,324,304,'#265854',2.5,'4 4'));
  s+=G(2,text(36,338,'Output',17,'#201c15',800)+text(36,360,'2,000 tokens × 1,000',14,'#4d463a',600)+text(320,342,'2,000,000',17,'#201c15',800,'end',true)+AL(36,372,324,372,'#82532f',2.5,'4 4'));
  s+=G(3,text(36,404,'30,000,000 ÷ 1,000,000',15,'#201c15',700)+AR(32,416,296,48,'#2b5c4d',9)+text(320,448,'= 30 credits',28,'#2b5c4d',800,'end')+text(36,490,'actual usage → final charge',12.5,'#4d463a',600));
  s+=text(20,552,'80k cache-read tokens are most of the prompt,',14,C.mut)+text(20,572,'but add only 8 of the 30 credits. The same',14,C.mut)+text(20,592,'turn on Flash would cost 9.9 credits.',14,C.mut);
  return {k:'finance-annotated-receipt',h:612,s:s};
};

SC['services-cache-read-pricing']=function(){
  if(!m){
    var s=headBlock('Token billing · cache reads','Why long sessions stay cheap','Chat turns resend the whole conversation, but the cached prefix bills at rRead — about a tenth of the input rate.',C.M);
    s+=G(0,B(28,136,300,264,C.card,14,C.line)+AR(28,136,300,264,C.V,14)+text(44,158,'CONVERSATION SO FAR',11.5,C.V,700,'start',true)+[56,84,112,140,168,196].map(function(w,j){var by=168+j*22;return B(44,by,w,12,j===5?'#56708f':'#35333d',4);}).join('')+text(44,306,'newest turn resends all',12.5,C.S,600)+text(44,336,'Chat resends all',18.5,C.ink,800)+text(44,358,'Every turn sends the whole',14.5,C.mut)+text(44,378,'growing conversation again.',14.5,C.mut));
    s+=G(1,B(352,136,356,264,'#1f1e24',14,C.line)+AR(352,136,356,264,C.S,14)+text(372,166,'Provider serves cache',18.5,C.ink,800)+B(370,184,320,44,'#302d36',8,C.S)+B(370,184,230,44,'#2e544a',8,C.M)+text(382,211,'cached prefix',14,'#def7ef',700)+text(612,211,'new',13,'#f5f3ef',700,'middle')+text(370,252,'reused from the provider’s prompt cache',14,C.M,600)+text(370,288,'Most of the prompt is served from',15,C.mut)+text(370,310,'cache; only the newest increment',15,C.mut)+text(370,332,'is billed as fresh input.',15,C.mut));
    s+=G(2,B(732,136,320,264,'#222127',14,C.line)+AR(732,136,320,264,C.V,14)+text(750,166,'rRead ≈ 10% of input',18,C.ink,800)+B(750,186,240,26,'#302d36',8,C.V)+text(760,204,'fresh input · rIn',14,C.ink,600)+B(750,228,26,26,'#2e544a',8,C.M)+text(788,246,'cache read · rRead ≈ 10%',14,C.M,600)+text(750,290,'Sample on DeepSeek V4 Pro:',13.5,C.mut,600)+text(750,310,'rIn 1,000 vs rRead 100 per 1M.',13.5,C.mut,600)+text(750,334,'No separate cache rate → 10% of input.',13,C.dim,500)+text(750,354,'Cache hits are the big saver.',13.5,C.M,600));
    s+=G(3,B(28,416,1024,54,'#1a2925',14,C.line)+AR(28,416,1024,54,C.L,14)+art('shield',40,424,38)+text(88,440,'Long sessions stay cheap',18,C.ink,800)+text(88,461,'The cache is the saver: a growing prompt keeps most tokens at the discounted read rate.',14.5,C.mut));
    return {k:'finance-rewind-tape',h:490,s:s};
  }
  var s=headBlock('Token billing · cache reads','Why long sessions stay cheap',['Chat turns resend the whole conversation,','but cached prefix tokens bill at rRead —','about a tenth of the input rate.'],C.M);
  s+=G(0,B(20,148,320,164,C.card,14,C.line)+AR(20,148,320,164,C.V,14)+text(36,176,'Chat resends all',17,C.ink,800)+text(36,198,'Every turn resends the whole growing chat.',14,C.mut)+[50,75,100,125,150,175].map(function(w,j){return B(36,208+j*13,w,8,j===5?'#56708f':'#35333d',3);}).join('')+text(36,298,'newest turn = full conversation',12.5,C.S,600));
  s+=G(1,B(20,328,320,164,'#1f1e24',14,C.line)+AR(20,328,320,164,C.S,14)+text(36,356,'Provider serves cache',17,C.ink,800)+B(36,368,206,34,'#2e544a',8,C.M)+text(46,390,'cached prefix',13.5,'#def7ef',700)+B(242,368,62,34,'#56708f',6,C.S)+text(273,390,'new',13,'#f5f3ef',700,'middle')+text(36,428,'The provider reuses the stable prefix;',14,C.mut)+text(36,448,'only the newest increment is fresh.',14,C.mut)+text(36,470,'The rest is a cache read.',14,C.M,600));
  s+=G(2,B(20,508,320,160,'#222127',14,C.line)+AR(20,508,320,160,C.V,14)+text(36,536,'rRead ≈ 10% of input',17,C.ink,800)+B(36,548,220,24,'#302d36',8,C.V)+text(46,566,'fresh input · rIn',13.5,C.ink,600)+B(36,586,24,24,'#2e544a',8,C.M)+text(70,604,'cache read · rRead ≈ 10%',13.5,C.M,600)+text(36,634,'DeepSeek V4 Pro: 1,000 vs 100 per 1M.',13,C.mut)+text(36,652,'No separate cache rate → 10% of input.',12.5,C.dim));
  s+=G(3,B(20,684,320,72,'#1a2925',14,C.line)+AR(20,684,320,72,C.L,14)+text(36,712,'Long sessions stay cheap',16.5,C.ink,800)+text(36,736,'Cache is the saver for growing prompts.',14,C.mut));
  return {k:'finance-rewind-tape',h:770,s:s};
};

SC['services-credit-precision']=function(){
  if(!m){
    var s=headBlock('Token billing · precision','Six-decimal credit precision','Six decimals, rounded half-up (ties away from zero): tiny turns cost their true amount and totals add up exactly.',C.V);
    s+=G(0,AR(28,136,1024,110,C.V,14)+text(48,172,'Track six decimals',19,C.ink,800)+text(48,198,'smallest tracked step',14.5,C.mut,500)+text(48,230,'0.000001 credit',22,C.V,800,'start',true)+[0,1,2,3,4,5,6].map(function(j){var tx=360+j*110;return L(tx,192,tx,214,j===1?C.V:C.mut,3)+text(tx,237,'0.00000'+j,12.5,j===1?C.V:C.dim,j===1?700:500,'middle',true)+(j===1?Ci(tx,192,8,C.V):'');}).join(''));
    s+=G(1,B(28,262,500,160,C.card,14,C.line)+AR(28,262,500,160,C.G,14)+text(46,292,'Round half-up',18.5,C.ink,800)+text(224,292,'ties away from zero',15,C.G,600)+L(70,348,498,348,C.line,3)+[0,1,2].map(function(j){var tx=[100,284,468][j];return L(tx,340,tx,356,j===1?C.G:C.mut,3)+text(tx,376,['0.000000','0.0000005','0.000001'][j],12.5,j===1?C.G:C.mut,600,'middle',true);}).join('')+P('M284 330 C 330 300 420 302 460 326',C.G,3)+head(466,328,0.35,C.G,9)+text(46,406,'6-decimal result: 0.000001',14.5,C.V,600));
    s+=G(2,B(552,262,500,160,'#242116',14,C.line)+AR(552,262,500,160,C.G,14)+text(570,292,'A 28-token “hi” on DeepSeek V4 Flash',18,C.ink,800)+art('chat',570,306,42)+text(626,326,'20 × 330 + 8 × 330 = 9,240',15,C.ink,600,'start',true)+text(626,350,'9,240 ÷ 1,000,000 ≈ 0.00924',14.5,C.mut,500,'start',true)+text(570,394,'≈ 0.0092 credits',24,C.G,800));
    s+=G(3,B(28,440,1024,44,'#1a2925',12,C.line)+AR(28,440,1024,44,C.M,12)+chk(44,452,20,C.M,4)+text(76,468,'Totals add up exactly — every charge is kept at six decimals, so the total you see is the total that was charged.',15,C.ink,600));
    return {k:'finance-six-decimal-ruler',h:500,s:s};
  }
  var s=headBlock('Token billing · precision','Six-decimal credit precision',['Credits keep six decimals and round','half-up (ties away from zero) — tiny','turns are charged their true amount.'],C.V);
  s+=G(0,B(20,148,320,128,C.card,14,C.line)+AR(20,148,320,128,C.V,14)+text(36,176,'Track six decimals',17,C.ink,800)+text(36,198,'smallest tracked step',14,C.mut,500)+text(36,230,'0.000001 credit',22,C.V,800,'start',true)+L(36,258,324,258,C.line,2)+[0,1,2,3,4,5].map(function(j){return L(42+j*56,250,42+j*56,266,j===1?C.V:C.mut,2.5);}).join(''));
  s+=G(1,B(20,292,320,160,C.card,14,C.line)+AR(20,292,320,160,C.G,14)+text(36,320,'Round half-up',17,C.ink,800)+text(36,342,'ties away from zero',14.5,C.G,600)+L(48,386,318,386,C.line,2.5)+[0,1,2].map(function(j){var tx=[58,184,310][j];return L(tx,379,tx,393,j===1?C.G:C.mut,2.5)+text(tx,410,['0.000000','0.0000005','0.000001'][j],11.5,j===1?C.G:C.mut,600,'middle',true);}).join('')+P('M184 368 C 212 350 270 352 300 368',C.G,3)+head(306,371,0.4,C.G,7)+text(36,438,'6-decimal result: 0.000001',14,C.V,600));
  s+=G(2,B(20,468,320,160,'#242116',14,C.line)+AR(20,468,320,160,C.G,14)+text(36,496,'A 28-token “hi”',17,C.ink,800)+text(36,522,'20×330 + 8×330 = 9,240',14.5,C.ink,600,'start',true)+text(36,546,'9,240 ÷ 1,000,000 = 0.00924',13.5,C.mut,500,'start',true)+text(36,594,'≈ 0.0092 credits',25,C.G,800)+text(36,616,'charged, not rounded up to 1',12.5,C.dim,500));
  s+=G(3,B(20,644,320,84,'#1a2925',14,C.line)+AR(20,644,320,84,C.M,14)+chk(34,660,18,C.M,3.5)+text(62,674,'Totals add up exactly',16.5,C.ink,800)+text(36,702,'The total you see is the total that',14,C.mut)+text(36,720,'was charged — no rounding dust.',14,C.mut));
  return {k:'finance-six-decimal-ruler',h:744,s:s};
};

SC['services-never-charged']=function(){
  if(!m){
    var s=headBlock('Token billing · what is free','What is never charged','Only actual usage is billed. Failed and refused requests, estimates, and retries never add a credit.',C.M);
    s+=G(0,B(330,134,420,82,'#1a2925',14,C.line)+AR(330,134,420,82,C.M,14)+art('shield',344,144,50)+text(408,164,'Never charged',20,C.ink,800)+text(408,188,'you are billed on actual usage only',15,C.mut));
    var rows=[['Failed requests','A turn that errors out has zero usage → zero cost.','bug',C.S,'0 credits'],['Up-front refusals','A limit or no-plan refusal spends nothing and burns no daily turn.','lock',C.G,'0 credits'],['Usage estimates','The estimate only checks coverage; it is never the final bill.','search',C.O,'not billed'],['Retried requests','A retry is never charged twice — only actual usage counts.','checks',C.M,'once']];
    for(var k=0;k<4;k++){
      var y=230+k*50,r=rows[k];
      s+=G(k+1,B(28,y,1024,42,'#1e1d22',10,'#33303a')+AR(28,y,1024,42,r[3],10)+art(r[2],36,y+3,34)+text(82,y+27,r[0],17.5,C.ink,800)+text(360,y+27,r[1],14.5,C.mut)+text(1034,y+27,r[4],17,r[3],800,'end'));
    }
    s+=text(28,458,'Refusals and failures cost nothing, and nothing beyond actual usage is ever billed.',14.5,C.dim);
    return {k:'finance-zero-ledger',h:474,s:s};
  }
  var s=headBlock('Token billing · what is free','What is never charged',['Only actual usage is billed: failed or refused','requests, estimates, retries add nothing.'],C.M);
  s+=G(0,B(20,128,320,84,'#1a2925',14,C.line)+AR(20,128,320,84,C.M,14)+art('shield',32,144,48)+text(92,160,'Never charged',18,C.ink,800)+text(92,184,'Billed on actual usage only.',14.5,C.mut));
  var rows=[['Failed requests','A turn that never completes','has zero usage → zero cost.','bug',C.S,'0'],['Up-front refusals','A limit or no-plan refusal','spends nothing, burns no turn.','lock',C.G,'0'],['Usage estimates','The estimate checks coverage;','it is never the final bill.','search',C.O,'not billed'],['Retried requests','Never billed twice — only','actual usage counts.','checks',C.M,'once']];
  for(var k=0;k<4;k++){
    var y=228+k*96,r=rows[k];
    s+=G(k+1,B(20,y,320,86,C.card,14,C.line)+AR(20,y,320,86,r[4],14)+art(r[3],30,y+12,36)+text(80,y+30,r[0],16.5,C.ink,800)+text(80,y+52,r[1],14,C.mut)+text(80,y+70,r[2],14,C.mut)+T(248,y+14,r[5].length>3?72:36,22,r[5],12,'#1f1d23',r[4],r[4],false,700,8));
  }
  s+=text(20,636,'Refusals and failures cost nothing.',13.5,C.dim);
  return {k:'finance-zero-ledger',h:656,s:s};
};

SC['services-manual-renewal']=function(){
  if(!m){
    var s=headBlock('Policies · renewal','Renewing is always manual','Local-payment subscriptions never auto-renew. At expiry, choose a plan again and pay manually to keep paid features.',C.S);
    s+=B(452,258,176,74,'#281e24',14,C.R)+AR(452,258,176,74,C.R,14)+text(540,288,'NO AUTO-CHARGE',14.5,C.R,800,'middle',true)+text(540,310,'cancel = just don’t renew',12.5,C.mut,500,'middle');
    s+=P('M644 174 C 716 172, 764 200, 808 238',C.dim,2.5)+head(810,240,0.7,C.dim,8)+P('M944 296 L944 342',C.dim,2.5)+head(944,346,Math.PI/2,C.dim,8)+A(784,392,300,392,C.dim,2.5,8)+A(170,346,170,300,C.dim,2.5,8)+P('M270 238 C 322 194, 380 178, 434 176',C.dim,2.5)+head(438,176,0.05,C.dim,8);
    s+=G(0,B(440,136,200,82,C.card,14,C.line)+AR(440,136,200,82,C.V,14)+art('clock',450,150,40)+text(500,164,'Period ends',18,C.ink,800)+text(500,188,'no auto-charge',14.5,C.mut)+text(500,208,'payment is one-shot',13.5,C.dim));
    s+=G(1,B(812,210,216,84,C.card,14,C.line)+AR(812,210,216,84,C.R,14)+art('lock',822,224,40)+text(872,238,'Features pause',17.5,C.ink,800)+text(872,262,'when the plan expires',14.5,C.mut)+text(872,282,'paid benefits stop',13.5,C.dim));
    s+=G(2,B(788,350,240,84,C.card,14,C.line)+AR(788,350,240,84,C.S,14)+art('credit',798,366,40)+text(848,382,'Choose plan again',17.5,C.ink,800)+text(848,406,'on rayucode.com',14.5,C.mut)+text(848,426,'select and confirm',13.5,C.dim));
    s+=G(3,B(52,350,238,84,C.card,14,C.line)+AR(52,350,238,84,C.G,14)+art('coins',62,366,40)+text(112,382,'Pay locally',17.5,C.ink,800)+text(112,406,'KHQR where offered',14.5,C.mut)+text(112,426,'a new manual payment',13.5,C.dim));
    s+=G(4,B(52,210,216,84,C.card,14,C.line)+AR(52,210,216,84,C.M,14)+art('checks',62,224,40)+text(112,238,'Benefits resume',17.5,C.ink,800)+text(112,262,'after you renew',14.5,C.mut)+text(112,282,'paid features return',13.5,C.dim));
    s+=text(28,456,'The subscription stays active for the period shown on the receipt or subscription details.',14.5,C.mut)+text(28,478,'If you don’t renew, paid features may be suspended after expiry.',14.5,C.mut);
    return {k:'finance-manual-loop',h:498,s:s};
  }
  var s=headBlock('Policies · renewal','Renewing is always manual',['Local-payment subscriptions never auto-renew.','At expiry, choose a plan and pay manually.'],C.S);
  s+=G(0,B(20,128,320,78,C.card,14,C.line)+AR(20,128,320,78,C.V,14)+art('clock',32,146,40)+text(84,154,'Period ends',16.5,C.ink,800)+text(84,178,'No auto-charge starts.',14,C.mut)+text(84,196,'The payment was one-shot.',13.5,C.dim));
  s+=G(1,B(20,220,320,78,C.card,14,C.line)+AR(20,220,320,78,C.R,14)+art('lock',32,238,40)+text(84,246,'Features pause',16.5,C.ink,800)+text(84,270,'Paid features may pause after',14,C.mut)+text(84,288,'the period expires.',14,C.mut));
  s+=G(2,B(20,312,320,78,C.card,14,C.line)+AR(20,312,320,78,C.S,14)+art('credit',32,330,40)+text(84,338,'Choose plan again',16.5,C.ink,800)+text(84,362,'Select a plan again on',14,C.mut)+text(84,380,'rayucode.com — no auto-charge.',13.5,C.mut));
  s+=G(3,B(20,404,320,78,C.card,14,C.line)+AR(20,404,320,78,C.G,14)+art('coins',32,422,40)+text(84,430,'Pay locally',16.5,C.ink,800)+text(84,454,'Complete a new payment using',14,C.mut)+text(84,472,'KHQR where offered.',14,C.mut));
  s+=G(4,B(20,496,320,78,C.card,14,C.line)+AR(20,496,320,78,C.M,14)+art('checks',32,514,40)+text(84,522,'Benefits resume',16.5,C.ink,800)+text(84,546,'Manual renewal restores paid',14,C.mut)+text(84,564,'features.',14,C.mut));
  s+=B(20,590,320,68,'#281e24',14,C.line)+AR(20,590,320,68,C.R,14)+text(36,618,'NO AUTO-CHARGE',14.5,C.R,800,'start',true)+text(36,642,'Cancellation = simply not renewing.',14,C.mut);
  s+=text(20,684,'Subscriptions stay active for the receipt’s period;',13.5,C.dim)+text(20,702,'without renewal, paid features may pause.',13.5,C.dim);
  return {k:'finance-manual-loop',h:716,s:s};
};

SC['services-receipt-records']=function(){
  if(!m){
    var s=headBlock('Policies · receipts','What each receipt records','Every verified payment gets a unique receipt with the completed transaction details — it is not a renewal.' ,C.G);
    s+=B(320,136,440,332,'#e6e0d1',10);
    s+=G(0,text(340,164,'RAYUCODE',13,'#595141',800,'start',true)+text(740,164,'RECEIPT',13,'#595141',800,'end',true)+text(340,192,'Unique receipt · verified payment',17,'#201c15',800)+AL(340,202,740,202,'#82532f',2.5,'4 4')
      +B(28,144,268,72,C.card,14,C.line)+AR(28,144,268,72,C.G,14)+text(46,172,'After verified payment',17.5,C.ink,800)+text(46,196,'one unique receipt number',14.5,C.mut)+A(298,180,316,180,C.G,3,7));
    s+=G(1,text(340,232,'PLAN & AMOUNT',12.5,'#595141',700,'start',true)+text(340,254,'plan name · amount paid · discount',15.5,'#201c15',700)+L(340,260,740,260,'#bbb29d',1.5)
      +B(784,206,268,72,C.card,14,C.line)+AR(784,206,268,72,C.G,14)+text(802,234,'Plan and amount',17.5,C.ink,800)+text(802,258,'discount is shown too',14.5,C.mut)+A(782,242,764,242,C.G,3,7));
    s+=G(2,text(340,288,'CREDITS GRANTED',12.5,'#595141',700,'start',true)+text(340,310,'credits granted for this purchase',15.5,'#201c15',700)+L(340,316,740,316,'#bbb29d',1.5)
      +B(28,262,268,72,C.card,14,C.line)+AR(28,262,268,72,C.G,14)+text(46,290,'Credits granted',17.5,C.ink,800)+text(46,314,'per plan and per receipt',14.5,C.mut)+A(298,298,316,298,C.G,3,7));
    s+=G(3,text(340,344,'PAYMENT DETAILS',12.5,'#595141',700,'start',true)+text(340,366,'method · payment reference',15.5,'#201c15',700)+L(340,372,740,372,'#bbb29d',1.5)
      +B(784,318,268,72,C.card,14,C.line)+AR(784,318,268,72,C.G,14)+text(802,346,'Payment details',17.5,C.ink,800)+text(802,370,'method and reference',14.5,C.mut)+A(782,354,764,354,C.G,3,7));
    s+=G(4,text(340,400,'SUBSCRIPTION PERIOD',12.5,'#595141',700,'start',true)+text(340,422,'one subscription period',15.5,'#201c15',700)+L(340,428,740,428,'#bbb29d',1.5)
      +B(28,380,268,72,C.card,14,C.line)+AR(28,380,268,72,C.G,14)+text(46,408,'Subscription period',17.5,C.ink,800)+text(46,432,'one completed purchase',14.5,C.mut)+A(298,416,316,416,C.G,3,7));
    s+=G(5,L(340,438,740,438,'#aaa28e',1.5)+T(352,442,160,24,'NOT A RENEWAL',12.5,'#e3d396','#443319','#82532f',true,800,8)+text(526,459,'renewal is always manual',13,'#4d463a',600)+B(784,414,268,72,'#1a2925',14,C.M)+AR(784,414,268,72,C.M,14)+text(802,442,'Not a renewal',17.5,C.ink,800)+text(802,466,'renewal is always manual',14.5,C.mut)+A(782,450,764,450,C.M,3,7));
    return {k:'finance-receipt-anatomy',h:494,s:s};
  }
  var s=headBlock('Policies · receipts','What each receipt records',['Every verified payment gets a unique receipt','with the completed transaction details.'],C.G);
  s+=B(20,128,320,272,'#e6e0d1',10)+text(36,152,'RECEIPT · UNIQUE NUMBER',12,'#595141',700,'start',true)+L(36,162,324,162,'#82532f',2,'4 4');
  s+=G(0,text(36,186,'after verified payment',14.5,'#201c15',700)+AL(36,196,324,196,'#82532f',1.5,'3 3'));
  s+=G(1,text(36,214,'PLAN & AMOUNT',11,'#595141',700,'start',true)+text(36,232,'plan · amount · discount',14,'#201c15',700)+AL(36,238,324,238,'#6849cf',1.5,'3 3'));
  s+=G(2,text(36,256,'CREDITS GRANTED',11,'#595141',700,'start',true)+text(36,274,'credits granted for this purchase',14,'#201c15',700)+AL(36,280,324,280,'#265854',1.5,'3 3'));
  s+=G(3,text(36,298,'PAYMENT DETAILS',11,'#595141',700,'start',true)+text(36,316,'method · payment reference',14,'#201c15',700)+AL(36,322,324,322,'#6849cf',1.5,'3 3'));
  s+=G(4,text(36,340,'PERIOD',11,'#595141',700,'start',true)+text(36,358,'one subscription period',14,'#201c15',700)+AL(36,364,324,364,'#82532f',1.5,'3 3'));
  s+=G(5,T(36,372,166,22,'NOT A RENEWAL',11.5,'#e3d396','#443319','#82532f',true,800,6)+text(212,382,'manual renewal',12,'#4d463a',700)+text(212,398,'always',12,'#595141',600)+AL(36,398,190,398,'#82532f',1.5));
  var cal=[['After verified payment','unique receipt number'],['Plan and amount','discount shown too'],['Credits granted','per plan and receipt'],['Payment details','method and reference'],['Subscription period','one completed purchase'],['Not a renewal','renewal is always manual']];
  for(var k=0;k<6;k++){
    var y=412+k*62;
    s+='<g>'+B(20,y,320,54,C.card,12,C.line)+AR(20,y,320,54,C.G,12)+Ci(42,y+27,13,C.G)+text(42,y+32,''+(k+1),13,'#252117',800,'middle')+text(66,y+24,cal[k][0],15.5,C.ink,800)+text(66,y+43,cal[k][1],13.5,C.mut)+'</g>';
  }
  return {k:'finance-receipt-anatomy',h:786,s:s};
};

SC['services-checkout-price-lock']=function(){
  if(!m){
    var s=headBlock('Policies · pricing','The checkout price is locked in','The price and benefits confirmed at checkout govern your purchase; RayuCode may change plans or prices for future purchases only.',C.M);
    s+=A(282,226,308,226,C.dim,2.5,7)+A(706,226,732,226,C.dim,2.5,7);
    s+=G(0,B(28,140,252,168,'#212026',14,C.line)+AR(28,140,252,168,C.V,14)+text(44,170,'Checkout confirms',18,C.ink,800)+text(44,194,'plan and benefits shown',14.5,C.mut)+B(44,208,220,24,'#312f38',6)+text(154,225,'plan + benefits shown',13,C.ink,600,'middle')+B(44,238,220,24,'#312e38',6)+text(154,255,'price at checkout',13,C.mut,600,'middle')+T(44,270,168,24,'confirmed first',13,'#222127',C.V,C.V,false,700,9));
    s+=G(1,B(312,140,392,168,'#1a2925',14,C.line)+AR(312,140,392,168,C.M,14)+text(330,170,'That price governs your purchase',18,C.ink,800)+B(346,186,142,96,'#162421',10,C.M)+B(360,196,114,76,'#e6e0d1',6)+L(374,212,458,212,'#7e7665',5)+L(374,228,444,228,'#978e7d',5)+L(374,244,430,244,'#978e7d',5)+chk(444,246,16,'#2b5c4d',3)+B(504,216,48,38,'#2e544a',8,C.M)+P('M514 216 V 206 a14 14 0 0 1 28 0 V 216',C.M,4.5)+Ci(528,234,5,'#162421')+text(570,234,'locked',17,C.M,800)+text(570,258,'at checkout',14,C.mut)+text(330,300,'confirmed at checkout, subject to applicable law.',13.5,C.dim));
    s+=G(2,B(736,140,316,168,'#222127',14,C.line)+AR(736,140,316,168,C.V,14)+text(752,170,'Future plans may change',17.5,C.ink,800)+B(752,188,128,34,'#302d36',8,C.V)+text(816,210,'new prices',13.5,C.ink,600,'middle')+B(892,188,144,34,'#302d36',8,C.V)+text(964,210,'new plans',13.5,C.ink,600,'middle')+L(752,240,1036,240,C.line,2,'5 5')+text(752,266,'Changes apply only to future',14,C.mut)+text(752,286,'purchases, not your locked deal.',14,C.mut));
    s+=G(3,AR(28,330,1024,92,C.O,14)+B(28,330,1024,92,C.card,14,C.line)+text(46,362,'Existing subscriptions',18.5,C.ink,800)+text(46,386,'Changes to existing subscriptions are handled according to the applicable terms and law.',15,C.mut)+text(46,408,'That is what keeps a completed purchase stable after checkout.',14,C.dim)+art('document',962,344,54));
    return {k:'finance-locked-checkout',h:444,s:s};
  }
  var s=headBlock('Policies · pricing','The checkout price is locked in',['The price and benefits confirmed at','checkout govern that purchase. Future','purchases may change.'],C.M);
  s+=G(0,B(20,148,320,104,'#212026',14,C.line)+AR(20,148,320,104,C.V,14)+text(36,176,'Checkout confirms',16.5,C.ink,800)+text(36,200,'Plan, benefits and price are shown',14,C.mut)+text(36,220,'before you pay.',14,C.mut)+T(228,158,96,22,'shown first',12,'#222127',C.V,C.V,false,700,8));
  s+=G(1,B(20,268,320,112,'#1a2925',14,C.line)+AR(20,268,320,112,C.M,14)+text(36,296,'That price governs',16.5,C.ink,800)+text(36,320,'Your completed purchase keeps the',14,C.mut)+text(36,340,'price and benefits confirmed there.',14,C.mut)+B(272,280,44,34,'#2e544a',7,C.M)+P('M281 280 V 272 a13 13 0 0 1 26 0 V 280',C.M,4)+Ci(294,297,4,'#162421'));
  s+=G(2,B(20,396,320,108,'#222127',14,C.line)+AR(20,396,320,108,C.V,14)+text(36,424,'Future plans may change',16.5,C.ink,800)+text(36,448,'RayuCode may update plans, features or',14,C.mut)+text(36,468,'prices for future purchases only.',14,C.mut)+B(36,480,132,16,'#302d36',6,C.V)+text(102,492,'future purchase',11.5,C.ink,600,'middle')+B(182,480,140,16,'#302d36',6,C.V)+text(252,492,'new price',11.5,C.ink,600,'middle'));
  s+=G(3,B(20,520,320,96,C.card,14,C.line)+AR(20,520,320,96,C.O,14)+text(36,548,'Existing subscriptions',16.5,C.ink,800)+text(36,572,'Handled according to the applicable',14,C.mut)+text(36,592,'terms and law.',14,C.mut));
  s+=text(20,646,'Confirmed checkout details stay attached to',13.5,C.dim)+text(20,664,'the completed purchase.',13.5,C.dim);
  return {k:'finance-locked-checkout',h:680,s:s};
};

SC['services-refund-review']=function(){
  if(!m){
    var s=headBlock('Policies · refunds','Refunds are reviewed case by case','Duplicate payments, wrong transactions and verified errors may be investigated. No fixed refund window is promised.',C.S);
    s+=G(0,B(28,140,300,330,'#1f1e24',14,C.line)+AR(28,140,300,330,C.S,14)+text(46,172,'Refund review',19,C.ink,800)+L(62,240,294,240,C.S,4)+P('M178 240 L154 298 L202 298 Z','#393741',2,'#302e37')+L(62,240,76,278,C.mut,1.5)+L(62,240,106,278,C.mut,1.5)+L(294,240,250,278,C.mut,1.5)+L(294,240,280,278,C.mut,1.5)+P('M52 278 Q 84 302 116 278 Z',C.S,2.5,'#242229')+P('M240 278 Q 272 302 304 278 Z',C.S,2.5,'#242229')+text(178,330,'case by case',17,C.S,800,'middle')+text(46,366,'No blanket rule — each request',14.5,C.mut)+text(46,388,'is looked at individually, under',14.5,C.mut)+text(46,410,'the refund policy and the law.',14.5,C.mut)+T(46,428,150,24,'no fixed day count',13,'#1c2c33',C.S,C.S,false,700,9));
    var rows=[['Duplicate payments','Paid more than once? Investigated with your receipt and reference.','layers',C.V],['Wrong transactions','Incorrectly processed payments may be investigated.','bug',C.O],['Verified errors','Confirmed payment errors are investigated as well.','checks',C.M]];
    for(var k=0;k<3;k++){
      var y=140+k*86,r=rows[k];
      s+=G(k+1,B(352,y,700,76,C.card,14,C.line)+AR(352,y,700,76,r[3],14)+art(r[2],366,y+16,44)+text(424,y+32,r[0],18.5,C.ink,800)+text(424,y+56,r[1],14.5,C.mut));
    }
    s+=G(4,B(352,398,700,72,'#281e24',14,C.line)+AR(352,398,700,72,C.R,14)+B(366,410,62,46,'#32242b',8,C.R)+text(397,430,'31',15,C.R,800,'middle',true)+text(397,448,'?',13,C.R,700,'middle')+L(372,414,422,452,C.R,4)+text(446,428,'No fixed refund window',18.5,C.ink,800)+text(446,452,'Reviewed case by case — no number of days is promised.',14.5,C.mut));
    s+=text(28,492,'Nothing here removes rights or remedies that cannot legally be excluded under applicable law.',14,C.dim);
    return {k:'finance-refund-desk',h:508,s:s};
  }
  var s=headBlock('Policies · refunds','Refunds are reviewed case by case',['Refunds follow the refund policy and law —','no fixed number of days is promised.'],C.S);
  s+=G(0,B(20,128,320,170,'#1f1e24',14,C.line)+AR(20,128,320,170,C.S,14)+art('search',36,144,44)+text(88,162,'Refund review',17,C.ink,800)+text(88,184,'case by case',14.5,C.S,600)+text(36,226,'Each request is looked at individually,',14,C.mut)+text(36,246,'under the refund policy and law.',14,C.mut)+T(36,260,170,24,'no fixed day count',12.5,'#1c2c33',C.S,C.S,false,700,9));
    var rows=[['Duplicate payments','Investigated with your receipt','and payment reference.','layers',C.V],['Wrong transactions','Incorrectly processed payment','→ investigated.','bug',C.O],['Verified errors','Confirmed payment errors are','investigated.','checks',C.M]];
    for(var k=0;k<3;k++){
      var y=314+k*96,r=rows[k];
      s+=G(k+1,B(20,y,320,86,C.card,14,C.line)+AR(20,y,320,86,r[3],14)+art(r[3],30,y+22,40)+text(82,y+30,r[0],16.5,C.ink,800)+text(82,y+52,r[1],14,C.mut)+text(82,y+70,r[2],14,C.mut));
    }
    s+=G(4,B(20,602,320,112,'#281e24',14,C.line)+AR(20,602,320,112,C.R,14)+B(270,616,44,34,'#32242b',7,C.R)+text(292,632,'31',12,C.R,800,'middle',true)+L(274,620,310,646,C.R,3)+text(36,630,'No fixed refund window',16.5,C.ink,800)+text(36,654,'No day count is promised — each',14,C.mut)+text(36,674,'request is reviewed on its facts.',14,C.mut)+text(36,698,'Rights under law are never removed.',13.5,C.dim));
    return {k:'finance-refund-desk',h:730,s:s};
};

SC['services-promo-codes']=function(){
  if(!m){
    var s=headBlock('Policies · promo codes','Apply a promo code at checkout','A valid code at checkout discounts that purchase only — future renewals are not locked to that price.',C.V);
    s+=A(274,226,292,226,C.dim,2.5,7)+A(542,226,560,226,C.dim,2.5,7)+A(802,226,828,226,C.dim,2.5,7);
    s+=G(0,B(28,140,244,168,'#212026',14,C.line)+AR(28,140,244,168,C.V,14)+text(44,170,'Enter at checkout',18,C.ink,800)+B(44,184,212,36,'#1c1b21',8,C.V)+text(58,208,'PROMO-CODE',14,C.V,700,'start',true)+text(44,246,'Must be valid and applied',14.5,C.mut)+text(44,266,'during checkout.',14.5,C.mut));
    s+=G(1,B(296,140,244,168,'#1f1e24',14,C.line)+AR(296,140,244,168,C.S,14)+text(312,170,'Eligibility checked',18,C.ink,800)+chk(316,190,20,C.S,4)+text(346,206,'valid · terms apply',14.5,C.ink,600)+text(346,228,'eligibility & expiry',14,C.mut)+text(312,256,'Invalid, expired or ineligible',14.5,C.mut)+text(312,276,'codes are rejected.',14.5,C.mut));
    s+=G(2,B(564,140,236,168,'#242116',14,C.line)+AR(564,140,236,168,C.G,14)+text(580,170,'Applies once',18,C.ink,800)+B(580,184,204,58,'#302a19',8,C.G)+text(596,208,'− discount',17,C.G,800)+text(596,230,'this transaction only',13.5,C.ink,600)+text(580,264,'Accepted once — that purchase.',13.5,C.mut));
    s+=G(3,B(830,140,222,168,'#222127',14,C.line)+AR(830,140,222,168,C.O,14)+text(846,170,'Renewal not locked',17,C.ink,800)+B(846,184,120,32,'#302d36',7,C.O)+text(906,205,'next renewal',13,C.mut,600,'middle')+text(846,242,'Unless stated, the discount',13.5,C.mut)+text(846,262,'is not a locked renewal price',13.5,C.mut)+text(846,282,'— it may change later.',13.5,C.mut));
    s+=B(28,330,1024,88,'#1d1c22',14,'#35323c')+AR(28,330,1024,88,C.V,14)+text(46,360,'Discounts follow the promotion’s own terms',18,C.ink,800)+text(46,384,'Eligibility rules and expiration date apply, and a promo price does not guarantee the same price on a future renewal.',14.5,C.mut)+text(46,404,'A discount applies only to the transaction where it was accepted, unless the promotion says otherwise.',14,C.dim);
    return {k:'finance-coupon-ticket',h:440,s:s};
  }
  var s=headBlock('Policies · promo codes','Apply a promo code at checkout',['A valid code entered at checkout discounts','that purchase — future renewals are not','locked to the promo price.'],C.V);
  s+=G(0,B(20,148,320,104,'#212026',14,C.line)+AR(20,148,320,104,C.V,14)+text(36,176,'Enter at checkout',16.5,C.ink,800)+B(36,186,288,32,'#1c1b21',8,C.V)+text(50,207,'PROMO-CODE',13.5,C.V,700,'start',true)+text(36,240,'Must be valid and applied at checkout.',14,C.mut));
  s+=G(1,B(20,264,320,104,'#1f1e24',14,C.line)+AR(20,264,320,104,C.S,14)+text(36,292,'Eligibility checked',16.5,C.ink,800)+text(36,316,'Promo terms, eligibility and expiry apply;',14,C.mut)+text(36,336,'invalid or ineligible codes are rejected.',14,C.mut)+chk(290,276,16,C.S,3.5));
  s+=G(2,B(20,382,320,104,'#242116',14,C.line)+AR(20,382,320,104,C.G,14)+text(36,410,'Applies once',16.5,C.ink,800)+B(36,420,288,44,'#302a19',8,C.G)+text(50,440,'− discount',16,C.G,800)+text(50,456,'this transaction only',12.5,C.ink,600));
  s+=G(3,B(20,500,320,104,'#222127',14,C.line)+AR(20,500,320,104,C.O,14)+text(36,528,'Renewal not locked',16.5,C.ink,800)+text(36,552,'Unless stated, the discount is not',14,C.mut)+text(36,572,'a guaranteed future renewal price.',14,C.mut));
  s+=text(20,630,'Discounts follow each promotion’s own terms,',13.5,C.dim)+text(20,648,'eligibility rules and expiration date.',13.5,C.dim);
  return {k:'finance-coupon-ticket',h:664,s:s};
};

var fn=SC[d.id];
if(!fn){
  fn=function(){
    var c=C.V,nodes=d.nodes||[],s=headBlock('Account · billing',d.title||'Account',d.summary||'',c),h;
    if(!m){
      var cols=nodes.length>4?3:2,cw=(1024-(cols-1)*14)/cols,rh=Math.min(96,Math.floor(280/Math.ceil(nodes.length/cols))-10);
      for(var i=0;i<nodes.length;i++){var x=28+(i%cols)*(cw+14),y=140+Math.floor(i/cols)*(rh+12);s+=G(i,B(x,y,cw,rh,C.card,12,C.line)+AR(x,y,cw,rh,c,12)+art(nodes[i].icon||'credit',x+10,y+12,34)+text(x+54,y+32,nodes[i].title||'',16.5,C.ink,800)+text(x+54,y+54,nodes[i].subtitle||'',13.5,C.mut));}
      h=160+Math.ceil(nodes.length/cols)*(rh+12);
    }else{
      for(var j=0;j<nodes.length;j++){var yy=128+j*92;s+=G(j,B(20,yy,320,82,C.card,12,C.line)+AR(20,yy,320,82,c,12)+art(nodes[j].icon||'credit',30,yy+14,36)+text(80,yy+32,nodes[j].title||'',16,C.ink,800)+text(80,yy+56,nodes[j].subtitle||'',13.5,C.mut));}
      h=144+nodes.length*92;
    }
    return {k:'finance-generic',h:h,s:s};
  };
}
var r=fn();
return {kind:r.k, svg:r.s, height:r.h};
};

export default scene;
