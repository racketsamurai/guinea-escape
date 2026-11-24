import { art } from '../../app/art.js';
import { LAYOUT as L } from './layout.js';

// 현서 그림(assets/food → app/art.js의 art.food)이 있으면 그 그림을, 없으면 아래 임시 도형을 씁니다.
// 임시 64×64 스프라이트입니다.
const cream='#fff0cc', brown='#c48043', pink='#e99c9a', ink='#302b35';
export function makeGuineaSprites(p) {
  const a = art.food;
  if (a['back-idle'] && a['face-full-0']) {
    const pick = (id, alt) => a[id] ?? a[alt];
    return {
      front: ['full-0', 'full-1', 'full-2'].map((s) => pick(`face-${s}`, 'face-full-0')),
      faces: Object.fromEntries(['wrong', 'poison', 'success'].map((s) => [s, pick(`face-${s}`, 'face-full-1')])),
      backs: Object.fromEntries([['neutral', 'idle'], ['wrong', 'wrong'], ['poison', 'poison'], ['success', 'success']].map(([k, s]) => [k, pick(`back-${s}`, 'back-idle')])),
    };
  }
  function sprite(back, expression='neutral', cheeks=0) {
    const g=p.createGraphics(64,64); g.pixelDensity(1); g.noSmooth(); g.noStroke();
    const box=(x,y,w,h,c)=>{g.fill(c);g.rect(x,y,w,h);};
    box(12,54,40,5,'#17161b');
    box(8,10,12,12,brown); box(44,10,12,12,brown);
    box(11,13,6,6,pink); box(47,13,6,6,pink);
    box(12,12,40,8,cream); box(8,20,48,28,cream); box(12,48,40,8,cream);
    box(12,20,12,8,brown); box(8,28,12,8,brown);
    if(back) {
      box(16,36,32,16,brown); box(24,30,16,22,brown);
      if(expression==='poison') box(20,37,24,5,'#a2b575');
      if(expression==='wrong') {box(5,26,3,6,pink);box(56,26,3,6,pink);}
      if(expression==='success') {box(8,41,4,6,'#e5ba62');box(52,41,4,6,'#e5ba62');}
    } else {
      const extra=cheeks*3;
      box(6-extra,35,16+extra,13,expression==='poison'?'#b1c67b':cream);
      box(42,35,16+extra,13,expression==='poison'?'#b1c67b':cream);
      box(10-extra,39,10,5,pink); box(44+extra,39,10,5,pink);
      if(expression==='wrong') {
        for(const x of [20,40]) {box(x,26,3,3,ink);box(x+3,29,3,3,ink);box(x,29,3,3,ink);box(x+3,26,3,3,ink);}
      } else if(expression==='success') {
        for(const x of [20,39]) {box(x,28,3,3,ink);box(x+3,25,3,3,ink);box(x+6,28,3,3,ink);}
      } else if(expression==='poison') {
        box(20,29,8,3,ink);box(38,29,8,3,ink);box(44,33,3,6,'#72bcd5');
      } else {
        box(21,26,5,8,ink);box(39,26,5,8,ink);box(22,26,2,2,'#fff');box(40,26,2,2,'#fff');
      }
      box(30,36,6,4,pink);
      if(expression==='wrong'||expression==='poison') box(29,44,8,3,ink);
      else {box(29,42,8,6,ink);box(31,45,4,3,pink);box(31,41,4,3,'#fff');}
    }
    box(14,54,10,4,pink);box(40,54,10,4,pink);
    return g;
  }
  return {
    front:[0,1,2].map((n)=>sprite(false,'neutral',n)),
    faces:Object.fromEntries(['wrong','poison','success'].map((e)=>[e,sprite(false,e,1)])),
    backs:Object.fromEntries(['neutral','wrong','poison','success'].map((e)=>[e,sprite(true,e)])),
  };
}

