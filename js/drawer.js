/* The open drawer, seen from above: oak sides with dovetails, old laid paper, and the things laid on it, names in ink.
   Everything in a drawer shows at once (no scrolling), at one common factor of the shelves' own size law, packed by outline.
   What stands on a shelf leaves its place on the paper as a pen outline. index.html's showDrawer() calls DrawerSheet.show(). */
(function(){
// names short enough to be written under a thing; the card keeps the museum's full title
const SHORT={
 met_205005:'Nautilus box',met_910442:'Ostrich egg flask',met_196404:'Lion clock',met_196403:'Eagle clock',met_679525:'Urania clock',met_209211:'Astronomical clock',
 met_451699:'Persian astrolabe',met_193606:'Clockwork globe',met_188849:'Diptych sundial',met_188866:'Nocturnal sundial',met_188836:'Cube sundial',
 met_464299:"Lovers and Death's Head bead",met_194166:'Skull watch',met_199840:"Collector's cabinet",met_191622:'Standing cup',met_41880:'Cup with feline dragons',
 met_452963:'Bezoar stone',met_454738:'Goa stone',met_193544:'Stag cup',met_22383:'Wheellock pistol',met_188900:'Dragon ewer',met_59171:'Skeleton astride a skull',
 met_35885:'Powder flask',met_823123:'Apothecary cabinet',met_463677:'Covered cup',met_204926:'Cup with cover',
 si_nmnheducation_10009949:'Top Shell',si_nmnheducation_10011334:'Frog Snail',si_nmnheducation_10008245:'Tusk Shells',si_nmnheducation_10017835:'Chalcopyrite',
 commons_wellcome_L0058732:'Model eye, with case',commons_wellcome_L0058730:'Ivory and horn eye',commons_wellcome_L0035633:'False eyes',
 'nml_1963-173-194':'Gentoo penguin','nml_1979-95':'Echidna','nml_1980-244':'Armadillo and shell','nml_26-9-1860-1':'Badger',nml_d545:'Grey fox skull',naturalis_dodo:'Dodo',
 'fmnh_larus-marinus':'Black-backed gull','fmnh_aegolius-funereus':'Boreal owl',si_lamprey:'Sea lamprey',umnh_smilodon:'Sabre-toothed cat',
 'rijks_bk-1958-44':'Ostrich nautilus cup','rijks_bk-17009':'Crane nautilus cup',met_186640:'Nautilus cup with cover',met_207039:'Chariot automaton',
 met_198857:'Drawing instruments',met_188852:'Equatorial sundial',met_188834:'Compass dial',met_188843:'Ring dial',met_194191:'Clock watch with sundial',
 wellcome_L0057242:'Compound microscope','rijks_ng-kog-1691':"Jansen's astrolabe",'rijks_bk-17041-a':'Silver table globe',met_41950:'Ball of seven balls',
 met_193519:'Monster ornament',met_464439:'Miniature altarpiece',met_708069:'Half a prayer bead',met_825954:'Ibex beaker',wellcome_L0058375:'Poison cup',
 wellcome_L0058319:"Unicorn's head sign",'rijks_bk-16907':'Painted ostrich egg','si_megalodon-tooth':'Megalodon tooth',met_358129:'Vesalius, De fabrica',
 'rijks_bk-kog-2486':'Skull with case',wellcome_L0057686:'Ivory skull, silver case',wellcome_L0057570:'Skull and head',wellcome_L0058599:'Half woman, half skull',
 wellcome_L0058662:'Ivory anatomical figure',wellcome_L0057784:'Wax anatomical figure',si_amethyst:'Amethyst','si_malachite-polished':'Malachite, polished',si_malachite:'Malachite',
 'si_smoky-quartz':'Smoky Quartz',si_stibnite:'Stibnite',si_wulfenite:'Wulfenite',si_azurite:'Azurite',met_199925:'Chess and backgammon board',
 met_207268:'Cameo of a satyr',met_843878:'The Orpheus Cup',met_206996:'Satyr',met_781959:'Wax of George IV',met_203914:'Seated satyr'};
const short=o=>o.short||SHORT[o.id]||o.title.replace(/\s*\([^)]*\)/g,'').split(/\s*[\/:,]\s*/)[0];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ---------- materials: wood and paper from noise ----------
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const P=(()=>{const r=rng(7),a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=r();return a;})();
function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y);let u=x-xi,v=y-yi;u=u*u*(3-2*u);v=v*v*(3-2*v);const g=(a,b)=>P[((b&255)<<8)|(a&255)];return (g(xi,yi)*(1-u)+g(xi+1,yi)*u)*(1-v)+(g(xi,yi+1)*(1-u)+g(xi+1,yi+1)*u)*v;}
// painted a row at a time, so that it can be done ahead in idle moments: more() paints a row and says whether any are left
function tex(w,h,f){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d'),d=x.createImageData(c.width,c.height);let i=0,b=0;return{c,more(){if(b>=c.height)return false;for(let a=0;a<c.width;a++){const p=f(a,b);d.data[i++]=p[0];d.data[i++]=p[1];d.data[i++]=p[2];d.data[i++]=255;}if(++b<c.height)return true;x.putImageData(d,0,0);return false;}};}
// wood, grain along the length; s is the pixel ratio
function wood(w,h,vert,col,seed,s){return tex(w,h,(a,b)=>{let l=(vert?b:a)/s+seed*91,c=(vert?a:b)/s+seed*37;c+=noise(l*.012,c*.05)*9;
 const ring=noise(l*.006,c*.34),fine=noise(l*.05,c*1.7),pore=noise(l*.09+50,c*3.1);let v=.62+ring*.5+fine*.22;if(pore>.8)v-=(pore-.8)*1.7;return[col[0]*v,col[1]*v,col[2]*v];});}
function paper(w,h,s){return tex(w,h,(a,b)=>{const x=a/s,y=b/s;let v=.93+.07*noise(x*.9,y*.9)+.05*noise(x*.02,y*.03);v-=(Math.sin(y*2.5)*.5+.5)*.025;v-=Math.pow(Math.abs(Math.cos(x*Math.PI/52)),90)*.035;
 const st=noise(x*.013+9,y*.02+4);let t=st>.6?(st-.6)*.42:0;const fx=noise(x*.16+70,y*.16+33);if(fx>.9)t+=(fx-.9)*1.5;return[226*v*(1-t*.5),211*v*(1-t*.8),178*v*(1-t*1.25)];});}
const imgs={};const load=u=>imgs[u]||(imgs[u]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{delete imgs[u];r(null);};i.src=u;}));
// ---------- sizes and places ----------
const unit=o=>{const S=15.5*Math.pow(o.cm||10,.55),ar=o.ar||1;return ar>=1?[S,S/ar]:[S*ar,S];};
const lies=o=>(o.ar||1)<.56;          // tall things are laid on their side
const mctx=document.createElement('canvas').getContext('2d'),LF='italic 12.5px Fell, Georgia, serif',KO=LANG==='ko',GAP=KO?7:0,face=()=>KO?document.fonts.load(LF,'이a'):document.fonts.load(LF);
function words(t,max,font){mctx.font=font;const L=[];let l='';for(const w of t.split(' ')){const n=l?l+' '+w:w;if(l&&mctx.measureText(n).width>max){L.push(l);l=w;}else l=n;}L.push(l);return{n:L.length,w:Math.max(...L.map(x=>mctx.measureText(x).width))};}
// packed by their own outlines, as large as the drawer allows, then spread apart evenly
async function loose(os,W,H){const G=Math.max(3,Math.round(Math.sqrt(W*H)/112)),gw=Math.floor(W/G),gh=Math.floor(H/G),rd=rng(os.length*17+3);
 const it=[];for(const o of os){const im=await load(o.img);const[w,h]=unit(o);const j=(rd()-.5)*(o.cat==='Insecta'?6:16);let sm=null;if(im){const z=Math.min(1,140/Math.max(im.width,im.height));sm=document.createElement('canvas');sm.width=Math.max(1,im.width*z);sm.height=Math.max(1,im.height*z);sm.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,sm.width,sm.height);}it.push({o,im,sm,w,h,a:lies(o)?(rd()<.5?90:-90)+j*.8:j});}
 it.sort((a,b)=>b.w*b.h-a.w*a.h);
 const mask=(i,k)=>{const r=i.a*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r)),w=i.w*k,h=i.h*k,bw=w*c+h*s,bh=w*s+h*c;const t=short(i.o),L=words(t,Math.max(bw+8,64),LF);const tw=L.w+8,th=L.n*13.5+4;
  const mw=Math.ceil(Math.max(bw,tw)/G)+1,mh=Math.ceil((bh+GAP+th)/G)+1,cv=document.createElement('canvas');cv.width=mw;cv.height=mh;const x=cv.getContext('2d',{willReadFrequently:true});x.setTransform(1/G,0,0,1/G,mw/2,bh/2/G);x.rotate(r);i.sm?x.drawImage(i.sm,-w/2,-h/2,w,h):x.fillRect(-w/2,-h/2,w,h);x.setTransform(1,0,0,1,0,0);{const a=Math.floor((mw-tw/G)/2);x.fillRect(a,Math.floor(bh/G),mw-a*2,Math.ceil((GAP+th)/G));}
  const d=x.getImageData(0,0,mw,mh).data,pts=[];for(let b=0;b<mh;b++)for(let a=0;a<mw;a++)if(d[(b*mw+a)*4+3]>40)pts.push([a,b]);
  const on={g:new Uint8Array(mw*mh),has(q){return this.g[q];}};for(const p of pts)on.g[p[1]*mw+p[0]]=1;const edge=pts.filter(([a,b])=>a===0||b===0||a===mw-1||b===mh-1||!on.has(b*mw+a-1)||!on.has(b*mw+a+1)||!on.has((b-1)*mw+a)||!on.has((b+1)*mw+a));
  return{mw,mh,pts,edge,bw,bh,tw,w,h,lw:KO&&L.n>1?Math.max(Math.ceil(L.w)+1,Math.floor(Math.max(bw+8,64))):Math.ceil(Math.max(bw+8,64,L.w))+1,ln:L.n};};
 const field=(M,pos,skip)=>{const D=new Float32Array(gw*gh).fill(1e4);M.forEach((m,n)=>{if(n===skip||!pos[n])return;for(const[a,b]of m.pts){const q=(b+pos[n][1])*gw+a+pos[n][0];D[q]=0;}});
  for(let b=0;b<gh;b++)for(let a=0;a<gw;a++){const q=b*gw+a;let v=Math.min(D[q],Math.min(a,b,gw-1-a,gh-1-b)+1.2);if(a)v=Math.min(v,D[q-1]+1);if(b){v=Math.min(v,D[q-gw]+1);if(a)v=Math.min(v,D[q-gw-1]+1.41);if(a<gw-1)v=Math.min(v,D[q-gw+1]+1.41);}D[q]=v;}
  for(let b=gh-1;b>=0;b--)for(let a=gw-1;a>=0;a--){const q=b*gw+a;let v=D[q];if(a<gw-1)v=Math.min(v,D[q+1]+1);if(b<gh-1){v=Math.min(v,D[q+gw]+1);if(a)v=Math.min(v,D[q+gw-1]+1.41);if(a<gw-1)v=Math.min(v,D[q+gw+1]+1.41);}D[q]=v;}return D;};
 // (by the edge alone a small name can hide whole inside a larger one; the short Korean names do, so there every point is tried)
 const clear=(m,D,x,y,floor)=>{let c=1e4;for(const[a,b]of KO?m.pts:m.edge){const v=D[(b+y)*gw+a+x];if(v<c){c=v;if(c<=floor)return c;}}return c;};
 const tryk=k=>{const M=it.map(i=>mask(i,k)),pos=[];for(let n=0;n<M.length;n++){const m=M[n],D=field(M,pos,-1);let b=null;for(let y=0;y+m.mh<=gh;y+=2)for(let x=0;x+m.mw<=gw;x+=2){const c=clear(m,D,x,y,1.5);if(c<=1.5)continue;const s=c+.04*(x+1.4*y)*(n%2?1:1);if(!b||s<b[0])b=[s,x,y];}if(!b)return null;pos.push([b[1],b[2]]);}return{M,pos};};
 let lo=.25,hi=2.1,f=null;for(let j=0;j<7;j++){const m=(lo+hi)/2,t=tryk(m);if(t){f=t;lo=m;}else hi=m;}if(!f)return null;
 const{M,pos}=f;for(let s=0;s<4;s++)for(let n=0;n<M.length;n++){const m=M[n],D=field(M,pos,n);let c0=clear(m,D,...pos[n],0),b=pos[n];for(let y=0;y+m.mh<=gh;y++)for(let x=0;x+m.mw<=gw;x++){const c=clear(m,D,x,y,c0+.05);if(c>c0+.05){c0=c;b=[x,y];}}pos[n]=b;}
 return{k:lo,res:it.map((i,n)=>{const m=M[n],cx=(pos[n][0]+m.mw/2)*G,y=pos[n][1]*G;return{o:i.o,im:i.im,x:cx-m.bw/2,y,w:m.bw,h:m.bh,iw:m.w,ih:m.h,a:i.a,lw:m.lw,tw:m.tw-8,ln:m.ln,ly:y+m.bh+1+GAP};})};}
