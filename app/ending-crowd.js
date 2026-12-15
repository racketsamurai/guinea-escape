// 엔딩: 서울기니대학교 정문 앞에 작은 기니들이 모여 총총총 뛰는 장면.
// popupAt초 동안 기니들만 보여 주고, 그 뒤 '고마워요' 팝업(app/main.js)을 띄웁니다.
// 좌표는 960×540 화면 기준 px(캔버스에 1배로 그림). 기니 그림은 app/draw.js drawGuinea(48×48 시트).
export const ENDING = {
  popupAt: 3,     // 초: 기니들만 보이는 시간
  hopPeriod: 0.42, // 초: 한 번 콩 뛰는 데 걸리는 시간
  hopHeight: 7,   // px: 뛰는 높이(살짝)
};

// [x, y(발 위치), 크기, 방향, 박자 어긋남(0~1)] — 뒤쪽 줄은 작게, 앞쪽 줄은 조금 크게.
// 오른쪽 '서울기니대학교' 표지석(x 722~932, y 330~400)은 가리지 않게 비워 둡니다.
const SPOTS = [
  [300, 432, 42, 'right', 0.10], [362, 426, 42, 'down', 0.55], [424, 430, 42, 'down', 0.25],
  [536, 428, 42, 'down', 0.70], [598, 432, 42, 'down', 0.05], [660, 436, 42, 'left', 0.40],
  [250, 476, 48, 'right', 0.80], [328, 470, 48, 'down', 0.30], [406, 474, 48, 'down', 0.95],
  [480, 466, 48, 'down', 0.15], [554, 474, 48, 'down', 0.60], [632, 470, 48, 'down', 0.85],
  [710, 478, 48, 'left', 0.35],
  [366, 518, 54, 'down', 0.50], [444, 522, 54, 'down', 0.00], [520, 520, 54, 'down', 0.75], [598, 516, 54, 'down', 0.20],
];

// t초일 때 기니들의 모습. reduced(동작 줄이기)면 뛰지 않고 가만히 서 있습니다.
export function endingCrowd(t, { reduced = false } = {}) {
  return SPOTS.map(([x, y, size, direction, offset]) => {
    const phase = reduced ? 0 : ((t / ENDING.hopPeriod + offset) % 1 + 1) % 1;
    const lift = reduced ? 0 : Math.round(Math.sin(phase * Math.PI) * ENDING.hopHeight);
    return { x, y, size, direction, lift, pose: { mode: reduced ? 'idle' : 'walk', t: reduced ? 0 : t + offset } };
  });
}

// 팝업 글의 줄 나눔. 이름이 8글자까지면 두 줄(랜덤 이름은 6~8글자), 더 길면 이름을 한 줄에 따로 둬서 세 줄.
// 12/15: 엔딩 팝업을 왼쪽 위로 옮기면서 정문(샤)을 안 가리게 카드 높이를 두 줄에 맞춤.
// 첫 줄이 카드보다 넓으면 main.js fitEndingTitle이 글자를 한 단계(21 → 18) 줄입니다.
export const ENDING_SHORT_NAME = 8;
export function endingLines(name) {
  return [...name].length <= ENDING_SHORT_NAME
    ? [`기니들이 모두 “${name}”에게`, '고마워하고 있습니다']
    : ['기니들이 모두', `“${name}”에게`, '고마워하고 있습니다'];
}

// 팝업을 띄울 때인지(엔딩에 들어온 지 popupAt초가 지났는지)
export const endingPopupDue = (seconds) => seconds >= ENDING.popupAt;
