import { drawGuinea } from './draw.js';
import { HOME_PET } from './home-pet.js';

// 같은 프로젝트의 픽셀 느낌표처럼 작은 UI 아이콘을 정수 격자로 그립니다.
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

export function drawHomePet(p,snapshot,pictures,{reduced=false}={}) {
  const {hero,sprite}=snapshot;
  p.noStroke();p.fill(9,14,24,90);
  p.ellipse(snapshot.x,snapshot.y+58,58,8);
  if(hero.visible) {
    p.push();p.translate(hero.x,hero.y);p.rotate(hero.rotation);p.scale(hero.sx,hero.sy);
    if(pictures.homeHero)p.image(pictures.homeHero,-hero.w/2,-hero.h/2,hero.w,hero.h);
    else drawGuinea(p,0,0,'down',HOME_PET.size);
    p.pop();
  }
  if(sprite.visible) {
    p.push();p.translate(sprite.x,sprite.y);p.scale(sprite.sx,sprite.sy);
    drawGuinea(p,0,0,snapshot.direction,sprite.size,reduced?{mode:snapshot.pose.mode,t:0}:snapshot.pose);
    p.pop();
  }
  if(snapshot.showHint) {
    // 화살표 끝은 몸통 오른쪽 불투명 픽셀에 고정합니다. 얼굴 위로 흔들려 올라가지 않습니다.
    const x=HOME_PET.hero.x+41,y=HOME_PET.hero.y+32,cell=3;
    const ink={K:'#17161b',W:'#fff8e4'};
    p.fill('#e8bc6c');
    CURSOR.forEach((row,j)=>[...row].forEach((pixel,i)=>{if(ink[pixel])p.rect(x+i*cell-1,y+j*cell-1,cell+2,cell+2);}));
    CURSOR.forEach((row,j)=>[...row].forEach((pixel,i)=>{if(ink[pixel]){p.fill(ink[pixel]);p.rect(x+i*cell,y+j*cell,cell,cell);}}));
    if(reduced||Math.floor(snapshot.clock*3)%2===0) {
      p.fill('#ffe29a');p.rect(x-10,y-2,6,3);p.rect(x-6,y-10,3,6);p.rect(x+3,y-9,3,5);
    }
  }
}
