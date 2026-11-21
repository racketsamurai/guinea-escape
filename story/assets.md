# 기니의 탈출 작전 — 스토리 에셋 요청 정리

현서에게 전달할 스토리 장면용 에셋 목록이다.  
공통 화면 규칙은 `docs/design/화면_디자인_규칙.md`를 따르고, 스토리 순서와 화면 형식은 `story/scenes.md`를 기준으로 한다.

## 공통 기준

- 화면 기준: 16:9, 960×540
- 일반 장면: 픽셀
- 확대 대사 장면만 일러스트
- 픽셀 배경: 960×540
- 이동 캐릭터: 48×48 투명 PNG
- 확대 대사 캐릭터: 720×720 투명 PNG
- 확대 대사 배경: 1920×1080
- 그림 안에 대사·숫자·게이지·버튼 글자를 넣지 않는다.
- 캐릭터와 상호작용 오브젝트는 가능한 한 배경과 분리한다.
- 파일명은 영어 소문자 + 하이픈을 사용한다.
- 같은 캐릭터의 표정·방향이 바뀌어도 머리와 몸 위치를 맞춘다.

---

## 1. 홈

화면 형식: 홈 UI·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/home/bg-home.png` | 960×540 | 밤의 방. 오른쪽 아래 제목 판 영역은 단순하게 비운다. |
| `assets/home/guinea-home.png` | 96×96 | 홈에서 보이는 귀엽고 화려한 슈퍼스타 기니. 투명 배경. |

메모:
- 제목과 시작하기 버튼은 코드/UI로 처리한다.
- 홈에서는 ENERGY/HUD를 표시하지 않는다.

---

## 2. 프롤로그 — 사람인 주인공

화면 형식: 자동 연출·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/story/bg-human-room-night.png` | 960×540 | 늦은 밤 사람 주인공의 침실 |
| `assets/story/human-phone.png` | 장면에 맞춤 | 침대에서 휴대폰을 보는 20대 여성 주인공 |
| `assets/story/human-sleep.png` | 장면에 맞춤 | 휴대폰을 내려놓고 잠든 모습 |
| `assets/story/post-ad.png` | 소형 카드 | 기니 광고 활동 이미지 |
| `assets/story/post-fanmeeting.png` | 소형 카드 | 기니 팬미팅 이미지 |
| `assets/story/post-show.png` | 소형 카드 | 방송·예능 활동 이미지 |
| `assets/story/post-award.png` | 소형 카드 | 수상 이미지 |

메모:
- SNS의 실제 글자는 코드로 처리한다.
- 네 게시물은 각각 완전히 다른 그림을 만들기보다 같은 기니 디자인을 재사용해도 된다.

---

## 3. 기니의 방 — 조감도

화면 형식: 조감도·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/room/bg-room.png` | 960×540 | 기니 생활 공간 조감도. 거울·휴대폰·밥그릇·문 위치가 구분되게 구성 |
| `assets/room/guinea-walk-up.png` | 48×48 | 위를 보는 기니 |
| `assets/room/guinea-walk-down.png` | 48×48 | 아래를 보는 기니 |
| `assets/room/guinea-walk-left.png` | 48×48 | 왼쪽을 보는 기니 |
| `assets/room/guinea-walk-right.png` | 48×48 | 오른쪽을 보는 기니 |
| `assets/room/phone.png` | 장면 비례 | 상호작용 가능한 휴대폰 |
| `assets/room/bowl-empty.png` | 장면 비례 | 빈 밥그릇 |
| `assets/room/mirror.png` | 장면 비례 | 상호작용 가능한 거울 |
| `assets/room/poster-guinea.png` | 장면 비례 | 슈퍼스타 기니 포스터 |

메모:
- 현재 팀 규칙의 24×24 바닥 칸에 맞춘다.
- 상호작용 `!` 표시는 코드가 그린다.
- 휴대폰의 잔액·매니저 메시지는 이미지 안에 넣지 않는다.

---

## 4. 기니의 방 — 확대 대사

화면 형식: 확대 대사·일러스트

아래 장면은 일반 조감도와 구분해 감정적으로 중요한 순간에만 사용한다.

| 파일명 | 크기 | 표정/장면 |
|---|---:|---|
| `assets/story/portrait-guinea-wake.png` | 720×720 | 기니가 된 직후, 당황하고 아직 상황을 모르는 표정 |
| `assets/story/portrait-guinea-mirror.png` | 720×720 | 거울 속 자신을 보고 크게 놀란 표정 |
| `assets/story/portrait-guinea-suspicious.png` | 720×720 | 낮은 잔액과 화려한 활동을 비교하며 의심하는 표정 |
| `assets/story/portrait-guinea-door.png` | 720×720 | 늦은 밤 문 앞에서 사장실을 확인하기로 결심한 표정 |
| `assets/story/portrait-guinea-tired.png` | 720×720 | 배가 고파 힘이 빠진 상태 |

배경은 기니 방을 기본으로 하되, 확대 대사에 별도 배경 일러스트가 필요하면 1920×1080으로 제작한다.  
가능하면 한 배경을 재사용하고 캐릭터 표정만 교체한다.

---

## 5. 먹이 게임

화면 형식: 게임·픽셀

먹이 게임은 현재 팀에서 커맨드 입력 방식으로 구현되어 있으므로, 세부 에셋은 별도 문서인  
`docs/design/먹이게임_에셋_요청서.md`를 그대로 따른다.

윤정 스토리 기준으로 필요한 것은 다음 정도만 확인한다.

- 건초·파프리카 등 정상 음식
- 금지 음식
- 먹는 상태에 따른 기니 표정·몸 반응
- ENERGY가 차오르는 흐름과 자연스럽게 연결되는 성공 상태

※ 음식 종류·방향키·기니 상태별 정확한 파일명과 크기는 기존 먹이 게임 요청서를 우선한다.

---

## 6. 사무실 길찾기

화면 형식: 게임·픽셀 / 조감도

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/maze/bg-office.png` | 960×540 | 복도·일반 사무공간·책상·의자·캐비닛·파티션·사장실 문이 포함된 탑뷰 사무실 |
| `assets/maze/guinea-walk-up.png` | 48×48 | 위 |
| `assets/maze/guinea-walk-down.png` | 48×48 | 아래 |
| `assets/maze/guinea-walk-left.png` | 48×48 | 왼쪽 |
| `assets/maze/guinea-walk-right.png` | 48×48 | 오른쪽 |
| `assets/maze/staff-walk-up.png` | 48×48 | 직원 위 |
| `assets/maze/staff-walk-down.png` | 48×48 | 직원 아래 |
| `assets/maze/staff-walk-left.png` | 48×48 | 직원 왼쪽 |
| `assets/maze/staff-walk-right.png` | 48×48 | 직원 오른쪽 |

