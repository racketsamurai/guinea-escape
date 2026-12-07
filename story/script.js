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
      { speaker: 'SNS', text: '광고·예능·화보까지… 기니, 하루 6개 일정 소화', aside: '늦은 밤 — 침실', look: 'snsVariety' },
      { speaker: 'SNS', text: '기니, 동물 스타 브랜드평판 1위!', look: 'snsAd' },
      { speaker: 'SNS', text: '기니 첫 단독 팬미팅, 전석 매진!', look: 'snsFan' },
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
    opening: { closeup: true, lines: [me('아, 몇 시지?', 'wake'), me('잠깐, 내 손이 왜 이래?', 'paws')] },
    guide: [{ speaker: '안내', text: '방을 둘러보며 지금 상황을 파악해보세요.' }, { speaker: '안내', text: '[!] 표시된 물건 가까이에서 [Space]를 눌러 확인하세요.' }],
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
  {
    id: 'office-investigation', kind: 'explore', chapter: '06', title: '사장실 조사',
    opening: [{ speaker: '기니', text: '사장실이네. 여기 안에 뭐가 있는지 확인해보자.' }],
    guide: [{ speaker: '안내', text: '[!]가 뜬 물건 가까이에서 Space를 눌러 조사하세요. 방향키로 움직이고, 금고에서는 방향키로 숫자를 골라 Space로 입력해요.' }],
    complete: [
      me('확인할 건 다 봤어.'),
      me('정산 원본이랑 내부 메모는 챙기자.'),
    ],
    spots: {
      memo: [{ speaker: '기니', text: '“금고 비밀번호는 기니의 데뷔일 네 자리.”' }, me('데뷔일을 찾아보자.')],
      calendar: [{ speaker: '기니', text: '10월 4일. 기니 데뷔 기념 촬영이라고 적혀 있네.' }],
      trophy: [{ speaker: '기니', text: '여기도 10.04라고 적혀 있네.' }, me('그럼 10월 4일이 맞아.'), me('네 자리면 1004겠네.')],
      bookcase: [{ speaker: '기니', text: '잠깐. 이 책장, 움직인 흔적이 있잖아.' }, me('옆으로 밀어보자.')],
      safe: [{ speaker: '기니', text: '아까 찾은 날짜를 넣어보자.' }],
      safeWrong: [{ speaker: '기니', text: '아닌가? 단서를 다시 확인해보자.' }],
      safeOpened: [{ speaker: '기니', text: '열렸다.' }],
      settlement: [
        { speaker: '기니', text: '2만 260원?' },
        me('아까 통장에 찍혀 있던 금액이잖아.'),
        me('이렇게 많이 일했는데 정산금이 2만 260원이라고?'),
      ],
      management: [
        { speaker: '기니', text: '“기니에게 세부 정산 내역 전달하지 않음.”' },
        me('세부 내역을 아예 안 알려줬네.'),
        me('기니가 관심이 없었던 게 아니야. 알아보려고 해도 제대로 알려주지 않았던 거야.'),
      ],
      contract: [
        { speaker: '기니', text: '계약서도 있네.' },
        me('이것만 보고 지금 바로 문제라고 단정할 수는 없겠어.'),
      ],
      diary: [
        { speaker: '기니', text: '사장 일기네.' },
        me('지금 확인하려는 정산 문제와는 직접 관련 없어 보여.'),
      ],
      car: [
        { speaker: '기니', text: '차 사진이랑 열쇠가 있네.' },
        me('이것만으로는 아무것도 단정할 수 없어.'),
      ],
    },
  },
  {
    id: 'office-evidence', kind: 'story', chapter: '07', title: '증거를 손에 쥐다',
    lines: [
      me('기니는 계속 일했는데, 정산은 제대로 알 수도 없었던 거네.'),
      me('이대로 두면 계속 똑같겠지.'),
      me('그럼 내가 말해야겠다.'),
      me('기니 대신, 내가 직접 본 걸.'),
      me('일단 여기서 나가자.'),
      { speaker: 'SNS', text: '이번 정산으로 받은 돈은 20,260원. 제가 번 돈은 어디로 갔을까요? 직접 공개하겠습니다.' },
      { speaker: '속보', text: '“정산금 2만260원” 기니, 직접 자료 공개 예고' },
    ],
  },
  {
    // 기자회견(games/press). 질문·답·점수는 현재 구현을 유지하고, 앞뒤 스토리만 최신 흐름에 맞춥니다.
    id: 'press', kind: 'game', chapter: '08', title: '긴급 기자회견',
    subtitle: '기자들의 질문에 답해 여론을 기니 편으로 돌려요.',
    instruction: '파랑은 타이핑, 노랑은 골라서 Space, 빨강은 날아오는 글자 피하기!',
    detail: '3라운드 · 기자 3명 · 여론 40에서 시작',
    brief: {
      goal: '질문에 잘 답해서 여론을 기니 편으로!',
      keys: ['left', 'up', 'down', 'right', 'Space'], keysNote: '고르기·이동·점프',
      rules: [['파랑', '말풍선 글자를 그대로 타이핑 · 15초', 'info'], ['노랑', '방향키로 답을 골라 Space', 'warn'], ['빨강', '날아오는 글자 피하기 · ↑ 점프', 'bad'], ['여론', '실패해도 계속 · 여론만 오르내려요']],
      result: { score: ['최종 여론', '{n}점'] },
    },
  },
  {
    id: 'epilogue', kind: 'story', chapter: '09', title: '그 후',
    lines: [
      { speaker: 'SNS', text: '누가 하루만 나 대신 살아줬으면 좋겠다.' },
      { speaker: '나', text: '어?', look: 'humanRoom' },
      { speaker: '나', text: '돌아왔네.', look: 'humanRoom' },
      { speaker: '속보', text: '기니, 정산 자료 공개…소속사 해명 요구 이어져', look: 'scroll' },
      { speaker: 'SNS', text: '그동안 이상하다고만 생각했다.', look: 'scroll' },
      { speaker: 'SNS', text: '이제야 이유를 알았다.', look: 'scroll' },
      { speaker: '나', text: '기니도 알게 됐네.', look: 'scroll' },
      { speaker: '나', text: '다행이다.', look: 'scroll' },
      { speaker: '안내', text: '몇 달 후', look: 'scroll' },
      { speaker: 'SNS', text: '기니대학교, 오늘 개교합니다.', look: 'scroll' },
      { speaker: '나', text: '기니대학교?', look: 'scroll' },
      { speaker: 'SNS', text: '이번에는 내가 누군가를 도울 차례.', look: 'scroll' },
      { speaker: '나', text: '잘됐네.', look: 'scroll' },
    ],
  },
];
