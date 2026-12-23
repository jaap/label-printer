const $=i=>document.getElementById(i),MM=2480/210,TAPE=20; // TAPE: mm wit rondom elk woord, voor plakband
const up=s=>s.trim().replace(/\s+/g,' ').toLocaleUpperCase('nl');
const text={big:'Gereedschap',small:'Schroeven, spijkers, pluggen, bouten'};
let mode='big',sheet;
const words=()=>mode==='big'?[up($('word').value)].filter(Boolean):$('word').value.split(/[,;\n]+/).map(up).filter(Boolean);

// Zet één tekst zo groot mogelijk in een vak, met rondom TAPE mm wit
function label(x,t,X,Y,W,H){
  const F=s=>x.font=`bold ${s}px Arial, Helvetica, sans-serif`,w=t.split(' ');let best=null;
  for(let i=1;i<=w.length;i++){
    const L=[w.slice(0,i).join(' '),w.slice(i).join(' ')].filter(Boolean),n=L.length;
    F(100);const m=L.map(l=>x.measureText(l));
    const a=m[0].actualBoundingBoxAscent/100,d=Math.max(0,m[n-1].actualBoundingBoxDescent)/100;
    const wide=Math.min(...m.map(q=>100*(W-2*TAPE*MM)/(q.actualBoundingBoxLeft+q.actualBoundingBoxRight)));
    const high=(H-2*TAPE*MM)/(a+d+n-1),s=Math.min(wide,high),full=wide<=high;
    if(!best||(full&&!best.full)||(full===best.full&&s>best.s))best={s,L,a,d,full};
  }
  F(best.s);const n=best.L.length,y=Y+H/2+(best.a-best.d-(n-1))*best.s/2;
  best.L.forEach((l,j)=>{const q=x.measureText(l);x.fillText(l,X+W/2+(q.actualBoundingBoxLeft-q.actualBoundingBoxRight)/2,y+j*best.s)});
}
function draw(){
  const list=words(),a5=mode==='small'&&$('a5').checked;
  // mm: vel, aantal kolommen; altijd vier labels onder elkaar
  const [pw,ph,cols]=mode==='big'?[210,297,1]:a5?[148,210,1]:[297,210,2];
  const per=4*cols,all=mode==='big'?Array(4).fill(list[0]||''):list,out=[];
  for(let p=0;p<Math.max(1,Math.ceil(all.length/per));p++){
    const c=document.createElement('canvas'),x=c.getContext('2d'),W=c.width=Math.round(pw*MM),H=c.height=Math.round(ph*MM),w=W/cols,h=H/4;
    x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.textAlign='center';
    const part=all.slice(p*per,p*per+per);
    part.forEach((t,i)=>{if(t)label(x,t,Math.floor(i/4)*w,i%4*h,w,h)});
    x.strokeStyle='#888';x.lineWidth=4;x.setLineDash([30,24]);
    const line=(...q)=>{x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[2],q[3]);x.stroke()};
    part.forEach((t,i)=>{const X=Math.floor(i/4)*w,r=i%4;if(r<3)line(X+5*MM,(r+1)*h,X+w-5*MM,(r+1)*h)});
    if(cols===2&&part.length)line(w,5*MM,w,H-5*MM);
    out.push(c);
  }
  $('pages').replaceChildren(...out);
  $('paper').textContent=`@page{size:${pw}mm ${ph}mm;margin:0}:root{--w:${pw}mm;--h:${ph-.5}mm}`;
  sheet=[pw,ph];$('err').hidden=true;
  $('save').disabled=$('pdf').disabled=!list.length;
  $('msg').textContent=mode==='big'?'Druk op Enter om te printen. Knip daarna langs de stippellijnen.'
    :a5?'Zet een komma tussen de woorden en druk op Enter. Er passen 4 labels op een A5.'
    :'Zet een komma tussen de woorden en druk op Enter. Er passen 8 labels op een A4: twee keer A5 naast elkaar.';
}
function set(m){
  text[mode]=$('word').value||text[mode];mode=m;$(m).checked=true;
  $('word').value=text[m];$('word').rows=m==='big'?1:4;
  $('lab').textContent=m==='big'?'Woord op het label':'Woorden, met een komma ertussen';
  $('a5row').hidden=m==='big';draw();
}
const keep=()=>{try{localStorage.setItem('labels',JSON.stringify({mode,a5:$('a5').checked}))}catch(e){}};
// Op een telefoon niet vanzelf het toetsenbord openen
const focus=()=>{if(matchMedia('(pointer:coarse)').matches)return;$('word').focus();$('word').select()};
for(const m of['big','small'])$(m).onchange=()=>{set(m);keep();focus()};
$('a5').onchange=()=>{draw();keep()};
$('word').oninput=draw;
$('word').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(words().length)print()}};
// iOS zet bij window.print() altijd eigen marges en een voettekst om de pagina.
// Een PDF via het deelmenu houdt wel de volle breedte.
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const print=()=>ios?pdf():window.print();
$('save').onclick=print;
$('pdf').onclick=pdf;
$('pdf').hidden=ios;$('ios').hidden=!ios;
async function pdf(){
  try{
    const [w,h]=sheet,o=w>h?'l':'p',p=new jspdf.jsPDF({unit:'mm',format:[w,h],orientation:o});
    [...$('pages').children].forEach((c,i)=>{if(i)p.addPage([w,h],o);p.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,w,h)});
    const name='Label '+(words().slice(0,3).join(' ').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,50)||'container')+'.pdf';
    const file=new File([p.output('blob')],name,{type:'application/pdf'});
    // Telefoon: deelmenu met Afdrukken. Computer: downloaden.
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
  }catch(e){if(e.name!=='AbortError')$('err').hidden=false}
}
addEventListener('afterprint',focus);
let s={};try{s=JSON.parse(localStorage.getItem('labels'))||{}}catch(e){}
$('a5').checked=!!s.a5;$('word').value=text.big;set(s.mode==='small'?'small':'big');focus();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
