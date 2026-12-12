// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(room, seed, hall, maze, press)는 유지합니다.
// kind: story = 대사 화면, game = 안내 → 게임 → 결과, explore = 조감도로 돌아다니며 물건 앞에서 대화(games/room·games/hall)
// successPopup: false = 성공 결과 팝업 없이 바로 다음 장면, satietyOnSuccess = 성공하면 포만도(app/satiety.js)가 이 값이 됨
// look: 그 대사에서 보일 그림 구성(배경·표정·소품·휴대폰 화면). 이름 목록과 배치는 story/looks.js.
//       look이 없는 대사는 같은 묶음의 바로 앞 look을 이어서 씁니다.
const me = (text, look) => ({ speaker: '기니', text, ...(look && { look }) });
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
    opening: { closeup: true, lines: [me('아, 몇 시지?', 'wake'), me('잠깐, 내 손이 왜 이래?', 'paws')] },
    guide: [{ speaker: '안내', text: '방을 둘러보며 지금 상황을 파악해보세요.\n[!] 표시된 물건 가까이에서 [Space]를 눌러 확인하세요.' }],
    required: ['mirror', 'phone', 'bowl'],
    sequence: ['mirror', 'phone', 'bowl'],
    objectives: { mirror: '거울을 확인해보자', phone: '휴대폰을 확인해보자', bowl: '방을 조금 더 살펴보자', door: '문으로 나가자' },
    spots: {
      mirror: { closeup: true, lines: [me('뭐야… 이게 나야?', 'mirror'), me('이 얼굴… 어제 보던 그 기니잖아.', 'mirrorCalm'), me('말도 안 돼. 내가 기니가 됐다고?', 'mirrorCalm')] },
      phone: [{ speaker: '휴대폰', text: '잔액 32,000원 · 최근 정산 20,260원', look: 'bank' }, me('그렇게 유명한데 잔액이 3만 2천 원이라고?'), { speaker: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.', look: 'managerMsg' }, me('밥도 직접 해결하라고?')],
      bowl: [me('먹을 게 하나도 없네…')],
      doorLocked: [me('뭘 더 확인해야 하지?')],
      door: { closeup: true, lines: [me('아무리 봐도 내가 기니가 된 것 같아.', 'night'), me('유명한 스타라더니, 생각했던 삶이랑은 좀 다른데…', 'night'), me('일단 배부터 채우자.', 'hungry')] },
    },
  },
  {
    id: 'seed', kind: 'game', chapter: '02', title: '한 입의 용기',
    subtitle: '배고픈 기니를 위해 음식을 먹어주세요!',
    instruction: '화면에 나타나는 방향키를 순서대로 따라 누르세요!',
    detail: '방향키를 정확히 누르면 음식을 먹거나 버릴 수 있어요. 60초 안에 게이지를 끝까지 채우세요!',
    // 기존 미션 카드 UI는 유지하고 스토리 목표 → 조작 → 성공 조건 순서로 안내합니다.
    brief: {
      goal: '배고픈 기니를 위해 음식을 먹어주세요!',
      keys: ['left', 'up', 'down', 'right'], keysNote: '표시된 순서대로 누르기',
      rules: [['주의', '방향키를 틀리면 진행도가 줄어들어요!', 'bad'], ['60초', '시간 안에 게이지를 끝까지 채우세요!', 'warn']],
      result: { score: ['먹은 음식', '{n}개'], tip: '화면에 표시된 방향키를 순서대로 눌러 보세요' },
    },
    successPopup: false,   // 성공하면 결과 팝업 없이 "성공!" 뒤 바로 복도로
    satietyOnSuccess: 100, // 포만도 20% → 100%(복도 장면에서 채워지는 연출)
  },
  {
    // 먹이 게임 직후의 탑뷰 복도(games/hall). 들어오면 먹이 게임 게이지가 포만도로 옮겨 가는 연출 → 끝의 문을 Space로 엽니다.
    id: 'hall', kind: 'explore', chapter: '02', title: '숙소 복도',
    satietyRush: true, // 들어올 때 포만도가 바로 전 값 → 지금 값으로 채워지는 연출
    opening: [me('후, 이제 좀 살겠다.'), { speaker: '안내', text: '방향키로 복도 끝의 문을 향해 이동하세요.\n기니를 쓰다듬으면 특별한 반응을 볼 수 있어요!' }],
    door: [me('일단 여기가 어딘지부터 알아보자.')],
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 사무실',
    lines: [
      { speaker: '기니', text: '여긴 회사 사무실인가?', aside: '늦은 밤 — 사무실', look: 'corridor' },
      { speaker: '기니', text: '아직 사람이 남아 있네.', look: 'corridorSneak' },
      { speaker: '기니', text: '저쪽이 사장실인 것 같은데.', aside: '사무실 안쪽', look: 'corridorSneak' },
      { speaker: '기니', text: '기니의 방에서 본 것도 그렇고… 사장실에 가서 확인해 봐야겠어.', look: 'corridorSneak' },
    ],
  },
  {
    id: 'maze', kind: 'game', chapter: '04', title: '사장실로 가는 길',
    subtitle: '사무실 안쪽 구석의 사장실로 향해요.',
    instruction: '방향키(또는 W·A·S·D)로 움직이며 경비원을 피해요.',
    detail: '20초 안에 두 경비원을 피해 사장실 문에 도착하세요.',
    brief: {
      goal: '경비원 몰래 사장실 문까지 가요!',
      keys: ['left', 'up', 'down', 'right', 'WASD'], keysNote: '이동',
      rules: [['20초', '제한시간 안에 도착'], ['빛', '손전등 빛에 닿으면 들켜요', 'bad'], ['!', '노란 느낌표가 사장실 문', 'warn']],
      result: { score: ['남은 시간', '{n}초', 'win'], tip: '경비원이 등을 돌렸을 때 지나가요' },
    },
  },
  {
    id: 'outro', kind: 'story', chapter: '05', title: '문 너머의 비밀',
    lines: [
      { speaker: '기니', text: '드디어 도착했네.', aside: '사장실 앞', look: 'bossDoor' },
      { speaker: '기니', text: '여기엔 뭐가 있을까?', look: 'bossDoor' },
    ],
  },
  {
    id: 'office-investigation', kind: 'explore', chapter: '06', title: '사장실 조사',
    opening: [{ speaker: '기니', text: '일단 눈에 띄는 것부터 살펴보자.' }],
    guide: [{ speaker: '안내', text: '사장이 기니와 체결한 부당계약의 증거를 찾으세요. [!]가 뜬 물건 가까이에서 Space로 조사해 보세요.' }],
    complete: [
      me('이 정도면 충분한 증거가 되겠지?'),
      me('일단 중요한 자료부터 챙기자.'),
    ],
    spots: {
      memo: [{ speaker: '메모', text: '금고 비밀번호는 까먹지 않게 중요한 날짜로 해둬야지. 일기에도 좀 특별하게 적어둘 거야.' }],
      memoRead: [{ speaker: '기니', text: '일기에 금고 비밀번호 힌트가 있나보다.' }],
      calendar: [{ speaker: '기니', text: '사장이 4월에 기니를 처음 봤다고 했지.' }],
      trophy: [{ speaker: '기니', text: '올해의 신인상 트로피네. 기니 데뷔가 언제였더라?' }],
      safeWhere: [{ speaker: '기니', text: '금고가 과연 어디 있을까?' }], // 느낌표를 다 확인해도 커튼을 못 열었을 때
      safeFloor: [{ speaker: '기니', text: '뭔가 흔적이 있을 거야. 바닥을 자세히 보자.' }], // 그 뒤로 30초 더 못 찾았을 때
      safe: [{ speaker: '기니', text: '네 자리 비밀번호라… 단서를 떠올려 보자.' }],
      safeWrong: [{ speaker: '기니', text: '아닌가? 단서를 다시 확인해보자.' }],
      safeOpened: [{ speaker: '기니', text: '열렸다. 안에 서류가 있어.' }],
      settlement: [
        { speaker: '기니', text: '광고랑 방송을 이렇게 많이 했는데… 최근 정산금은 20,260원이라고?' },
        me('방에서 봤던 금액과 똑같아. 이게 정산 원본이구나.'),
      ],
      management: [
        { speaker: '기니', text: '“세부 정산 내역은 기니에게 전달하지 않음.”' },
        me('기니가 관심이 없었던 게 아니야. 확인할 수 있는 정보를 받지 못했던 거야.'),
      ],
      contract: [
        { speaker: '기니', text: '이 계약서… 수익 배분과 위약금이 한쪽에만 너무 유리하게 적혀 있어.' },
        me('이게 부당계약서구나. 원본을 챙겨야겠어.'),
      ],
      diary: [
        { speaker: '기니', text: '사장 일기네. 한번 볼까?' },
        me('뭐? 기니 돈으로 람보르기니를 샀다고?'),
      ],
      car: [{ speaker: '기니', text: '람보르기니를 정말 갖고 싶었나보네. 사장에게 중요한 의미일 수 있겠어.' }],
    },
  },
  {
    id: 'office-evidence', kind: 'story', chapter: '07', title: '증거를 손에 쥐다',
    lines: [
      me('기니가 이런 일을 겪고 있었다니…', 'safeOpen'),
      me('이대로 넘어갈 수는 없어.', 'safeOpenCalm'),
      me('사람들에게 알려야겠어.', 'safeOpenCalm'),
      { speaker: 'SNS', text: '화려해 보이는 제 삶의 진짜 모습은 달랐습니다. 수많은 활동 끝에 제가 받은 정산금은 단 20,260원이었습니다.', look: 'disclosurePhone' },
      { speaker: '속보', text: '인기 스타 기니, 충격 폭로… “정산금 단 20,260원”', look: 'breakingNews' },
    ],
  },
  {
    // 기자회견(games/press). 질문·답·점수는 현재 구현을 유지하고, 앞뒤 스토리만 최신 흐름에 맞춥니다.
    id: 'press', kind: 'game', chapter: '08', title: '긴급 기자회견',
    subtitle: '기자들의 질문에 답해 여론을 기니 편으로 돌려요.',
    instruction: '파랑은 타이핑, 노랑은 골라서 Space, 빨강은 날아오는 글자 피하기!',
    detail: '3라운드 · 기자 3명 · 여론 40에서 시작',
    brief: {
      goal: '기자들의 질문에 답해 여론을 기니 편으로!',
      keys: ['left', 'up', 'down', 'right', 'Space'], keysNote: '고르기·이동·점프',
      rules: [['타이핑', '제시된 문장을 15초 안에 입력하세요.', 'info'], ['답변선택', '방향키로 답을 고르고 Space로 확정하세요.', 'warn'], ['피하기', '방향키로 움직여 글자를 피하세요. ↑ 점프!', 'bad'], ['여론', '실수해도 계속 진행! 여론 점수만 달라져요.']],
      result: { score: ['최종 여론', '{n}점'] },
    },
  },
  {
    // 기자회견 후 공통 뉴스 → 마지막 선택. 기존 에셋을 재사용합니다.
    id: 'epilogue', kind: 'story', chapter: '09', title: '새로운 시작',
    lines: [
      { speaker: 'SNS', text: '기니의 정산 폭로 글, 하루 만에 공유 10만 회 돌파', aside: '기자회견이 끝난 밤', look: 'newsDisclosure' },
      { speaker: '뉴스', text: '기니 기자회견… “정산금은 20,260원”', look: 'newsPress' },
      { speaker: '속보', text: '기니, 정산 자료 공개… 소속사 해명 요구', look: 'newsEvidence' },
      { speaker: '속보', text: '기니 소속사 사장, 정산금 횡령 혐의로 체포', look: 'newsArrest' },
      me('드디어 다 끝났네.', 'studyNight'),
      me('근데… 이제 난 어떻게 하지?', 'studyNight'),
    ],
  },
  {
    id: 'final-choice', kind: 'choice', chapter: '09', title: '기니의 마지막 고민',
  },
  {
    id: 'human-ending', kind: 'story', chapter: '09', title: '돌아온 일상',
    lines: [
      { silent: true, look: 'asleep' },
      { speaker: '나', text: '…진짜 돌아왔네.', look: 'scroll' },
      { speaker: '나', text: '기니는 잘 지내고 있으려나?', look: 'scroll' },
      { speaker: 'SNS', text: '기니대학교, 오늘 개교합니다.', look: 'humanOpening' },
      { speaker: '나', text: '잘 지내고 있네. 다행이다.', look: 'scroll' },
    ],
  },
  {
    id: 'guinea-ending', kind: 'story', chapter: '09', title: '새로운 시작',
    lines: [
      { speaker: '안내', text: '몇 달 후…', look: 'studyNight' },
      me('나처럼 힘든 일을 겪는 친구들이 더는 없었으면 좋겠어.', 'studyNight'),
      me('이제는 내가 다른 친구들을 도울 차례야.', 'fundraiser'),
      me('누구나 자신의 권리를 지킬 수 있어야 해.', 'speech'),
      { speaker: 'SNS', text: '기니대학교, 오늘 개교합니다.', look: 'snsOpening' },
      { speaker: '안내', text: '기니대학교에 오신 것을 환영합니다!', look: 'university' },
    ],
  },
];