메모:
- 기니·직원·직원 이동 경로·시야 범위를 배경에 합치지 않는다.
- 위쪽 72px에는 중요한 가구나 통로 정보를 두지 않는다.
- 직원 시야와 ENERGY, 시간은 코드/UI로 처리한다.

---

## 7. 사장실 도착 — 확대 대사

화면 형식: 확대 대사·일러스트

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/story/portrait-guinea-office-door.png` | 720×720 | 사장실 문 앞에 도착해 긴장한 기니 |
| `assets/story/bg-office-door-closeup.png` | 1920×1080 | 필요할 경우 사장실 문 앞 확대 배경 |

가능하면 조감도 사무실 배경을 활용하고, 별도 배경 일러스트는 꼭 필요할 때만 제작한다.

---

## 8. 사장실 조사

화면 형식: 조감도·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/office/bg-boss-office.png` | 960×540 | 정돈되고 고급스러운 사장실 내부 |
| `assets/office/desk.png` | 장면 비례 | 조사 가능한 책상 |
| `assets/office/drawer.png` | 장면 비례 | 열림/닫힘 구분 가능 |
| `assets/office/bookshelf-closed.png` | 장면 비례 | 닫힌 책장 |
| `assets/office/bookshelf-open.png` | 같은 크기 | 금고가 드러난 열린 책장 |
| `assets/office/calendar.png` | 장면 비례 | 벽 달력 |
| `assets/office/trophy.png` | 장면 비례 | 액자 또는 트로피 역할 |

메모:
- 클릭 가능 강조 효과는 가능하면 코드로 처리한다.
- 단서 글자는 소품 이미지에 고정하지 않고 UI/텍스트로 겹쳐 보여준다.

---

## 9. 비밀번호 단서 · 금고

화면 형식: 조감도·픽셀 → 퍼즐 UI·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/office/clue-note.png` | 소품 크기 | 책상 서랍 속 메모 종이. 글자 없는 종이 이미지 |
| `assets/office/clue-calendar.png` | 소품 크기 | 10월 달력 베이스. DEBUT/날짜 표시는 코드 처리 가능 |
| `assets/office/clue-trophy-back.png` | 소품 크기 | 액자/트로피 뒷면 |
| `assets/office/safe-closed.png` | 장면 비례 | 닫힌 금고 |
| `assets/office/safe-open.png` | 같은 크기 | 열린 금고 |
| `assets/office/safe-inside.png` | 같은 크기 | 서류가 들어 있는 금고 내부 |
| `assets/office/doc-settlement.png` | 문서 소품 | 정산 원본 |
| `assets/office/doc-contract.png` | 문서 소품 | 계약서 |
| `assets/office/doc-deduction.png` | 문서 소품 | 공제 내역 |

스토리 단서:
- 책상 메모: 비밀번호가 처음 시작한 날과 관련
- 달력: 10월 4일 데뷔
- 액자/트로피: 월/일 네 자리
- 비밀번호: 1004

※ 위 문구와 숫자는 코드/UI로 표시한다.

---

## 10. 증거 발견 — 확대 대사

화면 형식: 확대 대사·일러스트

| 파일명 | 크기 | 표정/장면 |
|---|---:|---|
| `assets/story/portrait-guinea-evidence-shock.png` | 720×720 | 실제 정산 내역을 보고 놀란 기니 |
| `assets/story/portrait-guinea-evidence-resolve.png` | 720×720 | 증거를 챙기고 직접 밝히기로 결심한 기니 |

배경은 열린 금고와 사장실을 보여주는 1920×1080 일러스트 1장을 재사용해도 된다.  
문서의 총수익/공제액/실제 지급액 등 숫자는 UI로 표시한다.

---

## 11. 탈출 후 회복

화면 형식: 조감도·픽셀 / 자동 연출·픽셀

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/recovery/bg-agency-night.png` | 960×540 | 소속사 외부 밤 |
| `assets/recovery/guinea-tired.png` | 48×48 또는 장면 비례 | 지친 기니 |
| `assets/recovery/meal.png` | 장면 비례 | 건초·펠릿·파프리카가 한 끼처럼 놓인 모습 |
| `assets/recovery/guinea-eat.png` | 장면 비례 | 먹는 연출용 기니 |

