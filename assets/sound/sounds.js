// 효과음 목록: 이름 → 이 폴더(assets/sound/)의 파일 이름. 규칙은 assets/sound/README.md.
// null = 아직 파일 없음 → app/sound.js가 임시 합성음(삐·톡)을 냅니다(없는 파일을 불러 콘솔 404가 나지 않게).
// 파일을 만들면 이 폴더에 넣고 null 대신 파일 이름을 적으세요. 예) 'ui-button': 'ui-button.mp3',
export const SOUND_FILES = {
  // 공통 UI
  'ui-talk-next': null,     // 대화 넘김
  'ui-button': null,        // 버튼 누름
  'ui-start': null,         // 안내 카드 '시작하기'(게임 출발)
  'ui-popup': null,         // 안내 팝업 뜸
  'ui-type': null,          // 이름 입력 한 글자
  'progress-up': null,      // 진행도 게이지 오름(방: 물건 확인, 먹이: 음식 하나 완성 +10)
  // 휴대폰(프롤로그·기니 방)
  'phone-open': null,       // 휴대폰 화면 켜짐
  'phone-swipe': null,      // SNS 넘김
  'phone-message': null,    // 메시지 도착
  // 이동(기니 방·길찾기)
  'guinea-step': null,      // 기니 발소리(이동 중 0.26초마다)
  'target-near': null,      // 노란 느낌표 대상 앞에 도착(방 물건·복도 문)
  'interact': null,         // 물건 살펴보기·문 앞 Space
  'bowl-empty': null,       // 빈 밥그릇
  'door-open': null,        // 문 열기(방 문, 복도 끝 문)
  // 먹이 게임
  'food-drop': null,        // 음식이 나옴
  'key-correct': null,      // 맞는 방향키
  'key-wrong': null,        // 틀린 방향키
  'eat-munch': null,        // 음식 하나 다 먹음(사각사각 갉아먹기)
  'poison-hit': null,       // 금지 음식 실수
  'food-miss': null,        // 시간 초과로 놓침
  'timer-warning': null,    // 남은 시간 10초, 5~1초
  // 숙소 복도: 포만도 채우기 연출
  'satiety-whoosh': null,   // 음식이 슉 날아감
  'satiety-fill': null,     // 포만도 게이지에 톡 들어감(점점 높아짐)
  'satiety-full': null,     // 포만도 100%!
  // 길찾기
  'guard-step': null,       // 경비원 발소리(작게, 0.6초마다)
  'spotted': null,          // 경비원에게 들킴
  'door-reach': null,       // 사장실 문 도착
  // 기자회견
  'camera-flash': null,     // 기자가 질문할 때 카메라 찰칵
  'choice-move': null,      // 중립 질문 선택지 옮김
  'opinion-up': null,       // 하트가 여론 게이지에 톡(점점 높게)
  'opinion-down': null,     // 여론이 깎임
  'press-siren': null,      // 불리 질문: 비상 사태
  'letter-launch': null,    // 질문 글자가 하나 떨어져 나옴
  'letter-hit': null,       // 글자에 맞음
  'guinea-jump': null,      // 기니 점프
  'press-shout': null,      // "진짜 아닙니다!!!"
  // 결과·연출
  'game-clear': null,       // 게임 성공(먹이 '성공!' 순간, 길찾기 성공 팝업)
  'game-fail': null,        // 실패 팝업
  'mystery-sting': null,    // 문 너머의 비밀(마무리 장면 시작)
};

export const SOUND_NAMES = Object.keys(SOUND_FILES);
export const soundPath = (file) => `./assets/sound/${file}`;
