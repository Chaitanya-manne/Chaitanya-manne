import {readFile,writeFile,mkdir,readdir,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const cfg=JSON.parse(await readFile('profile/config.json'));
async function optional(path){try{return await readFile(path)}catch(e){if(e.code!=='ENOENT')throw e}}
const raw=await optional('profile/data/github.json');
const fetched=raw&&JSON.parse(raw);
if(fetched&&fetched.username.toLowerCase()!==cfg.username.toLowerCase())throw Error('Snapshot belongs to another account.');
const weeks=Array.from({length:53},(_,w)=>Array.from({length:w===52?1:7},(_,i)=>{
 const day=w*7+i, n=((day*37+Math.floor(day/7)*11)%97);
 return {date:new Date(Date.UTC(2025,0,5+day)).toISOString().slice(0,10),contributionCount:n<40?0:1+n%8};
}));
const d=fetched??{weeks,total:weeks.flat().reduce((a,b)=>a+b.contributionCount,0),commits:362,prs:21,issues:12,stars:18,repos:9,languages:{Python:54,Java:26,JavaScript:14,C:6},projects:{}};
const sample=fetched?'':'Sample data';
const font=await readFile('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
const photo=await optional('profile/'+cfg.avatar);
const pixels=photo&&await sharp(photo).rotate().resize(40,40,{fit:'cover',position:sharp.strategy.attention}).flatten({background:'#fff'}).greyscale().raw().toBuffer();
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const letters={A:['01110','10001','10001','11111','10001','10001','10001'],C:['01111','10000','10000','10000','10000','10000','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],T:['11111','00100','00100','00100','00100','00100','00100'],N:['10001','11001','11001','10101','10011','10011','10001'],Y:['10001','10001','01010','00100','00100','00100','00100']};
const themes=cfg.themes;
const rows=[],keep=new Set();
await mkdir('profile/cards',{recursive:true});
for(const [theme,palette] of Object.entries(themes)){
 const {card:bg,border,heading,body:ink,secondary:muted,graph:ramp,accent,highlight}=palette;
 let body='',chars='',row=[];
 const text=(x,y,s,size=18,color=ink)=>{chars+=s;body+=`<text x="${x}" y="${y}" font-size="${size}" fill="${color}">${esc(s)}</text>`};
 const rect=(x,y,w,h,fill,r=0,anim='')=>{body+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${anim}/>`};
 const fx=(n,kind='pop')=>`class="${kind}" style="animation-delay:${(n*.016).toFixed(2)}s"`;
 const line=(x,y,w)=>rect(x,y,w,1,border);
 function section(title,label,w=1280){text(36,48,title,27,heading);text(w-36-label.length*8,46,label,13,muted);line(36,66,w-72)}
 function wrap(x,y,s,limit,size=16,color=ink){let str='';for(const word of s.split(' ')){if(str&&(str+' '+word).length>limit){text(x,y,str,size,color);y+=size*1.6;str=''}str+=(str?' ':'')+word}text(x,y,str,size,color);return y}
 async function card(id,w,h,alt,url,finish=true){
  const file='profile/cards/'+id+'-'+theme+'.svg';keep.add(file);
  const sub=await subsetFont(font,[...new Set(chars)].join('')||' ',{targetFormat:'woff2'});
  const css=`@font-face{font-family:J;src:url(data:font/woff2;base64,${sub.toString('base64')}) format('woff2')}text{font-family:J,monospace}.pop,.flip,.drop,.shine{transform-box:fill-box;transform-origin:center;animation:pop 12s infinite}.flip{animation-name:flip}.drop{animation-name:drop}.shine{animation-name:shine}@keyframes pop{0%,100%{opacity:.12}8%,88%{opacity:1}}@keyframes flip{0%,100%{transform:scaleX(.08)}8%,88%{transform:scaleX(1)}}@keyframes drop{0%,100%{opacity:.1;transform:translateY(-8px)}8%,88%{opacity:1;transform:none}}@keyframes shine{0%,100%{opacity:.72}9%{opacity:1;filter:brightness(1.08)}14%,88%{opacity:1;filter:none}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
  await writeFile(file,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(alt)}</title><style>${css}</style><rect x=".5" y=".5" width="${w-1}" height="${h-1}" rx="14" fill="${bg}" stroke="${border}"/>${body}</svg>`);
  if(theme==='light'){row.push({id,w,alt,url});if(finish){rows.push(row);row=[]}}
  body='';chars='';
 }
 // A woven square occupies the avatar grid until a photograph is supplied.
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){
  const band=Math.max(Math.abs(x-19.5),Math.abs(y-19.5));
  const shades=palette.avatar;
  const v=pixels?Math.round((255-pixels[y*40+x])/255*6):band<16&&band>4?1+(Math.floor((x+y)/4)%6):0;
  rect(40+x*8,50+y*8,6.6,6.6,shades[v],1,fx((x+y)/2));
 }
 text(408,90,'@'+cfg.username,18,muted);
 if([...cfg.name].every(c=>letters[c])){
 const pitch=Math.min(16,820/(cfg.name.length*6));
 [...cfg.name].forEach((c,i)=>letters[c].forEach((r,y)=>[...r].forEach((v,x)=>{
 const xx=i*6+x;
 rect(408+xx*pitch,136+y*pitch,pitch-2,pitch-2,ramp[(xx*3+y*7)%13<3?1:0],2);
 if(v==='1')rect(408+xx*pitch,136+y*pitch,pitch-2,pitch-2,(xx+7*y)%31===0?highlight:heading,2,fx(xx*1.7,'shine'));
 })));
 }else text(408,230,cfg.name,64,heading);
 line(408,280,815);text(408,324,cfg.role,20);text(408,367,cfg.location,18,muted);
 await card('header',1280,420,cfg.name+' · '+cfg.role+' '+cfg.location);
 section('About','git log --graph');let y=106;
 for(const [i,e] of cfg.about.entries()){
 rect(47,y-4,2,78,border);rect(42,y-10,12,12,i===0?accent:ramp[3],2);
 const hash=createHash('sha256').update(e.message).digest('hex').slice(0,7);
 text(74,y,hash,15,muted);if(i===0)text(157,y,'(HEAD -> main)',15,accent);text(1090,y,e.date||'Undated',15,muted);
 y=wrap(74,y+30,e.message,111,16)+42;
 }
 await card('about',1280,y,'About · '+cfg.about.map(e=>e.message).join(' '));
 function logo(name,x,y,size){const key=({Java:'openjdk','C++':'cplusplus','Node.js':'nodedotjs','Express.js':'express',Email:'maildotru'})[name]??name.toLowerCase();const icon=Object.values(icons).find(i=>i.slug===key);
 body+=`<g transform="translate(${x} ${y}) scale(${size/24})">${icon?`<path fill="${ink}" d="${icon.path}"/>`:name==='SQL'? `<g fill="none" stroke="${ink}" stroke-width="1.6"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/></g>`:`<rect x="2" y="3" width="20" height="18" rx="3" stroke="${ink}" fill="none"/><path d="m4 6 8 7 8-7" fill="none" stroke="${ink}"/>`}</g>`}
 section('Stack','Tools & languages');
 cfg.stack.forEach((s,i)=>{let x=36+i%8*153,y=88+Math.floor(i/8)*151;body+='<g '+fx(i*4,'flip')+'>';rect(x,y,140,140,ramp[0],7);rect(x+66,y+124,8,2,ramp[3],1);logo(s,x+48,y+25,44);text(x+70-s.length*4.8,y+108,s,16);body+='</g>'});
 await card('stack',1280,108+151*Math.ceil(cfg.stack.length/8),'Technology stack · '+cfg.stack.join(', '));
 section('Activity',sample||'GitHub',630);
 const stats=[['Commits',d.commits],['PRs',d.prs],['Issues',d.issues],['Stars',d.stars],['Repos',d.repos]];
 const max=Math.max(1,...stats.map(s=>s[1]));
 stats.forEach(([s,n],i)=>{const blocks=Math.ceil(10*Math.log1p(n)/Math.log1p(max)),x=40+i*115;for(let j=0;j<blocks;j++)for(let k=0;k<5;k++)rect(x+k*13,244-j*13,11,11,ramp[1+Math.min(3,Math.floor(j/3))],1,fx(j*4+i,'drop'));text(x,235-blocks*13,n,20,heading);text(x,286,s,15,muted)});
 await card('stats',630,318,'Activity · '+(sample||cfg.username)+' · '+stats.map(s=>s.join(' ')).join(', '),null,false);
 section('Languages',sample||'By byte size',630);
 const sorted=Object.entries(d.languages).sort((a,b)=>b[1]-a[1]);
 const parts=sorted.slice(0,4);if(sorted.length>4)parts.push(['Other',sorted.slice(4).reduce((a,b)=>a+b[1],0)]);
 const sum=parts.reduce((a,b)=>a+b[1],0);let filled=0,cumulative=0;
 const colors=[ramp[3],ramp[1],muted,ramp[4],ramp[2]];
 parts.forEach(([name,n],i)=>{cumulative+=n;const end=Math.round(100*cumulative/sum);rect(308,99+i*38,14,14,colors[i],2);text(337,112+i*38,name,16);text(544,112+i*38,(end-filled)+'%',15,heading);while(filled<end){rect(48+filled%10*20,88+Math.floor(filled/10)*20,17,17,colors[i],2,fx(filled));filled++}});
 if(!sum)text(40,150,'No language data available');
 await card('languages',630,318,'Language distribution · '+(sample||'public repositories')+' · '+parts.map(p=>p[0]).join(', '));
 section('Contribution streak',sample||cfg.username);
 const days=d.weeks.flat();let best=[],run=[];
 for(const day of days){run=day.contributionCount?[...run,day]:[];if(run.length>best.length)best=run}
 let end=days.length-1;if(!days[end]?.contributionCount)end--;let start=end;while(start>=0&&days[start].contributionCount)start--;
 const current=days.slice(start+1,end+1);
 const dateRange=a=>a.length?a[0].date+' / '+a.at(-1).date:'—';
 const dates=new Set(best.map(v=>v.date));let lastMonth='';
 d.weeks.forEach((week,w)=>{const month=week[0].date.slice(0,7);if(month!==lastMonth&&w<51){text(36+w*16,107,new Date(month+'-01T12:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),13,muted);lastMonth=month}
 for(const day of week){let i=new Date(day.date+'T00:00:00Z').getUTCDay(),n=day.contributionCount;rect(36+w*16,130+i*16,13,13,ramp[Math.min(4,Math.ceil(Math.log2(n+1)))],2,dates.has(day.date)?fx(45+best.findIndex(v=>v.date===day.date)*.25,'shine'):fx(w))}});
 text(36,281,days[0].date+'  —  '+days.at(-1).date,15,muted);
 [['Total contributions',d.total,'Calendar year window'],['Current streak',current.length+' days',dateRange(current)],['Longest in window',best.length+' days',dateRange(best)]].forEach(([s,n,range],i)=>{let h=100+i*74;text(930,h,s,14,muted);text(930,h+26,n,23,heading);text(930,h+45,range,12,muted)});
 await card('streak',1280,322,'Contribution calendar · '+(sample||cfg.username)+' · '+d.total+' total contributions');
 const projects=cfg.projects.filter(p=>p.url&&d.projects[p.url.toLowerCase()]);
 section('Projects',projects.length+' verified');if(!projects.length)text(36,107,'Project links appear after repository ownership is verified.',17,muted);
 await card('projects',1280,projects.length?84:138,'Verified projects · '+projects.length);
 for(const [i,p] of projects.entries()){
 const lang=d.projects[p.url.toLowerCase()].language||'Unspecified';
 let bottom=wrap(32,51,p.name,35,23,heading);bottom=wrap(32,bottom+47,p.description,52,17);rect(32,bottom+29,12,12,ramp[4],2);text(56,bottom+40,lang,15);wrap(32,bottom+78,p.tags.join(' · '),55,15);
 await card('project-'+i,630,338,p.name+' · '+p.description,p.url,i%2===1||i===projects.length-1);
 }
 for(const [i,[name,url]] of Object.entries(cfg.links).entries()){logo(name,22,25,27);text(66,47,name,21,heading);text(66,69,url?'Open link':'Unconfigured',12,url?accent:muted);await card('link-'+i,290,92,name+(url?'':' (unconfigured)'),url,i===Object.keys(cfg.links).length-1)}
 text(36,58,'$ git push origin main',23);for(let i=0;i<28;i++)rect(418+i*17,38,14,18,ramp[1+Math.floor(i/7)],2,fx(i*2));body+='<g '+fx(80)+'>';text(932,57,'Everything up-to-date',20);body+='</g>';
 await card('footer',1280,96,'git push origin main · Everything up-to-date');
}
for(const file of await readdir('profile/cards'))if(file.endsWith('.svg')&&!keep.has('profile/cards/'+file))await unlink('profile/cards/'+file);
function picture({id,w,alt,url}){const pct=w===1280?'100%':w===630?'49%':'23%';
 const base='profile/cards/'+id;const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg"><img width="${pct}" src="${base}-light.svg" alt="${esc(alt)}"></picture>`;return url?`<a href="${esc(url)}">${pic}</a>`:pic}
const markup=rows.map(row=>'<p align="center">'+row.map(picture).join(' ')+'</p>').join('\n\n');
await writeFile('README.md',markup+'\n');
await writeFile('preview.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cfg.name)} · Profile preview</title><style>*{box-sizing:border-box}body{margin:0;background:${themes.light.page};color:${themes.light.body};font:14px system-ui}body.dark{background:${themes.dark.page};color:${themes.dark.body}}main,nav{max-width:920px;margin:auto;padding:16px}nav{display:flex;align-items:center;justify-content:space-between}select{font:inherit;padding:5px}p{margin:0 0 9px}img{vertical-align:top}a:focus-visible{outline:3px solid ${themes.light.accent}}@media(max-width:600px){img[width="49%"]{width:100%;margin-bottom:8px}img[width="23%"]{width:48%;margin-bottom:6px}}</style><nav><strong>@${esc(cfg.username)}</strong><label>Theme <select><option>System</option><option>Light</option><option>Dark</option></select></label></nav><main>${markup}</main><script>const select=document.querySelector('select'),mq=matchMedia('(prefers-color-scheme:dark)');function apply(){const dark=select.value==='Dark'||select.value==='System'&&mq.matches;document.body.classList.toggle('dark',dark);document.querySelectorAll('source').forEach(s=>s.media=dark?'all':'not all')}select.onchange=apply;mq.onchange=apply;apply()</script></html>`);
