import { SERVING_SECONDS } from './round.js';

const clamp=(n)=>Math.max(0,Math.min(1,n));
const smooth=(n)=>{const t=clamp(n);return t*t*(3-2*t);};

// 한 음식은 가로 벨트 → 바닥 해치 → 아래 커튼 순서로만 보입니다.
// 이동/낙하/배출 0.4초가 끝나고 ready가 되면 음식당 타이머가 시작됩니다. 전체 60초는 계속 흐릅니다.
export function servingPose(view={},reduced=false) {
  const arrival=view.phase==='arrival';
  const progress=arrival?clamp(1-(view.phaseLeft??SERVING_SECONDS)/SERVING_SECONDS):1;
  const stage=!arrival?(view.phase==='settle'?'settle':'ready'):progress<.36?'belt':progress<.66?'drop':'outlet';
  return {
    stage,
    progress,
    queueAdvance:reduced?1:smooth(progress/.36),
    hatchOpen:reduced||!arrival?0:smooth((progress-.22)/.14)*(1-smooth((progress-.64)/.22)),
    beltVisible:!reduced&&arrival&&progress<.66,
    dropProgress:reduced?1:smooth((progress-.36)/.3),
    outletVisible:view.phase!=='settle'&&(reduced||!arrival||progress>=.66),
    outletProgress:reduced?1:smooth((progress-.66)/.34),
  };
}

// 반응 시간이 끝나면 현재 진행도에 맞는 볼 단계로 돌아갑니다.
export function portraitState(view={},clock=0) {
  if(view.reactionLeft>0) {
    if(view.reaction==='timeout')return 'wrong';
    if(view.reaction==='chew')return `chew-${Math.floor(clock*18)%2}`;
    if(['wrong','poison','success','discard'].includes(view.reaction))return view.reaction;
  }
  return `full-${view.fullness>=70?2:view.fullness>=35?1:0}`;
}

// 몸은 창턱 아래로 내려 여유를 두고, 두 앞발은 별도 레이어로 같은 자리를 지킵니다.
export function portraitPose(view={},clock=0,reduced=false,size=96) {
  const unit=size/96;
  let dx=0,dy=0,sx=1,sy=1;
  const reaction=view.reaction==='timeout'?'wrong':view.reaction;
  if(!reduced&&view.reactionLeft>0) {
    if(reaction==='chew') {
      const chew=Math.abs(Math.sin(clock*48));
      dx=Math.sin(clock*31)*.6;dy=chew*1.5;sx=1+chew*.02;sy=1-chew*.025;
    } else if(reaction==='success')dy=-Math.abs(Math.sin(clock*18))*5;
    else if(reaction==='wrong')dx=Math.round(Math.sin(clock*95)*2);
    else if(reaction==='poison'){dx=Math.round(Math.sin(clock*120));dy=1;}
    else if(reaction==='discard')dx=Math.sin(clock*18);
  }
  const w=size*sx,h=size*sy;
  return {
    body:{x:(size-w)/2+dx*unit,y:14*unit+size-h+dy*unit,w,h},
    paws:[34,84].map((x)=>({sx:x,sy:118,sw:28,sh:24,x:x/144*size,y:118/144*size+5*unit,w:28/144*size,h:24/144*size})),
  };
}
