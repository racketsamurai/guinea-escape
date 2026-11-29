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

// 배경 전체(960×540 → 게임에서 640×360). 위쪽은 현서 그림(음식 더미 + 벽, 640×122) 그대로,
// 돌담 아래 틈과 벨트 아래 검은 부분(코드 y 114부터)은 픽셀 아트 고동색 나무 바닥으로 채웁니다. 시작할 때 한 번만 그려 캐시합니다.
export function makeFoodBackdrop(p,ids,{wallY=60,wallH=54,food=24}={}) {
  const g=p.createGraphics(960,540); g.pixelDensity(1); g.noSmooth(); g.noStroke(); g.background('#080a0d');
  if (art.food.pile) g.image(art.food.pile,0,0,960,183);
  else { g.push(); g.scale(1.5); drawPileFallback(g,ids,{wallY,wallH,food}); g.pop(); }
  drawWoodFloor(g,L.floor.y*1.5);
  return g;
}

// 기니 방과 같은 결의 나무 바닥(고동색). 그림 1칸 = 화면 3픽셀(코드 2). 가로 판자 + 엇갈린 이음매 + 나뭇결·옹이.
function drawWoodFloor(g,top) {
  const S=3,B=(x,y,w,h,c)=>{g.fill(c);g.rect(x*S,y*S,w*S,h*S);};
  let seed=20261124; const ri=(n)=>Math.floor((seed=(seed*1103515245+12345)%2147483648)/2147483648*n);
  const planks=['#5e3b26','#573621','#623f29','#5a3923'], t=Math.round(top/S);
  for(let y=t,row=0;y<180;y+=8,row++) {
    B(0,y,320,8,planks[row%4]); B(0,y,320,1,'#38220f'); B(0,y+1,320,1,'#704a31');
    for(let x=(row*37)%64;x<320;x+=64){B(x,y+1,1,7,'#38220f');B(x+1,y+1,1,7,'#704a31');}
    for(let i=0;i<10;i++)B(ri(320),y+3+ri(4),4+ri(8),1,'#4c2f1c');
    for(let i=0;i<2;i++){const kx=ri(320);B(kx,y+4,2,1,'#3f2616');B(kx+1,y+5,1,1,'#3f2616');}
  }
  B(0,t,320,1,'#2e1c10'); // 돌담 아래 그늘
  const belt=Math.round(L.floor.belt*1.5/S); B(0,belt,320,2,'#24160c'); // 벨트 아래 그늘
}

// 그림 파일이 없을 때 쓰는 임시 음식 더미와 벽(코드 좌표 640×122).
function drawPileFallback(g,ids,{wallY,wallH,food}) {
  let seed=20261120; const rand=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
  const pick=(list)=>list[Math.floor(rand()*list.length)];
  // 뒷줄부터 앞줄 순서로 겹쳐 그려 더미처럼 보이게 합니다.
  for(let row=0;row<6;row++) {
    for(let x=-12+(row%2)*9;x<652;x+=17) drawFood(g,pick(ids),x+Math.floor(rand()*5)-2,row*11+Math.floor(rand()*4),food);
  }
  g.fill(0,0,0,70); g.rect(0,0,640,12);
  const box=(x,y,w,h,c)=>{g.fill(c);g.rect(x,y,w,h);};
  box(0,wallY,640,wallH,'#c4a27c'); box(0,wallY,640,2,'#e6cfa8'); box(0,wallY+2,640,1,'#d8bb93'); box(0,wallY+wallH-3,640,3,'#9c7d5c');
  for(let i=0;i<1500;i++) box(Math.floor(rand()*640),wallY+3+Math.floor(rand()*(wallH-6)),1,1,pick(['#b08d69','#d5b893','#a8855f','#cdb08a']));
}

// 배출구 안쪽에 다는 커튼. 위는 거의 닫혀 있고 아래로 갈수록 살짝 벌어지며, 음식이 나오는 0.4초 동안 더 열립니다.
// 코드 좌표에 2칸(화면 3픽셀) 단위로 그려 현서 그림과 픽셀 크기를 맞춥니다.
const CURTAIN=['#b4505a','#963543','#963543','#963543','#7a2836','#68202e'];
export function drawCurtain(p,{clock=0,phase='ready',phaseLeft=0}={}) {
  const c=L.curtain, x0=c.x/2, y0=c.y/2, w=c.w/2, h=c.h/2;
  const R=(x,y,ww,hh,col)=>{p.fill(col);p.rect(x*2,y*2,ww*2,hh*2);};
  p.noStroke();
  const push=phase==='arrival'?Math.sin(Math.PI*Math.min(1,Math.max(0,1-phaseLeft/.4))):0;
  const sway=Math.sin(clock*2.2)*.6, open=[];
  for(let y=0;y<h;y++){const t=y/(h-1);open.push(Math.floor(1+t*t*(3+6*push)+t*sway));}
  for(let i=0;i<w/2;i++) for(const side of [-1,1]) {
    const x=side<0?x0+i:x0+w-1-i, d=w/2-i;
    let end=0; while(end<h&&d>open[end])end++;
    if(!end)continue;
    R(x,y0,1,end,CURTAIN[i%CURTAIN.length]);
    R(x,y0+end-1,1,1,end===h?'#d9a441':'#4e1621');
  }
  R(x0-1,y0-1,w+2,1,'#d9a441');                                   // 커튼 봉
  R(x0,y0+Math.floor(h*.65),2,2,'#d9a441'); R(x0+w-2,y0+Math.floor(h*.65),2,2,'#d9a441'); // 묶은 끈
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
