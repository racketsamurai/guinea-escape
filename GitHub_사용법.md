# GitHub와 AI 앱 사용 순서

**처음 한 번 clone → main pull → 내 브랜치에서 작업 → commit·push → PR → racketsamurai가 검수 후 merge.**

이름·이메일은 저장소 초대나 작업자 정보에 사용한다. 브랜치는 아래 이름으로 선택한다. 팀원 계정은 저장소에 초대받고 초대를 수락해야 한다.

| 담당 | 사용할 브랜치 | 본인 AI 앱에 붙여 넣을 문구 |
|---|---|---|
| 윤정 | `story-yoonjeong` | [윤정 AI 사용법](https://github.com/racketsamurai/guinea-escape-beta/blob/story-yoonjeong/내-작업/윤정_AI_사용법.md) |
| 현서 | `assets-hyeonseo` | [현서 AI 사용법](https://github.com/racketsamurai/guinea-escape-beta/blob/assets-hyeonseo/내-작업/현서_AI_사용법.md) |
| 대환 | `game-seed-daehwan` | [대환 AI 사용법](https://github.com/racketsamurai/guinea-escape-beta/blob/game-seed-daehwan/내-작업/대환_AI_사용법.md) |
| 다희 | `game-maze-dahee` | [다희 AI 사용법](https://github.com/racketsamurai/guinea-escape-beta/blob/game-maze-dahee/내-작업/다희_AI_사용법.md) |

초대한 계정과 작업 브랜치: **현서 `@leehyun0301` → `assets-hyeonseo`**, **다희 `@lilybaek2006` → `game-maze-dahee`**. 초대를 수락한 뒤 각자 해당 브랜치를 선택한다. 브랜치는 계정에 자동으로 묶이거나 본인만 접근하는 공간은 아니다.

로컬 폴더 편집과 Git 작업이 가능한 AI 앱을 기준으로 한다. 앱에서 GitHub 작업을 지원하면 해당 계정도 연결한다. 문서·이미지 작업도 같은 절차로 공유할 수 있다.

## 단계별로 AI에게 말하기

| 단계 | 뜻 | 입력할 말 |
|---|---|---|
| 1. clone — 처음 한 번 | 저장소를 내 컴퓨터에 Git 작업 폴더로 가져오기 | “이 저장소를 clone해줘. 이미 있으면 기존 폴더를 사용해줘.” |
| 2. main pull — 시작할 때 | GitHub의 최신 main을 내 컴퓨터의 main으로 가져오기 | “작업 중인 파일을 보존하고 main pull 해줘. 내 브랜치로 돌아온 뒤 main에서 바뀐 공통 코드 중 이번 작업에 필요한 것이 있는지 알려줘.” |
| 3. switch / checkout | 내 작업 브랜치 선택 | “내 브랜치로 전환하고, 내 과제 문서를 읽어줘. 없으면 같은 이름의 GitHub 브랜치를 연결해줘.” |
| 4. 작업·확인 | 내 담당 파일 수정, 직접 확인 | “이번 기한 과제를 진행해줘. 바뀐 화면과 확인 방법도 보여줘.” |
| 5. commit·push | 변경 내용을 기록하고 GitHub의 내 브랜치에 올리기 | “내 작업 변경만 확인하고 commit·push 해줘. main에는 올리지 마.” |
| 6. PR | 내 브랜치 작업을 main에 합쳐 달라고 요청 | “내 브랜치에서 main으로 PR 올려줘. 작업 내용·확인 방법·남은 문제를 적고, merge는 하지 마.” |
| 7. 수정 요청 대응 | 검수 의견을 고쳐 같은 PR 갱신 | “PR 수정 요청을 반영하고 같은 브랜치에 commit·push 해줘.” |

PR은 로컬에서 만든 파일이 아니라 **GitHub에 push한 브랜치**를 대상으로 만든다. `base: main`, `compare: 내 브랜치`인지 확인한다. 같은 브랜치에서 수정 후 push하면 기존 열린 PR에 반영된다.

**main pull과 내 브랜치에 main 변경을 반영하는 일은 별개다.** 공통 코드 변경이 필요하면 검수 담당과 맞춘 뒤 반영한다. 개인별 안내와 조감도 예시는 유지하고, 메인 전용 디자인 모음은 main에서 참고한다.

## 검수·통합은 racketsamurai가

팀원은 PR을 올리고 링크를 전달한다. 검수 담당은 변경 파일과 결과물을 확인하고, 수정이 필요하면 같은 PR에 요청한다. 확인이 끝나면 main에 merge한다.

검수를 AI에게 맡길 때:

> 이 저장소의 PR 번호 ○번을 검수해줘. 요청한 과제에 맞는지, 다른 사람 파일을 불필요하게 바꾸지 않았는지, 그림·문서 또는 게임 결과가 맞는지 확인해줘. 게임이면 실행해서 확인하고, 실행할 수 없으면 그 이유를 알려줘. 아직 merge는 하지 마.

검수 결과를 확인한 뒤 통합할 때:

> 검수가 끝난 PR 번호 ○번을 main에 merge해줘. 대상 PR과 충돌 여부를 먼저 확인하고, 문제없으면 통합해줘. 계속 사용할 개인 작업 브랜치는 유지해줘.

팀원 AI는 main 직접 push·자동 merge·force push를 하지 않는다. 저장되지 않은 작업이나 충돌을 발견하면 덮어쓰지 않고 먼저 알린다. 이것은 팀 작업 절차이며 별도의 GitHub 권한 제한을 설정했다는 뜻은 아니다.

참고: [GitHub 공식 협업 흐름](https://docs.github.com/en/get-started/using-github/github-flow).
