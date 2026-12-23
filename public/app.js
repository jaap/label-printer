const $=i=>document.getElementById(i);
const MM=2480/210; // pixels per mm
const TAPE=20;     // mm wit rondom elk woord, voor plakband
const FONT='Arial, Helvetica, sans-serif';
const MODES=['big','small','list'];
const up=s=>s.trim().replace(/\s+/g,' ').toLocaleUpperCase('nl');

let mode='big',sheet;
const text={big:'Gereedschap',small:'Schroeven, spijkers, pluggen, bouten'};
let cards=[{h:'Kabels',t:'USB-C\nHDMI\nVerlengsnoer'}];

const words=()=>mode==='big'?[up(text.big)].filter(Boolean):text.small.split(/[,;\n]+/).map(up).filter(Boolean);
const lists=()=>cards.map(c=>({h:up(c.h),items:c.t.split('\n').map(up).filter(Boolean)})).filter(c=>c.h||c.items.length);

// Grootste letter waarmee een tekst past, op één regel of op een spatie gesplitst in twee
function fit(x,t,W,H){
  const w=t.split(' ');let best=null;
  x.font=`bold 100px ${FONT}`;
  for(let i=1;i<=w.length;i++){
    const L=[w.slice(0,i).join(' '),w.slice(i).join(' ')].filter(Boolean),n=L.length,m=L.map(l=>x.measureText(l));
    const a=m[0].actualBoundingBoxAscent/100,d=Math.max(0,m[n-1].actualBoundingBoxDescent)/100;
    const wide=Math.min(...m.map(q=>100*W/(q.actualBoundingBoxLeft+q.actualBoundingBoxRight)));
    const high=H/(a+d+n-1),s=Math.min(wide,high),full=wide<=high;
    if(!best||(full&&!best.full)||(full===best.full&&s>best.s))best={s,L,a,d,full,h:(a+d+n-1)*s};
  }
  return best;
}

// Eén woord, gecentreerd en zo groot mogelijk in een vak
function drawWord(x,t,X,Y,W,H){
  const b=fit(x,t,W-2*TAPE*MM,H-2*TAPE*MM),y=Y+(H-b.h)/2+b.a*b.s;
  x.font=`bold ${b.s}px ${FONT}`;
  b.L.forEach((l,j)=>{const q=x.measureText(l),r=q.actualBoundingBoxRight+q.actualBoundingBoxLeft;x.fillText(l,X+(W-r)/2+q.actualBoundingBoxLeft,y+j*b.s)});
}

// Kopje met lijst. Groeit naar beneden; alleen als het vel te kort is worden de letters kleiner.
function layoutList(x,c,W,maxH){
  const inner=W-2*TAPE*MM,wide=W>200*MM;
  for(let k=1;;k*=.95){
    const size=(wide?15:10)*MM*k,lines=[],ops=[];let y=TAPE*MM;
    if(c.h){
      const b=fit(x,c.h,inner,(wide?34:24)*MM*k);
      b.L.forEach((l,j)=>ops.push([`bold ${b.s}px ${FONT}`,l,y+b.a*b.s+j*b.s]));
      y+=b.h+(c.items.length?size*.8:0);
    }
    for(const item of c.items){
      let line='';x.font=`${size}px ${FONT}`;
      for(const w of item.split(' ')){
        const next=line?line+' '+w:w;
        if(line&&x.measureText(next).width>inner){lines.push(line);line=w}else line=next;
      }
      lines.push(line);
    }
    lines.forEach((l,j)=>{
      x.font=`${size}px ${FONT}`;const s=Math.min(size,size*inner/x.measureText(l).width);
      ops.push([`${s}px ${FONT}`,l,y+size*.74+j*size*1.25]);
    });
    if(lines.length)y+=size*(.74+(lines.length-1)*1.25);
    const h=y+TAPE*MM;
    if(h<=maxH||k<.1)return{h,small:k<1,draw(X,Y){for(const[f,l,b]of ops){x.font=f;x.fillText(l,X+TAPE*MM+x.measureText(l).actualBoundingBoxLeft,Y+b)}}};
  }
}