// ── 음식 창고 배경(픽셀 아트) ─────────────────────────────────────────────
// 그림 1칸(px) = 코드 2 = 화면 3픽셀. 320×180칸 격자에 그립니다(layout.js 값 ÷ 2).
// 구조: 나무 벽(선반·상자) → 가운데 천막 + 살짝 열린 커튼 출구 → 세로 레일 → 기니 바로 앞.
// 바닥은 기니 방처럼 나무 바닥. 움직이지 않는 부분은 makeFoodBackdrop이 960×540으로 한 번 그려 두고,
// 움직이는 레일 줄무늬와 커튼은 drawRail이 매 프레임 그립니다.
const WOOD = { beam:'#3f281a', beamDark:'#26180f', post:'#5a3a24', postHi:'#7a5234', seam:'#4f3420',
  planks:['#8a5f3d','#7f5739','#865c3c'], grain:'#74502f', nail:'#3a2618' };
const FLOOR = { planks:['#94704a','#8b6843','#987450','#8f6c46'], seam:'#5f4329', hi:'#a6825b', grain:'#7f5d3b', knot:'#6b4c30' };
const METAL = { rail:'#9aa2a8', hi:'#cdd4d8', dark:'#4f565c', bed:'#2f3338', slat:'#454b52', slatHi:'#59606a' };
const CURTAIN = { hi:'#b4505a', base:'#963543', shade:'#7a2836', deep:'#68202e', edge:'#4e1621', trim:'#d9a441' };
const half = (v) => v / 2; // 코드 좌표 → 그림 칸

