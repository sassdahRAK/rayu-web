/* Adapted from the RayuCode Field guide scene module "media"
   (rayu-docx-img.vercel.app, window.__STORY_SCENES; flow-data equals local animation-picture-docx/architecture.html).
   Pure static SVG artwork; typed at the loader boundary in TS. */
const scene = (d,m,u)=>{
const Wd=m?360:1080;
const V='#a18ce6',V2='#967fe0',CY='#44b2c3',TL='#4baea2',AM='#cea948',OR='#d3905a',RS='#dd828f',PK='#d782af',LM='#96c052',BL='#7ca2d0',GR='#4eb18d',RD='#da8282',GD='#d7bc67',INK='#f5f3ef',MUT='#c5c1bb',DIM='#a4a097',LINE='#36343e',PANEL='#1e1d23',PANEL2='#222127',DEEP='#1b1a1f',PAPER='#eae7df',PAPER2='#dbd5ca',NAVY='#19181d';
const X=(x,y,v,sz,f,w,a,mo)=>u.text(x,y,String(v),sz===undefined?16:sz,f||INK,w||500,a||'start',!!mo);
const PN=(x,y,w,h,f,r,st,sw)=>u.box(x,y,w,h,f===undefined?PANEL:f,r===undefined?14:r,st||'none',sw);
const CI=(x,y,r,f,st,sw)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f||'none'}"${st?` stroke="${st}" stroke-width="${sw||2}"`:''}/>`;
const LN=(x1,y1,x2,y2,c,sw,extra)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c||V}" stroke-width="${sw||2.5}" stroke-linecap="round"${extra||''}/>`;
const PA=(dd,c,sw,dash,cls)=>`<path d="${dd}" fill="none" stroke="${c||V}" stroke-width="${sw||2.5}" stroke-linecap="round" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}${cls?` class="${cls}"`:''}/>`;
const AR=(x1,y1,x2,y2,c,sw,hd)=>{c=c||V2;sw=sw||2.6;hd=hd||9;const a=Math.atan2(y2-y1,x2-x1);const ax=x2-hd*Math.cos(a),ay=y2-hd*Math.sin(a);const a1=a-0.48,a2=a+0.48;return LN(x1,y1,ax.toFixed(1),ay.toFixed(1),c,sw)+`<polygon points="${x2},${y2} ${(x2-hd*Math.cos(a1)).toFixed(1)},${(y2-hd*Math.sin(a1)).toFixed(1)} ${(x2-hd*Math.cos(a2)).toFixed(1)},${(y2-hd*Math.sin(a2)).toFixed(1)}" fill="${c}"/>`;};
const CK=(x,y,s,c)=>`<path d="M${x} ${y} l${(s*0.34).toFixed(1)} ${(s*0.36).toFixed(1)} l${(s*0.66).toFixed(1)} ${(-s*0.74).toFixed(1)}" fill="none" stroke="${c||GR}" stroke-width="${Math.max(2,s*0.24).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const XX=(x,y,s,c)=>`<path d="M${(x-s/2).toFixed(1)} ${(y-s/2).toFixed(1)} L${(x+s/2).toFixed(1)} ${(y+s/2).toFixed(1)} M${(x+s/2).toFixed(1)} ${(y-s/2).toFixed(1)} L${(x-s/2).toFixed(1)} ${(y+s/2).toFixed(1)}" fill="none" stroke="${c||RD}" stroke-width="${Math.max(2,s*0.22).toFixed(1)}" stroke-linecap="round"/>`;
const RG=(x,y,w,h,r,c,sw)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c||LINE}" stroke-width="${sw||2}" class="story-accent"/>`;
const GP=(i,inner,cls)=>`<g data-part="${i}"${cls?` class="${cls}"`:''}>${inner}</g>`;
const FIT=(px,sz,mo)=>Math.max(4,Math.floor(px/(sz*(mo?0.6:0.55))));
const WR=(str,max)=>{const out=[];String(str).split(' ').forEach(w=>{const t=out.length?out[out.length-1]+' '+w:w;if(t.length>max&&out.length){out.push(w);}else{out[out.length?out.length-1:0]=t;}});return out;};
const TB=(x,y,v,max,sz,f,w,lh,mo)=>{const ls=Array.isArray(v)?v:WR(v,max);let s='';ls.forEach((ln,i)=>{s+=X(x,y+i*lh,ln,sz,f,w,'start',mo);});return s;};
const CH=(x,y,w,h,label,fill,stroke,tcol,sz,mono,bold)=>PN(x,y,w,h,fill===undefined?PANEL2:fill,h/2,stroke||'none')+X(x+w/2,y+h/2+(sz||14)*0.36,label,sz||14,tcol||INK,bold||600,'middle',!!mono);
const WV=(x,y,w,h,n,seed,cols,round)=>{let s='';const bw=w/n;for(let i=0;i<n;i++){const v=0.22+0.78*Math.abs(Math.sin(i*0.83+seed)*Math.cos(i*0.31+seed*1.37));const hh=Math.max(3,h*v);s+=`<rect x="${(x+i*bw+bw*0.2).toFixed(1)}" y="${(y+(h-hh)/2).toFixed(1)}" width="${(bw*0.6).toFixed(1)}" height="${hh.toFixed(1)}" rx="${(round===undefined?Math.min(2.6,bw*0.3):round).toFixed(1)}" fill="${cols[i%cols.length]}"/>`;}return s;};
const PIC_IMG=(x,y,w,h,c1,c2,sky)=>{return PN(x,y,w,h,sky||'#24232a',6)+CI(x+w*0.74,y+h*0.28,Math.min(w,h)*0.09,AM)+`<path d="M${x+2} ${y+h-2} L${x+w*0.36} ${y+h*0.42} L${x+w*0.58} ${y+h*0.72} L${x+w*0.74} ${y+h*0.52} L${x+w-2} ${y+h-2} Z" fill="${c1||'#3b3944'}"/>`+`<path d="M${x+2} ${y+h-2} L${x+w*0.22} ${y+h*0.62} L${x+w*0.46} ${y+h-2} Z" fill="${c2||'#35323c'}"/>`;};
const PIC_DOC=(x,y,w,h,c,fold)=>`<path d="M${x} ${y+4} q0 -4 4 -4 h${w-12} l12 12 v${h-12} q0 4 -4 4 h${w-4} q-4 0 -4 -4 Z" fill="${c||'#f1eee9'}" opacity="0.95"/><path d="M${x+w-12} ${y} l12 12 h-9 q-3 0 -3 -3 Z" fill="${fold||'#a6afca'}"/>`;
const PIC_MIC=(x,y,s,c,st)=>{c=c||CY;const sw=st||Math.max(2.2,s*0.09);return `<rect x="${x+s*0.34}" y="${y+s*0.06}" width="${s*0.32}" height="${s*0.52}" rx="${s*0.16}" fill="${c}"/><path d="M${x+s*0.2} ${y+s*0.42} a${s*0.3} ${s*0.3} 0 0 0 ${s*0.6} 0" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/><line x1="${x+s*0.5}" y1="${y+s*0.74}" x2="${x+s*0.5}" y2="${y+s*0.92}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/><line x1="${x+s*0.32}" y1="${y+s*0.93}" x2="${x+s*0.68}" y2="${y+s*0.93}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`;};
const PIC_SPK=(x,y,s,c)=>{c=c||AM;const sw=Math.max(2.2,s*0.085);return `<path d="M${x+s*0.08} ${y+s*0.36} h${s*0.2} l${s*0.26} ${-s*0.24} v${s*0.76} l${-s*0.26} ${-s*0.24} h${-s*0.2} Z" fill="${c}"/><path d="M${x+s*0.64} ${y+s*0.32} q${s*0.16} ${s*0.18} 0 ${s*0.36} M${x+s*0.78} ${y+s*0.2} q${s*0.3} ${s*0.3} 0 ${s*0.6}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`;};
const PIC_CLOCK=(x,y,r,c,ang)=>{c=c||AM;ang=ang===undefined?-0.9:ang;const hx=x+r*0.56*Math.sin(ang),hy=y-r*0.56*Math.cos(ang);return CI(x,y,r,'#1e1d23',c,Math.max(2,r*0.13))+`<line x1="${x}" y1="${y}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="${c}" stroke-width="${Math.max(2,r*0.1)}" stroke-linecap="round"/>`+LN(x,y,x+r*0.36,y+r*0.1,c,Math.max(2,r*0.1));};
const PIC_TICK=(x,y,w,h,fill,label,col,sz)=>`<path d="M${x} ${y} h${w-14} v${h*0.62} l14 14 v${h*0.24} h${w*0.14} v${h*0.14} q0 6 -6 6 h${-w} q-6 0 -6 -6 Z" fill="${fill||'#33313a'}" stroke="${col||V}" stroke-width="1.6"/>${label?X(x+w/2+4,y+h*0.56,label,sz||15,INK,700,'middle',true):''}`;
const GLS=(x,y,w,h,r,f,st,sw)=>PN(x,y,w,h,f,r,st,sw);
const HEAD=(title,sub)=>{
 if(!m){let h=X(36,48,title,24,INK,700);const sl=Array.isArray(sub)?sub:[sub];sl.forEach((l,i)=>h+=X(36,76+i*19,l,15,MUT));return {svg:h,y:0};}
 const tl=WR(title,FIT(324,18));const sl=Array.isArray(sub)?sub:WR(sub,FIT(324,12.2));let h='';tl.forEach((l,i)=>h+=X(18,36+i*21,l,18,INK,700));const sy=36+(tl.length-1)*21+21;sl.forEach((l,i)=>h+=X(18,sy+i*16,l,12.2,MUT));return {svg:h,y:sy+(sl.length-1)*16+8+8};
};
const S={};
/* ---------- shared illustration: fox under a streetlamp ---------- */
const FOX=(cx,cy,w,h,mode)=>{const sk=mode==='sketch',ed=mode==='edit';const ln=sk?'#34323b':'none';const body=sk?'none':(ed?'#d79a61':OR),dark=sk?'none':(ed?'#bb7749':'#af7242'),lite=sk?'none':'#f5e7d3';let s='';s+=PN(cx,cy,w,h,sk?'#e4dfd3':'#232228',10);s+=`<clipPath id="sm-foxclip-${Math.round(w)}-${sk?'s':ed?'e':'p'}"><rect x="${cx}" y="${cy}" width="${w}" height="${h}" rx="10"/></clipPath><g clip-path="url(#sm-foxclip-${Math.round(w)}-${sk?'s':ed?'e':'p'})">`;
const gy=cy+h*0.88;
if(sk){s+=`<path d="M${cx} ${cy+h*0.62} Q${cx+w*0.3} ${cy+h*0.54} ${cx+w*0.6} ${cy+h*0.63} T${cx+w} ${cy+h*0.6}" fill="none" stroke="${ln}" stroke-width="${Math.max(1.2,h*0.008)}" stroke-dasharray="5 6" opacity="0.5"/>`;}
s+=`<ellipse cx="${cx+w*0.5}" cy="${gy+h*0.04}" rx="${w*0.62}" ry="${h*0.14}" fill="${sk?'none':'#1f1e23'}" opacity="${sk?0:0.85}"${sk?` stroke="${ln}" stroke-width="1.2"`:''}/>`;
/* lamp */
const lx=cx+w*0.80,larm=cx+w*0.64,lamY=cy+h*0.17;
s+=`<line x1="${lx}" y1="${gy}" x2="${lx}" y2="${lamY}" stroke="${sk?ln:'#878278'}" stroke-width="${Math.max(3,h*0.026)}" stroke-linecap="round"/>`;
s+=`<path d="M${lx} ${lamY} Q${lx} ${lamY-h*0.07} ${larm} ${lamY-h*0.05}" fill="none" stroke="${sk?ln:'#878278'}" stroke-width="${Math.max(3,h*0.024)}" stroke-linecap="round"/>`;
if(!sk){const gr=ed?0.34:0.24;s+=`<circle cx="${larm}" cy="${lamY}" r="${h*0.42}" fill="${AM}" opacity="${gr*0.45}"/><circle cx="${larm}" cy="${lamY}" r="${h*0.22}" fill="${AM}" opacity="${gr}"/>`;}
s+=`<path d="M${larm-h*0.075} ${lamY+h*0.02} L${larm+h*0.075} ${lamY+h*0.02} L${larm+h*0.05} ${lamY-h*0.05} L${larm-h*0.05} ${lamY-h*0.05} Z" fill="${sk?'none':(ed?'#dec07a':'#aea9a0')}" stroke="${sk?ln:'none'}" stroke-width="1.6"/>`;
/* tail */
s+=`<path d="M${cx+w*0.31} ${cy+h*0.78} C${cx+w*0.10} ${cy+h*0.84} ${cx+w*0.09} ${cy+h*0.56} ${cx+w*0.21} ${cy+h*0.58}" fill="none" stroke="${sk?ln:dark}" stroke-width="${h*0.085}" stroke-linecap="round"/>`;
if(!sk)s+=`<circle cx="${cx+w*0.21}" cy="${cy+h*0.58}" r="${h*0.05}" fill="${lite}"/>`;
/* body */
s+=`<ellipse cx="${cx+w*0.40}" cy="${cy+h*0.74}" rx="${w*0.125}" ry="${h*0.17}" fill="${body}" stroke="${ln}" stroke-width="1.8"/>`;
if(!sk)s+=`<ellipse cx="${cx+w*0.425}" cy="${cy+h*0.78}" rx="${w*0.06}" ry="${h*0.1}" fill="${lite}"/>`;
/* ears + head */
const hx=cx+w*0.40,hy=cy+h*0.47,r=h*0.135;
s+=`<path d="M${hx-r*0.85} ${hy-r*0.25} L${hx-r*0.7} ${hy-r*1.35} L${hx-r*0.05} ${hy-r*0.72} Z" fill="${sk?'none':dark}" stroke="${ln}" stroke-width="1.8"/><path d="M${hx+r*0.2} ${hy-r*0.78} L${hx+r*0.78} ${hy-r*1.3} L${hx+r*0.9} ${hy-r*0.18} Z" fill="${sk?'none':body}" stroke="${ln}" stroke-width="1.8"/>`;
s+=`<circle cx="${hx}" cy="${hy}" r="${r}" fill="${body}" stroke="${ln}" stroke-width="1.8"/>`;
if(!sk)s+=`<ellipse cx="${hx+r*0.62}" cy="${hy+r*0.22}" rx="${r*0.62}" ry="${r*0.48}" fill="${lite}"/>`;
s+=`<circle cx="${hx+r*0.28}" cy="${hy-r*0.18}" r="${Math.max(1.6,r*0.14)}" fill="${sk?ln:'#1d1c21'}"/>`;
if(!sk)s+=`<circle cx="${hx+r*0.98}" cy="${hy+r*0.16}" r="${Math.max(1.6,r*0.15)}" fill="#1d1c21"/>`;
/* book */
const bx=cx+w*0.44,by=cy+h*0.66,bw=w*0.15,bh=h*0.115;
s+=`<g transform="rotate(-8 ${bx} ${by})"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="2" fill="${sk?'#e4dfd3':'#ede6d7'}" stroke="${sk?ln:'#aba28e'}" stroke-width="1.6"/><rect x="${bx+bw}" y="${by}" width="${bw}" height="${bh}" rx="2" fill="${sk?'#e4dfd3':'#e7e0d0'}" stroke="${sk?ln:'#aba28e'}" stroke-width="1.6"/>${sk?'':`<line x1="${bx+bw}" y1="${by}" x2="${bx+bw}" y2="${by+bh}" stroke="#aba28e" stroke-width="1.6"/>`}</g>`;
if(ed){/* crown + sparkles */const cyx=hx,cyy=hy-r*1.55;s+=`<path d="M${cyx-r*0.62} ${cyy} l${r*0.1} ${-r*0.55} l${r*0.3} ${r*0.34} l${r*0.24} ${-r*0.5} l${r*0.24} ${r*0.5} l${r*0.3} ${-r*0.34} l${r*0.1} ${r*0.55} Z" fill="${GD}" stroke="#a4843c" stroke-width="1.4"/>`;}
s+=`</g>`;
if(sk)s+=PN(cx,cy,w,h,'none',10,'#34323b',2);
return s;};
/* ============ 1. media-endpoints (hub) ============ */
S['media-endpoints']=()=>{const a=[['image',V,'#312e37'],['play',PK,'#232128'],['mic',CY,'#1e3039'],['audio',AM,'#302b1f'],['document',TL,'#1a2b29']];let svg='';
if(!m){svg+=X(36,52,'One key · six media doors',24,INK,700)+X(36,80,'The same Rayu key and base URL reach every media endpoint your plan enables.',15,MUT);
const tiles=[[452,92],[772,92],[452,226],[772,226],[452,360],[772,360]];
const cols=[V,PK,CY,AM,TL,GR];
tiles.forEach((t,i)=>{const ey=t[1]+58;svg+=PA(`M292 253 C380 253 366 ${ey} ${t[0]-2} ${ey}`,cols[i],2.5,null,'story-accent');});
let n0=`<defs><linearGradient id="sm-me-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#322f39"/><stop offset="1" stop-color="#1f1e24"/></linearGradient></defs>`+`<rect x="36" y="128" width="256" height="250" rx="18" fill="url(#sm-me-g)"/>`+CI(82,180,32,'#393741')+u.art('key',60,158,44)+X(126,172,'Rayu gateway key',22,INK,700)+X(126,196,'one key · every media call',14.5,MUT);
n0+=PN(54,218,220,66,'#1b1a1f',10)+X(66,242,'Authorization:',12.5,MUT,500,'start',true)+X(66,266,'Bearer rayu_sk_live_…',13.5,AM,600,'start',true);
n0+=LN(54,304,274,304,LINE,1.5)+X(54,330,'gateway.rayucode.com/v1',14.5,TL,600,'start',true)+TB(54,354,'Your plan decides which endpoints open.',FIT(220,14.5),14.5,MUT,500,19)+RG(36,128,256,250,18,'#6a57ab',2);
svg+=GP(0,n0);
const rec=d.nodes.slice(1);rec.forEach((nd,i)=>{const [x,y]=tiles[i],c=cols[i+1];let t=PN(x,y,272,116,'#1f1d23',16)+`<circle cx="${x+44}" cy="${y+58}" r="27" fill="${a[i][2]}"/>`+u.art(nd.icon,x+26,y+40,36)+X(x+84,y+50,nd.title,18,INK,700)+X(x+84,y+80,nd.subtitle,13.5,c,600,'start',true)+`<rect x="${x}" y="${y}" width="272" height="116" rx="16" fill="none" stroke="${c}" stroke-opacity="0.45" stroke-width="2" class="story-accent"/>`;svg+=GP(i+1,t);});
return {kind:'media-gateway-doors',svg,height:500};}
/* mobile */
svg+=X(18,38,'One key · six doors',19,INK,700)+X(18,60,'Plan decides which endpoints open.',13.5,MUT);
const tilesM=[];for(let i=0;i<6;i++)tilesM.push([16,188+i*84]);
const cols=[V,PK,CY,AM,TL,GR];
tilesM.forEach((t,i)=>{svg+=PA(`M180 170 C180 ${t[1]-26} ${i%2?330:30} ${t[1]-24} ${i%2?330:30} ${t[1]}`,cols[i],2.2,null,'story-accent');});
let n0=PN(16,80,328,92,'url(#sm-me-gm)',16)+`<defs><linearGradient id="sm-me-gm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#322f39"/><stop offset="1" stop-color="#1f1e24"/></linearGradient></defs>`+CI(48,126,23,'#393741')+u.art('key',33,111,30)+X(80,118,'Rayu gateway key',16.5,INK,700)+X(80,138,'gateway.rayucode.com/v1',12,TL,600,'start',true)+X(80,156,'Bearer rayu_sk_live_…',11.5,AM,600,'start',true)+RG(16,80,328,92,16,'#6a57ab',2);
svg+=GP(0,n0);
d.nodes.slice(1).forEach((nd,i)=>{const y=188+i*84,c=cols[i];let t=PN(16,y,328,72,'#1f1d23',14)+`<circle cx="50" cy="${y+36}" r="21" fill="${a[i][2]}"/>`+u.art(nd.icon,35,y+21,30)+X(84,y+32,nd.title,16,INK,700)+X(84,y+54,nd.subtitle,13,c,600,'start',true)+`<rect x="16" y="${y}" width="328" height="72" rx="14" fill="none" stroke="${c}" stroke-opacity="0.45" stroke-width="2" class="story-accent"/>`;svg+=GP(i+1,t);});
return {kind:'media-gateway-doors',svg,height:720};};
/* ============ 2. generate-image-flow (steps) ============ */
S['generate-image-flow']=()=>{let svg='';
if(!m){svg+=X(36,50,'Prompt → pixels: the image pipeline',23,INK,700)+X(36,76,'POST /v1/images/generations returns base64 bytes or a URL — you keep the file.',15,MUT);
/* n0 */
let n0=PN(32,98,256,352,PANEL,16)+X(50,132,'Find an image model',19,INK,700)+CH(50,146,134,26,'?modality=image','#1d1c21','#32595e',CY,12.5,true);
const rows=[['catalog entry',false],['image model id',true],['catalog entry',false]];
rows.forEach((r,i)=>{const yy=184+i*42;n0+=PN(50,yy,220,34,r[1]?'#33313b':'#1c1b20',9,r[1]?V:LINE,r[1]?2:1.2)+CI(69,yy+17,7,'none',r[1]?V:MUT,2)+LN(73,yy+21,77,yy+16,r[1]?V:MUT,2)+X(86,yy+21.5,r[0],12.5,r[1]?INK:MUT,600,'start',true)+(r[1]?CK(246,yy+20,13,GR):'');});
n0+=TB(50,326,['Filter the catalog by modality,','then pick an exact model id.'],FIT(220,14.5),14.5,MUT,500,21)+AR(164,406,164,432,V2,2.6)+RG(32,98,256,352,16,V,2);svg+=GP(0,n0);
/* n1 */
let n1=PN(334,98,346,352,PANEL,16)+X(352,132,'Request the image',19,INK,700)+X(352,154,'/v1/images/generations',12.5,V,600,'start',true)+FOX(352,168,310,186,'paint');
n1+=PN(352,366,310,66,'#1b1a1f',10)+X(364,388,'"prompt"',12.5,AM,600,'start',true)+TB(364,410,['a watercolor fox reading a book under','a streetlamp'],FIT(286,14),14,INK,500,19)+RG(334,98,346,352,16,CY,2);svg+=GP(1,n1);
/* n2 */
let n2=PN(712,98,336,150,PANEL,16)+X(730,130,'Choose response format',18,INK,700);
n2+=PN(730,144,142,86,'#33313b',11,V,2)+X(746,176,'b64_json',15,INK,700,'start',true)+X(746,196,'bytes inline',12.5,MUT)+CI(850,164,9,GR)+CK(845,165,11,'#0f211a');
n2+=PN(886,144,142,86,'#1c1b20',11,LINE,1.5)+X(902,176,'url',15,INK,700,'start',true)+X(902,196,'hosted link',12.5,MUT)+X(902,214,'fetch later',12,MUT);
n2+=RG(712,98,336,150,16,V,2);svg+=GP(2,n2);
/* n3 */
let n3=PN(712,266,336,184,PANEL,16)+X(730,298,'Store the output',18,INK,700);
n3+=PA('M800 316 v42 M800 358 l-14 -13 M800 358 l14 -13',AM,3.2)+`<path d="M760 372 h96 l-10 26 h-76 Z" fill="#312f38" stroke="${BL}" stroke-width="2"/>`+LN(752,372,848,372,BL,2.5);
n3+=X(898,352,'save it',14.5,BL,600)+X(898,372,'yourself',14.5,BL,600);
n3+=X(730,424,'No media library is kept',15,INK,600)+X(730,442,'download or upload the bytes yourself',13.5,MUT)+RG(712,266,336,184,16,BL,2);svg+=GP(3,n3);
return {kind:'image-generation-studio',svg,height:500};}
/* mobile 360 x 724 */
svg+=X(18,38,'Prompt → pixels',18,INK,700)+X(18,59,'POST /v1/images/generations',12.5,V,600,'start',true);
let n0=PN(14,72,332,112,PANEL,14)+X(28,98,'Find an image model',15.5,INK,700)+CH(28,110,146,28,'?modality=image','#1d1c21','#32595e',CY,12.5,true);
n0+=PN(184,110,148,38,'#33313b',9,V,2)+CI(199,129,6,'none',V,2)+X(212,134,'pick model id',12,MUT,600,'start',true)+CK(314,130,12,GR)+X(28,164,'filter by modality, then pick an exact id',13,MUT)+RG(14,72,332,112,14,V,2);svg+=GP(0,n0);
let n1=PN(14,196,332,262,PANEL,14)+X(28,222,'Request the image',15.5,INK,700)+X(28,240,'/v1/images/generations',11.5,V,600,'start',true)+FOX(28,248,304,140,'paint');
n1+=PN(28,396,304,54,'#1b1a1f',9)+X(38,412,'"prompt"',11.5,AM,600,'start',true)+X(38,428,'a watercolor fox reading a book',13,INK)+X(38,443,'under a streetlamp',13,INK)+RG(14,196,332,262,14,CY,2);svg+=GP(1,n1);
let n2=PN(14,472,332,112,PANEL,14)+X(28,498,'Choose response format',15.5,INK,700);
n2+=PN(28,510,142,60,'#33313b',10,V,2)+X(42,538,'b64_json',14.5,INK,700,'start',true)+X(42,556,'bytes inline',12,MUT)+CI(152,526,8,GR)+CK(148,527,10,'#0f211a');
n2+=PN(180,510,152,60,'#1c1b20',10,LINE,1.5)+X(194,538,'url',14.5,INK,700,'start',true)+X(194,556,'hosted link',12,MUT);
n2+=RG(14,472,332,112,14,V,2);svg+=GP(2,n2);
let n3=PN(14,598,332,112,PANEL,14)+X(28,624,'Store the output',15.5,INK,700)+X(28,652,'No media library kept',14,INK,600)+X(28,674,'save the bytes or URL yourself',13,MUT);
n3+=CI(300,638,20,'#312f38',BL,2)+PA('M300 626 v20 M300 646 l-8 -8 M300 646 l8 -8',AM,2.6)+RG(14,598,332,112,14,BL,2);svg+=GP(3,n3);
[184,458,584].forEach(y=>{svg+=AR(180,y,180,y+11,V2,2.4);});
return {kind:'image-generation-studio',svg,height:724};};
/* ---------- mini-visual motif renderer (draws inside w x h at 0,0) ---------- */
const VK=(k,w,h,c1,c2,arg)=>{arg=arg||{};const cB=c2||c1;let s='';
if(k==='wave'){const cols=arg.cols||[c1,cB];const n=Math.max(8,Math.min(38,Math.round(w/6)));const wh=h*(arg.lbl?0.62:0.84),wy=(h-wh)/2+(arg.lbl?7:0);s+=WV(2,wy,w-4,wh,n,arg.seed||1,cols);if(arg.lbl){const lw=Math.min(w,arg.lbl.length*7.2+20);s+=CH(0,0,lw,21,arg.lbl,'#1c1b20',c1,c1,11.5,true);}if(arg.chunks){for(let i=1;i<arg.chunks;i++){const cx=(w*i/arg.chunks).toFixed(1);s+=LN(cx,wy-2,cx,wy+wh+2,c1,1.3,' opacity="0.45"');}}}
else if(k==='stack'){const lines=arg.lines||[];const maxL=Math.max(...lines.map(l=>String(l[0]).length),4);const fs=Math.min(arg.fs||13,Math.max(9.5,(h-6)/lines.length/1.6),Math.max(8.2,(w-10)/(maxL*0.63)));const rh=Math.min((h-4)/lines.length,fs*1.72);let yy=(h-rh*lines.length)/2;lines.forEach(l=>{const hl=l[2]===1;if(hl)s+=PN(0,yy+1,w-2,rh-2,'#34313b',5);s+=X(6,yy+rh*0.69,l[0],fs,l[1]||INK,hl?700:500,'start',true);yy+=rh;});}
else if(k==='chips'){const items=(arg.items||[]).map(t=>({sel:t[0]==='*',bad:t[0]==='!',txt:t.replace(/^[*!]/,'')}));const fs=arg.fs||(w<150?11.5:13);const ch=Math.min(30,Math.max(21,fs*1.85)),gap=6;let rows=[],cx=0;items.forEach(it=>{const cw=Math.min(w,Math.max(42,it.txt.length*fs*0.58+20));if(cx>0&&cx+cw>w){rows.push(cx);cx=0;}if(!rows.rowsCount){}rows.push?0:0;it.cw=cw;it.cx=cx;it.row=rows.length - (cx===0?0:0);cx+=cw+gap;});
/* layout pass 2 (simple) */let linesArr=[[]],cur=0;items.forEach(it=>{if(cur>0&&cur+it.cw>w){linesArr.push([]);cur=0;}it.cx=cur;it.row=linesArr.length-1;linesArr[it.row].push(it);cur+=it.cw+gap;});
const totalH=linesArr.length*ch+(linesArr.length-1)*gap;let oy=Math.max(0,(h-totalH)/2);linesArr.forEach((row,ri)=>{row.forEach(it=>{const yy=oy+ri*(ch+gap);s+=PN(it.cx,yy,it.cw,ch,it.sel?'#33313a':it.bad?'#31222b':'#1c1b20',ch/2,it.sel?c1:it.bad?RD:'#323039',it.sel||it.bad?2:1.2)+X(it.cx+it.cw/2,yy+ch/2+fs*0.36,(it.sel?'✓ ':'')+it.txt,fs,it.sel?INK:it.bad?RD:MUT,it.sel||it.bad?700:500,'middle',arg.mono!==false);});});}
else if(k==='toggle'){const on=arg.on!==0;if(h<74){const ph=24,pw=Math.min(52,w*0.3),ty=(h-ph)/2,lbl=arg.lbl||'',sub=arg.sub||'';s+=PN(4,ty,pw,ph,on?'#2b4842':'#211f26',ph/2,on?GR:LINE,2)+CI(on?4+pw-ph/2:4+ph/2,ty+ph/2,ph/2-4,on?GR:MUT);const tx=4+pw+12;if(lbl)s+=X(tx,h/2-(sub?3:-4),lbl,Math.min(13.5,w-tx-4),INK,700,'start',true);if(sub)s+=X(tx,h/2+12,sub,10.5,MUT,500);}else{const pw=Math.min(66,w*0.5),ph=27;if(arg.lbl)s+=X(w/2,h*0.22,arg.lbl,Math.min(15,h*0.2),INK,700,'middle',true);const ty=arg.lbl&&arg.sub?h*0.36:(h-ph)/2;s+=PN(w/2-pw/2,ty,pw,ph,on?'#2b4842':'#211f26',ph/2,on?GR:LINE,2)+CI(on?w/2+pw/2-ph/2:w/2-pw/2+ph/2,ty+ph/2,ph/2-4,on?GR:MUT);if(arg.sub)s+=X(w/2,h*0.92,arg.sub,Math.min(12,h*0.13),MUT,500,'middle');}}
else if(k==='doc'){const ls=arg.lines||[];const dw=Math.min(w*0.74,(h-4)*0.72,arg.dw||150),dh=Math.min(h-4,dw*1.3),dx=(w-dw)/2,dy=(h-dh)/2;s+=PIC_DOC(dx,dy,dw,dh,arg.paper||'#f4f3ef',arg.fold||'#aeb6d1');const maxL=Math.max(...ls.map(l=>l.length),6);const fs=Math.min(12,Math.max(9,dw/(maxL*0.62)));ls.forEach((l,i)=>{s+=X(dx+8,dy+dh*0.34+i*fs*1.5,l,fs,'#232128',i===0?700:500,'start',true);});}
else if(k==='file'){const fw=Math.min(w,arg.w||w*0.94),fh=Math.min(h,arg.h||h*0.92),fx=(w-fw)/2,fy=(h-fh)/2;s+=PN(fx,fy,fw,fh,'#1e1d23',11,c1,2)+`<path d="M${fx+12} ${fy+12} h${fw*0.16} l7 8 h${fw*0.58} v${fh*0.24} h${-fw*0.16}" fill="none" stroke="${c1}" stroke-width="2.2" stroke-linejoin="round"/>`+WV(fx+10,fy+fh*0.34,fw-20,fh*0.36,Math.max(8,Math.round(fw/7)),arg.seed||2,[c1,cB])+(arg.name?X(fx+fw/2,fy+fh-9,arg.name,Math.min(arg.fs||12.5,(fw-8)/(arg.name.length*0.62)),INK,700,'middle',true):'');}
else if(k==='ticket'){const th=Math.min(h-2,arg.h||Math.min(h*0.72,100)),tw=Math.min(w,arg.w||w*0.96),tx=(w-tw)/2,ty=(h-th)/2;const cut=tx+tw*0.7;s+=PN(tx,ty,tw,th,'#242229',10,c1,2)+CI(tx,ty+th/2,th*0.09,PANEL)+CI(tx+tw,ty+th/2,th*0.09,PANEL)+LN(cut,ty+8,cut,ty+th-8,c1,1.6,' stroke-dasharray="4 4" opacity="0.7"');const fs=Math.min(18,th*0.34);s+=X(tx+tw*0.36,ty+th*0.48,arg.lbl||'ticket',fs,INK,700,'middle',true)+(arg.sub?X(tx+tw*0.36,ty+th*0.76,arg.sub,Math.min(12,th*0.24),cB,600,'middle'):'')+PA(`M${tx+tw*0.8} ${ty+th*0.3} v${th*0.4} m-8 -${th*0.28} v${th*0.18} m0 ${th*0.22} v${th*0.18}`,c1,2);}
else if(k==='clock'){const r=Math.min(h*0.3,w*0.15,30),cx=r+4,cy=h*0.5;s+=PIC_CLOCK(cx,cy,r,arg.c||AM,arg.ang);const bx=cx+r+12,bw=w-bx-2;
 if(arg.dual){const bh=Math.max(9,Math.min(18,h*0.16));[[0.55,'client timeout',RD],[1,arg.lbl||'server render',AM]].forEach((b,i)=>{const by=i===0?h*0.5-bh-12:h*0.5+10;s+=X(bx,by-4,b[1],Math.min(11.5,h*0.15),b[2],600)+PN(bx,by,bw,bh,'#1c1b20',bh/2,LINE,1.2)+PN(bx,by,bw*b[0],bh,b[2],bh/2);});}
 else{if(arg.lbl)s+=X(bx,h*0.33,arg.lbl,Math.min(13,h*0.17),MUT,600);if(arg.bar!==undefined)s+=PN(bx,h*0.44,bw,Math.max(10,Math.min(16,h*0.16)),'#1c1b20',8,LINE,1.2)+PN(bx,h*0.44,bw*arg.bar,Math.max(10,Math.min(16,h*0.16)),arg.c||AM,8);if(arg.sub)s+=X(bx,h*0.86,arg.sub,Math.min(11.5,h*0.15),MUT);}}
else if(k==='shield'){const sh=Math.min(h*0.66,w*0.5,66),sw=sh*0.82,cx=w/2,cy=sh*0.52+2;s+=`<path d="M${cx} ${cy-sh*0.5} L${cx+sw/2} ${cy-sh*0.34} V${cy+sh*0.04} Q${cx+sw/2} ${cy+sh*0.3} ${cx} ${cy+sh*0.5} Q${cx-sw/2} ${cy+sh*0.3} ${cx-sw/2} ${cy+sh*0.04} V${cy-sh*0.34} Z" fill="#1a2c29" stroke="${c1}" stroke-width="2.5"/>`+CK(cx-sw*0.16,cy+sh*0.03,sh*0.3,c1)+(arg.lbl?X(cx,h-3,arg.lbl,Math.min(13,h*0.18),INK,700,'middle'):'');}
else if(k==='bubble'){const ls=arg.lines||[];const bw=Math.min(w-2,arg.w||w*0.94),bh=Math.min(h-12,arg.h||64),bx=(w-bw)/2,by=Math.max(2,(h-bh-10)/2);const fill=arg.fill||'#33303a';s+=PN(bx,by,bw,bh,fill,11,c1,2)+`<path d="M${bx+14} ${by+bh-2} l4 11 l13 -11 Z" fill="${fill}"/>`+LN(bx+17,by+bh-1,bx+27,by+bh-1,fill,3);const maxL=Math.max(...ls.map(l=>l.length),5);const fs=Math.min(14.5,Math.max(10.5,(bh-8)/ls.length/1.35),bw/(maxL*0.56));ls.forEach((l,i)=>X(bx+bw/2,by+bh/2+(i-(ls.length-1)/2)*fs*1.32+fs*0.35,l,fs,INK,600,'middle'));}
else if(k==='meter'){const bars=arg.bars||[[arg.pct===undefined?0.5:arg.pct,arg.lbl||'',c1]];const n=bars.length,rh=Math.min(h/n,54);const oy=(h-rh*n)/2;bars.forEach((b,i)=>{const by=oy+i*rh;const fs=Math.min(12.5,Math.max(10,rh*0.3));s+=X(0,by+fs+2,b[1],fs,b[2]||c1,600)+PN(0,by+fs+9,w,Math.max(9,Math.min(15,rh*0.3)),'#1c1b20',7,LINE,1.2)+PN(0,by+fs+9,Math.max(8,w*b[0]),Math.max(9,Math.min(15,rh*0.3)),b[2]||c1,7);});}
else if(k==='segments'){const segs=arg.segs||[];const total=arg.total||12.4;const rowH=h/segs.length;segs.forEach((sg,i)=>{const y0=i*rowH;const fs1=Math.min(11.5,rowH*0.28),fs2=Math.min(12,Math.max(9.5,(w-14)/(sg.t.length*0.55)));s+=PN(0,y0+1,w,rowH-2,'#1c1b20',8)+X(8,y0+fs1+2,sg.n,fs1,sg.c,700,'start',true);const tx=Math.max(72,w*0.34),bw=w-tx-10;s+=PN(tx,y0+rowH*0.16,bw,Math.max(6,rowH*0.16),'#222127',4)+PN(tx+bw*sg.s/total,y0+rowH*0.16,Math.max(8,bw*(sg.e-sg.s)/total),Math.max(6,rowH*0.16),sg.c,4)+X(8,y0+rowH-6,sg.t,fs2,INK,500);});}
else if(k==='shelf'){const n=h<100?2:(arg.items||3);const th=(h-6)/n;for(let i=0;i<n;i++){const fy=2+i*th,fh=th-10,fw=w-14,fx=6;if(arg.type==='video'){s+=PN(fx,fy,fw,fh,'#24232a',6,c1,1.6)+WV(fx+18,fy+fh*0.25,fw-36,fh*0.5,Math.max(10,Math.round(fw/8)),i+2,['#3d3a45',c1],1.5);}else{s+=PIC_IMG(fx,fy,fw,fh,'#3e3b47','#35333d','#24232a');}s+=`<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="6" fill="none" stroke="${c1}" stroke-width="1.6" opacity="0.8"/>`;}
if(arg.pick)s+=`<rect x="${6}" y="${2+(arg.pick-1)*th}" width="${w-14}" height="${th-10}" rx="6" fill="none" stroke="${GD}" stroke-width="2.6"/>`;}
else if(k==='film'){const fh=Math.min(h-22,w*9/16),fw=Math.min(w,fh*16/9);const fx=(w-fw)/2,fy=2;s+=PN(fx,fy,fw,fh,'#232228',8,c1,2)+`<polygon points="${fx+fw/2-fw*0.05},${fy+fh/2-fh*0.14} ${fx+fw/2+fw*0.09},${fy+fh/2} ${fx+fw/2-fw*0.05},${fy+fh/2+fh*0.14}" fill="${c1}"/>`+WV(fx+8,fy+4,fw-16,fh*0.14,Math.max(10,Math.round(fw/9)),4,['#3c3944'],1.5);const ty=fy+fh+7;for(let i=0;i<=6;i++){const x=fx+6+(fw-12)*i/6;s+=LN(x,ty,x,ty+5,LINE,1.6);}s+=X(fx,ty+19,'0',10.5,MUT,600,'start',true)+X(fx+fw,ty+19,'6s · 16:9',11,c1,700,'end',true);}
else if(k==='endpoint'){const m=arg.m||'POST',path=arg.path||'/v1';const mw=m.length*8.4+20;s+=CH(0,2,mw,24,m,'#312e37',c1,c1,12.5,true);const avail=w-mw-8;if(avail>path.length*7.6){s+=X(mw+8,20,path,13.5,INK,600,'start',true);}else{const fs=Math.min(13.5,(w-8)/(path.length*0.62));s+=X(0,44,path,fs,INK,600,'start',true);}if(arg.lines){arg.lines.forEach((l,i)=>s+=X(0,44+(i+1)*17,l,12,MUT,500,'start',true));}}
else if(k==='icon'){const sz=Math.min(w,h-(arg.lbl?18:0))*0.66;const ax=(w-sz)/2,ay=(h-(arg.lbl?18:0)-sz)/2;s+=CI(w/2,ay+sz/2,sz*0.7,arg.bg||'#242229',c1,2)+u.art(arg.icon,ax+sz*0.16,ay+sz*0.16,sz*0.68)+(arg.badge?CH(Math.max(2,w/2-Math.max(36,arg.badge.length*6.6+16)/2),ay+sz*0.58,Math.max(36,arg.badge.length*6.6+16),19,arg.badge,c1,'none','#1b1a1f',10.5,true):'')+(arg.lbl?X(w/2,h-2,arg.lbl,12,c1,600,'middle'):'');}
else if(k==='io'){const ah=Math.min(h*0.8,64),half=(w-24)/2;const mk=(kd,x,y,ww,hh,col)=>{if(kd==='wave')return WV(x,y+hh*0.2,ww,hh*0.6,Math.max(7,Math.round(ww/6)),3,[col],2);if(kd==='mic'){const s2=Math.min(hh,ww);return PIC_MIC(x+(ww-s2)/2,y+(hh-s2)/2,s2,col);}if(kd==='doc')return PIC_DOC(x+ww*0.16,y,ww*0.68,hh,'#f1eee9','#a6afca')+LN(x+ww*0.28,y+hh*0.45,x+ww*0.7,y+hh*0.45,'#37343f',2)+LN(x+ww*0.28,y+hh*0.63,x+ww*0.62,y+hh*0.63,'#37343f',2);if(kd==='bubble'){return PN(x+ww*0.08,y+hh*0.12,ww*0.84,hh*0.6,col,8,'none')+CI(x+ww*0.32,y+hh*0.42,2.6,'#1c1b20')+CI(x+ww*0.5,y+hh*0.42,2.6,'#1c1b20')+CI(x+ww*0.68,y+hh*0.42,2.6,'#1c1b20');}if(kd==='text'){let t='';for(let i=0;i<3;i++)t+=LN(x+ww*0.06,y+hh*(0.24+i*0.24),x+ww*(0.94-i*0.16),y+hh*(0.24+i*0.24),col,3);return t;}return '';};s+=mk(arg.a,0,(h-ah)/2,half,ah,c1)+AR(half+3,h/2,w-half-3,h/2,arg.bad?RD:MUT,2.2,7)+mk(arg.b,w-half,(h-ah)/2,half,ah,cB)+(arg.bad?XX(w/2,h/2,18,RD):'');}
else if(k==='dial'){const r=Math.min(h*0.4,w*0.24,28),cx=r+8,cy=h*0.56;s+=`<path d="M${cx-r} ${cy} A${r} ${r} 0 0 1 ${cx+r} ${cy}" fill="none" stroke="#302e37" stroke-width="6" stroke-linecap="round"/><path d="M${cx-r} ${cy} A${r} ${r} 0 0 1 ${cx+r*0.72} ${cy-r*0.7}" fill="none" stroke="${c1}" stroke-width="6" stroke-linecap="round"/>`+LN(cx,cy,cx+r*0.66,cy-r*0.5,RD,2.4)+CI(cx,cy,4,INK)+X(w/2,h-4,'8000–96000',Math.min(11.5,w/(10*0.62)),MUT,600,'middle',true);}
else if(k==='sliders'){for(let i=0;i<3;i++){const yy=h*(0.24+i*0.26);s+=LN(4,yy,w-4,yy,'#33313a',3)+CI(w*(0.3+0.3*((i*2)%3)),yy,6,c1)+X(0,yy+14,['size','param','json'][i],11,MUT,600);}}
else if(k==='lock'){const sw=Math.min(w*0.4,h*0.5,46),cy=h*0.56,ld=Math.min(46,h*0.36);s+=`<path d="M${w/2-ld*0.32} ${cy-ld*0.06} v${-ld*0.28} a${ld*0.32} ${ld*0.32} 0 0 1 ${ld*0.64} 0 v${ld*0.28}" fill="none" stroke="${c1}" stroke-width="5"/>`+PN(w/2-sw/2,cy-ld*0.06,sw,ld*0.72,'#242229',8,c1,2)+CI(w/2,cy+ld*0.24,4,INK)+LN(w/2,cy+ld*0.24,w/2,cy+ld*0.42,INK,2.6);}
else if(k==='find'){for(let i=0;i<3;i++)s+=PN(0,h*(0.14+i*0.3),w*0.8,16,'#1c1b20',4,LINE,1)+CI(w*0.56,h*0.42,Math.min(w,h)*0.24,'#232228',c1,3)+LN(w*0.72,h*0.6,w*0.92,h*0.86,c1,4);}
else if(k==='gauge'){const r=Math.min(h*0.46,w*0.28,34),cx=w*0.3,cy=h*0.6;s+=`<path d="M${cx-r} ${cy} A${r} ${r} 0 0 1 ${cx+r} ${cy}" fill="none" stroke="#302e37" stroke-width="6" stroke-linecap="round"/><path d="M${cx} ${cy} A${r} ${r} 0 0 1 ${cx+r*0.86} ${cy-r*0.5}" fill="none" stroke="${c1}" stroke-width="6" stroke-linecap="round"/>`+LN(cx,cy,cx+r*0.5,cy-r*0.7,c1,2.6)+CI(cx,cy,4,INK)+CH(cx+r+8,h*0.24,w-cx-r-4,22,'reason',PANEL2,c1,c1,11,true);}
return s;};
/* ---------- generic step pipeline ---------- */
const PIPE=(cfg)=>{let svg='';const n=cfg.steps.length,cols=cfg.cols;const kind=cfg.kind||'media-pipeline';
if(!m){svg+=HEAD(cfg.title,cfg.sub).svg;const gap=n>4?16:22,tw=(1024-gap*(n-1))/n,th=n>4?384:368,y=98;
for(let i=0;i<n;i++){const x=28+i*(tw+gap),st=cfg.steps[i],c=cols[i];const tL=Array.isArray(st.t)?st.t:WR(st.t,FIT(tw-30,17)),sL=(m&&st.sm)?[st.sm]:(Array.isArray(st.s)?st.s:[st.s]);let inner=PN(x,y,tw,th,PANEL,16)+PN(x+16,y+16,26,5,c,2.5)+X(x+tw-16,y+34,'0'+(i+1),12,c,700,'end',true);
tL.forEach((l,k)=>inner+=X(x+16,y+58+k*21,l,17,INK,700));let sy=y+58+tL.length*21+(tL.length>1?0:2);sL.forEach((l,k)=>inner+=X(x+16,sy+k*16,l,12.5,c,600,'start',true));
const vy=sy+sL.length*16+8,vh=y+th-14-vy;inner+=`<g transform="translate(${(x+14).toFixed(1)},${vy.toFixed(1)})">`+VK(st.k,tw-28,vh,c,st.c2||c,st.arg)+`</g>`+RG(x,y,tw,th,16,c,2);svg+=GP(i,inner);}
for(let i=0;i<n-1;i++){const x1=28+i*(tw+gap)+tw+2;svg+=AR(x1,y+th/2,x1+gap-5,y+th/2,V2,2.6,7);}
return {kind,svg,height:Math.max(500,98+th+34)};}
const hd=HEAD(cfg.title,cfg.sub);svg+=hd.svg;const top=hd.y,rh=n>4?124:144,gap=12;
for(let i=0;i<n;i++){const st=cfg.steps[i],c=cols[i],x=14,w=332,y=top+i*(rh+gap);const tt=Array.isArray(st.t)?st.t.join(' '):st.t,sL=(st.sm?[st.sm]:(Array.isArray(st.s)?[st.s[0]]:[st.s]));const tfs=Math.min(15.5,254/Math.max(8,tt.length*0.57));let inner=PN(x,y,w,rh,PANEL,14)+`<circle cx="${x+34}" cy="${y+34}" r="20" fill="#232228"/>`+u.art(st.icon||'api',x+21,y+21,26);
inner+=X(x+64,y+32,tt,tfs,INK,700);let sy=y+50;sL.forEach((l,k)=>inner+=X(x+64,sy+k*14,l,11.5,c,600,'start',true));
const vy=sy+(sL.length-1)*14+20,vh=rh-(vy-y)-10;inner+=`<g transform="translate(${x+16},${vy})">`+VK(st.k,w-32,Math.max(32,vh),c,st.c2||c,st.arg)+`</g>`+RG(x,y,w,rh,14,c,2);svg+=GP(i,inner);if(i<n-1)svg+=AR(180,y+rh+1,180,y+rh+gap-2,V2,2.2,6);}
return {kind,svg,height:top+n*(rh+gap)-gap+16};};
/* ---------- generic hub / card-board ---------- */
const HUB=(cfg)=>{let svg='';const cols=cfg.cols,cards=cfg.cards,layout=cfg.layout||'rows',kind=cfg.kind||'media-board';
const mast=(x,y,w,h,r,compact)=>{let s=PN(x,y,w,h,cfg.rootFill||'#211f25',16);if(compact){s+=`<circle cx="${x+36}" cy="${y+38}" r="21" fill="#232228"/>`+u.art(r.icon||'api',x+23,y+25,26)+X(x+66,y+33,r.t,15.5,INK,700)+X(x+66,y+53,r.s,12,cols[0],600,'start',true)+(r.hint?X(x+66,y+74,r.hint,11.5,MUT):'');return s+RG(x,y,w,h,16,cols[0],2);}
s+=CI(x+40,y+42,24,'#232228',cols[0],2)+u.art(r.icon||'api',x+26,y+28,28);const tl=WR(r.t,FIT(w-36,18.5));tl.forEach((l,k)=>s+=X(x+18,y+90+k*22,l,18.5,INK,700));let sy=y+90+tl.length*22;const sl=Array.isArray(r.s)?r.s:[r.s];sl.forEach((l,k)=>s+=X(x+18,sy+k*16-8,l,Math.min(12.5,(w-34)/Math.max(8,l.length*0.62)),cols[0],600,'start',true));const vy=sy+sl.length*16-4,vh=y+h-12-vy;if(r.k)s+=`<g transform="translate(${x+16},${vy.toFixed(1)})">`+VK(r.k,w-32,vh,cols[0],cols[1]||cols[0],r.arg)+`</g>`;return s+RG(x,y,w,h,16,cols[0],2);};
const ry=cfg.ry||86;
if(!m){svg+=HEAD(cfg.title,cfg.sub).svg;const rootY=cfg.rootY||122,rootH=cfg.rootH||236,rootW=cfg.rootW||236;const rx=cfg.rx||286,rw=1052-rx;
const pos=[];if(layout==='rows'){const h=(468-ry-(cards.length-1)*8)/cards.length;cards.forEach((cd,i)=>pos.push([rx,ry+i*(h+8),rw,h]));}
else if(layout==='tiles'){const cw=(rw-14)/2,h=Math.floor((468-ry-16)/3);cards.forEach((cd,i)=>pos.push([rx+(i%2)*(cw+14),ry+Math.floor(i/2)*(h+12),cw,h]));}
else{const h=70;cards.forEach((cd,i)=>pos.push([rx,ry+i*78,rw,h]));}
const rcy=rootY+rootH/2;pos.forEach((p,i)=>{svg+=PA(`M${cfg.rootX||28+rootW} ${rcy} C${cfg.rootX||28+rootW+40} ${rcy} ${rx-40} ${p[1]+p[3]/2} ${rx-2} ${p[1]+p[3]/2}`,cols[i],2.4,null,'story-accent');});
svg+=GP(0,mast(cfg.rootX||28,rootY,rootW,rootH,cfg.root,false));
cards.forEach((cd,i)=>{const [x,y,w,h]=pos[i],c=cols[i];let t=PN(x,y,w,h,PANEL,14);
 if(layout==='tiles'){t+=X(x+16,y+28,cd.t,17,INK,700)+X(x+16,y+48,cd.s,13.2,MUT)+`<g transform="translate(${x+16},${y+56})">`+VK(cd.k,w-32,h-64,c,cd.c2||c,cd.arg)+`</g>`;}
 else{const cw=cfg.codeW||0;if(cw>0){t+=X(x+16,y+h/2+(cfg.codeSize||30)*0.36,cd.code,cfg.codeSize||30,c,700,'start',true);t+=X(x+(cw?cw+10:16),y+30,cd.t,17,INK,700)+X(x+(cw?cw+10:16),y+52,cd.s,13.2,MUT);}
  else{t+=X(x+16,y+20,cd.code,12.5,c,700,'start',true)+X(x+16,y+41,cd.t,17,INK,700)+X(x+16,y+59,cd.s,13.2,MUT);}
  if(cd.k){const mw=cfg.mw||120;t+=`<g transform="translate(${x+w-mw-12},${y+7})">`+VK(cd.k,mw,h-14,c,cd.c2||c,cd.arg)+`</g>`;}}
 t+=RG(x,y,w,h,14,c,2);svg+=GP(i+1,t);});
return {kind,svg,height:Math.max(500,cfg.H||500)};}
/* mobile */
const hd=HEAD(cfg.title,cfg.sub);svg+=hd.svg;const top=hd.y,rH=cfg.mRootH||88;svg+=GP(0,mast(14,top,332,rH,cfg.root,true));
const ch=cfg.mH||(layout==='rows'?96:100);cards.forEach((cd,i)=>{const y=top+rH+12+i*(ch+10),x=14,w=332,c=cols[i];let t=PN(x,y,w,ch,PANEL,14);const cw=cfg.mCodeW||0;
 if(layout==='tiles'||layout==='strips'){const mvW=104;t+=`<g transform="translate(${x+14},${y+(ch-56)/2})">`+VK(cd.k,mvW,56,c,cd.c2||c,cd.arg)+`</g>`;if(cd.code)t+=X(x+mvW+28,y+20,cd.code,10.5,c,700,'start',true);const tl=WR(cd.t,FIT(w-mvW-44,15));tl.slice(0,2).forEach((l,k)=>t+=X(x+mvW+28,y+38+k*17,l,15,INK,700));const sl=WR(cd.s,FIT(w-mvW-44,12.3));sl.slice(0,2).forEach((l,k)=>t+=X(x+mvW+28,y+39+tl.slice(0,2).length*17+k*15-3,l,12.3,MUT));}
 else if(cw>0){t+=X(x+16,y+ch/2+(cfg.mCodeSize||24)*0.36,cd.code,cfg.mCodeSize||24,c,700,'start',true);const tx=x+cw+6,avail=w-cw-6-(cd.k?(cfg.mMw||64)+18:12);t+=X(tx,y+30,cd.t,14.5,INK,700)+TB(tx,y+50,cd.s,Math.max(12,FIT(avail,12.5)),12.5,MUT,500,16);if(cd.k){const mw=cfg.mMw||64;t+=`<g transform="translate(${x+w-mw-10},${y+(ch-mw)/2})">`+VK(cd.k,mw,mw,c,cd.c2||c,cd.arg)+`</g>`;}}
 else{const tx=x+16,avail=w-32-(cd.k?(cfg.mMw||64)+14:0);t+=X(tx,y+22,cd.code,12.2,c,700,'start',true)+X(tx,y+44,cd.t,14.5,INK,700)+TB(tx,y+63,cd.s,Math.max(12,FIT(avail,12.3)),12.3,MUT,500,15);if(cd.k){const mw=cfg.mMw||64;t+=`<g transform="translate(${x+w-mw-10},${y+(ch-mw)/2})">`+VK(cd.k,mw,mw,c,cd.c2||c,cd.arg)+`</g>`;}}
 t+=RG(x,y,w,ch,14,c,2);svg+=GP(i+1,t);});
return {kind,svg,height:top+rH+12+cards.length*(ch+10)-10+16};};
/* ============ 3. integrations-media-model-catalog ============ */
S['integrations-media-model-catalog']=()=>PIPE({kind:'media-catalog-shelves',title:'Read the shelf before you order',sub:'GET /v1/models?modality=image or video — every entry carries its own price, tiers and limits',cols:[BL,PK,V,GR],steps:[
{t:'Query image catalog',sm:'Query image catalog',s:'?modality=image',icon:'image',k:'shelf',arg:{type:'image',items:3,pick:1}},
{t:'Query video catalog',sm:'Query video catalog',s:'?modality=video',icon:'play',k:'shelf',arg:{type:'video',items:3,pick:1}},
{t:'Read each entry',s:'price, tiers, duration',icon:'chart',k:'chips',arg:{items:['*price unit','*resolution tiers','*duration limits']}},
{t:'Pick exact model id',s:'ids are server-owned',icon:'search',k:'chips',arg:{items:['entry A','entry B','*copy exact id']}}]});
/* ============ 4. integrations-video-generation-endpoint ============ */
S['integrations-video-generation-endpoint']=()=>PIPE({kind:'media-video-cinema',title:'Video is a slow cinema request',sub:'Pick the resolution tier as its own model id, then set duration, ratio and a generous timeout',cols:[PK,V,AM,BL],steps:[
{t:'Pick resolution model',s:'720p is its own id',icon:'play',k:'chips',arg:{items:['*720p → its own id','1080p → another id']}},
{t:'Call video endpoint',s:['POST','/v1/videos/generations'],sm:'POST /v1/videos/generations',icon:'api',k:'endpoint',arg:{m:'POST',path:'/v1/videos/generations'}},
{t:'Set duration and ratio',s:'6s + 16:9 or adaptive',icon:'clock',k:'film',arg:{}},
{t:'Budget a slow render',s:'client timeout: minutes',icon:'settings',k:'clock',arg:{lbl:'render',bar:0.88,sub:'timeout in minutes'}}]});
/* ============ 5. batch-stt-transcribe ============ */
S['batch-stt-transcribe']=()=>PIPE({kind:'media-transcribe-reel',title:'Audio file in, speaker transcript out',sub:'Upload the recording as multipart to /v1/audio/transcriptions with an stt_batch model',cols:[TL,CY,AM,GR],steps:[
{t:'Choose an STT model',s:'operation=stt_batch',icon:'search',k:'stack',arg:{lines:[['GET /v1/models',MUT],['?modality=audio',MUT],['&operation=',MUT],['stt_batch',AM,1]]}},
{t:'Attach the audio',s:'-F file=@./recording.mp3',icon:'upload',k:'file',arg:{name:'recording.mp3',seed:2}},
{t:'POST transcriptions',s:'/v1/audio/transcriptions',icon:'mic',k:'endpoint',arg:{m:'POST',path:'/v1/audio/transcriptions'}},
{t:'Read the transcript',s:'text + speaker segments',icon:'document',k:'segments',arg:{total:12.4,segs:[{n:'speaker_0',s:0.68,e:4.76,t:'Hello everyone,',c:OR},{n:'speaker_1',s:4.9,e:12.4,t:'welcome to the meeting.',c:CY}]}}]});
/* ============ 6. integrations-media-billing-timeouts ============ */
S['integrations-media-billing-timeouts']=()=>PIPE({kind:'media-billing-meter',title:'Where media credits actually move',sub:'Early failures settle zero, but a client timeout after a finished render can still be billed',cols:[AM,GR,CY,BL],steps:[
{t:'Know the billing unit',s:'per image or per second',icon:'coins',k:'meter',arg:{bars:[[0.5,'image → per image',AM],[0.92,'video → per second',AM]]}},
{t:'Early failure is free',s:'no output, no charge',icon:'shield',k:'shield',arg:{lbl:'failed early → 0 credits'}},
{t:'Timeout can still bill',s:'render finished server-side',icon:'clock',k:'clock',arg:{dual:1,lbl:'server render'}},
{t:'Prefer longer timeouts',s:'over retrying the request',icon:'settings',k:'meter',arg:{bars:[[0.95,'one generous timeout',GR],[0.5,'retry may bill twice',RD]]}}]});
/* ============ 7. integrations-media-error-triage (hub) ============ */
S['integrations-media-error-triage']=()=>HUB({kind:'media-status-triage',layout:'rows',title:'Read the status, then fix the right thing',sub:'Map each media API HTTP status to its documented cause and action',cols:[V,OR,RD,AM],codeW:92,codeSize:26,mw:132,mCodeW:64,mCodeSize:20,mMw:56,mH:92,
root:{t:'Media request fails',s:'check HTTP status',icon:'bug',k:'stack',arg:{lines:[['HTTP 1.1 ???',MUT],['{ "error": {',MUT],['  "code": …',V,1],['} }',MUT]]}},
cards:[
{code:'400',t:'400 invalid request',s:'size, parameter, or JSON is wrong',k:'sliders'},
{code:'403',t:'403 plan or allowlist',s:'model is outside the plan or key allowlist',k:'lock'},
{code:'404',t:'404 unknown model',s:'re-read the live model catalog',k:'find'},
{code:'429',t:'429 rate or credit',s:'check the reason field first',k:'gauge'}]});
/* ============ 8. integrations-image-edit-reference (custom before/after studio) ============ */
S['integrations-image-edit-reference']=()=>{let svg='';if(!m){svg+=X(36,48,'Before and after: edit with a reference image',24,INK,700)+X(36,76,'Send an image field on edit-capable models — an https:// URL or a data:image base64 URL',15,MUT);
let n0=PN(28,98,250,168,PANEL,16)+X(44,128,'Check edit capability',17,INK,700)+X(44,150,'advertised per model',12,V,600,'start',true)+`<g transform="translate(44,160)">`+VK('chips',218,92,V,BL,{items:['generate','*edit capability','image-to-video']})+`</g>`+RG(28,98,250,168,16,V,2);svg+=GP(0,n0);
let n1=PN(28,280,250,168,PANEL,16)+X(44,310,'Pass a reference URL',17,INK,700)+FOX(44,326,116,104,'sketch')+`<g transform="translate(172,326)">`+VK('chips',94,80,PK,PK,{items:['*https://…','*data:image…']})+`</g>`+X(44,442,'https:// or data:image',11.5,MUT,500,'start',true)+RG(28,280,250,168,16,PK,2);svg+=GP(1,n1);
let n2=PN(296,98,300,350,PANEL,16)+X(314,130,'Post with a prompt',17,INK,700)+CH(314,144,264,30,'POST /v1/images/generations','#211f26',V,V,12.5,true);
n2+=PN(314,190,264,92,'#1b1a1f',12)+X(328,214,'"prompt"',11.5,AM,600,'start',true)+X(328,238,'keep the fox, add a glowing',14,INK,500)+X(328,258,'streetlamp',14,INK,500);
n2+=CI(446,322,28,'#312e37',V,2)+u.art('api',426,302,40)+X(446,376,'image + prompt',13.5,MUT,600,'middle')+X(446,396,'in one request',13.5,MUT,600,'middle')+RG(296,98,300,350,16,V,2);svg+=GP(2,n2);
let n3=PN(616,98,428,350,PANEL,16)+X(634,130,'Read revised_prompt',17,INK,700)+FOX(634,146,392,190,'edit')+X(634,356,'data[0].revised_prompt',12.5,GR,600,'start',true);
n3+=TB(634,382,['"a watercolor fox reading a book under a','warm glowing streetlamp"'],FIT(392,14.5),14.5,INK,500,21)+CH(634,418,176,22,'edited output · fox + lamp','#1a2c29',GR,GR,12,false,600)+RG(616,98,428,350,16,GR,2);svg+=GP(3,n3);
svg+=AR(278,364,294,364,V2,2.4,7)+AR(596,273,614,273,V2,2.6,8)+AR(170,266,210,296,V2,2.2,7);
return {kind:'media-edit-before-after',svg,height:500};}
svg+=X(18,36,'Edit with a reference image',18,INK,700)+X(18,58,'before → after, revised_prompt in data',12.5,MUT);
let n0=PN(14,70,332,104,PANEL,14)+X(28,96,'Check edit capability',15.5,INK,700)+X(28,114,'advertised per model',11.5,V,600,'start',true)+`<g transform="translate(28,120)">`+VK('chips',304,46,V,BL,{items:['generate','*edit','image-to-video'],fs:12})+`</g>`+RG(14,70,332,104,14,V,2);svg+=GP(0,n0);
let n1=PN(14,186,332,120,PANEL,14)+X(28,212,'Pass a reference URL',15.5,INK,700)+FOX(28,224,120,68,'sketch')+`<g transform="translate(160,220)">`+VK('chips',172,76,PK,PK,{items:['*https://…','*data:image/…;base64']})+`</g>`+RG(14,186,332,120,14,PK,2);svg+=GP(1,n1);
let n2=PN(14,318,332,130,PANEL,14)+X(28,344,'Post with a prompt',15.5,INK,700)+CH(28,354,304,28,'POST /v1/images/generations','#211f26',V,V,12,true)+PN(28,390,304,46,'#1b1a1f',9)+X(40,416,'"keep the fox, add a glowing streetlamp"',13.5,INK,500)+RG(14,318,332,130,14,V,2);svg+=GP(2,n2);
let n3=PN(14,460,332,300,PANEL,14)+X(28,486,'Read revised_prompt',15.5,INK,700)+FOX(28,498,304,160,'edit')+X(28,678,'data[0].revised_prompt',12,GR,600,'start',true)+TB(28,702,['"a watercolor fox reading under a warm','glowing streetlamp"'],FIT(304,14),14,INK,500,20)+RG(14,460,332,300,14,GR,2);svg+=GP(3,n3);
[176,308,450].forEach(y=>svg+=AR(180,y,180,y+9,V2,2.2,6));return {kind:'media-edit-before-after',svg,height:780};};
/* ============ 9. integrations-image-openai-sdk (custom code studio) ============ */
S['integrations-image-openai-sdk']=()=>{let svg='';if(!m){svg+=X(36,48,'Swap the base URL, keep the OpenAI SDK',24,INK,700)+X(36,76,'The Python and JavaScript OpenAI SDKs work unchanged — point them at the gateway and call images.generate',15,MUT);
let n0=PN(28,98,494,164,'#1c1b20',16)+CI(48,118,5,RD)+CI(64,118,5,AM)+CI(80,118,5,GR)+X(98,122,'client = OpenAI( … )',12,MUT,500,'start',true);
n0+=X(46,162,'client = OpenAI(',14.5,INK,500,'start',true)+`<rect x="40" y="174" width="444" height="26" rx="6" fill="#201f25"/>`+LN(48,188,404,188,RD,1.6)+X(48,193,'  base_url="https://api.openai.com/v1",',14.5,MUT,500,'start',true)+`<rect x="40" y="204" width="470" height="28" rx="6" fill="#1a2c29" stroke="${GR}" stroke-width="1.6"/>`+X(48,224,'  base_url="https://gateway.rayucode.com/v1",',14.5,'#cbecdd',700,'start',true)+X(46,250,')',14.5,INK,500,'start',true)+RG(28,98,494,164,16,V,2);svg+=GP(0,n0);
let n1=PN(28,280,494,168,'#1c1b20',16)+CI(48,300,5,RD)+CI(64,300,5,AM)+CI(80,300,5,GR)+X(98,304,'api_key',12,MUT,500,'start',true)+X(46,334,'api_key=os.environ["RAYU_API_KEY"],',14.5,INK,700,'start',true)+CI(62,368,13,'#312e37',V,2)+u.art('key',50,356,24)+X(86,372,'read the key from the environment — never hard-code it.',13.2,MUT)+RG(28,280,494,168,16,V,2);svg+=GP(1,n1);
let n2=PN(546,98,506,222,'#1c1b20',16)+CI(566,118,5,RD)+CI(582,118,5,AM)+CI(598,118,5,GR)+X(616,122,'images.generate',12,MUT,500,'start',true)+X(564,150,'image = client.images.generate(',14,INK,500,'start',true)+`<rect x="558" y="160" width="482" height="26" rx="6" fill="#201f25"/>`+X(566,179,'    model=os.environ["RAYU_IMAGE_MODEL"],',14,MUT,500,'start',true)+`<rect x="558" y="190" width="482" height="26" rx="6" fill="#34313b"/>`+X(566,209,'    prompt="a watercolor fox reading a book …",',14,INK,700,'start',true)+X(566,236,'    size="1024x1024",',14,INK,500,'start',true)+X(564,262,')',14,INK,500,'start',true)+X(564,296,'three arguments: model, prompt, size',13,AM,600)+RG(546,98,506,222,16,CY,2);svg+=GP(2,n2);
let n3=PN(546,342,506,106,'#1c1b20',16)+X(566,372,'print(image.data[0].url)',14.5,INK,700,'start',true)+PN(566,384,360,44,'#1a191e',9,LINE,1.2)+X(578,412,'https://…/generated-image.png',13,GR,600,'start',true)+PIC_IMG(946,354,90,82,'#3e3b47','#35333d','#24232a')+X(991,446,'returned image',10.5,MUT,600,'middle')+RG(546,342,506,106,16,GR,2);svg+=GP(3,n3);
svg+=AR(548,228,554,250,V2,0,0)+AR(162,264,162,278,V2,2.2,7)+AR(524,364,542,364,V2,2.4,7)+AR(799,322,799,340,V2,2.4,7);
return {kind:'media-openai-sdk-diff',svg,height:500};}
svg+=X(18,36,'Swap the base URL',18,INK,700)+X(18,58,'OpenAI SDK + images.generate → returned URL',12.5,MUT);
let n0=PN(14,70,332,126,'#1c1b20',14)+X(30,96,'client = OpenAI(',12.5,INK,500,'start',true)+LN(30,116,292,116,RD,1.5)+X(30,121,'  base_url="https://api.openai.com/v1",',11.5,MUT,500,'start',true)+PN(24,128,312,48,'#1a2c29',9,GR,1.6)+X(30,146,'  base_url="https://',12.5,'#cbecdd',700,'start',true)+X(38,163,'    gateway.rayucode.com/v1",',12.5,'#cbecdd',700,'start',true)+X(30,192,')',12,INK,500,'start',true)+RG(14,70,332,126,14,V,2);svg+=GP(0,n0);
let n1=PN(14,206,332,110,'#1c1b20',14)+X(30,230,'api_key',11.5,AM,600,'start',true)+PN(24,238,312,34,'#34313b',9,V,1.6)+X(32,260,'  api_key=os.environ["RAYU_API_KEY"],',12.2,INK,700,'start',true)+X(30,292,'key stays in the environment, not the repo',12,MUT)+RG(14,206,332,110,14,V,2);svg+=GP(1,n1);
let n2=PN(14,326,332,160,'#1c1b20',14)+X(30,352,'image = client.images.generate(',12,INK,500,'start',true)+PN(24,360,312,50,'#34313b',9)+X(30,377,'  model=os.environ[',12,INK,700,'start',true)+X(30,392,'    "RAYU_IMAGE_MODEL"],',12,INK,700,'start',true)+X(30,409,'  prompt="a watercolor fox …",',12,INK,500,'start',true)+X(30,427,'  size="1024x1024",',12,INK,500,'start',true)+X(30,444,')',12,INK,500,'start',true)+X(30,466,'model · prompt · size',12,AM,600)+RG(14,326,332,160,14,CY,2);svg+=GP(2,n2);
let n3=PN(14,496,332,104,'#1c1b20',14)+X(30,524,'print(image.data[0].url)',12.5,INK,700,'start',true)+PN(28,534,304,50,'#1a191e',9,LINE,1.2)+X(40,564,'https://…/image.png',12.5,GR,600,'start',true)+PIC_IMG(270,540,50,38,'#3e3b47','#35333d','#24232a')+RG(14,496,332,104,14,GR,2);svg+=GP(3,n3);
[196,316,486].forEach(y=>svg+=AR(180,y,180,y+9,V2,2.2,6));return {kind:'media-openai-sdk-diff',svg,height:620};};
/* ============ 10. live-translation-handshake ============ */
S['live-translation-handshake']=()=>PIPE({kind:'media-realtime-call',title:'Live translation: a two-step ticket handshake',sub:'Mint a short-lived ticket on your server, then open the WebSocket and stream PCM16 audio',cols:[AM,BL,CY,PK,GR],steps:[
{t:'Mint a ticket',s:['POST','/v1/realtime/ticket'],sm:'POST /v1/realtime/ticket',icon:'key',k:'ticket',arg:{lbl:'ticket',sub:'30s · single-use'}},
{t:'Open the WebSocket',s:'/v1/realtime?ticket=…',icon:'plug',k:'stack',arg:{lines:[['wss://gateway…',BL],['/v1/realtime',BL],['  ?ticket=…',AM,1]]}},
{t:'Stream PCM16 audio',s:'input.audio (base64)',icon:'mic',k:'wave',arg:{lbl:'input.audio',seed:2,chunks:5}},
{t:'Receive translation',s:'output.audio chunks',icon:'play',k:'wave',arg:{lbl:'output.audio',seed:5,chunks:4,cols:[PK,AM]}},
{t:'Close the session',s:'session.close',icon:'checks',k:'icon',arg:{icon:'checks',badge:'close'}}]});
/* ============ 11. integrations-audio-operation-catalog (hub strips) ============ */
S['integrations-audio-operation-catalog']=()=>HUB({kind:'audio-operation-mixer',layout:'strips',title:'Five audio operations, one filter',sub:'GET /v1/models?modality=audio&operation=… shows per-second price, codecs and voices per model',cols:[CY,GR,AM,V,PK,TL],
root:{t:'Audio model catalog',s:'GET /v1/models?modality=audio',icon:'search',k:'chips',arg:{items:['?modality=audio','&operation=…']}},
cards:[
{code:'stt_batch',t:'Batch transcription',s:'file in → transcript out',k:'io',arg:{a:'wave',b:'doc'}},
{code:'tts_batch',t:'Batch speech',s:'text in → audio out',k:'io',arg:{a:'text',b:'wave'}},
{code:'stt_realtime',t:'Streaming STT',s:'mic stream → live text',k:'io',arg:{a:'mic',b:'doc'}},
{code:'speech_to_speech',t:'Realtime voice',s:'voice in → voice out',k:'io',arg:{a:'wave',b:'bubble'}},
{code:'live_translation',t:'Live translation',s:'speech in → translated audio',k:'io',arg:{a:'bubble',b:'bubble'}}]});
/* ============ 12. integrations-audio-billing-model (hub tiles) ============ */
S['integrations-audio-billing-model']=()=>HUB({kind:'audio-billing-meters',layout:'tiles',title:'How audio is metered and settled',sub:'Every audio model publishes separate input and output per-second rates; realtime bills in ticks',cols:[CY,BL,AM,V,GR,RS],
root:{t:'Per-second audio pricing',s:'input + output rates',icon:'coins',k:'meter',arg:{bars:[[0.5,'creditsPerInputSecond',CY],[1,'creditsPerOutputSecond',PK]]}},
cards:[
{t:'Batch STT settlement',s:'hold an estimate, settle real seconds',k:'meter',arg:{bars:[[0.35,'estimate from header',DIM],[0.8,'settles real duration',BL]]}},
{t:'Batch TTS settlement',s:'text-length estimate → audio duration',k:'io',arg:{a:'text',b:'wave'}},
{t:'Realtime billing ticks',s:'bytes / (sampleRate * 2)',k:'stack',arg:{lines:[['usage ticks = bytes /','#c5c1bb'],['(sampleRate × 2)','#a18ce6',1]]}},
{t:'Failed batch is free',s:'failed requests settle zero credits',k:'shield',arg:{lbl:'0 credits'}},
{t:'Three live sessions',s:'a 4th concurrent session gets 429',k:'chips',arg:{items:['*live 1–3','!live 4 → 429']}}]});
/* ============ 13. integrations-audio-stt-sse-stream ============ */
S['integrations-audio-stt-sse-stream']=()=>PIPE({kind:'media-sse-console',title:'Stream batch STT deltas over SSE',sub:'Add multipart stream=true on a streaming-capable batch STT model; if rejected, move to stt_realtime',cols:[CY,AM,V,RS],steps:[
{t:'Set stream=true',s:'multipart form field',icon:'settings',k:'toggle',arg:{lbl:'stream = true',sub:'batch STT model'}},
{t:'Receive SSE deltas',s:['event: transcript.delta','content-type: text/event-stream'],sm:'event: transcript.delta',icon:'audio',k:'stack',arg:{lines:[['event: transcript.delta',AM],['data: {"delta":"Hello"}',INK],['event: transcript.delta',AM],['data: {"delta":" everyone"}',INK]]}},
{t:'Read the final event',s:'transcript.done + usage',icon:'checks',k:'chips',arg:{items:['*transcript.done','*usage summary']}},
{t:'Rejected? go realtime',s:['400 audio_streaming_','not_supported'],sm:'400 audio_streaming_not_supported',icon:'plug',k:'chips',arg:{items:['!400 rejected','*switch → stt_realtime']}}]});
/* ============ 14. integrations-audio-tts-batch ============ */
S['integrations-audio-tts-batch']=()=>PIPE({kind:'media-tts-press',title:'Synthesize speech to MP3',sub:'POST model, input text, voice and response_format to /v1/audio/speech, then save the raw audio bytes',cols:[V,PK,AM,GR],steps:[
{t:'Post JSON input',s:'POST /v1/audio/speech',icon:'api',k:'stack',arg:{lines:[['{ "input": "Hello…",',INK],['  "voice": "nova",',INK],['  "format": "mp3" }',INK]]}},
{t:'Pick voice and codec',s:'nova + mp3',icon:'audio',k:'chips',arg:{items:['*nova','alloy','shimmer','*mp3','wav']}},
{t:'Save raw audio bytes',s:'--output speech.mp3',icon:'download',k:'file',arg:{name:'speech.mp3',seed:3}},
{t:'Read duration header',s:['x-rayu-audio-','output-seconds'],sm:'x-rayu-audio-output-seconds',icon:'clock',k:'stack',arg:{lines:[['x-rayu-audio-',GR],['output-seconds:',GR],['3.420 s',INK,1]]}}]});
/* ============ 15. integrations-audio-openai-sdk (custom code studio) ============ */
S['integrations-audio-openai-sdk']=()=>{let svg='';if(!m){svg+=X(36,48,'Two lines unlock audio in the OpenAI SDK',24,INK,700)+X(36,76,'Change only base_url and api_key — batch transcription and speech keep their official SDK shapes',15,MUT);
let n0=PN(28,98,494,164,'#1c1b20',16)+CI(48,118,5,RD)+CI(64,118,5,AM)+CI(80,118,5,GR)+X(98,122,'client = OpenAI( … )',12,MUT,500,'start',true)+X(46,158,'client = OpenAI(',14,INK,500,'start',true)+PN(40,168,444,26,'#201f25',6)+LN(48,181,404,181,RD,1.6)+X(48,186,'  base_url="https://api.openai.com/v1",',14,MUT,500,'start',true)+PN(40,198,470,30,'#1a2c29',6,GR,1.6)+X(48,219,'  base_url="https://gateway.rayucode.com/v1",',14,'#cbecdd',700,'start',true)+X(46,250,')',14,INK,500,'start',true)+RG(28,98,494,164,16,V,2);svg+=GP(0,n0);
let n1=PN(28,280,494,168,'#1c1b20',16)+CI(48,300,5,RD)+CI(64,300,5,AM)+CI(80,300,5,GR)+X(98,304,'api_key',12,MUT,500,'start',true)+X(46,336,'api_key=os.environ["RAYU_API_KEY"],',14.5,INK,700,'start',true)+CI(62,372,13,'#312e37',V,2)+u.art('key',50,360,24)+X(86,376,'the SDK reads the Rayu key from the environment.',13.2,MUT)+RG(28,280,494,168,16,V,2);svg+=GP(1,n1);
let n2=PN(546,98,506,176,'#1c1b20',16)+CI(566,118,5,RD)+CI(582,118,5,AM)+CI(598,118,5,GR)+X(616,122,'audio.transcriptions.create',12,PK,600,'start',true);
const l2=['transcript = client.audio.transcriptions.create(','    model="rayu-stt-openai",','    file=audio_file, language="en",',')','print(transcript.text)'];
l2.forEach((l,i)=>{if(i===0||i===1)n2+=PN(554,132+i*21,486,20,'#34313b',5);n2+=X(562,147+i*21,l,13.6,i<4?INK:MUT,i===1?700:500,'start',true);});
n2+=RG(546,98,506,176,16,PK,2);svg+=GP(2,n2);
let n3=PN(546,290,506,158,'#1c1b20',16)+CI(566,310,5,RD)+CI(582,310,5,AM)+CI(598,310,5,GR)+X(616,314,'audio.speech.with_streaming_response',12,AM,600,'start',true);
const l3=['with client.audio.speech.with_streaming_response.create(','    model="rayu-tts-openai", voice="nova",','    response_format="mp3",','    input="Hello from RayuCode Text-to-Speech.",',') as response:', '    response.stream_to_file("speech.mp3")'];
l3.forEach((l,i)=>{if(i===0||i===1)n3+=PN(554,324+i*19,486,18,'#34313b',5);n3+=X(562,338+i*19,l,13,INK,i===1?700:500,'start',true);});
n3+=RG(546,290,506,158,16,AM,2);svg+=GP(3,n3);
svg+=AR(160,264,160,278,V2,2.2,7)+AR(524,180,544,180,V2,2.4,7)+AR(524,364,544,364,V2,2.4,7)+AR(799,276,799,288,V2,2.4,7);
return {kind:'media-openai-sdk-diff',svg,height:500};}
svg+=X(18,36,'Audio via the OpenAI SDK',18,INK,700)+X(18,58,'only base_url + api_key change',12.5,MUT);
let n0=PN(14,70,332,126,'#1c1b20',14)+X(30,96,'client = OpenAI(',12.5,INK,500,'start',true)+LN(30,116,292,116,RD,1.5)+X(30,121,'  base_url="https://api.openai.com/v1",',11.5,MUT,500,'start',true)+PN(24,128,312,48,'#1a2c29',9,GR,1.6)+X(30,146,'  base_url="https://',12.5,'#cbecdd',700,'start',true)+X(38,163,'    gateway.rayucode.com/v1",',12.5,'#cbecdd',700,'start',true)+X(30,192,')',12,INK,500,'start',true)+RG(14,70,332,126,14,V,2);svg+=GP(0,n0);
let n1=PN(14,206,332,104,'#1c1b20',14)+X(30,230,'api_key',11.5,AM,600,'start',true)+PN(24,238,312,34,'#34313b',9,V,1.6)+X(32,260,'  api_key=os.environ["RAYU_API_KEY"],',12.2,INK,700,'start',true)+X(30,292,'key comes from the environment',12,MUT)+RG(14,206,332,104,14,V,2);svg+=GP(1,n1);
let n2=PN(14,320,332,160,'#1c1b20',14)+X(30,346,'audio.transcriptions.create',12,PK,600,'start',true);const l2=['transcript = client.audio','  .transcriptions.create(','  model="rayu-stt-openai",','  file=audio_file, language="en",',')','print(transcript.text)'];l2.forEach((l,i)=>{if(i===1||i===2)n2+=PN(24,355+i*17,312,16,'#34313b',4);n2+=X(30,367+i*17,l,11.8,INK,i===2?700:500,'start',true);});n2+=RG(14,320,332,160,14,PK,2);svg+=GP(2,n2);
let n3=PN(14,490,332,172,'#1c1b20',14)+X(30,516,'audio.speech.create',12,AM,600,'start',true);const l3=['with client.audio.speech','  .with_streaming_response.create(','  model="rayu-tts-openai",','  voice="nova",','  response_format="mp3",','  input="Hello from RayuCode…",',') as response:','  response.stream_to_file("speech.mp3")'];l3.forEach((l,i)=>{if(i===2||i===3)n3+=PN(24,525+i*16,312,15,'#34313b',4);n3+=X(30,537+i*16,l,11.6,INK,i===3?700:500,'start',true);});n3+=RG(14,490,332,172,14,AM,2);svg+=GP(3,n3);
[196,310,480].forEach(y=>svg+=AR(180,y,180,y+9,V2,2.2,6));return {kind:'media-openai-sdk-diff',svg,height:676};};
/* ============ 16. integrations-audio-realtime-stt ============ */
S['integrations-audio-realtime-stt']=()=>PIPE({kind:'media-live-captions',title:'Stream live STT captions',sub:'Mint an stt_realtime ticket, wait for session.ready, stream base64 PCM16 chunks, then commit the utterance',cols:[CY,BL,AM,PK,GR],steps:[
{t:'Mint stt_realtime ticket',s:['model','rayu-stt-smean-stream'],sm:'model rayu-stt-smean-stream',icon:'mic',k:'ticket',arg:{lbl:'ticket',sub:'stt_realtime'}},
{t:'Wait for session.ready',s:['read returned','sampleRate'],sm:'read the sampleRate',icon:'checks',k:'stack',arg:{lines:[['{"type":','#7ca2d0'],[' "session.ready",','#7ca2d0'],[' "sampleRate": 16000}',INK]]}},
{t:'Stream PCM16 chunks',s:['input.audio,','250 ms each'],sm:'input.audio, 250 ms each',icon:'audio',k:'wave',arg:{lbl:'250 ms chunks',seed:4,chunks:5}},
{t:'Commit the utterance',s:'input.commit',icon:'upload',k:'toggle',arg:{lbl:'input.commit',sub:'flush the utterance'}},
{t:'Receive final text',s:'transcript.done',icon:'document',k:'chips',arg:{items:['*transcript.done','final text']}}]});
/* ============ 17. integrations-audio-live-translation ============ */
S['integrations-audio-live-translation']=()=>PIPE({kind:'media-language-exchange',title:'Configure a live translation session',sub:'Mint a live_translation ticket for a source and target language, stream PCM16, commit, then switch language live',cols:[TL,CY,V,AM,PK],steps:[
{t:'Set the language pair',s:['km-KH source,','en target'],sm:'km-KH source → en target',icon:'globe',k:'chips',arg:{items:['*km-KH','→','*en']}},
{t:'Stream caller PCM16',s:'input.audio chunks',icon:'audio',k:'wave',arg:{lbl:'PCM16',seed:3,chunks:4}},
{t:'Commit the utterance',s:'input.commit',icon:'checks',k:'toggle',arg:{lbl:'input.commit',sub:'flush + finalize'}},
{t:'Collect text and audio',s:['transcript +','output.audio'],sm:'transcript + output.audio',icon:'document',k:'bubble',arg:{lines:['transcript +','output.audio']}},
{t:'Switch language live',s:'session.configure ja',icon:'settings',k:'chips',arg:{items:['*ja','no reconnect']}}]});
/* ============ 18. integrations-audio-realtime-close-codes (hub rows) ============ */
S['integrations-audio-realtime-close-codes']=()=>HUB({kind:'realtime-close-codes',layout:'rows',title:'Read the realtime close code before reacting',sub:'Different close codes need different retry behavior — never blindly reconnect',cols:[GR,RD,AM,BL,V],codeW:92,codeSize:27,mw:132,mCodeW:68,mCodeSize:22,mMw:56,mH:92,
root:{t:'Realtime socket closes',s:'read the close code',icon:'plug',k:'stack',arg:{lines:[['ws.onclose = (ev) => {',MUT],['  switch (ev.code) { …',V,1],['}',MUT]]}},
cards:[
{code:'1000',t:'1000 normal close',s:'session complete',k:'icon',arg:{icon:'checks',bg:'#1a2c29'}},
{code:'4001',t:'4001 out of credits',s:'top up, do not retry',k:'icon',arg:{icon:'coins',bg:'#31222b'}},
{code:'4002',t:'4002 max duration',s:'open a new session',k:'icon',arg:{icon:'clock',bg:'#302b1f'}},
{code:'4003',t:'4003 idle timeout',s:'new ticket when audio resumes',k:'icon',arg:{icon:'settings',bg:'#222027'}},
{code:'4004',t:'4004 upstream fail',s:'retry with exponential backoff',k:'icon',arg:{icon:'server',bg:'#312e37'}}]});
/* ============ 19. integrations-audio-error-fixes (hub rows) ============ */
S['integrations-audio-error-fixes']=()=>HUB({kind:'audio-error-decoder',layout:'rows',title:'Decode the rayu_code to pick the fix',sub:'Stable audio error codes tell you exactly which request field to correct',cols:[RD,OR,PK,CY,AM,V],mw:140,mMw:64,mH:100,
root:{t:'Audio request fails',s:'check HTTP + rayu_code',icon:'bug',k:'stack',arg:{lines:[['HTTP 400',RD],['{ "rayu_code":',MUT],['  "…" }',MUT,1]]}},
cards:[
{code:'audio_wrong_operation',t:'Wrong operation',s:'STT model sent to /speech — or batch model to realtime',k:'io',arg:{a:'mic',b:'wave',bad:1}},
{code:'audio_unknown_voice',t:'Unknown voice',s:'pick a voice from the model\'s published list',k:'chips',arg:{items:['!bad voice','*nova']}},
{code:'realtime_invalid_sample_rate',t:'Bad sample rate',s:'must be 8000–96000 Hz and adapter-supported',k:'dial'},
{code:'audio_codec_not_supported',t:'Unsupported codec',s:'container is not in this model\'s inCodecs',k:'chips',arg:{items:['inCodecs?','!rejected']}},
{code:'audio_file_too_large',t:'File too large (413)',s:'over maxBytes or maxDurationSeconds',k:'file',arg:{name:'over limit',seed:5}}]});
const key=d&&d.id;
if(key&&typeof S[key]==='function'){const out=S[key]();if(out&&out.svg)return out;}
return {kind:'media-generic-board',svg:'',height:m?720:480};
};

export default scene;
