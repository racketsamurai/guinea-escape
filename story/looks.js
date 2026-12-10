// 대사 장면의 그림 구성(배경·캐릭터·소품·휴대폰 화면)입니다. story/script.js에서 look: '이름'으로 고릅니다.
// 위치·크기는 960×540 화면 기준 px. 일러스트(2배로 그린 그림)는 절반 크기로 놓습니다.
// 한 대사에 look이 없으면 같은 묶음의 바로 앞 대사 look을 이어서 씁니다.
const art = (name) => `./assets/story/${name}.png`;

const BG = {
  roomDay: art('bg-guinea-room-day'),
  roomNight: art('bg-guinea-room-night'),
  officeEntry: art('bg-office-entry-dialogue-night'),
  bossDoor: art('bg-boss-door-dialogue-night'),
  bedroom: art('bg-human-bedroom-night'),     // 픽셀(1배)
  mirror: art('bg-guinea-mirror'),            // 거울 장면 통합 일러스트(기니·거울·포스터 포함)
  university: art('bg-guinea-university'),   // 픽셀(1배) 서울기니대학교 정문(현서 PR #48)
};
// 상반신 일러스트. 아래쪽은 대화창 뒤로 살짝 가려집니다(자리: app/game-theme.js ART.portrait)
const FACE = {
  neutral: art('portrait-guinea-bust-neutral'),
  shocked: art('portrait-guinea-bust-shocked'),
  suspicious: art('portrait-guinea-bust-suspicious'),
  weak: art('portrait-guinea-bust-weak'),
};
// 소품: [그림, x, y, 너비, 높이]
const PROP = {
  paws: [art('guinea-paw-pov'), 236, 44, 480, 352], // 요청서는 240×176이지만 앞발이 너무 작아 원본 크기로 씀

  humanPhone: [art('human-phone'), 150, 130, 420, 320, 'pixel'],
  humanAsleep: [art('human-asleep'), 150, 130, 420, 320, 'pixel'],
};
const SNS = { ad: art('sns-ad'), fan: art('sns-fanmeeting'), variety: art('sns-variety'), award: art('sns-award') };
export const PHONE_FRAME = art('phone-frame'); // 288×384, 화면 자리 (648, 120)

const look = (bg, portrait, props = [], phone = null) => ({ bg, portrait, props, phone, pixel: bg === BG.bedroom || bg === BG.university });

export const LOOKS = {
  plain: look(BG.roomDay, FACE.neutral), // look을 안 정한 확대 대사의 기본값
  // 01 기니의 방(아침)
  wake: look(BG.roomDay, FACE.neutral),
  paws: look(BG.roomDay, null, [PROP.paws]),
  mirror: look(BG.mirror, null),
  mirrorCalm: look(BG.mirror, null),
  realize: look(BG.roomDay, FACE.neutral),
  doubt: look(BG.roomDay, FACE.suspicious),
  night: look(BG.roomNight, FACE.neutral),
  hungry: look(BG.roomNight, FACE.weak),
  // 조감도 대화 중 휴대폰 화면만 띄움(배경 없음)
  bank: { phone: { kind: 'bank', balance: '32,000원', recent: '20,260원' } },
  managerMsg: { phone: { kind: 'message', from: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.' } },
  // 03·05 사무실
  corridor: look(BG.officeEntry, FACE.neutral),
  corridorSneak: look(BG.officeEntry, FACE.suspicious),
  bossDoor: look(BG.bossDoor, FACE.neutral),
  // 09 에필로그: 서울기니대학교 정문(픽셀)
  university: look(BG.university, null),
  // 00 프롤로그(픽셀)
  snsAd: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.ad, likes: '9,842' }),
  snsFan: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.fan, likes: '2.3만' }),
  snsVariety: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.variety, likes: '5.1만' }),
  snsAward: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.award, likes: '12.8만' }),
  humanRoom: look(BG.bedroom, null),
  scroll: look(BG.bedroom, null, [PROP.humanPhone]),
  asleep: look(BG.bedroom, null, [PROP.humanAsleep]),
};

// lines[i]부터 거꾸로 찾아 처음 나오는 look(없으면 fallback)
export function lookAt(lines, i, fallback) {
  for (let k = i; k >= 0; k--) if (lines?.[k]?.look) return LOOKS[lines[k].look] ?? null;
  return fallback ? LOOKS[fallback] ?? null : null;
}

// 화면에 쓰는 모든 스토리 그림(미리 불러오기용)
export const STORY_IMAGES = [...new Set([...Object.values(BG), ...Object.values(FACE), ...Object.values(PROP).map((p) => p[0]), ...Object.values(SNS), PHONE_FRAME])];