// Packing takes a while on a phone, so js/drawer-baked.js holds it ready for a range of sizes: the largest that fits (and fills most of the drawer) is taken and
// eased apart to the true size. A drawer whose contents have changed since is packed on the spot. To bake again: tools/bake-drawers.js
function baked(os,W,H){const B=window.DRAWER_BAKED,d=B&&B.d[os.map(o=>o.id).join()];if(!d)return null;let b=-1;B.sizes.forEach(([w,h],n)=>{if(w<=W&&h<=H&&w*h>=W*H*.6&&d[n]&&(b<0||d[n][0]>d[b][0]))b=n;});if(b<0)return null;
 const [w,h]=B.sizes[b];const [k,...P]=d[b];
 const lay=(fx,fy,dx,dy)=>({k,res:os.map((o,n)=>{const[cx,y,a,lw,tw,ln]=P[n],u=unit(o),iw=u[0]*k,ih=u[1]*k,r=a*Math.PI/180,c=Math.abs(Math.cos(r)),q=Math.abs(Math.sin(r)),bw=iw*c+ih*q,bh=iw*q+ih*c,y2=y*fy+dy;return{o,im:null,x:cx*fx+dx-bw/2,y:y2,w:bw,h:bh,iw,ih,a,lw,tw,ln,ly:y2+bh+1+GAP};})});
 const L=lay(W/w,H/h,0,0);
 // Korean names: where easing apart would push one thing onto the name of another tucked beneath it, the packing is laid in the middle as it is
 const mid=r=>r.x+r.w/2,hit=KO&&L.res.some((p,n)=>L.res.some((q,m)=>m>n&&Math.abs(mid(p)-mid(q))<(p.tw+q.tw)/2+3&&p.ly<q.ly+q.ln*13.5&&q.ly<p.ly+p.ln*13.5));
 return hit?lay(1,1,(W-w)/2,(H-h)/2):L;}
