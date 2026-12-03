// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(room, seed, hall, maze, press)는 유지합니다.
// kind: story = 대사 화면, game = 안내 → 게임 → 결과, explore = 조감도로 돌아다니며 물건 앞에서 대화(games/room·games/hall)
// successPopup: false = 성공 결과 팝업 없이 바로 다음 장면, satietyOnSuccess = 성공하면 포만도(app/satiety.js)가 이 값이 됨
// look: 그 대사에서 보일 그림 구성(배경·표정·소품·휴대폰 화면). 이름 목록과 배치는 story/looks.js.
//       look이 없는 대사는 같은 묶음의 바로 앞 look을 이어서 씁니다.
const me = (text, look) => ({ speaker: '기니', text, ...(look && { look }) });
export const storySteps = [
  {
    // 프롤로그(scenes.md 0-3·0-4). 이름 입력이 생기기 전까지 화자는 '나'
    id: 'prologue', kind: 'story', chapter: '00', title: '슈퍼스타 기니',
    lines: [
      { speaker: 'SNS', text: '기니, ○○ 브랜드의 새로운 얼굴이 되다!', aside: '늦은 밤 — 침실', look: 'snsAd' },
      { speaker: 'SNS', text: '기니 첫 단독 팬미팅, 전석 매진!', look: 'snsFan' },
      { speaker: 'SNS', text: '기니, 새 예능 프로그램 고정 출연 확정!', look: 'snsVariety' },
      { speaker: 'SNS', text: '올해의 스타상 수상 — 기니', look: 'snsAward' },
      { speaker: '나', text: '와… 기니 진짜 잘나가네. 저 정도면 돈도 엄청 벌겠지?', look: 'scroll' },
      { speaker: '나', text: '저렇게 살면 어떤 느낌일까?', look: 'asleep' },
    ],
  },
  {
    id: 'room', kind: 'explore', chapter: '01', title: '기니의 방',
    // 대사 묶음: [ ... ] = 이동 화면 대화창, { closeup: true, lines: [ ... ] } = 확대 일러스트 대사(대사 화면과 같은 연출)
    opening: { closeup: true, lines: [me('아… 몇 시지?', 'wake'), me('……? 잠깐, 내 손이 왜 이래?', 'paws')] }, // 들어오자마자(확대)
    guide: [{ speaker: '안내', text: '방을 둘러보며 지금 상황을 파악해보세요.' }, { speaker: '안내', text: '[!] 표시된 물건 가까이에서 [Space]를 눌러 확인하세요.' }],
    required: ['mirror', 'phone', 'bowl'],
    sequence: ['mirror', 'phone', 'bowl'],
    objectives: { mirror: '거울을 확인해보자', phone: '휴대폰을 확인해보자', bowl: '방을 조금 더 살펴보자', door: '문으로 나가자' },
    spots: {
      mirror: { closeup: true, lines: [me('뭐야… 이게 나야?', 'mirror'), me('이 얼굴… 어제 보던 그 기니잖아.', 'mirrorCalm'), me('…말도 안 돼. 나 지금 그 기니야.', 'mirrorCalm')] },
      phone: [{ speaker: '휴대폰', text: '잔액 32,000원 · 최근 정산 8,400원', look: 'bank' }, me('잠깐… 3만 2천 원?'), me('어제 그렇게 잘나가 보였는데… 이게 전부라고?'), { speaker: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.', look: 'managerMsg' }, me('식사는 각자 해결… 그럼 밥은 어디 있지?')],
      bowl: [me('…비어 있네.'), me('잠깐, 먹을 건 진짜 하나도 없는 거야?')],
      doorLocked: [me('뭘 더 확인해야 하지?')],
      door: { closeup: true, lines: [me('정산도 이상하고, 먹을 것도 없고…', 'realize'), me('사장이라면 뭔가 알고 있겠지.', 'doubt'), me('사장실에 가서 직접 확인해보자.', 'night'), me('…근데 배고프다. 뭐라도 먹고 가야겠어.', 'hungry')] },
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
    opening: [me('후… 이제 좀 낫다.'), { speaker: '안내', text: '방향키나 W·A·S·D로 움직이고, 복도 끝 문 앞에서 Space를 눌러 여세요.' }],
    door: [me('사장실을 찾으려면 이쪽으로 가야겠지.'), me('들어가 보자.')],
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 사무실',
    lines: [
      { speaker: '기니', text: '…아직 사람이 남아 있네.', aside: '늦은 밤 — 사무실', look: 'corridor' },
      { speaker: '기니', text: '저기가 사장실인가 봐. 들키면 안 되겠어.', aside: '사무실 안쪽', look: 'corridorSneak' },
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
    opening: [{ speaker: '기니', text: '사장실이네. 중요한 자료가 분명 여기 있을 거야.' }],
    guide: [{ speaker: '안내', text: '[!]가 뜬 물건 가까이에서 Space를 눌러 조사하세요. 방향키로 움직이고, 금고에서는 방향키로 숫자를 골라 Space로 입력해요.' }],
    complete: [
      me('정산 원본이랑 계약서까지 챙겼어.'),
      me('이제 내가 확인한 사실을 밖에 알려야 해.'),
    ],
    spots: {
      memo: [{ speaker: '기니', text: '“금고 비밀번호는 기니의 데뷔일 네 자리.” 날짜를 알아내야겠어.' }],
      calendar: [{ speaker: '기니', text: '달력에 10월 4일이 표시돼 있어. 기니 데뷔일인가?' }],
      trophy: [{ speaker: '기니', text: '데뷔 기념 트로피네. 명판에도 10.04라고 적혀 있어.' }, me('네 자리로 바꾸면 1004겠어.')],
      bookcase: [{ speaker: '기니', text: '책장 밑에 끌린 자국이 있어. 옆으로 밀어보자.' }],
      safe: [{ speaker: '기니', text: '금고 키패드야. 단서에서 알아낸 네 자리 숫자를 입력해보자.' }],
      safeWrong: [{ speaker: '기니', text: '열리지 않아. 단서를 다시 생각해보자.' }],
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
        { speaker: '기니', text: '사장 일기네. “기니 정산금으로 람보르기니 계약 완료!”' },
        me('잠깐, 기니 돈으로 산 차를 자랑하는 거야?'),
      ],
      car: [
        { speaker: '기니', text: '이 차가 일기에 적힌 람보르기니인가 봐. 열쇠까지 놓여 있네.' },
        me('기니는 밥도 제대로 못 먹는데 사장은 새 차라니…'),
      ],
    },
  },
  {
    id: 'office-evidence', kind: 'story', chapter: '07', title: '증거를 손에 쥐다',
    lines: [
      me('정산 원본, 내부 메모, 부당계약서까지 확인했어.'),
      me('기니가 제대로 알 수 없게 해놓고, 돈은 사장 마음대로 쓴 거야.'),
      me('내가 직접 본 사실을 알려야겠어.'),
    ],
  },
  {
    // 기자회견(games/press). 사장실 조사에서 증거를 챙긴 뒤(office-evidence) 마지막 장면입니다.
    // 질문·답·점수는 games/press/round.js. 실패해도 처음으로 안 돌아가고 여론만 바뀝니다(결과 점수 = 최종 여론).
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
];
