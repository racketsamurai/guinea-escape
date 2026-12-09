import { drawGuinea } from './draw.js';

// 같은 프로젝트의 픽셀 느낌표처럼 작은 UI 아이콘을 정수 격자로 그립니다. 커서 끝(왼쪽 위 K)이 누르는 지점입니다.
const CURSOR=[
  'K.............','KK............','KWK...........','KWWK..........',
  'KWWWK.........','KWWWWK........','KWWWWWK.......','KWWWWWWK......',
  'KWWWWWWWK.....','KWWWWWWWWK....','KWWWWKKKKKK...',
  'KWWWKWK.......','KWWK.KWK......','KWK..KWK......','KK....KWK.....','K.....KKK.....',
];
export const homePetButton=()=>'<button type="button" id="home-pet" class="home-pet" aria-label="기니 조작하기" aria-pressed="false"><span class="sr-only">방향키로 이동 · 스페이스로 상호작용</span></button>';

export function syncHomePetButton(button,snapshot) {
  if(!button)return;
  const h=snapshot.hitbox;
  for(const [key,value] of Object.entries(h))button.style.setProperty(`--pet-${key}`,String(Math.round(value)));
  button.setAttribute?.('aria-pressed',String(snapshot.owner==='guinea'));
}

function drawCursor(p,{x,y,pressed},blink) {
  const cell=pressed?2.6:3,ink={K:'#17161b',W:'#fff8e4'};
  const ox=Math.round(x),oy=Math.round(y);
  p.fill('#e8bc6c'); // 금색 테두리
  CURSOR.forEach((row,j)=>[...row].forEach((pixel,i)=>{if(ink[pixel])p.rect(ox+i*cell-1,oy+j*cell-1,cell+2,cell+2);}));
  CURSOR.forEach((row,j)=>[...row].forEach((pixel,i)=>{if(ink[pixel]){p.fill(ink[pixel]);p.rect(ox+i*cell,oy+j*cell,cell,cell);}}));
  if(pressed||blink) { // 클릭 빛
    p.fill('#ffe29a');p.rect(ox-12,oy-2,7,3);p.rect(ox-6,oy-12,3,7);p.rect(ox+4,oy-10,3,6);
  }
}

export function drawHomePet(p,snapshot,{reduced=false}={}) {
  const {sprite,cursor}=snapshot;
  const air=Math.max(0,-snapshot.lift); // 위로 떠오를수록 그림자가 작아짐
  p.noStroke();p.fill(9,14,24,90);
  p.ellipse(snapshot.x,snapshot.y+58,58-air*1.6,8-air*.2);
  p.push();p.translate(sprite.x,sprite.y);p.scale(sprite.sx,sprite.sy);
  drawGuinea(p,0,0,snapshot.direction,sprite.size,reduced?{mode:snapshot.pose.mode,t:0}:snapshot.pose);
  p.pop();
  if(cursor.visible)drawCursor(p,cursor,reduced&&Math.floor(snapshot.clock*3)%2===0);
}
