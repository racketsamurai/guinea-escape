# 소리(효과음 + 배경음악)

**들어 보기:** `npm run dev` → http://127.0.0.1:4180/tools/sound-board.html (새 소리·옛 임시 소리 비교, BGM 재생, 메인 테마 고르기)

모든 소리는 `tools/sound/`의 코드가 숫자로 합성해 만든 파일이에요(외부 소리·샘플 없음 → 저작권 걱정 없음).
- 효과음 41개: `assets/sound/<이름>.mp3` ← `tools/sound/make-sfx.mjs`
- 배경음악 8곡: `assets/sound/bgm/<곡>.ogg`(끊김 없이 반복) ← `tools/sound/make-bgm.mjs`, 목록·장면 배치 `bgm.js`
- 다시 만들기에는 Node와 **ffmpeg**가 필요해요(게임 실행에는 필요 없음).

## 고치는 법

| 하고 싶은 것 | 어떻게 |
|---|---|
| 효과음 하나 다시 다듬기 | `tools/sound/make-sfx.mjs`의 `SFX['이름']` 숫자(높이 f·길이 d·크기 v 등)를 바꾸고 `node tools/sound/make-sfx.mjs 이름` |
| 효과음을 다른 파일로 바꾸기 | 같은 이름으로 이 폴더에 덮어쓰기(.ogg면 `sounds.js` 확장자도). 길이 0.5초 이하, 앞 무음 없이, 모노 44.1kHz |
| 옛 임시 소리로 되돌리기 | `sounds.js`에서 그 이름을 `null`로 |
| 장면 BGM 바꾸기 | `bgm.js`의 `SCENE_BGM`(`null` = 음악 없음) |
| 메인 테마 정하기 | 사운드 보드에서 골라 들어 보고, 정해지면 `bgm.js`의 `DEFAULT_THEME`을 바꾸기(보드 선택은 그 브라우저에만 저장) |
| 곡 자체 고치기 | `make-bgm.mjs`의 악보(16분음표 한 칸씩)를 고치고 `node tools/sound/make-bgm.mjs 곡id` |
| 크기 | 효과음 전체 `app/sound.js` `VOLUME`(0.6), BGM `MUSIC_VOLUME`(0.5, 효과음 크기에 곱함). 성공·실패·두둥·들킴 때는 BGM이 잠깐 작아짐(`DUCK`) |

## 배경음악 후보

| 곡 id | 제목 | 느낌 | 쓰는 장면 |
|---|---|---|---|
| `theme-a` | 기니 테마 A — 통통 행진 (128bpm) | 밝고 통통 튀는 행진. 음 끝을 살짝 끌어올려 기니 '휘익' 느낌 | **메인 테마 후보**(기본값): 홈·프롤로그 |
| `theme-b` | 기니 테마 B — 오르골 왈츠 (132bpm, 3박) | 오르골처럼 동글동글, 차분하게 귀여움 | 메인 테마 후보 |
| `theme-c` | 기니 테마 C — 팝콘 셔플 (112bpm) | 기분 좋아 폴짝(팝콘) 뛰는 옥타브 점프 + 스윙 | 메인 테마 후보 |
| `cozy` | 기니의 방 — 아침 햇살 (92bpm) | 느긋한 아르페지오 | 01 기니의 방, 02 숙소 복도 |
| `munch` | 한 입의 용기 — 오물오물 챌린지 (150bpm) | 빠르고 신나게 | 02 한 입의 용기 |
| `sneak` | 살금살금 — 사무실 잠입 (104bpm) | 발끝으로 걷는 짧은 베이스 | 03 조용한 사무실, 04 길찾기, 06 사장실 조사, 07 증거 |
| `press` | 긴급 기자회견 (136bpm) | 긴장되지만 씩씩하게 | 08 기자회견 |
| `ending` | 새로운 시작 (84bpm) | 따뜻한 마무리 | 09 에필로그, 끝 화면 |

05 '문 너머의 비밀'은 음악 없이 `mystery-sting`(두둥…)만 나와요.

## 만들 때 참고한 것

- **기니피그 울음**: 휘익(wheek, 밥을 기대하거나 부를 때 높게 올라가는 휘파람), 쭛(chut, 탐색하며 만족할 때 짧고 낮은 소리), 그르르(purr), 팝콘(popcorning, 기분 좋아 폴짝). → 기니 목소리(`guinea-wheek`, `ui-start` 끝, 성공·실패·들킴·"진짜 아닙니다!!!"), 살펴보기 '뿍'(`interact`), 점프 '뿅'(`guinea-jump`)
- **sfxr식 레트로 효과음**: Pickup·Jump·Hit·Blip 틀 — 높이가 미끄러지고 짧게 사라지는 소리
- **아늑한 게임 음악**: 너무 빠르지 않게(60~100bpm), 사각파 주선율 한 줄 + 부드러운 아르페지오, 오래 들어도 덜 피곤하게 덜어내기. 메인 테마·게임 곡은 더 빠르고 통통 튀게.

## 효과음 목록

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
| `guinea-wheek` | 홈 화면 기니를 눌렀을 때 '휘익 휘익'(새로 추가) |

## 코드에서 쓰기

```js
import { sound } from '../../app/sound.js';
sound.play('key-correct');                 // 바로
sound.music('cozy');                       // 배경음악(같은 곡이면 이어서, null이면 끔)
sound.play('progress-up', { delay: .2 });  // 0.2초 뒤
```

- 소리 연결 위치: 화면 전환·발소리·진행도·남은 시간·길찾기 결과는 `app/sound-hooks.js`, 먹이 키 입력·성공은 `games/seed/game.js`, 방 살펴보기·도착은 `games/room/game.js`, 복도 문은 `games/hall/game.js`, 포만도 채우기는 `games/hall/rush.js`.
- 연출 중이라 기니가 못 움직일 때는 게임이 `report({ still: true })`를 보내면 발소리가 멈춥니다.
- `sound.play(이름, { pitch: 1.2 })`처럼 높낮이를 바꿀 수 있어요(파일도 같이 적용).
- 게임이 끝날 때 `onFinish({ ..., sound: 'spotted' })`처럼 넣으면 그 소리를 냅니다.
- 브라우저는 첫 키·클릭 전엔 소리를 막습니다. 첫 입력 때 자동으로 켜집니다.
- **M 키** 또는 오른쪽 아래 **소리 켬/끔** 버튼으로 음소거(다음 접속에도 기억).
- 확인: 브라우저 콘솔에서 `guineaSound.history`(최근 호출 50개). 콘솔 '상세(Verbose)'를 켜면 `[sound] 이름`이 보입니다.
