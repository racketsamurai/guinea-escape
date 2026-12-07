// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(room, seed, maze)는 유지합니다.
// kind: story = 대사 화면, game = 안내 → 게임 → 결과, explore = 조감도로 돌아다니며 물건 앞에서 대화(games/room·games/hall)
// successPopup: false = 성공 결과 팝업 없이 바로 다음 장면, satietyOnSuccess = 성공하면 포만도(app/satiety.js)가 이 값이 됨
// look: 그 대사에서 보일 그림 구성(배경·표정·소품·휴대폰 화면). 이름 목록과 배치는 story/looks.js.
//       look이 없는 대사는 같은 묶음의 바로 앞 look을 이어서 씁니다.
const me = (text, look) => ({ speaker: '기니', text, ...(look && { look }) });
export const storySteps = [
  {
    // 프롤로그: 현재 있는 SNS 사진 4장(광고·팬미팅·예능·수상)을 그대로 사용하고,
    // 마지막 짧은 SNS 글은 별도 사진 없이 휴대폰을 보는 화면으로 처리합니다.
    id: 'prologue', kind: 'story', chapter: '00', title: '슈퍼스타 기니',
    lines: [
      { speaker: 'SNS', text: '광고·예능·화보까지… 기니, 하루 6개 일정 소화', aside: '늦은 밤 — 침실', look: 'snsAd' },
      { speaker: 'SNS', text: '기니, 동물 스타 브랜드평판 1위!', look: 'snsFan' },
      { speaker: 'SNS', text: '기니, 새 예능 프로그램 고정 출연 확정!', look: 'snsVariety' },
      { speaker: 'SNS', text: '올해의 스타상 수상 — 기니', look: 'snsAward' },
      { speaker: '나', text: '와, 기니 진짜 잘나가네.', look: 'scroll' },
      { speaker: '나', text: '광고에 예능에 팬미팅까지. 거의 쉴 틈도 없겠다.', look: 'scroll' },
      { speaker: '나', text: '그래도 저 정도로 유명하면 돈도 엄청 벌겠지?', look: 'scroll' },
      { speaker: 'SNS', text: '누가 하루만 나 대신 살아줬으면 좋겠다.', look: 'scroll' },
      { speaker: '나', text: '기니도 힘든가?', look: 'scroll' },
      { speaker: '나', text: '그래도 난 하루만이라도 저렇게 살아보고 싶은데.', look: 'scroll' },
      { speaker: '나', text: '저렇게 살면 어떤 느낌일까?', look: 'asleep' },
    ],
  },
  {
    id: 'room', kind: 'explore', chapter: '01', title: '기니의 방',
    // 대사 묶음: [ ... ] = 이동 화면 대화창, { closeup: true, lines: [ ... ] } = 확대 일러스트 대사(대사 화면과 같은 연출)
    opening: { closeup: true, lines: [me('아, 몇 시지?', 'wake'), me('잠깐, 내 손이 왜 이래?', 'paws')] }, // 들어오자마자(확대)
    guide: [{ speaker: '안내', text: '방을 둘러보며 지금 상황을 파악해보세요.' }, { speaker: '안내', text: '상단의 할 일을 따라, 표시된 물건 가까이에서 Space를 눌러 확인하세요.' }],
    required: ['mirror', 'phone', 'bowl'],
    sequence: ['mirror', 'phone', 'bowl'],
    objectives: { mirror: '거울을 확인해보자', phone: '휴대폰을 확인해보자', bowl: '방을 조금 더 살펴보자', door: '문으로 나가자' },
    spots: {
      mirror: { closeup: true, lines: [me('뭐야?', 'mirror'), me('기니잖아. 어제 보던 그 기니.', 'mirrorCalm'), me('내가 왜 기니가 된 거지?', 'mirrorCalm')] },
      phone: [{ speaker: '휴대폰', text: '잔액 32,000원 · 최근 정산 20,260원', look: 'bank' }, me('3만 2천 원?'), me('어제 본 거랑 너무 다른데.'), { speaker: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.', look: 'managerMsg' }, me('내일도 6시 촬영이라고?'), me('밥도 따로 해결해야 해?')],
      bowl: [me('여기도 비어 있네.'), me('내가 생각했던 생활이랑 너무 다른데.')],
      doorLocked: [me('뭘 더 확인해야 하지?')],
      door: { closeup: true, lines: [me('아무리 봐도 꿈은 아닌 것 같아.', 'realize'), me('왜 이렇게 된 건진 모르겠지만, 일단 버텨야겠다.', 'doubt'), me('배부터 채우자.', 'hungry')] },
    },
  },
  {
    id: 'seed', kind: 'game', chapter: '02', title: '한 입의 용기',
    subtitle: '커맨드로 먹이를 먹고 진행도를 채워요.',
    instruction: '음식에 표시된 방향키를 순서대로 입력하세요. 금지 음식은 ↓ 7번 후 →!',
    detail: '음식당 1.8초 · 제한시간 60초 · 정상 음식 +10 진행도 · 금지 음식 실수 시 진행도 절반 감소 · 진행도 100이면 포만도 100%',
    // 안내 팝업 카드: goal(목표), keys(조작 키), rules([칩, 설명, 색]) — 색: good·bad·warn
    brief: {
      goal: '진행도를 100까지 채우면 성공!',
      keys: ['left', 'up', 'down', 'right'], keysNote: '음식 위 방향키를 순서대로',
      rules: [['60초', '전체 제한시간 · 음식당 1.8초'], ['+10', '조합을 다 맞히면 냠!', 'good'], ['-10', '틀리면 그 음식은 놓쳐요', 'bad'], ['↓×7 →', '금지 음식은 버리기 · 실수하면 절반', 'warn']],
      result: { score: ['먹은 음식', '{n}개'], tip: '헷갈리면 오른쪽 조합표를 봐요' }, // 결과 카드 칩({n} = 점수)
    },
    successPopup: false,   // 성공하면 결과 팝업 없이 "성공!" 뒤 바로 복도로
    satietyOnSuccess: 100, // 포만도 20% → 100%(복도 장면에서 채워지는 연출)
  },
  {
    // 먹이 게임 직후의 탑뷰 복도(games/hall). 들어오면 먹이 게임 게이지가 포만도로 옮겨 가는 연출 → 끝의 문을 Space로 엽니다.
    id: 'hall', kind: 'explore', chapter: '02', title: '숙소 복도',
    satietyRush: true, // 들어올 때 포만도가 바로 전 값 → 지금 값으로 채워지는 연출
    opening: [me('후, 이제 좀 낫다.'), { speaker: '안내', text: '방향키나 W·A·S·D로 움직이고, 복도 끝 문 앞에서 Space를 눌러 여세요.' }],
    door: [me('아까 본 통장이 계속 걸리네.'), me('회사 쪽을 조금 더 확인해보자.')],
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 사무실',
    lines: [
      { speaker: '기니', text: '아직 사람이 남아 있네.', aside: '늦은 밤 — 사무실', look: 'corridor' },
      { speaker: '기니', text: '저쪽이 사장실인가.', aside: '사무실 안쪽', look: 'corridorSneak' },
      { speaker: '기니', text: '일단 거기부터 확인해보자.', look: 'corridorSneak' },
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
      { speaker: '기니', text: '드디어 왔네.', aside: '사장실 앞', look: 'bossDoor' },
      { speaker: '기니', text: '안에 뭐가 있는지 봐야겠어.', look: 'bossDoor' },
    ],
  },
];