async function bake(lists,sizes){await face();const d={},n1=v=>Math.round(v*10)/10;for(const os of lists){const out=[];for(const[w,h]of sizes){const L=await loose(os,w,h);if(!L){out.push(0);continue;}const by=new Map(L.res.map(r=>[r.o.id,r]));out.push([Math.floor(L.k*1000)/1000,...os.map(o=>{const r=by.get(o.id);return[n1(r.x+r.w/2),n1(r.y),n1(r.a),r.lw,...(KO?[Math.ceil(r.tw),r.ln]:[])];})]);}d[os.map(o=>o.id).join()]=out;}return{sizes,d};}
// ---------- the drawer ----------
const OAK=[118,86,56];
// The wood and paper of the box. The grain runs from the upper left corner, so a smaller piece is cut from a larger one:
// on a wide screen each is made once, for the largest drawer there is, and serves every size after.
const MOST={paper:[900,303],back:[900,22],left:[11,326],right:[11,326],front:[900,11],face:[900,40]},stock={};
function piece(n,w,h,s){let t=stock[n];if(t&&t.s===s&&t.w>=w&&t.h>=h)return t;const big=innerWidth>900,W=big?Math.max(w,MOST[n][0]):w,H=big?Math.max(h,MOST[n][1]):h,a=W*s,b=H*s;
 t=n==='paper'?paper(a,b,s):n==='back'?wood(a,b,false,[86,61,39],4,s):n==='left'?wood(a,b,true,OAK,1,s):n==='right'?wood(a,b,true,OAK,2,s):n==='front'?wood(a,b,false,OAK,6,s):wood(a,b,false,[40,31,27],8,s);
 t.w=W;t.h=H;t.s=s;return stock[n]=t;}