export function makeFoodBackdrop(p) {
  const S=3,W=320,H=180; // 화면 그대로 960×540(코드 640×360을 1.5배로 그리면 1:1)
  const g=p.createGraphics(W*S,H*S); g.pixelDensity(1); g.noSmooth(); g.noStroke();
  let seed=20261124; const rand=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  const ri=(n)=>Math.floor(rand()*n);
  const B=(x,y,w,h,c)=>{g.fill(c);g.rect(x*S,y*S,w*S,h*S);};
  const food=(id,cx,cy,size=12)=>{ // 현서 음식 그림을 원래 크기 그대로(12칸=36px 음식, 8칸=24px 아이콘)
    const img=art.food[`${size<12?'icon':'food'}-${id}`],px=size*S;
    if(img)g.image(img,Math.round(cx*S-px/2),Math.round(cy*S-px/2),px,px); else drawFood(g,id,cx*S,cy*S,px);};
  const wallH=half(L.wall.h), ex=half(L.exit.x), ey=half(L.exit.y), ew=half(L.exit.w), eh=half(L.exit.h);
  const rx=half(L.rail.x), ry=half(L.rail.y), rw=half(L.rail.w), rEnd=half(L.rail.endY);

  // 나무 벽: 가로 판자 + 이음매 + 나뭇결 + 못
  B(0,0,W,wallH,WOOD.planks[0]);
  for(let y=5,row=0;y<wallH-4;y+=7,row++) {
    B(0,y,W,7,WOOD.planks[row%3]); B(0,y,W,1,WOOD.seam);
    for(let x=(row*29)%52;x<W;x+=52){B(x,y+1,1,6,WOOD.seam);B(x+1,y+1,1,6,WOOD.planks[(row+1)%3]);B(x-2,y+2,1,1,WOOD.nail);B(x+3,y+5,1,1,WOOD.nail);}
    for(let i=0;i<14;i++)B(ri(W),y+2+ri(4),3+ri(6),1,WOOD.grain);
  }
  B(0,0,W,4,WOOD.beam); B(0,4,W,1,WOOD.beamDark);                          // 천장 들보
  B(0,wallH-4,W,4,'#5a3a26'); B(0,wallH-4,W,1,'#7c543a');                 // 걸레받이
  for(const x of [40,128,190,276]){B(x,5,5,wallH-9,WOOD.post);B(x,5,1,wallH-9,WOOD.postHi);B(x+4,5,1,wallH-9,WOOD.beamDark);} // 기둥

  // 나무 바닥(기니 방과 같은 결): 가로 판자, 엇갈린 이음매, 나뭇결과 옹이
  for(let y=wallH,row=0;y<H;y+=8,row++) {
    B(0,y,W,8,FLOOR.planks[row%4]); B(0,y,W,1,FLOOR.seam); B(0,y+1,W,1,FLOOR.hi);
    for(let x=(row*37)%64;x<W;x+=64){B(x,y+1,1,7,FLOOR.seam);B(x+1,y+1,1,7,FLOOR.hi);}
    for(let i=0;i<10;i++)B(ri(W),y+3+ri(4),4+ri(8),1,FLOOR.grain);
    for(let i=0;i<2;i++){const kx=ri(W);B(kx,y+4,2,1,FLOOR.knot);B(kx+1,y+5,1,1,FLOOR.knot);}
  }
  B(0,wallH,W,2,'#5a3e27'); B(0,wallH+2,W,1,'#735437');                   // 벽 아래 그늘

  // 선반·상자·자루(음식 창고 느낌). 음식은 현서 그림을 그대로 씁니다.
  const shelf=(x,y,w)=>{B(x,y,w,3,'#7a5233');B(x,y,w,1,'#a47450');B(x,y+3,w,1,'#3f2919');g.fill(0,0,0,45);g.rect(x*S,(y+4)*S,w*S,2*S);
    for(const bx of [x+4,x+w-6]){B(bx,y+4,2,4,'#5a3a26');B(bx+1,y+8,1,2,'#5a3a26');}};
  const crate=(x,y,w,h,ids=[])=>{ // y = 바닥선
    ids.forEach((id,i)=>food(id,x+(w/(ids.length+1))*(i+1),y-h-1,12));
    B(x,y-h,w,h,'#c08a52');B(x,y-h,w,1,'#e0b07a');B(x+1,y-h+Math.floor(h/2),w-2,1,'#8d5f37');
    B(x,y-h,1,h,'#6e4628');B(x+w-1,y-h,1,h,'#6e4628');B(x,y-1,w,1,'#5a3a22');
    for(const nx of [x+1,x+w-2])for(const ny of [y-h+1,y-2])B(nx,ny,1,1,WOOD.nail);
    B(x+Math.floor(w/2)-3,y-h+2,6,3,'#efe0bf');B(x+Math.floor(w/2)-2,y-h+3,4,1,'#9b7b55');};
  const sack=(x,y,w,h,id)=>{
    B(x,y-h+4,w,h-4,'#8a6d42');B(x-1,y-h+6,w+2,h-7,'#8a6d42');B(x+Math.floor(w/2)-3,y-h-1,6,5,'#8a6d42');
    B(x+1,y-h+5,w-2,h-5,'#cfb07a');B(x,y-h+7,w,h-8,'#cfb07a');B(x+w-3,y-h+6,2,h-7,'#b39463');B(x+1,y-1,w-2,1,'#9c7f52');
    B(x+Math.floor(w/2)-2,y-h,4,5,'#c3a46f');B(x+Math.floor(w/2)-3,y-h+3,6,1,'#7a5a36');
    if(id)food(id,x+w/2,y-h/2+3,8);};
  const jar=(x,y)=>{B(x,y-11,8,11,'#bcd9d6');B(x+1,y-8,6,7,'#e2c27a');for(let i=0;i<5;i++)B(x+1+ri(6),y-8+ri(7),1,1,'#8d6a3a');
    B(x,y-12,8,2,'#8d5f37');B(x+1,y-10,1,8,'#eaf6f4');B(x,y-1,8,1,'#7aa09c');};
  const hay=(x,y,w,h)=>{B(x,y-h,w,h,'#d8b04a');B(x,y-h,w,2,'#f0d27a');for(let i=0;i<w*h/6;i++)B(x+ri(w),y-h+2+ri(h-2),2,1,'#b88f33');
    for(const sx of [x+Math.floor(w/3),x+Math.floor(w*2/3)])B(sx,y-h,1,h,'#8b5a2e');B(x,y-1,w,1,'#9c7a2a');};

  shelf(48,28,78); crate(50,28,22,10,['hay','cucumber']); sack(76,28,14,16,'seed'); crate(93,28,22,10,['pepper','bokchoy']); jar(117,28);
  shelf(48,50,78); jar(51,50); sack(62,50,14,15,'hay'); crate(79,50,24,10,['vitamin','hay']); sack(106,50,14,15,'cucumber');
  shelf(196,28,78); jar(199,28); crate(210,28,22,10,['vitamin','pepper']); sack(236,28,14,16,'bokchoy'); crate(252,28,20,10,['hay']);
  shelf(196,50,78); crate(198,50,24,10,['cucumber','pepper']); sack(225,50,14,15,'pepper'); jar(242,50); sack(253,50,14,15,'hay');
  crate(6,80,32,16,['hay','pepper','cucumber']); crate(10,64,24,12,['bokchoy','vitamin']); hay(40,82,26,14); sack(118,80,14,16,'hay');
  sack(194,80,14,16,'bokchoy'); crate(212,82,28,14,['vitamin','hay']); hay(272,80,28,12);

  // 남은 시간 판(코드가 숫자를 씀): 걸린 종이 판
  const tr=Math.round(L.timer.right/2), ty=Math.round(L.timer.y/2);
  B(tr-26,ty-12,1,5,'#3f2919');B(tr-4,ty-12,1,5,'#3f2919');B(tr-27,ty-13,26,1,WOOD.nail);
  B(tr-30,ty-7,34,14,'#6b4428');B(tr-29,ty-6,32,12,'#efe0bf');B(tr-29,ty+5,32,1,'#d8c49c');

  // 조합표 칠판(코드가 음식·방향키를 씀)
  const lg=L.legend, bx=half(lg.x)-6, by=half(lg.y)-6, bw=half(640-lg.x)+2, bh=half(6*lg.row+lg.key)+12;
  B(bx+4,by+bh,3,5,'#4a2f1f');B(bx+bw-7,by+bh,3,5,'#4a2f1f');
  B(bx,by,bw,bh,'#6b4428');B(bx,by,bw,1,'#8c5d38');B(bx+2,by+2,bw-4,bh-4,'#26342e');
  for(let i=0;i<40;i++)B(bx+3+ri(bw-8),by+3+ri(bh-8),2+ri(4),1,'#2e3e37');
  for(let i=1;i<7;i++)B(bx+4,half(lg.y+i*lg.row)-2,bw-8,1,'#34463e');
  B(bx+bw-14,by+bh-4,8,2,'#e8e4d8');

  // 출구: 천막 + 나무 틀 + 어두운 안쪽(커튼은 drawRail)
  B(ex-6,ey-4,ew+12,eh+4,WOOD.post); B(ex-6,ey-4,1,eh+4,WOOD.postHi); B(ex+ew+5,ey-4,1,eh+4,WOOD.beamDark);
  B(ex,ey,ew,eh,'#1b1310'); B(ex,ey,ew,3,'#0e0a08');
  B(rx+3,ey+eh-12,rw-6,12,'#22262a'); B(rx,ey+eh-12,3,12,'#5d646a'); B(rx+rw-3,ey+eh-12,3,12,'#5d646a'); // 안쪽에서 이어지는 레일
  const aw=ew+16, ax=ex-8, ay=ey-15;
  B(ax-1,ay-2,aw+2,2,'#3b2618');
  for(let x=0;x<aw;x+=4){const c=(x/4)%2?'#f3e3c3':'#d4553f';B(ax+x,ay,4,11,c);B(ax+x,ay+11,4,1,c);B(ax+x+1,ay+12,2,1,c);}
  B(ax,ay,aw,1,'#a63b2c'); g.fill(0,0,0,34); g.rect(ax*S,(ay+3)*S,aw*S,S);
  g.fill(0,0,0,70); g.rect((ex-6)*S,(ey-2)*S,(ew+12)*S,2*S);             // 천막 그늘
  B(ex-2,ey+eh-2,ew+4,2,METAL.rail); B(ex-2,ey+eh-2,ew+4,1,METAL.hi);      // 문턱(레일 시작)

  // 레일: 출구 문턱 → 기니 바로 앞(정지 부분: 옆 레일·다리·그늘·끝 받침)
  g.fill(0,0,0,55); g.rect((rx+2)*S,(ry+1)*S,(rw+2)*S,(rEnd-ry+1)*S);
  B(rx+3,ry,rw-6,rEnd-ry,METAL.bed);
  for(const sx of [rx,rx+rw-3]){B(sx,ry,3,rEnd-ry,METAL.rail);B(sx,ry,1,rEnd-ry,METAL.hi);B(sx+2,ry,1,rEnd-ry,METAL.dark);
    for(let y=ry+5;y<rEnd-2;y+=10)B(sx+1,y,1,1,METAL.dark);}
  for(const ly of [ry+16,ry+38,rEnd-10]){B(rx-2,ly,2,4,METAL.dark);B(rx+rw,ly,2,4,METAL.dark);}
  B(rx-1,rEnd-3,rw+2,4,'#7d858b'); B(rx-1,rEnd-3,rw+2,1,METAL.hi); B(rx,rEnd+1,rw,1,METAL.dark); // 끝 받침
  return g;
}

