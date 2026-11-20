// 윤정: 문구·화자·장면 순서는 여기서 수정합니다. 게임 id(seed, maze)는 유지합니다.
export const storySteps = [
  {
    id: 'intro', kind: 'story', chapter: '01', title: '낯선 아침',
    lines: [
      { speaker: '기니', text: '잠깐… 내가 기니피그가 됐다고?', aside: '슈퍼스타의 하루가 시작됐다. 통장 잔고만 빼고.' },
      { speaker: '기니', text: '내 계약서부터 찾아봐야겠어. 하지만 그 전에… 배가 너무 고파.', aside: '탈출도 일단 먹고 나서.' },
    ],
  },
  {
    id: 'seed', kind: 'game', chapter: '02', title: '한 입의 용기',
    subtitle: '커맨드로 먹이를 먹고 ENERGY를 채워요.',
    instruction: '음식 아래의 방향키를 순서대로 입력해요. 금지 음식은 ↓ 7번 후 → 1번!',
    detail: '음식당 약 1.8초 · 전체 60초 · 정상 음식 +10 · 금지 음식 실수 시 절반 감소',
  },
  {
    id: 'bridge', kind: 'story', chapter: '03', title: '조용한 복도',
    lines: [
      { speaker: '기니', text: '이제 좀 살 것 같네. 사장실에 내 계약서가 있을 거야.', aside: '아무도 없는 복도. 작은 발걸음이 시작된다.' },
      { speaker: '기니', text: '복도를 따라가면 사장실이 나와. 들키지 않게 움직이자.', aside: '이곳의 주인공은, 오늘부터 나.' },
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
