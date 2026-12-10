// 효과음 목록: 이름 → 이 폴더(assets/sound/)의 파일 이름. 규칙은 assets/sound/README.md.
// 파일은 tools/sound/make-sfx.mjs가 숫자로 합성해 만듭니다(외부 소리 없음). null로 두면 app/sound.js의 임시 합성음(삐·톡)을 냅니다.
// 직접 만든·구한 파일로 바꾸려면 같은 이름으로 이 폴더에 넣으면 됩니다(.ogg면 여기 확장자도 바꾸기). 들어 보기: /tools/sound-board.html
export const SOUND_FILES = {
  // 공통 UI
  'ui-talk-next': 'ui-talk-next.mp3', // 대화 넘김
  'ui-button': 'ui-button.mp3', // 버튼 누름
  'ui-start': 'ui-start.mp3', // 안내 카드 '시작하기'(게임 출발)
  'ui-popup': 'ui-popup.mp3', // 안내 팝업 뜸
  'ui-type': 'ui-type.mp3', // 이름 입력 한 글자
  'progress-up': 'progress-up.mp3', // 진행도 게이지 오름(방: 물건 확인, 먹이: 음식 하나 완성 +10)
  // 휴대폰(프롤로그·기니 방)
  'phone-open': 'phone-open.mp3', // 휴대폰 화면 켜짐
  'phone-swipe': 'phone-swipe.mp3', // SNS 넘김
  'phone-message': 'phone-message.mp3', // 메시지 도착
  // 이동(기니 방·길찾기)
  'guinea-step': 'guinea-step.mp3', // 기니 발소리(이동 중 0.26초마다)
  'target-near': 'target-near.mp3', // 노란 느낌표 대상 앞에 도착(방 물건·복도 문)
  'interact': 'interact.mp3', // 물건 살펴보기·문 앞 Space
  'bowl-empty': 'bowl-empty.mp3', // 빈 밥그릇
  'door-open': 'door-open.mp3', // 문 열기(방 문, 복도 끝 문)
  // 먹이 게임
  'food-drop': 'food-drop.mp3', // 음식이 나옴
  'key-correct': 'key-correct.mp3', // 맞는 방향키
  'key-wrong': 'key-wrong.mp3', // 틀린 방향키
  'eat-munch': 'eat-munch.mp3', // 음식 하나 다 먹음(사각사각 갉아먹기)
  'poison-hit': 'poison-hit.mp3', // 금지 음식 실수
  'food-miss': 'food-miss.mp3', // 시간 초과로 놓침
  'timer-warning': 'timer-warning.mp3', // 남은 시간 10초, 5~1초
  // 숙소 복도: 포만도 채우기 연출
  'satiety-whoosh': 'satiety-whoosh.mp3', // 음식이 슉 날아감
  'satiety-fill': 'satiety-fill.mp3', // 포만도 게이지에 톡 들어감(점점 높아짐)
  'satiety-full': 'satiety-full.mp3', // 포만도 100%!
  // 길찾기
  'guard-step': 'guard-step.mp3', // 경비원 발소리(작게, 0.6초마다)
  'spotted': 'spotted.mp3', // 경비원에게 들킴
  'door-reach': 'door-reach.mp3', // 사장실 문 도착
  // 기자회견
  'camera-flash': 'camera-flash.mp3', // 기자가 질문할 때 카메라 찰칵
  'choice-move': 'choice-move.mp3', // 중립 질문 선택지 옮김
  'opinion-up': 'opinion-up.mp3', // 하트가 여론 게이지에 톡(점점 높게)
  'opinion-down': 'opinion-down.mp3', // 여론이 깎임
  'press-siren': 'press-siren.mp3', // 불리 질문: 비상 사태
  'letter-launch': 'letter-launch.mp3', // 질문 글자가 하나 떨어져 나옴
  'letter-hit': 'letter-hit.mp3', // 글자에 맞음
  'guinea-jump': 'guinea-jump.mp3', // 기니 점프
  'press-shout': 'press-shout.mp3', // "진짜 아닙니다!!!"
  // 결과·연출
  'game-clear': 'game-clear.mp3', // 게임 성공(먹이 '성공!' 순간, 길찾기 성공 팝업)
  'game-fail': 'game-fail.mp3', // 실패 팝업
  'mystery-sting': 'mystery-sting.mp3', // 문 너머의 비밀(마무리 장면 시작)
  // 기니 목소리
  'guinea-wheek': 'guinea-wheek.mp3', // 홈 화면 기니를 눌렀을 때 '휘익 휘익'
  'guinea-chirp': 'guinea-chirp.mp3', // 기니 말풍선(기자회견에서 답할 때·타자 성공) '삐약삐약'
  'key-clack': 'key-clack.mp3', // 기자회견 타자 한 글자(기계식 키보드)
};

export const SOUND_NAMES = Object.keys(SOUND_FILES);
export const soundPath = (file) => `./assets/sound/${file}`;