// 매 프레임: 레일 줄무늬(아래로 흐름)와 출구 커튼(음식이 나올 때 더 벌어짐). 코드 좌표에 2칸 단위로 그립니다.
export function drawRail(p,{clock=0,speed=0,phase='ready',phaseLeft=0}={}) {
  const R=(x,y,w,h,c)=>{p.fill(c);p.rect(x*2,y*2,w*2,h*2);};
  p.noStroke();
  const ex=half(L.exit.x), ey=half(L.exit.y), ew=half(L.exit.w), eh=half(L.exit.h), mid=ex+ew/2;
  const rx=half(L.rail.x), rw=half(L.rail.w), rEnd=half(L.rail.endY);
  const top=ey+eh-12, gap=6, shift=Math.floor(speed/2)%gap;
  for(let y=top+shift;y<rEnd-3;y+=gap){R(rx+3,y,rw-6,1,METAL.slat);if(y+1<rEnd-3)R(rx+3,y+1,rw-6,1,METAL.slatHi);}
  // 커튼: 위는 거의 닫히고 아래로 갈수록 묶은 것처럼 벌어짐. 음식이 나오는 0.4초 동안 더 열림.
  const push=phase==='arrival'?Math.sin(Math.PI*Math.min(1,Math.max(0,1-phaseLeft/.4))):0;
  const sway=Math.sin(clock*2.2)*.6;
  const open=[]; for(let y=0;y<eh;y++){const t=y/(eh-1);open.push(Math.floor(1+t*t*(4+8*push)+t*sway));}
  const folds=[CURTAIN.hi,CURTAIN.base,CURTAIN.base,CURTAIN.base,CURTAIN.shade,CURTAIN.deep];
  for(let i=0;i<ew/2;i++) for(const side of [-1,1]) {
    const x=side<0?ex+i:ex+ew-1-i, d=ew/2-i; // d: 가운데까지 거리(칸)
    let end=0; while(end<eh&&d>open[end])end++;
    if(!end)continue;
    R(x,ey,1,end,folds[i%folds.length]);
    R(x,ey+end-1,1,1,end===eh?CURTAIN.trim:CURTAIN.edge);
  }
  R(ex-1,ey-1,ew+2,1,CURTAIN.trim);                                   // 커튼 봉
  R(ex,ey+28,2,2,CURTAIN.trim); R(ex+ew-2,ey+28,2,2,CURTAIN.trim);    // 묶은 끈
}

