const N=8,$=id=>document.getElementById(id);
const COL=['#c98f4e','#b06a38','#a85848','#d6ab62','#7f5a3c','#85854a'];
const BASE=['#','##','###','####','#####','##/##','###/###/###','##/#.','###/#..','###/.#.','##./.##','###/#../#..','###/###'];
const SH=[];
for(const b of BASE){
  let m=b.split('/').map(r=>[...r]);const seen=new Set();
  for(let f=0;f<2;f++){
    for(let t=0;t<4;t++){
      m=m[0].map((_,x)=>m.map(r=>r[x]).reverse());
      const key=m.map(r=>r.join('')).join('/');
      if(!seen.has(key)){seen.add(key);SH.push({w:1/1,base:b,cells:m.flatMap((r,y)=>r.map((v,x)=>v=='#'?[x,y]:null)).filter(Boolean)})}
    }
    m=m.map(r=>[...r].reverse());
  }
}
for(const s of SH)s.w=1/SH.filter(o=>o.base==s.base).length;
let g,pieces,score,combo,drag=null,best=0,fresh=true;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function burst(i,color){
  if(calm)return;const r=cells[i].getBoundingClientRect();
  for(let n=0;n<3;n++){
    const b=document.createElement('span');b.className='bit';b.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;--k:${n?color:'#e3c393'}`;document.body.append(b);
    b.animate([{},{transform:`translate(${Math.random()*120-60}px,${Math.random()*100-20}px) rotate(${Math.random()*540}deg)`,opacity:0}],{duration:600+Math.random()*300,easing:'ease-out'}).onfinish=()=>b.remove();
  }
}
function cheer(text){
  const d=document.createElement('div');d.className='float';d.textContent=text;document.body.append(d);
  d.animate([{opacity:0,scale:.5},{opacity:1,scale:1.15,offset:.25},{opacity:1,scale:1,offset:.7},{opacity:0,translate:'-50% -50px'}],1100).onfinish=()=>d.remove();
}
try{best=+localStorage.getItem('best')||0}catch(e){}
const cells=[...Array(64)].map(()=>{const d=document.createElement('div');$('board').append(d);return d});
const fits=(p,x,y)=>p.cells.every(([a,b])=>x+a>=0&&y+b>=0&&x+a<N&&y+b<N&&!g[(y+b)*N+x+a]);
const canPlace=p=>g.some((_,i)=>fits(p,i%N,i/N|0));
function pick(){
  let r=Math.random()*SH.reduce((s,o)=>s+o.w,0);
  const s=SH.find(o=>(r-=o.w)<0)||SH[0];
  return{cells:s.cells,color:COL[Math.random()*COL.length|0]};
}
function deal(){
  // 置けるピースが最低1つ届くように引き直す
  for(let i=0;i<30;i++){pieces=[pick(),pick(),pick()];if(pieces.some(canPlace))break}
  fresh=true;
}
function shape(p,size){
  const d=document.createElement('div'),w=Math.max(...p.cells.map(c=>c[0]))+1;
  d.className='p';d.style.gridTemplateColumns=`repeat(${w},${size}px)`;
  for(const[x,y]of p.cells){const i=document.createElement('i');i.className='f';i.style.cssText=`--k:${p.color};grid-area:${y+1}/${x+1}`;d.append(i)}
  return d;
}
function drawBoard(){
  cells.forEach((d,i)=>{d.className=g[i]?'c f':'c';d.style.setProperty('--k',g[i]||'')});
}
function draw(){
  drawBoard();
  $('tray').replaceChildren(...pieces.map((p,n)=>{
    const s=document.createElement('div');s.className=fresh?'slot new':'slot';
    if(p){s.append(shape(p,17));if(!canPlace(p))s.style.opacity=.35;s.onpointerdown=e=>start(e,n)}
    return s;
  }));
  fresh=false;
  if($('score').textContent!=score){$('score').classList.remove('pop');void $('score').offsetWidth;$('score').classList.add('pop')}
  $('score').textContent=score;$('best').textContent=best;
}
function lines(a){
  const out=[];
  for(let k=0;k<N;k++){
    const row=[...Array(N)].map((_,i)=>k*N+i),col=[...Array(N)].map((_,i)=>i*N+k);
    for(const l of[row,col])if(l.every(i=>a[i]))out.push(l);
  }
  return out;
}
function start(e,n){
  if(drag)return;e.preventDefault();
  const size=cells[0].offsetWidth,el=shape(pieces[n],size);
  el.id='drag';el.style.gap='1px';document.body.append(el);
  e.currentTarget.firstChild.style.visibility='hidden';drag={n,el,touch:e.pointerType=='touch',id:e.pointerId,pos:null};move(e);
}
function move(e){
  if(!drag||e.pointerId!=drag.id)return;
  const{el}=drag,x=e.clientX-el.offsetWidth/2,y=e.clientY-el.offsetHeight/2-(drag.touch?el.offsetHeight/2+50:0);
  el.style.transform=`translate(${x}px,${y}px)`;
  const r=cells[0].getBoundingClientRect(),step=cells[1].getBoundingClientRect().left-r.left;
  const cx=Math.round((x-r.left)/step),cy=Math.round((y-r.top)/step),p=pieces[drag.n];
  drawBoard();drag.pos=null;
  if(fits(p,cx,cy)){
    drag.pos=[cx,cy];const t=[...g];
    for(const[a,b]of p.cells){const i=(cy+b)*N+cx+a;t[i]=p.color;cells[i].className='c f g';cells[i].style.setProperty('--k',p.color)}
    lines(t).flat().forEach(i=>cells[i].classList.add('h'));
  }
}
function end(e){
  if(!drag||e.pointerId!=drag.id)return;
  const{n,el,pos}=drag;el.remove();drag=null;
  if(!pos||e.type=='pointercancel')return draw();
  const p=pieces[n];
  for(const[a,b]of p.cells)g[(pos[1]+b)*N+pos[0]+a]=p.color;
  score+=p.cells.length;
  const l=lines(g);$('msg').textContent='';
  if(l.length){
    combo++;const add=l.length*(l.length+1)*5*combo;score+=add;
    l.flat().forEach(i=>{burst(i,g[i]||p.color)});
    l.flat().forEach(i=>g[i]=0);
    cheer(combo>1?`${combo}連続 +${add}`:l.length>1?`${l.length}列まとめて +${add}`:`+${add}`);
    $('msg').textContent=`${l.length}列消し${combo>1?`、${combo}連続`:''} +${add}`;
    if(g.every(v=>!v)){score+=300;$('msg').textContent='盤面を全部消しました +300'}
  }else combo=0;
  pieces[n]=null;if(pieces.every(v=>!v))deal();
  if(score>best){best=score;try{localStorage.setItem('best',best)}catch(e){}}
  draw();
  if(!pieces.some(q=>q&&canPlace(q))){$('final').textContent=score;$('rank').textContent=score>=best?'最高記録です':`最高記録まであと${best-score}点`;$('over').hidden=false}
}
function reset(){$('over').hidden=true;g=Array(64).fill(0);score=0;combo=0;$('msg').textContent='下の積み木を盤へドラッグしてください';deal();draw()}
addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end);
$('again').onclick=$('retry').onclick=reset;reset();
