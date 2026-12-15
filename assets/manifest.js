// 현서 그림 목록. 파일 이름을 바꾸거나 새 그림을 넣으면 여기 경로만 맞추면 됩니다.
// 그림 파일이 없거나 못 불러오면 게임은 코드로 그린 임시 그림을 대신 씁니다.
// 대사 장면(일러스트·프롤로그) 그림의 배치는 story/looks.js에 있습니다.
const png = (path) => `./assets/${path}.png`;

// 캔버스 배경(홈·안내·결과 팝업 뒤)
export const assetManifest = {
  home: png('story/bg-home'),             // 홈·대부분의 안내/결과 팝업 배경
  homeEmpty: png('home/bg-home-empty'),   // 상호작용 홈: 기니를 분리한 같은 사무실 배경
  office: png('maze/bg-office-topview'),  // 길찾기 안내/결과 팝업 배경
  room: png('room/bg-room-pixel'),        // 기니 방 픽셀 배경(tools/build-room-bg.mjs로 탑뷰 조각을 합친 그림)
};

// 엔딩(작은 기니들이 모인 대학교 정문). 없으면 홈 배경으로 대신
export const endingArt = {
  university: png('story/bg-guinea-university'),
  fanmeeting: png('story/bg-guinea-fanmeeting-venue'), // 사람 엔딩
};

// 먹이 게임(960 기준 크기 그대로, 코드에서 2/3로 그림)
const foods = ['hay', 'pepper', 'cucumber', 'vitamin', 'bokchoy', 'chocolate', 'seed'];
export const foodArt = {
  pile: png('food/food-pile'),
  beltH: png('food/belt-h'), beltV: png('food/belt-v'), gate: png('food/gate'),
  'gate-frame': png('food/v2/gate-frame-pixel'), 'portrait-bg': png('food/v2/portrait-bg'),
  'belt-surface': png('food/v2/belt-surface'),
  'curtain-left': png('food/v2/curtain-left-pixel'), 'curtain-right': png('food/v2/curtain-right-pixel'),
  ...Object.fromEntries(foods.map((id) => [`food-${id}`, png(`food/food-${id}`)])),
  ...Object.fromEntries(foods.map((id) => [`icon-${id}`, png(`food/icon-${id}`)])),
  ...Object.fromEntries(['idle', 'wrong', 'poison', 'success'].map((s) => [`back-${s}`, png(`food/guinea-back-${s}`)])),
  ...Object.fromEntries(['full-0', 'full-1', 'full-2', 'chew-0', 'chew-1', 'wrong', 'poison', 'success', 'discard'].map((s) => [`face-${s}`, png(`food/v2/face-${s}`)])),
  ...Object.fromEntries(['idle', 'active', 'done', 'wrong', 'forbidden', 'small-idle', 'small-forbidden'].map((s) => [`key-${s}`, png(`food/key-${s}`)])),
};

// 길찾기·기니 방(이동 화면 48×48 캐릭터) + 길찾기 사무실 탑뷰(빈 배경과 가구 조각, games/maze/game.js의 OFFICE_LAYOUT)
const sides = ['up', 'down', 'left', 'right'];
export const mazeArt = {
  ...Object.fromEntries(sides.map((d) => [`guinea-${d}`, png(`maze/guinea-walk-${d}`)])),
  ...Object.fromEntries(sides.map((d) => [`guard-${d}`, png(`maze/guard-flashlight-${d}`)])),
  bgEmpty: png('maze/bg-office-topview-empty'),
  sofa: png('maze/sofa-topview'), bookshelf: png('maze/bookshelf-topview'), plant: png('maze/plant-topview'), printer: png('maze/printer-topview'),
  'desk-front': png('maze/desk-chair-front'), 'desk-back': png('maze/desk-chair-back'), 'desk-quad': png('maze/desk-chair-quad'),
  partition: png('maze/partition-h'),
};

// 숙소 복도(tools/build-hall-art.mjs로 만든 960×540 픽셀 그림 + 끝 문 문짝). 없으면 games/hall/game.js의 코드 그림을 씁니다.
export const hallArt = { back: png('hall/bg-hall'), 'leaf-l': png('hall/door-leaf-l'), 'leaf-r': png('hall/door-leaf-r') };

// 기자회견장(tools/build-press-art.mjs로 만든 960×540 픽셀 그림, 코드에서 640×360으로 그림). 없으면 코드 픽셀 그림을 씁니다.
export const pressArt = {
  back: png('press/bg-press-hall'), front: png('press/press-front'),
  ...Object.fromEntries([0, 1, 2].flatMap((i) => [[`reporter-${i}`, png(`press/reporter-${i}`)], [`reporter-${i}-raise`, png(`press/reporter-${i}-raise`)]])),
};

// 사장실 조사(현서 그림, assets/office-investigation/). 960 기준 크기 그대로, 코드에서 2/3로 그림.
// 화분은 길찾기 그림을 다시 씁니다. 없으면 games/office-investigation/game.js의 코드 그림을 씁니다.
const office = (name) => png(`office-investigation/${name}`);
export const officeArt = {
  back: office('bg-boss-office-topview-empty-new'),
  desk: office('boss-desk-large-top'), deskOpen: office('boss-desk-large-open'),
  sofa: office('sofa-luxury-top'), table: office('coffee-table-top'),
  rug: office('red-gold-rug'),
  curtainL: office('curtain-closed-left-top'), curtainR: office('curtain-closed-right-top'),
  curtainOpenL: office('curtain-open-left-top'),
  note: office('code-clue-note-top'),
  calendar: office('calendar-topview'), trophy: office('debut-trophy-topview'),
  safe: office('wall-safe-closed'), safeOpen: office('wall-safe-open'),
  diary: office('diary-topview'), docs: office('document-stack-top'),
  carPhoto: office('sports-car-photo-top'),
  plant: png('maze/plant-topview'),
};

// 기니 움직임(현서, PR #35): 48×48 칸이 가로로 이어진 연속 그림. 가만히·걷기·살펴보기 × 4방향.
// 대각선으로 걸을 때는 가로(왼쪽·오른쪽) 그림을 씁니다(B안). 대각선 그림(walk-up-left 등)은 지금 쓰지 않습니다.
export const guineaMotionArt = Object.fromEntries(['idle', 'walk', 'interact'].flatMap((mode) =>
  sides.map((d) => [`${mode}-${d}`, png(`guinea-moving/sheets/guinea-${mode}-${d}`)])));