// 작은 도형으로 음식 종류를 구분합니다. 복잡한 에셋 생성은 생략합니다.
export function drawFood(p,id,x,y,size=20) {
  const image = size <= 16 ? art.food[`icon-${id}`] ?? art.food[`food-${id}`] : art.food[`food-${id}`];
  if (image) { p.image(image, Math.round(x - size / 2), Math.round(y - size / 2), size, size); return; }
  p.push();p.translate(Math.round(x-size/2),Math.round(y-size/2));p.scale(size/20);p.noStroke();
  const r=(a,b,w,h,c)=>{p.fill(c);p.rect(a,b,w,h);};
  if(id==='hay') {
    r(1,3,18,14,'#d49b2d');r(1,3,18,4,'#ffe69a');
    for(let i=3;i<19;i+=4)r(i,7,1,10,'#f5cd5a');
    r(4,3,3,14,'#8b503e');r(13,3,3,14,'#8b503e');
  } else if(id==='pepper') {
    r(8,1,4,4,'#6c9b5c');r(3,6,14,11,'#d95048');r(1,8,18,7,'#d95048');r(4,6,3,9,'#f18b65');r(12,8,2,8,'#a83338');
  } else if(id==='cucumber') {
    r(2,7,16,7,'#548144');r(5,5,12,7,'#79a54e');r(5,7,10,2,'#b0c875');r(1,10,3,3,'#385e39');
  } else if(id==='vitamin') {
    r(3,5,14,11,'#e9bd72');r(1,8,18,5,'#e9bd72');r(3,4,14,9,'#fff0ba');
    r(7,6,7,2,'#c38848');r(6,8,2,3,'#c38848');r(7,11,7,2,'#c38848');
  } else if(id==='bokchoy') {
    r(6,11,8,8,'#e2eab6');r(8,4,5,13,'#a3c17b');r(2,5,7,8,'#46784c');r(11,2,7,10,'#6c9c57');r(6,0,7,9,'#588b4d');
  } else if(id==='chocolate') {
    r(1,3,18,14,'#5d3d38');
    for(const xx of [2,8,14])for(const yy of [4,10]){r(xx,yy,4,5,'#9a6350');r(xx,yy,4,1,'#c08a65');}
  } else {
    r(7,1,7,17,'#d9c6a5');r(4,5,11,10,'#5e4b44');r(6,5,2,10,'#f6e0ad');r(11,3,2,12,'#ba9d77');
  }
  p.pop();
}

