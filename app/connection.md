# 게임은 이 규칙으로 연결해요

**p5.js 2.4.0 한 개, 캔버스 한 개(화면 960×540, 게임 코드 좌표 640×360을 1.5배 확대).** 공통 코드가 장면을 바꾸고 게임은 종료 결과만 돌려준다. 팀원이 각각 새로운 `setup()`, `draw()`, `createCanvas()`를 추가하지 않는다.

**화면은 16:9이고 창을 꽉 채운다.** 게임은 640×360 전체를 끝까지 그린다(빈 테두리를 남기지 않는다). 중요한 것은 가장자리 16px(화면 기준 24px) 안쪽에 두고, 공통 상단 표시를 쓰는 게임은 위쪽 48px(화면 기준 72px)에 길·목적지를 두지 않는다. 게임 코드 숫자는 640 좌표, 디자인 문서 숫자는 960 화면 기준이다. 크기·간격·색은 [화면 디자인 규칙](../docs/design/화면_디자인_규칙.md)과 `app/game-theme.js` 값을 쓴다.

## 각자 바꿀 파일

- 대환: `games/seed/game.js`의 `createSeedGame(ctx)`.
- 다희: `games/maze/game.js`의 `createMazeGame(ctx)`.
- 기니 방(조감도 이동 장면): `games/room/game.js`의 `createRoomScene(ctx)`. 공통 대화창 모양은 `app/ui.css`가 그린다. `kind: 'explore'` 단계는 안내·결과 팝업 없이 바로 시작하고, 성공하면 다음 장면으로 넘어간다. 대사는 `story/script.js`의 `room` 단계에서, 대화창은 `report({ talk })`로 공통 화면이 그린다. 말하기 키는 Space·Enter·E(단발 명령 `act`), 터치는 `말하기` 버튼.
- 숙소 복도(조감도 이동 장면, 먹이 게임 바로 다음): `games/hall/game.js`의 `createHallScene(ctx)`. 들어오면 포만도 채우기 연출(`games/hall/rush.js`), 끝의 문 앞에서 Space로 열면 다음 장면.
- 왼쪽 위 공통 게이지(옛 할 일 막대 대신): 진행도·포만도·남은 시간을 `app/main.js`가 `app/gauge.js`의 `drawHud`로 그린다. 게임은 `report({ progress, seconds, satiety? })`로 값을 알린다. 먹이 게임은 제외.
- 포만도: `app/satiety.js`(20% 시작). 값은 `flow.getState().satiety`, 게임에는 `ctx.satiety`·`ctx.satietyFrom`(바로 전 값)으로 전달. 단계에 `satietyOnSuccess`를 적으면 성공 시 그 값이 되고, `successPopup: false`면 성공 결과 팝업 없이 다음 장면.
- 이름과 내보내기(export)는 유지하고 함수 내부를 실제 게임으로 교체한다.

```js
export function createMazeGame({ p, assets, width, height, onFinish, report }) {
  return {
    start() {
      // 새 게임 시작. 점수·시간·위치·배열 등 전부 초기화.
    },
    update(dt, input) {
      // dt: 지난 시간(초). input.x, input.y: -1 / 0 / 1.
      // 예: x += input.x * 150 * dt;
      // 종료할 때: onFinish({ success: true, score: 10, reason: '사장실 도착!' });
      // 실패할 때: onFinish({ success: false, score: 0, reason: '시간 초과' });
    },
    draw() {
      // p.image(...), p.rect(...) 등 공통 p5 인스턴스로 화면 그리기.
    },
    dispose() {
      // 별도 타이머·이벤트·소리를 만들었다면 여기서 정리.
    },
  };
}
```

## 공통으로 받는 것

| 이름 | 쓰임 |
|---|---|
| `p` | 공통 p5 인스턴스. p.image, p.fill 등 사용 |
| `width`, `height` | 게임 코드 좌표 640×360. 공통 틀이 1.5배(960×540)로 확대. 그림 PNG는 960 기준 크기로 받아 코드에서 2/3 크기로 그린다 |
| `assets` | 공통으로 불러온 이미지. 경로는 `assets/manifest.js`에서 관리 |
| `onFinish(result)` | `success` 필수, `score`·`reason` 선택. 게임이 다음 장면을 직접 열지 않음 |
| `report(status)` | 공통 상단 표시. `{ label, value, seconds, progress }`, progress는 0~1(막대), seconds가 0이면 시간 칸을 비운다. 조감도 장면은 `talk: { speaker, text, index, total, mode }`로 공통 대화창을 띄운다(mode `closeup`이면 확대 일러스트) |

시간은 가능하면 update의 dt로 계산한다. 이동 입력은 input.x/y를 사용한다. 게임마다 document/window 키 입력을 중복 등록할 필요가 없다. 소리·추가 이벤트를 쓸 때는 dispose에서 종료한다.

커맨드 게임은 `input.commands` 배열을 사용한다. 방향은 `left`, `up`, `right`, `down`이며 직전 프레임 이후 실제로 누른 순서대로 한 번씩만 전달된다. 키를 누르고 있는 동안 발생하는 자동 반복은 제외한다. 장면 전환 시 대기 입력도 비운다. 먹이 게임은 실제 경과 시간을 받고, 길찾기는 기존 이동 시간 보정을 유지한다.

## 바꾸고 나서

1. 자기 게임의 안내 → 게임 시작 → 성공/실패 → 재도전 확인. 바로 보기: `?game=room`, `?game=seed`, `?game=hall`, `?game=maze`.
2. 게임 도중 처음으로/다른 장면을 누른 뒤 이전 입력·소리·타이머가 남지 않는지 확인.
3. 스토리에서 들어와 다음 스토리로 나가는 흐름 확인.
4. 내 브랜치에 commit·push하고 PR. main의 최종 검수·merge는 racketsamurai.

공통 틀, 먹이 커맨드 게임, 단발 입력 확장, 16:9 화면은 main에 통합했다(2026-11-20, PR #2). 팀원은 main을 자기 브랜치에 반영한 뒤 작업한다. 별도 프로젝트를 새로 만들지 않고 자기 게임 파일을 교체한다.
