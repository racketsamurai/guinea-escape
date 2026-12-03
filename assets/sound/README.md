# 효과음 (BGM 제외)

지금은 파일이 없어서 모든 소리가 **임시 합성음**(삐·톡)으로 나옵니다. 파일을 만들면 아래처럼 바꿔 끼우면 됩니다.

## 파일 바꿔 끼우기

1. 이 폴더(`assets/sound/`)에 `이름.mp3`(또는 `.ogg`)로 넣습니다. 예: `ui-button.mp3`
2. [`sounds.js`](sounds.js)에서 그 이름의 `null`을 파일 이름으로 바꿉니다. 예: `'ui-button': 'ui-button.mp3',`
3. 새로고침. 못 불러오면 콘솔에 경고가 뜨고 임시 소리로 나옵니다.

## 파일 규칙

- 이름: 아래 표의 이름 그대로(소문자·하이픈). 확장자 `.mp3` 권장(`.ogg`도 됨).
- 길이: **0.5초 이하** 권장(`game-clear`·`game-fail`·`mystery-sting`만 1초 정도까지).
- 앞쪽 무음은 잘라 주세요(누르는 순간 바로 나야 함). 모노, 44.1kHz면 충분.
- 크기: 너무 크지 않게. 전체 음량은 `app/sound.js`의 `VOLUME`(0.6).

## 소리 목록

| 이름 | 언제 |
|---|---|
| `ui-talk-next` | 대화 넘김(대사 화면·이동 장면 대화창) |
| `ui-button` | 버튼 누름(확인·다시 도전·처음으로 등) |
| `ui-start` | 안내 카드 **시작하기**(Space·Enter도 같음) |
| `ui-popup` | 안내 카드 뜸 |
| `ui-type` | 이름 입력 한 글자 |
| `progress-up` | 진행도 게이지가 한 칸 오름(방: 물건 확인, 먹이: 음식 하나 +10) |
| `phone-open` | 휴대폰 화면 켜짐(프롤로그 첫 SNS, 방에서 휴대폰 살펴보기) |
| `phone-swipe` | 프롤로그 SNS 넘김 |
| `phone-message` | 매니저 메시지 |
| `guinea-step` | 기니 발소리(방·복도·길찾기에서 움직이는 동안 0.26초마다) |
| `target-near` | 노란 느낌표 물건·문 앞에 도착 |
| `interact` | 물건 살펴보기·복도 문 앞 Space |
| `bowl-empty` | 빈 밥그릇 살펴보기 |
| `door-open` | 문 열기(방 문 살펴보기, 복도 끝 문 열림) |
| `food-drop` | 먹이: 음식이 나옴 |
| `key-correct` | 먹이: 맞는 방향키 |
| `key-wrong` | 먹이: 틀린 방향키 |
| `eat-munch` | 먹이: 음식 하나 다 먹음. **사각사각** 갉아먹는 짧은 소리 여러 번 |
| `poison-hit` | 먹이: 금지 음식 실수(진행도 절반) |
| `food-miss` | 먹이: 시간 초과로 놓침 |
| `timer-warning` | 남은 시간 10초, 5·4·3·2·1초 |
| `satiety-whoosh` | 복도: 음식이 포만도 쪽으로 **슉** 날아감 |
| `satiety-fill` | 복도: 포만도에 **톡** 들어감(갈수록 높아짐) |
| `satiety-full` | 복도: '포만도 100%!' |
| `guard-step` | 길찾기: 경비원 발소리(작게, 0.6초마다) |
| `spotted` | 길찾기: 경비원에게 들킴 |
| `door-reach` | 길찾기: 사장실 문(느낌표) 도착 |
| `camera-flash` | 기자회견: 기자가 질문할 때 카메라 찰칵 |
| `choice-move` | 기자회견: 중립 질문 선택지 옮김 |
| `opinion-up` | 기자회견: 하트가 여론 게이지에 들어감(점점 높게) |
| `opinion-down` | 기자회견: 여론이 깎임 |
| `press-siren` | 기자회견: 불리 질문 비상 사태 |
| `letter-launch` | 기자회견: 질문 글자가 하나 떨어져 나옴 |
| `letter-hit` | 기자회견: 날아온 글자에 맞음 |
| `guinea-jump` | 기자회견: 기니 점프 |
| `press-shout` | 기자회견: "진짜 아닙니다!!!" |
| `game-clear` | 게임 성공. 먹이는 '성공!' 순간(팝업 없음), 길찾기는 성공 팝업. 음식 하나 먹은 소리와 다르게 크고 길게 |
| `game-fail` | 실패 결과 팝업 |
| `mystery-sting` | 마무리 장면 '문 너머의 비밀' 시작 |

## 코드에서 쓰기

```js
import { sound } from '../../app/sound.js';
sound.play('key-correct');                 // 바로
sound.play('progress-up', { delay: .2 });  // 0.2초 뒤
```

- 소리 연결 위치: 화면 전환·발소리·진행도·남은 시간·길찾기 결과는 `app/sound-hooks.js`, 먹이 키 입력·성공은 `games/seed/game.js`, 방 살펴보기·도착은 `games/room/game.js`, 복도 문은 `games/hall/game.js`, 포만도 채우기는 `games/hall/rush.js`.
- 연출 중이라 기니가 못 움직일 때는 게임이 `report({ still: true })`를 보내면 발소리가 멈춥니다.
- `sound.play(이름, { pitch: 1.2 })`처럼 높낮이를 바꿀 수 있어요(파일도 같이 적용).
- 게임이 끝날 때 `onFinish({ ..., sound: 'spotted' })`처럼 넣으면 그 소리를 냅니다.
- 브라우저는 첫 키·클릭 전엔 소리를 막습니다. 첫 입력 때 자동으로 켜집니다.
- **M 키** 또는 오른쪽 아래 **소리 켬/끔** 버튼으로 음소거(다음 접속에도 기억).
- 확인: 브라우저 콘솔에서 `guineaSound.history`(최근 호출 50개). 콘솔 '상세(Verbose)'를 켜면 `[sound] 이름`이 보입니다.