const TURN = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
export function drawKey(p,key,x,y,size,{done=false,active=false,wrong=false,forbidden=false}={}) {
  // 그림은 ↑ 하나만 있고 방향은 돌려서 씁니다. 작은 키(커맨드 표)는 기본·금지 두 가지.
  const small = size <= 16;
  const state = small ? (forbidden ? 'small-forbidden' : 'small-idle')
    : wrong ? 'wrong' : done ? 'done' : forbidden ? 'forbidden' : active ? 'active' : 'idle';
  const image = art.food[`key-${state}`];
  if (image && small) { // 작은 키는 통째로 돌림
    p.push(); p.translate(x + size / 2, y + size / 2); p.rotate(TURN[key] ?? 0);
    p.image(image, -size / 2, -size / 2, size, size); p.pop(); return;
  }
  if (image) {
    // 큰 키는 아래쪽 두께(옆면)가 돌아가지 않도록 키는 그대로 두고,
    // 화살표 부분(48×48 그림의 가운데 24×24, 중심 (24,22))만 잘라 돌려서 덮습니다.
    p.image(image, x, y, size, size);
    if (key !== 'up' && TURN[key] !== undefined) {
      const k = size / 48, P = 24, cx = 24, cy = 22;
      p.push(); p.translate(x + cx * k, y + cy * k); p.rotate(TURN[key]);
      p.image(image, -P / 2 * k, -P / 2 * k, P * k, P * k, cx - P / 2, cy - P / 2, P, P); p.pop();
    }
    return;
  }
  const tones=wrong?['#8e3843','#f7b4a9']:done?['#3c6956','#d8ebc2']:forbidden?['#65353b','#f4b6a6']:active?['#e8bc6c','#44362f']:['#e9dcc3','#544c49'];
  p.noStroke();p.fill('#17171d');p.rect(x+1,y+3,size,size,2);
  p.fill(tones[0]);p.rect(x,y,size,size,2);
  if(active){p.noFill();p.stroke('#ffe8a7');p.strokeWeight(1);p.rect(x+1,y+1,size-2,size-2,1);}
  p.noStroke();p.fill(tones[1]);p.textAlign(p.CENTER,p.CENTER);p.textSize(size*.65);
  p.text({left:'←',up:'↑',right:'→',down:'↓'}[key],x+size/2,y+size*.47);
}