※ 별도 미니게임이 아니다. ENERGY와 +50 표시는 코드/UI 처리.

---

## 12. 기자회견

### 픽셀 게임 화면

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/press/bg-press-room.png` | 960×540 | 기자회견장 |
| `assets/press/reporters.png` | 장면 비례 | 여러 기자 |
| `assets/press/cameras.png` | 장면 비례 | 카메라와 플래시 요소 |
| `assets/press/evidence.png` | 장면 비례 | 단상 위 증거 자료 |

질문, 답하기/넘어가기 버튼, 타이핑 입력칸, 시간, 여론 게이지는 코드/UI로 처리한다.

### 확대 대사 일러스트

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/story/portrait-guinea-press-nervous.png` | 720×720 | 기자회견 시작 전 긴장한 기니 |
| `assets/story/portrait-guinea-press-finish.png` | 720×720 | 기자회견을 마친 뒤 긴장이 풀린 기니 |

같은 기자회견장 배경 일러스트를 재사용하고 캐릭터 표정만 교체해도 된다.

---

## 13. 에필로그

기본적으로 자동 연출·픽셀로 구성하고, 마지막 대사 한 장면만 확대 일러스트를 사용한다.

| 파일명 | 크기 | 내용 |
|---|---:|---|
| `assets/ending/bg-university.png` | 960×540 | 밝은 기니피그 대학교 전경 |
| `assets/ending/guinea-students.png` | 장면 비례 | 캠퍼스로 들어가는 여러 기니피그 |
| `assets/ending/scene-contract.png` | 960×540 또는 재사용 가능한 요소 | 계약·정산 교육 |
| `assets/ending/scene-meal.png` | 960×540 또는 재사용 가능한 요소 | 건강한 식사 |
| `assets/ending/scene-rest.png` | 960×540 또는 재사용 가능한 요소 | 휴식 공간 |
| `assets/ending/scene-counsel.png` | 960×540 또는 재사용 가능한 요소 | 권리 상담 |
| `assets/story/portrait-guinea-ending.png` | 720×720 | 마지막으로 “다시는 나 같은 일이 생기지 않게.”라고 말하는 기니 |

메모:
- 4개의 후일담 장면은 각각 완전한 새 배경을 만들기보다 같은 학교 공간과 소품을 재사용해도 된다.
- 엔딩 문구는 이미지에 넣지 않고 코드/UI로 처리한다.

---

## 현서에게 우선 요청할 것

### 1차 — 지금 구현과 바로 연결되는 것
1. 홈 배경 + 홈 기니
2. 기니 방 조감도 배경 + 이동 기니
3. 기니 방 확대 대사 표정: 깨어남 / 거울 / 의심 / 문 앞 / 지침
4. 먹이 게임 에셋은 기존 `먹이게임_에셋_요청서.md` 기준
5. 사무실 길찾기 배경 + 직원/기니 이동 스프라이트

### 2차 — 사장실 이후
1. 사장실 내부
2. 조사 소품과 단서
3. 책장 열림 상태
4. 금고와 증거 문서
5. 증거 발견 확대 대사 표정

### 3차 — 후반부
1. 탈출 후 회복
2. 기자회견장 + 확대 대사 표정
3. 대학교 에필로그 + 마지막 확대 대사

## 공통 메모

- UI 자체는 새로 그리지 않는다. 기존 공통 UI 규칙을 사용한다.
- 장면마다 새 이미지를 만드는 대신 배경·캐릭터·표정을 최대한 재사용한다.
- 조감도 화면에서는 캐릭터와 직원이 배경에 합쳐지지 않게 분리한다.
- 숫자·문구·게이지·버튼처럼 변경 가능성이 큰 요소는 이미지에 고정하지 않는다.
- 확대 대사 일러스트는 스토리상 중요한 순간에만 사용한다.
