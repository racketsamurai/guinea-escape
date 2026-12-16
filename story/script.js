// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(room, seed, hall, maze, press)는 유지합니다.
// kind: story = 대사 화면, game = 안내 → 게임 → 결과, explore = 조감도로 돌아다니며 물건 앞에서 대화(games/room·games/hall)
// successPopup: false = 성공 결과 팝업 없이 바로 다음 장면, satietyOnSuccess = 성공하면 포만도(app/satiety.js)가 이 값이 됨
// look: 그 대사에서 보일 그림 구성(배경·표정·소품·휴대폰 화면). 이름 목록과 배치는 story/looks.js.
//       look이 없는 대사는 같은 묶음의 바로 앞 look을 이어서 씁니다.
const me = (text, look) => ({ speaker: '기니', text, ...(look && { look }) });
// 기니 말투(12/15 윤정): 기니들은 원래 이렇게 말한다는 설정.
//  · 붙임: 기니가 화면에 보이는 장면의 주인공 대사 전부, 슈퍼스타 기니의 SNS와 말, 기니대학교 소식
//  · 안 붙임: 사람일 때(프롤로그·사람 엔딩의 '나'), 뉴스·안내·메모, 적힌 글을 그대로 읽는 말(2행시·관리 메모), 폭로 글, 거울을 처음 본 순간, 엔딩 선택 직전의 고민
export const storySteps = [
  {
    // 프롤로그: 현재 있는 SNS 사진 4장을 재사용합니다.
    id: 'prologue', kind: 'story', chapter: '00', title: '슈퍼스타 기니',
    lines: [
      { speaker: '안내', text: '모두가 부러워하는 슈퍼스타, 기니.', look: 'humanRoom' },
      { speaker: 'SNS', text: '광고·예능·화보까지… 기니, 하루 6개 일정 소화', aside: '늦은 밤 — 침실', look: 'snsVariety' },
      { speaker: 'SNS', text: '기니, 인기 브랜드 새 광고 모델로 발탁!', look: 'snsAd' },
      { speaker: 'SNS', text: '기니, 동물 스타 브랜드평판 1위!', look: 'snsFan' },
      { speaker: 'SNS', text: '올해의 스타상 수상 — 기니', look: 'snsAward' },
      { speaker: '나', text: '와, 기니 진짜 잘나가네.', look: 'scroll' },
      { speaker: '나', text: '광고에 예능에 팬미팅까지. 거의 쉴 틈도 없겠다.', look: 'scroll' },
      { speaker: '나', text: '그래도 저 정도로 유명하면 돈도 엄청 벌겠지?', look: 'scroll' },
      { speaker: '나', text: '저렇게 살면 어떤 느낌일까?', look: 'asleep' },
    ],
  },
  {
    id: 'room', kind: 'explore', chapter: '01', title: '기니의 방',
    // 대사 묶음: [ ... ] = 이동 화면 대화창, { closeup: true, lines: [ ... ] } = 확대 일러스트 대사(대사 화면과 같은 연출)
    opening: { closeup: true, lines: [me('아, 몇 시지? 기니기니…', 'wake'), me('잠깐, 내 손은 왜 이렇기니?!', 'paws'), me('말투는 또 왜 이래? 기니기니?!')] },
    // 움직이기 시작할 때 게임 화면 위에 반투명하게 뜨는 안내(games/room/game.js drawGuide). Space·클릭으로 닫힘
    guideOverlay: {
      hud: ['지금 몇 번째 단계인지', '기니가 얼마나 배부른지', '제한시간이 있을 때만 줄어요'], // 왼쪽 위 상태표 줄마다
      move: '방향키로 이동',
      pet: '마우스로 기니를 누르거나 쓰다듬어 보세요', // 기니 아래 두 번째 줄(마우스를 기니 위에서 흔들면 하트)
      look: '느낌표 가까이에서 누르면 살펴봐요', // 느낌표 + Space 키 옆 설명(거울에만 쓰는 말이 아님)
      start: '눌러서 시작',
    },
    required: ['mirror', 'phone', 'bowl'],
    sequence: ['mirror', 'phone', 'bowl'],
    exit: 'bowl', // 밥그릇을 살펴보면(대사 → leave 대사) 이 장면이 끝나고 바로 먹이 게임(02 한 입의 용기)
    objectives: { mirror: '거울을 확인해보자', phone: '휴대폰을 확인해보자', bowl: '밥그릇을 확인해보자' },
    // 이스터에그 혼잣말 말풍선(app/aside-bubble.js, 3초): 거울 대사가 끝나면
    asides: { mirror: '기니.. 안 기니..' },
    spots: {
      mirror: { closeup: true, lines: [me('뭐야… 이게 나야…?', 'mirror'), me('이 얼굴… 어제 보던 그 기니랑 똑같기니…', 'mirrorCalm'), me('말도 안 돼. 내가 기니가 되어버렸기니?', 'mirrorCalm')] },
      phone: [{ speaker: '휴대폰', text: '잔액 32,000원 · 최근 정산 20,260원', look: 'bank' }, me('그렇게 유명한데 잔액이 3만 2천 원이라고? 기니기니?!'), { speaker: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.', look: 'managerMsg' }, me('밥도 직접 해결해야 하기니?')],
      bowl: [me('꾸이찌.. 먹을 게 하나도 없기니…')],
      leave: { closeup: true, lines: [me('아무리 봐도 내가 기니가 된 것 같기니.', 'realize'), me('유명한 스타라더니, 생각했던 삶이랑은 좀 다르기니…', 'realize'), me('일단 배부터 채워야겠기니!', 'weak'), me('건초가 왜 이렇게 맛있어 보이는 기니?'), me('기니가 되어서 그런가… 기니?')] }, // 먹이 게임 전이라 낮 방
    },
  },
  {
    id: 'seed', kind: 'game', chapter: '02', title: '한 입의 용기',
    subtitle: '배고픈 기니를 위해 음식을 먹어주세요!',
    instruction: '음식 위 방향키를 그대로 따라 누르세요. 빨간 테두리 금지 음식은 ↓ 5번으로 버려요.',
    detail: '음식당 2.5초 · 제한시간 120초 · 정상 음식 +10 진행도 · 틀리거나 늦으면 -10 · 진행도 100이면 포만도 100%',
    // 안내 팝업 카드: goal(목표), keys(조작 키), rules([칩, 설명, 색]) — 색: good·bad·warn
    brief: {
      goal: '방향키를 그대로 따라 하면 돼요!',
      keys: ['left', 'up', 'down', 'right'], keysNote: '음식 아래 방향키를 순서대로',
      rules: [['예시', '← ↑ → 가 나오면 ← ↑ → 차례로 누르기', 'info'], ['+10', '다 맞히면 냠! 진행도 100이면 성공', 'good'], ['-10', '틀리거나 늦으면 그 음식은 놓쳐요', 'bad'], ['↓×5', '빨간 테두리 = 금지 음식 · ↓ 5번 눌러 버리기(실수 -10)', 'warn'], ['120초', '전체 제한시간 · 음식 하나에 2.5초']],
      result: { score: ['먹은 음식', '{n}개'], tip: '헷갈리면 오른쪽 조합표를 봐요' }, // 결과 카드 칩({n} = 점수)
    },
    successPopup: false,   // 성공하면 결과 팝업 없이 "성공!" 뒤 바로 기니의 방으로
    satietyOnSuccess: 100, // 포만도 20% → 100%(기니의 방으로 돌아와서 채워지는 연출)
  },
  {
    // 먹이 게임 직후 다시 기니의 방(games/room, 밤). 들어오면 먹이 게임 게이지가 포만도로 옮겨 가는 연출 → 대사 → 문으로 나가면 복도.
    // 상태표 스테이지는 따로 세지 않고 바로 앞(먹이 게임)과 같은 칸(sameStage)
    id: 'room-night', kind: 'explore', chapter: '02', title: '기니의 방',
    sameStage: true,
    night: true,                     // 방을 노을빛으로 물들임(games/room/game.js drawSunset)
    start: { x: 416, y: 250, direction: 'down' }, // 밥그릇 바로 앞에서 시작
    satietyRush: true,               // 들어올 때 포만도가 바로 전 값 → 지금 값으로 채워지는 연출(games/hall/rush.js)
    opening: { closeup: true, lines: [me('꾸이찌, 이제 좀 살겠기니~', 'sunset'), me('벌써 해가 지네. 밖으로 나가볼까기니?')] }, // 저녁 노을 방 그림(현서 PR #68)
    sequence: [],
    objectives: { door: '문으로 나가자' },
    spots: {},                       // 문 앞에서 Space → 바로 복도(대사를 넣으려면 spots.door)
  },
  {
    // 기니의 방을 나온 뒤의 탑뷰 복도(games/hall). 끝의 문을 Space로 엽니다.
    id: 'hall', kind: 'explore', chapter: '02', title: '숙소 복도',
    opening: [{ speaker: '안내', text: '방향키로 복도 끝의 문을 향해 이동하세요.' }],
    door: [me('일단 여기가 어딘지부터 알아봐야겠기니!')],
    // 이스터에그 혼잣말 말풍선(3초): 정수기 앞을 지나가면
    asides: { cooler: '복도가 뭐가 이렇게 기니' },
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 사무실',
    lines: [
      { speaker: '기니', text: '여긴 회사 사무실인 건가.. 기니기니?', aside: '늦은 밤 — 사무실', look: 'corridor' },
      { speaker: '기니', text: '아직 사람이 남아 있기니…', look: 'corridorSneak' },
      { speaker: '기니', text: '저쪽이 사장실인 것 같기니.', look: 'corridorSneak' },
      { speaker: '기니', text: '기니의 방에서 본 것도 그렇고… 사장실에 가서 확인해 봐야겠기니!', look: 'corridorSneak' },
    ],
  },
  {
    id: 'maze', kind: 'game', chapter: '04', title: '사장실로 가는 길',
    satietyOnEnter: 80, // 포만도: 먹이 게임 뒤 100% → 여기서 80%
    subtitle: '사무실 안쪽 구석의 사장실로 향해요.',
    instruction: '방향키로 움직이며 경비원을 피해요.',
    detail: '30초 안에 두 경비원을 피해 사장실 문에 도착하세요.',
    brief: {
      goal: '경비원 몰래 사장실 문까지 가요!',
      keys: ['left', 'up', 'down', 'right'], keysNote: '이동',
      rules: [['30초', '제한시간 안에 도착'], ['가구', '좁은 가구 틈 사이로는 지나갈 수 없어요.'], ['빛', '손전등 빛에 닿으면 들켜요', 'bad'], ['!', '노란 느낌표가 사장실 문', 'warn']],
      result: { score: ['남은 시간', '{n}초', 'win'], tip: '경비원이 등을 돌렸을 때 지나가요' },
    },
  },
  {
    id: 'outro', kind: 'story', chapter: '05', title: '문 너머의 비밀',
    lines: [
      { speaker: '기니', text: '꾸이찌! 드디어 도착했기니!', look: 'bossDoor' },
      { speaker: '기니', text: '여기엔 뭐가 있을까기니?', look: 'bossDoor' },
    ],
  },
  {
    id: 'office-investigation', kind: 'explore', chapter: '06', title: '사장실 조사',
    satietyOnEnter: 60,
    // 이스터에그 혼잣말 말풍선(3초): 일기장을 끝까지 읽고 닫은 뒤(이어지는 대사가 있으면 그다음)
    asides: { diary: '사장은 안 어울리게 무슨 일기니' },
    opening: [{ speaker: '기니', text: '일단 눈에 띄는 것부터 살펴봐야겠기니~' }],
    guide: [{ speaker: '안내', text: '사장이 기니와 체결한 부당계약의 증거를 찾으세요.\n[!]가 뜬 물건 가까이에서 [Space]로 조사해 보세요.' }],
    complete: [
      me('이 정도면 충분한 증거가 되겠지, 기니기니?'),
      me('일단 중요한 자료부터 챙겨야겠기니!'),
    ],
    spots: {
      memo: [{ speaker: '메모', text: '금고 비밀번호는 까먹지 않게\n중요한 날짜 4자리로 해둬야겠어.\n일기에도 특별하게 적어두면\n고품격 아재개그는 나만 이해하겠지 ㅎㅎ' }],
      memoRead: [{ speaker: '기니', text: '일기에 금고 비밀번호 힌트가 있는 것 같기니.' }],
      calendar: [
        { speaker: '기니', text: '생: 생일 선물은\n일: 일 년 내내 기다려지는 법 ㅎㅎ' },
        { speaker: '기니', text: '윽 이 노잼 2행시는 뭐기니?' },
      ],
      safeWhere: [{ speaker: '기니', text: '금고가 과연 어디 있을까기니?' }], // 느낌표를 다 확인해도 커튼을 못 열었을 때
      safeFloor: [{ speaker: '기니', text: '뭔가 흔적이 있을 거야. 바닥을 자세히 봐야겠기니!' }], // 그 뒤로 30초 더 못 찾았을 때
      safe: [{ speaker: '기니', text: '네 자리 비밀번호라… 단서를 떠올려 보자, 기니!' }],
      safeWrong: [{ speaker: '기니', text: '아닌가…? 단서를 다시 확인해 봐야겠기니.' }],
      safeOpened: [{ speaker: '기니', text: '꾸이찌! 열렸기니! 안에 서류가 있어.' }],
      settlement: [
        { speaker: '기니', text: '광고랑 방송을 이렇게 많이 했는데… 최근 정산금은 20,260원이라고? 기니?!' },
        me('방에서 봤던 금액과 똑같기니. 이게 정산 원본이구나, 기니!'),
      ],
      management: [
        { speaker: '기니', text: '“세부 정산 내역은 기니에게 전달하지 않음.”' },
        me('기니가 관심이 없었던 게 아니야. 확인할 수 있는 정보를 못 받았기니…'),
      ],
      contract: [
        { speaker: '기니', text: '이 계약서… 수익 배분과 위약금이 한쪽에만 너무 유리하게 적혀 있기니.' },
        me('이게 부당계약서구나. 원본을 챙겨야겠기니!'),
      ],
      diary: [
        { speaker: '기니', text: '사장 일기네. 한번 볼까기니?' },
        me('뭐? 기니 돈으로 람보르기니를 샀다고? 기니기니!!'),
      ],
      car: [{ speaker: '기니', text: '람보르기니를 정말 갖고 싶었나 보네. 사장에게 중요한 의미인가 보다, 기니.' }],
    },
  },
  {
    id: 'office-evidence', kind: 'story', chapter: '07', title: '증거를 손에 쥐다',
    lines: [
      me('기니가 이런 일을 겪고 있었다니… 용서할 수 없기니!!', 'safeOpen'),
      me('사람들에게 알려야겠기니!', 'safeOpenCalm'),
      me('기니들의 미래를 위해서 잠시 기니체는 넣어두고 진지해져볼까?', 'safeOpenCalm'), // 이 뒤 SNS·기자회견은 기니체 없이(12/16)
      { speaker: 'SNS', text: '더는 참지 않겠습니다. 진실을 밝히겠습니다.', look: 'disclosurePhone' },
      { speaker: '속보', text: '인기 스타 기니, 충격 폭로… “정산금 단 20,260원”', look: 'breakingNews' },
      { speaker: '속보', text: '‘정산금 폭로’ 기니, 직접 입 연다… 긴급 기자회견 예정', look: 'pressAnnouncement' }, // 기자회견 예고 기사
    ],
  },
  {
    // 기자회견(games/press). 질문·답·점수는 현재 구현을 유지하고, 앞뒤 스토리만 최신 흐름에 맞춥니다.
    id: 'press', kind: 'game', chapter: '08', title: '긴급 기자회견',
    satietyOnEnter: 40,
    subtitle: '기자들의 질문에 답해 여론을 기니 편으로 돌려요.',
    instruction: '파랑은 타이핑, 노랑은 골라서 Space, 빨강은 날아오는 글자 피하기!',
    detail: '2라운드 · 기자 3명 · 여론 50에서 시작 · 끝날 때 70점 이상이면 성공',
    brief: {
      goal: '기자들의 질문에 답해 여론을 기니 편으로!',
      keys: ['left', 'up', 'down', 'right', 'Space'], keysNote: '고르기 · 이동',
      rules: [['타이핑', '파란 질문 · 말풍선 글자를 15초 안에 그대로 입력', 'info'], ['답변선택', '노란 질문 · ↑ ↓로 답을 고르고 Space', 'warn'], ['피하기', '빨간 질문 · 떨어지는 글자 ← →, 옆 글자 ↑ 점프', 'bad'], ['괜찮아요', '글자를 조금 맞더라도 여론에 지장은 없어요!', 'good'], ['70점', '끝날 때 여론 70점 이상이면 성공 · 못 넘기면 다시 해요']],
      result: { score: ['최종 여론', '{n}점'], tip: '노랑 질문은 차분하고 솔직한 답이 좋아요' },
    },
  },
  {
    // 기자회견 후 공통 뉴스 → 마지막 선택. 기존 에셋을 재사용합니다.
    id: 'epilogue', kind: 'story', chapter: '09', title: '새로운 시작',
    lines: [
      { speaker: 'SNS', text: '기니의 정산 폭로 글, 하루 만에 공유 10만 회 돌파', aside: '기자회견이 끝난 밤', look: 'newsDisclosure' },
      { speaker: '뉴스', text: '기니 기자회견 화제… “기니가 원래 저렇게 똑똑했나?”', look: 'newsPress' },
      { speaker: '속보', text: '기니, 정산 자료 공개… 소속사 해명 요구', look: 'newsEvidence' },
      { speaker: '속보', text: '기니 소속사 사장, 정산금 횡령 혐의로 체포', aside: '며칠 뒤', look: 'newsArrest' },
      me('꾸이찌! 드디어 다 끝났기니~', 'studyNight'),
      me('근데… 이제 난 어떻게 하지?', 'studyNight'),
      me('어? 왠지 지금이라면 돌아갈 수 있을 것 같기니…!', 'studyNight'),
    ],
  },
  {
    id: 'final-choice', kind: 'choice', chapter: '09', title: '기니의 마지막 고민',
  },
  {
    // 슈퍼스타 기니는 엉뚱하고 조금 멍청한 컨셉. 대학교 설립은 기니 엔딩(주인공이 기니로 남음)에서만 나옵니다.
    id: 'human-ending', kind: 'story', chapter: '09', title: '돌아온 일상',
    lines: [
      { silent: true, look: 'asleep' },
      { speaker: '나', text: '…진짜 돌아왔네.', look: 'scroll' },
      { speaker: '나', text: '기니는 잘 지내고 있으려나?', look: 'scroll' },
      { speaker: 'SNS', text: '오늘은 스케줄 없는 날!\n햇볕 아래에서 건초 먹는 중이기니~', look: 'humanDaily' },
      { speaker: '나', text: '잘 살고 있네, 다행이다.', look: 'humanDaily' },
      { speaker: 'SNS', text: '사과 더하기 사과는… 사과 아니었기니?', look: 'humanGoofy' },
      { speaker: '나', text: '하여간… 여전하네.', look: 'humanGoofy' },
      { speaker: 'SNS', text: '오랜만에 팬분들을 만나기니! 모두 놀러오기니~', look: 'humanFanmeeting' },
      { speaker: '나', text: '오랜만에 얼굴 한번 보러 갈까?', look: 'humanFanmeeting' },
      { speaker: '슈퍼스타 기니', text: '와 줘서 고맙기니~', look: 'fanmeeting' }, // '기니'로 쓰면 이름표에 플레이어 이름이 나옴
      { speaker: '나', text: '기니야, 앞으로 부당계약 당하지 말고 행복하게 살아야 한다~', look: 'polaroid' },
    ],
  },
  {
    id: 'guinea-ending', kind: 'story', chapter: '09', title: '새로운 시작',
    lines: [
      { speaker: '안내', text: '몇 달 후, 기니의 새 사무실…', look: 'newOffice' },
      me('나처럼 힘든 일을 겪는 친구들이 더는 없었으면 좋겠기니.', 'newOffice'),
      me('이제는 내가 다른 친구들을 도울 차례야, 기니!', 'fundraiser'),
      { speaker: 'SNS', text: '서울기니대학교, 오늘 개교하기니!', look: 'snsOpening' },
      { speaker: '안내', text: '기니, 초대 총장으로 임명되다!', look: 'president' },
      me('누구나 자신의 권리를 지킬 수 있어야 하기니!', 'speech'),
      { speaker: '안내', text: '서울기니대학교에 오신 것을 환영합니다!', look: 'university' },
    ],
  },
];