function draw(){
  const wideList=mode==='list'&&$('w4').checked,a5=!wideList&&mode!=='big'&&$('a5').checked;
  const [pw,ph,cols]=mode==='big'||wideList?[210,297,1]:a5?[148,210,1]:[297,210,2];
  const W=Math.round(pw*MM),H=Math.round(ph*MM),w=W/cols;
  // Geheugen van oude vellen vrijgeven; iPhones hebben daar een limiet op
  for(const c of $('pages').children)c.width=c.height=0;
  const out=[];
  const page=()=>{
    const c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;
    x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.strokeStyle='#888';x.lineWidth=4;x.setLineDash([30,24]);
    out.push(c);return x;
  };
  const line=(x,a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()};
  const middle=x=>{if(cols===2)line(x,w,5*MM,w,H-5*MM)};
  let count,shrunk=false;
  if(mode==='list'){
    const all=lists(),spots=[],probe=document.createElement('canvas').getContext('2d');count=all.length;
    for(const c of all){
      const need=layoutList(probe,c,w,H).h;
      let s=spots.find(s=>s.y+need<=H+1);
      if(!s){
        if(spots.length%cols===0){const x=page();middle(x)}
        s={x:out.at(-1).getContext('2d'),X:spots.length%cols*w,y:0};spots.push(s);
      }
      const l=layoutList(s.x,c,w,H);shrunk||=l.small;l.draw(s.X,s.y);s.y+=l.h;
      if(s.y<H-5*MM)line(s.x,s.X+5*MM,s.y,s.X+w-5*MM,s.y);
    }
  }else{
    const list=words(),rows=mode==='big'?4:3,per=rows*cols,h=H/rows,all=mode==='big'&&list.length?Array(4).fill(list[0]):list;count=all.length;
    for(let p=0;p<all.length;p+=per){
      const x=page();middle(x);
      all.slice(p,p+per).forEach((t,i)=>{
        const X=Math.floor(i/rows)*w,r=i%rows;drawWord(x,t,X,r*h,w,h);
        if(r<rows-1)line(x,X+5*MM,(r+1)*h,X+w-5*MM,(r+1)*h);
      });
    }
  }
  if(!out.length)page();
  $('pages').replaceChildren(...out);
  $('paper').textContent=`@page{size:${pw}mm ${ph}mm;margin:0}:root{--w:${pw}mm;--h:${ph-.5}mm}`;
  sheet=[pw,ph];$('err').hidden=true;$('save').disabled=$('pdf').disabled=!count;
  $('a5row').hidden=mode==='big'||wideList;
  $('msg').textContent=mode==='big'?'Druk op Enter om te printen. Knip daarna langs de stippellijnen.'
    :mode==='small'?`Zet een komma tussen de woorden en druk op Enter. Er passen ${3*cols} labels op een ${a5?'A5':'A4'}.`
    :shrunk?'Een lijst is te lang voor het vel. De letters zijn daarom kleiner gemaakt.'
    :`${count} ${count===1?'label':'labels'} op ${out.length} ${out.length===1?'vel':'vellen'}. Korte lijsten komen samen op één vel.`;
}

function keep(){try{localStorage.setItem('labels',JSON.stringify({mode,a5:$('a5').checked,w4:$('w4').checked,text,cards}))}catch(e){}}
const changed=()=>{draw();keep()};

function grow(t){t.rows=Math.max(3,t.value.split('\n').length+1)}
function renderCards(focusAt){
  $('cards').replaceChildren(...cards.map((c,i)=>{
    const el=$('card').content.firstElementChild.cloneNode(true),[h,t]=el.querySelectorAll('input,textarea'),del=el.querySelector('button');
    h.id='h'+i;t.id='t'+i;const[lh,lt]=el.querySelectorAll('label');lh.htmlFor=h.id;lt.htmlFor=t.id;
    h.value=c.h;t.value=c.t;grow(t);
    h.oninput=()=>{c.h=h.value;changed()};
    h.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();t.focus()}};
    t.oninput=()=>{c.t=t.value;grow(t);changed()};
    del.hidden=cards.length<2;del.setAttribute('aria-label','Verwijder label '+(i+1));
    del.onclick=()=>{cards.splice(i,1);renderCards();changed();$('add').focus()};
    return el;
  }));
  if(focusAt!=null)$('h'+focusAt).focus();
}
$('add').onclick=()=>{cards.push({h:'',t:''});renderCards(cards.length-1);changed()};

function set(m){
  mode=m;$(m).checked=true;
  $('single').hidden=m==='list';$('multi').hidden=m!=='list';
  if(m!=='list'){
    $('word').value=text[m];$('word').rows=m==='big'?1:4;
    $('lab').textContent=m==='big'?'Woord op het label':'Woorden, met een komma ertussen';
  }
  draw();
}
// Op een telefoon niet vanzelf het toetsenbord openen
const focus=()=>{if(mode==='list'||matchMedia('(pointer:coarse)').matches)return;$('word').focus();$('word').select()};
for(const m of MODES)$(m).onchange=()=>{set(m);keep();focus()};
for(const i of['a5','w4','w5'])$(i).onchange=changed;
$('word').oninput=()=>{text[mode]=$('word').value;changed()};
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
    const names=mode==='list'?lists().map(c=>c.h||c.items[0]):words();
    const name='Label '+(names.slice(0,3).join(' ').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,50)||'container')+'.pdf';
    const file=new File([p.output('blob')],name,{type:'application/pdf'});
    // Telefoon: deelmenu met Afdrukken. Computer: downloaden.
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
  }catch(e){if(e.name!=='AbortError')$('err').hidden=false}
}
addEventListener('afterprint',focus);

let s={};try{s=JSON.parse(localStorage.getItem('labels'))||{}}catch(e){}
$('a5').checked=!!s.a5;$(s.w4===false?'w5':'w4').checked=true;
for(const m of['big','small'])if(typeof s.text?.[m]==='string')text[m]=s.text[m];
if(Array.isArray(s.cards)&&s.cards.length)cards=s.cards.map(c=>({h:String(c.h??''),t:String(c.t??'')}));
renderCards();set(MODES.includes(s.mode)?s.mode:'big');focus();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