const pieces=(W,H,s,wall,back,FACE)=>[['paper',W-wall*2,H-FACE-wall-back],['back',W,back],['left',wall,H-FACE],['right',wall,H-FACE],['front',W,wall],['face',W,FACE]].map(([n,w,h])=>piece(n,w,h,s));
// the empty box, drawn once for each size
let boxKey='',boxCv=null;
function box(W,H,s,wall,back,FACE){const key=[W,H,s].join();if(key===boxKey)return boxCv;const c=document.createElement('canvas');c.width=W*s;c.height=H*s;const x=c.getContext('2d');x.scale(s,s);
 const ih=H-FACE-wall-back,iw=W-wall*2,LITE='rgba(255,226,180,.23)',put=(n,a,b,w,h)=>{const t=piece(n,w,h,s);while(t.more());x.drawImage(t.c,0,0,Math.round(w*s),Math.round(h*s),a,b,w,h);},bar=(f,a,b,w,h)=>{x.fillStyle=f;x.fillRect(a,b,w,h);};
 put('paper',wall,back,iw,ih);
 // shade thrown by the back and left walls (light from the upper left)
 const cast=(w,h,dx,dy,al)=>{x.save();x.beginPath();x.rect(wall,back,iw,ih);x.clip();x.shadowColor=`rgba(10,5,2,${al})`;x.shadowBlur=7*s;x.shadowOffsetX=(dx+3000)*s;x.shadowOffsetY=dy*s;x.fillStyle='#000';x.fillRect(-3000,0,w,h);x.restore();};
 cast(W,back,0,9,.85);cast(wall,H,6,0,.75);
 put('back',0,0,W,back);bar('rgba(0,0,0,.38)',0,wall*.6,W,back-wall*.6);bar(LITE,0,0,W,1);bar('rgba(0,0,0,.6)',0,back-1,W,1);
 for(const [a,n] of [[0,'left'],[W-wall,'right']]){put(n,a,0,wall,H-FACE);bar(LITE,a,0,1,H-FACE);bar('rgba(0,0,0,.5)',a+wall-1,0,1,H-FACE);}
 // front board: its upper edge with the dovetails, then its dark face with a ripple moulding
 const fy=H-FACE-wall;put('front',0,fy,W,wall);
 for(const r of [0,1]){x.save();if(r){x.translate(W,0);x.scale(-1,1);}x.beginPath();x.moveTo(0,fy+wall*.2);x.lineTo(wall,fy+wall*.02);x.lineTo(wall,fy+wall*.98);x.lineTo(0,fy+wall*.8);x.closePath();x.lineWidth=.9;x.strokeStyle='rgba(25,14,6,.85)';x.stroke();x.globalAlpha=.2;x.fillStyle='rgba(30,17,8,.75)';x.fill();x.restore();}
 bar(LITE,0,fy,W,1);bar('rgba(0,0,0,.55)',0,fy+wall-1,W,1);
 put('face',0,H-FACE,W,FACE);
 for(let a=0;a<W;a+=3){bar('rgba(150,128,108,.24)',a,H-FACE+2,1.2,3);bar('rgba(0,0,0,.6)',a+1.2,H-FACE+2,1.2,3);}
 bar('rgba(0,0,0,.6)',0,H-FACE,W,1.5);bar('rgba(0,0,0,.6)',0,H-FACE+5.5,W,1);
 boxKey=key;return boxCv=c;}
