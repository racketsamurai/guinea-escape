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
| `ui-button` | 버튼 누름(시작하기·확인·다시 도전 등) |
| `ui-popup` | 게임 안내 팝업 뜸 |
| `ui-type` | 이름 입력 한 글자 |
| `objective-update` | 기니 방 '할 일' 바뀜 |
| `phone-open` | 휴대폰 화면 켜짐(프롤로그 첫 SNS, 방에서 휴대폰 살펴보기) |
| `phone-swipe` | 프롤로그 SNS 넘김 |
| `phone-message` | 매니저 메시지 |
| `guinea-step` | 기니 발소리(방·길찾기에서 움직이는 동안 0.26초마다) |
| `interact` | 방 물건 살펴보기(Space) |
| `bowl-empty` | 빈 밥그릇 살펴보기 |
| `door-open` | 방 문 살펴보기 |
| `food-drop` | 먹이 게임: 음식이 나옴 |
| `key-correct` | 먹이 게임: 맞는 방향키 |
| `key-wrong` | 먹이 게임: 틀린 방향키 |
| `eat-munch` | 먹이 게임: 다 먹음 |
| `energy-up` | 먹이 게임: ENERGY +10(`eat-munch` 바로 뒤) |
| `poison-hit` | 먹이 게임: 금지 음식 실수(ENERGY 절반) |
| `food-miss` | 먹이 게임: 시간 초과로 놓침 |
| `timer-warning` | 남은 시간 10초, 5·4·3·2·1초 |
| `guard-step` | 길찾기: 경비원 발소리(작게, 0.6초마다) |
| `spotted` | 길찾기: 경비원에게 들킴 |
| `door-reach` | 길찾기: 사장실 문 도착 |
| `game-clear` | 성공 결과 팝업 |
| `game-fail` | 실패 결과 팝업 |
| `mystery-sting` | 마무리 장면 '문 너머의 비밀' 시작 |

## 코드에서 쓰기

```js
import { sound } from '../../app/sound.js';
sound.play('key-correct');                 // 바로
sound.play('energy-up', { delay: .15 });   // 0.15초 뒤
```

- 소리 연결 위치: 화면 전환·이동·남은 시간·길찾기 결과는 `app/sound-hooks.js`, 먹이 키 입력은 `games/seed/game.js`, 방 살펴보기는 `games/room/game.js`.
- 게임이 끝날 때 `onFinish({ ..., sound: 'spotted' })`처럼 넣으면 그 소리를 냅니다.
- 브라우저는 첫 키·클릭 전엔 소리를 막습니다. 첫 입력 때 자동으로 켜집니다.
- **M 키** 또는 오른쪽 아래 **소리 켬/끔** 버튼으로 음소거(다음 접속에도 기억).
- 확인: 브라우저 콘솔에서 `guineaSound.history`(최근 호출 50개). 콘솔 '상세(Verbose)'를 켜면 `[sound] 이름`이 보입니다.
