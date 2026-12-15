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
  // 07 증거를 손에 쥐다 · 09 에필로그(현서 PR #54)
  safeOpen: art('bg-boss-safe-open-dialogue-night'),
  breakingNews: art('bg-guinea-breaking-news'),           // 속보 기사까지 그려진 완성 컷
  studyNight: art('bg-guinea-study-night'),
  fundraiser: art('bg-guinea-fundraiser-day'),
  speech: art('bg-guinea-university-speech'),
  // 12/13 최종 보완(현서 PR #68)
  floorPov: art('bg-guinea-room-floor-pov'),          // 01 앞발 확인: 기니가 내려다보는 나무 마루
  sunset: art('bg-guinea-room-sunset'),               // 02 먹이 게임 뒤 저녁 노을 방
  pressAnnouncement: art('bg-guinea-press-announcement'), // 07 속보 뒤 '긴급 기자회견 예정!' 기사(글자까지 그려진 완성 컷)
  studyOffice: art('bg-guinea-study-office'),         // 09 기니의 새 사무실(빈 의자 → 기니 얼굴 그림을 겹침)
  fanmeeting: art('bg-guinea-fanmeeting-venue'),      // 09 사람 엔딩: 팬미팅 현장
  polaroid: art('bg-guinea-fanmeeting-polaroid'),     // 09 사람 엔딩: 주인공과 기니의 사인 폴라로이드
  president: art('bg-guinea-president-appointment'),  // 09 기니 엔딩: 총장 임명장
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
const SNS = {
  ad: art('sns-ad'), fan: art('sns-fanmeeting'), variety: art('sns-variety'), award: art('sns-award'),
  // 09 에필로그 뉴스·SNS(현서 PR #54)
  disclosure: art('sns-guinea-disclosure'), press: art('sns-guinea-press-conference'),
  evidence: art('sns-settlement-evidence'), arrest: art('sns-agency-director-arrest'), opening: art('sns-university-opening'),
  // 09 사람 엔딩 SNS(현서 PR #68)
  daily: art('sns-guinea-daily-life'), goofy: art('sns-guinea-goofy'), fanNotice: art('sns-guinea-fanmeeting-announcement'),
};
export const PHONE_FRAME = art('phone-frame'); // 288×384, 화면 자리 (648, 120)
// 07 SNS 폭로 글(휴대폰 화면 내용)
const DISCLOSURE_POST = { kind: 'sns', image: SNS.evidence, text: '이번 정산으로 받은 돈은 20,260원. 제가 번 돈은 어디로 갔을까요?', status: '업로드 중…' };

const look = (bg, portrait, props = [], phone = null) => ({ bg, portrait, props, phone, pixel: bg === BG.bedroom || bg === BG.university });

export const LOOKS = {
  plain: look(BG.roomDay, FACE.neutral), // look을 안 정한 확대 대사의 기본값
  // 01 기니의 방(아침)
  wake: look(BG.roomDay, FACE.neutral),
  paws: look(BG.floorPov, null, [PROP.paws]),
  mirror: look(BG.mirror, null),
  mirrorCalm: look(BG.mirror, null),
  realize: look(BG.roomDay, FACE.neutral),
  doubt: look(BG.roomDay, FACE.suspicious),
  weak: look(BG.roomDay, FACE.weak), // 배고픈 얼굴(낮)
  // 밤 방(지금 대본에서는 안 씀: 먹이 게임 전 첫 방은 모두 낮)
  night: look(BG.roomNight, FACE.neutral),
  hungry: look(BG.roomNight, FACE.weak),
  // 02 먹이 게임 뒤 다시 기니의 방(저녁 노을)
  sunset: look(BG.sunset, FACE.neutral),
  // 조감도 대화 중 휴대폰 화면만 띄움(배경 없음)
  bank: { phone: { kind: 'bank', balance: '32,000원', recent: '20,260원' } },
  managerMsg: { phone: { kind: 'message', from: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.' } },
  // 03·05 사무실
  corridor: look(BG.officeEntry, FACE.neutral),
  corridorSneak: look(BG.officeEntry, FACE.suspicious),
  bossDoor: look(BG.bossDoor, FACE.neutral),
  // 07 증거를 손에 쥐다: 열린 금고 앞 결심 → SNS 폭로 → 속보
  safeOpen: look(BG.safeOpen, FACE.shocked),
  safeOpenCalm: look(BG.safeOpen, FACE.neutral),
  // SNS 폭로 글: 다른 SNS 장면처럼 왼쪽 기니 + 오른쪽 휴대폰(완성 컷 bg-guinea-sns-disclosure-phone은 팔이 길어 안 씀)
  disclosurePhone: look(BG.safeOpen, FACE.neutral, [], DISCLOSURE_POST),
  breakingNews: look(BG.breakingNews, null),
  pressAnnouncement: look(BG.pressAnnouncement, null), // 기자회견 예고 기사
  // 09 에필로그: 기자회견이 끝난 밤 뉴스·SNS(기니의 밤 방 + 휴대폰) → 몇 달 후 → 개교
  newsDisclosure: look(BG.roomNight, null, [], { kind: 'sns', image: SNS.disclosure, likes: '25.6만' }),
  newsPress: look(BG.roomNight, null, [], { kind: 'sns', image: SNS.press, likes: '31.2만' }),
  newsEvidence: look(BG.roomNight, null, [], { kind: 'sns', image: SNS.evidence, likes: '18.4만' }),
  newsArrest: look(BG.roomNight, null, [], { kind: 'sns', image: SNS.arrest, likes: '40.1만' }),
  studyNight: look(BG.studyNight, null),
  newOffice: look(BG.studyOffice, FACE.neutral), // 몇 달 후 기니의 새 사무실
  fundraiser: look(BG.fundraiser, null),
  speech: look(BG.speech, null),
  president: look(BG.president, null),
  snsOpening: look(BG.university, null, [], { kind: 'sns', image: SNS.opening, likes: '52.3만' }),
  // 09 에필로그: 서울기니대학교 정문(픽셀)
  university: look(BG.university, null),
  // 00 프롤로그(픽셀)
  snsAd: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.ad, likes: '9,842' }),
  snsFan: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.fan, likes: '2.3만' }),
  snsVariety: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.variety, likes: '5.1만' }),
  snsAward: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.award, likes: '12.8만' }),
  // 09 사람 엔딩: 휴대폰으로 보는 기니의 근황 → 팬미팅 → 폴라로이드
  humanDaily: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.daily, likes: '33.7만' }),
  humanGoofy: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.goofy, likes: '41.5만' }),
  humanFanmeeting: look(BG.bedroom, null, [PROP.humanPhone], { kind: 'sns', image: SNS.fanNotice, likes: '48.9만' }),
  fanmeeting: look(BG.fanmeeting, null),
  polaroid: look(BG.polaroid, null),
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