// the place of a thing that is out: its outline in pen, hatched on the shaded side
function outline(r,s){if(r.pen&&r.pen.s===s)return r.pen.c;const pad=6,c=document.createElement('canvas');c.width=Math.ceil((r.w+pad*2)*s);c.height=Math.ceil((r.h+pad*2)*s);const q=c.getContext('2d',{willReadFrequently:true}),w=c.width;
 q.setTransform(s,0,0,s,c.width/2,c.height/2);q.rotate(r.a*Math.PI/180);if(r.im)q.drawImage(r.im,-r.iw/2,-r.ih/2,r.iw,r.ih);q.setTransform(1,0,0,1,0,0);
 const d=q.getImageData(0,0,w,c.height),A=new Uint8Array(w*c.height),t=Math.max(1,Math.round(s*.7)),o9=Math.round(9*s),step=Math.round(3.2*s);for(let i=0;i<A.length;i++)A[i]=d.data[i*4+3]>110?1:0;
 for(let i=0;i<A.length;i++){let on=0;if(A[i]){const X=i%w,Y=(i/w)|0;on=(!A[i-t]||!A[i+t]||!A[i-t*w]||!A[i+t*w])?.85:0;if(!on&&!A[i+o9+o9*w]&&(X+Y)%step<s*.75)on=.5;on*=.65+.5*noise(X*.08/s,Y*.08/s);}d.data[i*4]=70;d.data[i*4+1]=44;d.data[i*4+2]=24;d.data[i*4+3]=Math.min(255,on*255);}
 q.putImageData(d,0,0);r.pen={s,c};return c;}
