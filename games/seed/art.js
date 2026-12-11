import { art } from '../../app/art.js';
import { LAYOUT as L } from './layout.js';

// 현서 그림(assets/food → app/art.js의 art.food)이 있으면 그 그림을, 없으면 아래 임시 도형을 씁니다.
// 임시 64×64 스프라이트입니다.
const cream='#fff0cc', brown='#c48043', pink='#e99c9a', ink='#302b35';
export function makeGuineaSprites(p) {
  const a = art.food;
  if (a['back-idle'] && a['face-full-0']) {
    const pick = (id, alt) => a[id] ?? a[alt] ?? a['face-full-0'];
    return {
      front: ['full-0', 'full-1', 'full-2'].map((s) => pick(`face-${s}`, 'face-full-0')),
      faces: Object.fromEntries(['chew-0', 'chew-1', 'wrong', 'poison', 'success', 'discard'].map((s) => [s, pick(`face-${s}`, 'face-full-1')])),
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

// 10칸 픽셀 게이지. 색을 부드럽게 보간하지 않고 빨강→주황→초록의 단색 칸으로 채웁니다.
export function drawFoodGauge(p,fullness=0) {
  const m=L.gauge;
  const R=(x,y,w,h,color)=>{p.noStroke();p.fill(color);p.rect(x,y,w,h);};
  // 모서리를 2px씩 깎은 외곽과 무광 테두리. 한 픽셀짜리 광택선은 쓰지 않습니다.
  R(m.x+4,m.y+2,m.w-4,m.h,'#281e1a');
  R(m.x+2,m.y,m.w-4,m.h,'#3d2b22');R(m.x,m.y+2,m.w,m.h-4,'#3d2b22');
  R(m.x+2,m.y+2,m.w-4,m.h-4,'#b68952');
  R(m.x+4,m.y+4,m.w-8,m.h-8,'#242820');
  const colors=['#bd4b43','#bd4b43','#d36648','#d98b4c','#d98b4c','#e2ac60','#a7b767','#a7b767','#7f9f58','#7f9f58'];
  const value=Math.max(0,Math.min(100,fullness));
  const cellHeight=8,pitch=9,bottom=m.y+m.h-5;
  for(let i=0;i<10;i++) {
    const y=bottom-i*pitch-cellHeight;
    R(m.x+4,y,m.w-8,cellHeight,'#3b3d2c');
    const height=Math.round(cellHeight*Math.max(0,Math.min(1,(value-i*10)/10)));
    if(height)R(m.x+4,y+cellHeight-height,m.w-8,height,colors[i]);
  }
}

// 본체 안쪽의 봉에서 늘어진 짧은 커튼. 음식이 지나갈 때 아래쪽부터 벌어집니다.
const CURTAIN=['#a24848','#ae5350','#9a4243','#873638','#753033','#914042'];
export function drawCurtain(p,{clock=0,open=0,reduced=false}={}) {
  const c=L.curtain,columns=Math.round(c.w/2),rows=Math.round(c.h/2),sy=c.h/rows;
  const R=(x,y,w,h,color)=>{p.noStroke();p.fill(color);p.rect(Math.round(c.x+x*2),Math.round(c.y+y*sy),w*2,Math.ceil(h*sy));};
  const left=art.food['curtain-left'],right=art.food['curtain-right'];
  if(left&&right) {
    // 양쪽 바깥 끝은 봉에 고정한 채 천의 주름이 모이며 열립니다. 봉·본체는 움직이지 않습니다.
    const width=Math.round(c.w/2*(1-.3*open)-1),height=c.h-Math.round(open);
    p.image(left,c.x,c.y,width,height);
    p.image(right,c.x+c.w-width,c.y,width,height);
  } else {
    const sway=reduced?0:Math.sin(clock*2)*.35;
    for(let x=0;x<columns;x++) {
      const distance=Math.abs(x-(columns-1)/2);
      let end=0;
      for(let y=0;y<rows;y++) {
        const t=y/(rows-1),gap=1+t*t*(2+9*open)+t*sway;
        if(distance<gap)break;
        end=y+1;
      }
      if(!end)continue;
      R(x,0,1,end,CURTAIN[x%CURTAIN.length]);
      R(x,end-1,1,1,end===rows?'#713132':'#63282c');
      if(end===rows)R(x,rows-2,1,1,'#cc9a62');
    }
  }
  R(-1,-2,columns+2,2,'#513821');R(-1,-2,columns+2,1,'#b7894b');
  for(let x=1;x<columns;x+=6){R(x,-2,1,3,'#c59858');R(x+1,-2,1,1,'#e7c58d');}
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

// 금지 음식 표시: 음식 둘레에 빨간 테두리(검은 외곽선 + 빨강 2px)
export function drawForbiddenFrame(p, x, y, size) {
  const s = Math.round(size + 6), a = Math.round(x - s / 2), b = Math.round(y - s / 2);
  p.push(); p.noFill(); p.strokeWeight(1); p.stroke('#2a1013'); p.rect(a - .5, b - .5, s + 1, s + 1);
  p.strokeWeight(2); p.stroke('#e0453a'); p.rect(a + 1, b + 1, s - 2, s - 2); p.pop();
}
// 음식 + (금지 음식이면) 빨간 테두리
export function drawMenuFood(p, food, x, y, size) {
  drawFood(p, food.id, x, y, size);
  if (food.forbidden) drawForbiddenFrame(p, x, y, size);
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
