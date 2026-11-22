// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(room, seed, maze)는 유지합니다.
// kind: story = 대사 화면, game = 안내 → 게임 → 결과, explore = 조감도로 돌아다니며 물건 앞에서 대화(games/room)
const me = (text) => ({ speaker: '기니', text });
export const storySteps = [
  {
    id: 'room', kind: 'explore', chapter: '01', title: '기니의 방',
    // 대사 묶음: [ ... ] = 이동 화면 대화창, { closeup: true, lines: [ ... ] } = 확대 일러스트 대사(대사 화면과 같은 연출)
    opening: { closeup: true, lines: [me('아… 몇 시지?'), me('……? 잠깐, 내 손이 왜 이래?')] }, // 들어오자마자(확대)
    guide: [{ speaker: '안내', text: '방을 둘러보며 지금 상황을 파악해보세요.' }, { speaker: '안내', text: '방향키로 움직이고, 물건 가까이에서 Space를 눌러 살펴보세요.' }],    // 이어서 조작 안내
    required: ['phone', 'bowl'], // 이 둘을 살펴봐야 문이 열립니다
    spots: {
      mirror: { closeup: true, lines: [me('뭐야… 이게 나야?'), me('잠깐, 어제 보던 기니잖아. 설마 나 지금 부자인 건가?')] },
      phone: [{ speaker: '휴대폰', text: '잔액 32,000원 · 최근 정산 8,400원' }, me('뭐야… 이게 다야?'), { speaker: '매니저', text: '내일 촬영 6시. 식사는 각자 해결.' }],
      bowl: [me('밥그릇이 텅 비었네.'), me('잠깐… 나 밥도 제대로 못 먹고 있었던 거야?')],
      doorLocked: [me('뭘 더 확인해야 하지?')],
      door: { closeup: true, lines: [me('진짜 내가 어제 보던 그 기니가 된 거네.'), me('돈도 없고, 밥도 제대로 못 먹고 있었네. 대체 무슨 일이 있었던 거야?'), me('사장실에 가보면 뭔가 알 수 있지 않을까?'), me('배고프다… 일단 뭐라도 먹고 가자.')] },
    },
  },
  {
    id: 'seed', kind: 'game', chapter: '02', title: '한 입의 용기',
    subtitle: '커맨드로 먹이를 먹고 ENERGY를 채워요.',
    instruction: '음식에 표시된 방향키를 순서대로 입력하세요. 금지 음식은 ↓ 7번 후 →!',
    detail: '음식당 1.8초 · 제한시간 60초 · 정상 음식 +10 ENERGY · 금지 음식 실수 시 ENERGY 절반 감소',
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 복도',
    lines: [
      { speaker: '기니', text: '후… 이제 좀 살겠다. 사장실로 가보자.', aside: '늦은 밤, 복도는 조용하다.' },
      { speaker: '기니', text: '복도 끝이 사장실이야. 들키지 않게 가자.', aside: '복도 끝, 불이 켜진 사장실이 보인다.' },
    ],
  },
  {
    id: 'maze', kind: 'game', chapter: '04', title: '사장실로 가는 길',
    subtitle: '복도를 지나 오른쪽 위 사장실로 향해요.',
    instruction: '방향키 또는 W·A·S·D로 기니를 움직여요.',
    detail: '제한 시간 25초 · 빛나는 사장실 문에 도착하면 성공.',
  },
  {
    id: 'outro', kind: 'story', chapter: '05', title: '문 너머의 비밀',
    lines: [
      { speaker: '기니', text: '드디어 도착했어. 이제 내 계약서를 확인할 차례야.', aside: '이야기는 다음 장면으로 이어집니다.' },
    ],
  },
];