const cache={},packing={};let job=0,last=-1;
// where no baked packing fits: packed here, once for each size
const pack=(key,list,iw,ih)=>packing[key]||(packing[key]=(async()=>{try{await Promise.all([face(),...list.map(x=>load(x.img))]);}catch(e){}const L=await loose(list,iw,ih);if(L&&L.res.every(r=>r.im))cache[key]=L;delete packing[key];return L;})());
// the drawer takes the room under the lowest shelf and never covers it; where that is little it grows sideways instead
function size(cab){const cr=cab.getBoundingClientRect(),ph=innerWidth<=900,roomy=document.documentElement.classList.contains('roommode');
 const foot=cr.top+cr.height*.632,under=innerHeight-foot;
 const H=Math.round(ph?Math.min(330,innerHeight*.42):roomy?Math.min(360,under):250);
 const low=!ph&&H<230,face=low?34:40,wall=ph?8:low?9:11,back=ph?17:low?14:22,ih=H-face-wall-back;
 const W=Math.round(ph?innerWidth:Math.min(innerWidth-24,900,Math.max(420,cr.width,85000/ih+wall*2)));
 return{cr,ph,H,W,face,wall,back,ih,iw:W-wall*2,s:Math.min(2,Math.max(1.5,devicePixelRatio||1))};}
/* o: {tray, cab, i, name, list (items), used (Set of ids), armed()}; resolves true once the drawer is drawn, false if another call overtook it */
async function show(o){const me=++job,{tray,cab,i}=o,{cr,ph,H,W,face:FACE,wall,back,ih,iw,s}=size(cab),key=[i,W,H].join();
 let L=cache[key]||(cache[key]=baked(o.list,iw,ih));
 if(!L){L=await pack(key,o.list,iw,ih);if(me!==job||!L)return false;}
 // a moment for the pictures; those still on their way come in by themselves, and their pen outlines after them
 const late=L.res.filter(r=>!r.im).map(r=>load(r.o.img).then(im=>{r.im=im;}));
 if(late.length){await Promise.race([Promise.all(late),new Promise(r=>setTimeout(r,300))]);if(me!==job)return false;}
 const cv=tray.querySelector('canvas'),trow=tray.querySelector('.trow'),armed=o.armed();
 cv.width=W*s;cv.height=H*s;cv.style.width=W+'px';cv.style.height=H+'px';const x=cv.getContext('2d'),pens=()=>{x.drawImage(box(W,H,s,wall,back,FACE),0,0);for(const r of L.res)if(r.im&&o.used.has(r.o.id))x.drawImage(outline(r,s),Math.round((wall+r.x-6)*s),Math.round((back+r.y-6)*s));};
 pens();if(L.res.some(r=>!r.im))Promise.all(late).then(()=>{if(me===job)pens();});
 tray.style.width=W+'px';tray.style.height=H+'px';tray.style.left=(ph?innerWidth/2:Math.min(Math.max(cr.left+cr.width/2,W/2+12),innerWidth-W/2-12))+'px';document.body.style.setProperty('--trayh',H+'px');tray.style.setProperty('--face',FACE+'px');tray.style.setProperty('--back',back+'px');tray.style.setProperty('--wall',wall+'px');
 trow.style.cssText=`left:${wall}px;top:${back}px;width:${iw}px;height:${ih}px`;
 trow.innerHTML=L.res.map(r=>{const t=r.o,u=o.used.has(t.id);return `<div class="tit${u?' used':''}${armed===t.id?' armed':''}" data-id="${esc(t.id)}" data-w="${r.iw.toFixed(1)}" data-h="${r.ih.toFixed(1)}" role="button" tabindex="0" aria-label="${esc(u?T('…, on a shelf').replace('…',t.title):t.title)}" style="left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px;width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px"><img src="${esc(t.img)}" alt="" draggable="false" style="width:${r.iw.toFixed(1)}px;height:${r.ih.toFixed(1)}px;rotate:${r.a.toFixed(1)}deg">${t.cat==='Insecta'?'<i class="pin"></i>':''}<small style="top:${(r.ly-r.y).toFixed(1)}px;max-width:${r.lw.toFixed(0)}px">${esc(short(t))}</small></div>`;}).join('');
 tray.querySelector('.tface b').textContent=o.name;
 if(last!==i){tray.classList.remove('pull');void tray.offsetWidth;tray.classList.add('pull');}last=i;return true;}
