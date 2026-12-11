import { art } from '../../app/art.js';
import { LAYOUT as L } from './layout.js';
import { drawMenuFood, drawCurtain } from './art.js';
import { servingPose } from './presentation.js';

const box=(p,x,y,w,h,color)=>{p.noStroke();p.fill(color);p.rect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function polygon(p,points,color) {
  p.noStroke();p.fill(color);p.beginShape();
  for(const [x,y] of points)p.vertex(Math.round(x),Math.round(y));
  p.endShape(p.CLOSE);
}
function clip(p,x,y,w,h,draw) {
  const ctx=p.drawingContext;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();draw();ctx.restore();
}

// 고무 표면만 움직이고 레일·볼트는 고정합니다. 한 음식마다 벨트가 한 칸씩 전진합니다.
function horizontalBelt(p,offset) {
  const {y,h}=L.belt,texture=art.food['belt-surface'];
  box(p,0,y+4,640,h+10,'#2f2019');
  box(p,0,y,640,h,'#363633');
  clip(p,0,y+5,640,h-10,()=>{
    if(texture) {
      const tile=32;
      for(let x=-tile+offset%tile;x<640;x+=tile)p.image(texture,Math.round(x),y+5,tile,h-10);
    } else {
      for(let x=-16+offset%16;x<640;x+=16) {
        box(p,x,y+5,14,h-10,'#484843');box(p,x,y+6,1,h-11,'#5b5a52');
        box(p,x+14,y+5,2,h-10,'#252725');
      }
    }
  });
  // Rails stay fixed while the rubber indexes one food position.
  for(const yy of [y,y+h-5]) {
    box(p,0,yy,640,5,'#736a56');box(p,0,yy,640,1,'#efe0be');box(p,0,yy+2,640,1,'#b8b69d');
    for(let x=14;x<640;x+=64){box(p,x,yy,3,3,'#533e2a');box(p,x,yy,2,2,'#dfc78f');}
  }
  box(p,0,y+h+2,640,10,'#36554e');box(p,0,y+h+2,640,1,'#6d8574');
  for(let x=12;x<640;x+=64){box(p,x,y+h+11,5,5,'#644a30');box(p,x+1,y+h+11,3,2,'#b99d71');}
}

function trapdoor(p,open) {
  const {x,y,w,h}=L.hatch;
  box(p,x-2,y-1,w+4,h+2,'#161d1b');
  box(p,x,y,w,h,'#897957');box(p,x+2,y+1,w-4,h-3,'#242522');
  if(open>.01) {
    box(p,x+4,y+3,w-8,h-6,'#120f0e');
    const flap=Math.max(1,Math.round((w/2-3)*(1-open)));
    polygon(p,[[x+3,y+2],[x+3+flap,y+3+open*5],[x+3+flap,y+h-3],[x+3,y+h-2]],'#5c5a4d');
    polygon(p,[[x+w-3,y+2],[x+w-3-flap,y+3+open*5],[x+w-3-flap,y+h-3],[x+w-3,y+h-2]],'#44463e');
    box(p,x+w/2-6,y+4,12,2,'#38281e');
  } else {
    box(p,x+3,y+2,w-6,h-5,'#46463f');box(p,x+w/2,y+2,1,h-5,'#252723');
    for(let xx=x+9;xx<x+w-3;xx+=8)box(p,xx,y+2,1,h-5,'#30332f');
  }
  for(const xx of [x+1,x+w-3])for(const yy of [y+1,y+h-4])box(p,xx,yy,2,2,'#d0b77e');
}

function frontBelt(p,offset) {
  const {x,y,w,h}=L.chute,texture=art.food['belt-surface'];
  box(p,x-3,y,w+6,h+3,'#36241c');
  box(p,x,y,w,h,'#272a28');
  clip(p,x+4,y,w-8,h-3,()=>{
    if(texture) {
      p.push();p.translate(x+w/2,y+h/2);p.rotate(Math.PI/2);
      for(let xx=-h/2-32+offset%32;xx<h/2;xx+=32)p.image(texture,Math.round(xx),-w/2+4,32,w-8);
      p.pop();
    } else {
      for(let yy=y-12+offset%12;yy<y+h;yy+=12){box(p,x+4,yy,w-8,10,'#45453e');box(p,x+4,yy,w-8,1,'#636258');}
    }
  });
  box(p,x-2,y,5,h,'#a8763d');box(p,x-1,y,1,h,'#e0b874');
  box(p,x+w-3,y,5,h,'#936532');box(p,x+w-2,y,1,h,'#d3aa69');
  box(p,x+3,y+h-4,w-6,4,'#79786c');box(p,x+4,y+h-4,w-8,1,'#c4bea3');
}

function fallbackGate(p) {
  const g=L.gate;
  box(p,g.x+3,g.y+3,g.w-6,g.h-3,'#754c2d');
  box(p,g.x+6,g.y+9,g.w-12,g.h-13,'#e7c493');
  box(p,g.x+35,g.y+23,126,40,'#201812');
  for(const x of [g.x+8,g.x+g.w-35]) {
    box(p,x,g.y+12,27,49,'#c69a63');box(p,x+3,g.y+14,21,45,'#f1d6a5');box(p,x+7,g.y+20,13,33,'#e1bd86');
  }
  box(p,g.x,g.y,g.w,8,'#6b3a24');box(p,g.x+2,g.y+1,g.w-4,2,'#bd8250');
  box(p,g.x+36,g.y+8,124,13,'#44685b');box(p,g.x+36,g.y+20,124,1,'#d6b370');
  box(p,g.x+3,g.y+64,g.w-6,6,'#87542d');
}

export function drawServingMachine(p,view,{clock=0,reduced=false}={}) {
  const pose=servingPose(view,reduced),spacing=L.belt.spacing;
  const offset=((view.servingIndex??0)+pose.queueAdvance)*spacing;
  horizontalBelt(p,offset);
  trapdoor(p,pose.hatchOpen);
  // Queue is owned by round.js; rendering never draws a separate decorative food sequence.
  clip(p,0,L.belt.y,640,L.belt.h-3,()=>{
    (view.upcoming??[]).forEach((food,i)=>drawMenuFood(p,food,320-(i+2)*spacing+pose.queueAdvance*spacing,L.belt.foodY,L.food.size));
    if(pose.beltVisible) {
      const drop=pose.dropProgress;
      const x=320-spacing+pose.queueAdvance*spacing;
      const size=L.food.size*(1-drop*.7);
      drawMenuFood(p,view.food,x,L.belt.foodY+drop*8,size);
    }
  });
  const g=L.gate;
  if(art.food['gate-frame'])p.image(art.food['gate-frame'],g.x,g.y,g.w,g.h);
  else fallbackGate(p);
  frontBelt(p,reduced?0:clock*20);
  if(pose.outletVisible)drawMenuFood(p,view.food,320,L.food.arriveFrom+pose.outletProgress*(L.food.restY-L.food.arriveFrom),L.food.size);
  drawCurtain(p,{clock:reduced?0:clock,open:pose.outletVisible&&view.phase==='arrival'?Math.sin(pose.outletProgress*Math.PI):0,reduced});
}