// ---------- made ready before it is asked for ----------
/* The wood and paper are made in idle moments; the pictures and pen outlines of a drawer
   come when a hand nears it, and on a wide screen all of them come quietly, a few at a time, once the page itself has loaded. */
(()=>{const ask=i=>window.cabDrawer?cabDrawer(i):null,idle=window.requestIdleCallback?f=>requestIdleCallback(f):f=>setTimeout(()=>f({timeRemaining:()=>15}),30);
 const thrifty=()=>innerWidth<=900||(navigator.connection&&navigator.connection.saveData);let going=false;
 const grain=()=>{if(going)return;going=true;idle(function go(d){const o=ask(0);if(!o){going=false;return;}const g=size(o.cab);if(g.ih<20){going=false;return;}
  const l=pieces(g.W,g.H,g.s,g.wall,g.back,g.face);let left=true;do{const t=l.find(t=>t.more());left=!!t;}while(left&&d.timeRemaining()>2);if(left)idle(go);else going=false;});};
 // the pen outlines of a drawer, one to an idle moment; in no hurry, only while nothing on the page is moving
 const pens=(i,hurry)=>new Promise(async done=>{let n=0;const o=ask(i);if(!o)return done();const g=size(o.cab),key=[i,g.W,g.H].join();let L=cache[key]||(cache[key]=baked(o.list,g.iw,g.ih));if(!L&&hurry)L=await pack(key,o.list,g.iw,g.ih);if(!L)return done();
  const l=L.res.filter(r=>o.used.has(r.o.id)&&!(r.pen&&r.pen.s===g.s));
  const go=d=>{if(n>=l.length)return done();if(!hurry&&d.timeRemaining()<15){setTimeout(()=>idle(go),200);return;}const r=l[n++];load(r.o.img).then(im=>{if(im){r.im=im;outline(r,g.s);}idle(go);});};idle(go);});
 const fetchIn=i=>{const o=ask(i);if(o)Promise.all(o.list.map(t=>load(t.img))).then(()=>pens(i,true));};
 const near=e=>{const d=e.target.closest&&e.target.closest('.dr');if(d&&!d.contains(e.relatedTarget)){fetchIn(+d.dataset.d);grain();}};
 for(const k of ['pointerover','pointerdown','focusin'])document.addEventListener(k,near,{passive:true});
 let rs=0;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(grain,500);});
 const start=()=>{if(!ask(0)){setTimeout(start,300);return;}grain();if(thrifty())return;const all=[];for(let i=0,o;(o=ask(i));i++)all.push(...o.list);let n=0;const next=async()=>{while(n<all.length)await load(all[n++].img);};Promise.all([next(),next(),next()]).then(async()=>{for(let i=0;ask(i);i++)await pens(i);});};
 if(document.readyState==='complete')idle(start);else addEventListener('load',()=>idle(start));})();
window.DrawerSheet={show,hide(){job++;last=-1;},short,bake};
})();
