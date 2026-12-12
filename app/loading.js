// 로딩 화면(시안): 게임 안내 카드 직전 4초 · 처음 켤 때. 픽셀 마루 바탕 + 또잉또잉 뛰는 정면 기니 + LOADING 막대 + Tip.
// 모양은 app/ui.css의 .loading-screen, 시안 페이지는 tools/loading-guide.html.
// 기니 그림은 이동 장면과 같은 정면 그림(guinea-idle-down 첫 장)을 3배로 씁니다.
// 누가 계속 콕콕 누르는 것처럼 4초에 7번 또잉 뛰어요(app/ui.css ld-boing).

export const LOADING_SECONDS = 4;

// 장면 id(story/script.js) → Tip 문구. boot = 처음 켤 때
export const LOADING_TIPS = {
  boot: '기분이 좋은 기니피그는 제자리에서 폴짝 뛰어요. 이걸 \'팝콘\'이라고 불러요!',
  seed: '기니피그는 해바라기씨를 먹지 못한다는 사실을 알고 계셨나요?',
  maze: '경비원을 피하고 싶다면 그들의 등 뒤를 노리세요.',
  'office-investigation': '람보르기니와 기니피그는 어떤 연관성이 있을까요?',
  press: '모든 질문에 완벽하게 답변하는 기니는 없습니다.',
};

export const LOADING_SEGMENTS = 20; // 막대 칸 수

const safe = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// base = 그림 경로 앞부분(게임 './', 시안 '../')
export function loadingScreen({ tip = '', base = './', label = 'LOADING' } = {}) {
  const cells = Array.from({ length: LOADING_SEGMENTS }, () => '<i></i>').join('');
  return `<section class="loading-screen" role="status" aria-live="polite" aria-label="불러오는 중">
    <div class="ld-guinea-wrap"><span class="ld-shadow"></span><span class="ld-guinea" style="background-image:url('${base}assets/guinea-moving/sheets/guinea-idle-down.png')"></span></div>
    <div class="ld-bar-wrap">
      <div class="ld-head"><span class="ld-label">${safe(label)}<b class="ld-dots"><i>.</i><i>.</i><i>.</i></b></span><span class="ld-pct">0%</span></div>
      <div class="ld-bar">${cells}</div>
    </div>
    ${tip ? `<p class="ld-tip"><span class="ld-chip">Tip.</span><span class="ld-tip-text">${safe(tip)}</span></p>` : ''}
  </section>`;
}

// 진행률(0~1) 곡선: 처음엔 빠르게, 80% 근처에서 잠깐 머뭇거린 뒤 끝까지(진짜 로딩 느낌)
const CURVE = [[0, 0], [.3, .42], [.5, .6], [.62, .78], [.82, .82], [1, 1]];
export function loadingProgress(t) {
  const k = Math.max(0, Math.min(1, t));
  for (let i = 1; i < CURVE.length; i++) {
    const [t0, p0] = CURVE[i - 1], [t1, p1] = CURVE[i];
    if (k <= t1) return p0 + (p1 - p0) * ((k - t0) / (t1 - t0));
  }
  return 1;
}

// root 안의 .loading-screen 막대·% 를 seconds 동안 채우고 onDone(). 멈추려면 돌려준 함수를 부름
export function runLoading(root, { seconds = LOADING_SECONDS, onDone } = {}) {
  const pct = root.querySelector('.ld-pct'), cells = [...root.querySelectorAll('.ld-bar i')];
  const start = performance.now();
  let frame = 0, stopped = false;
  const step = (now) => {
    if (stopped) return;
    const p = loadingProgress((now - start) / 1000 / seconds), lit = Math.floor(p * cells.length + 1e-6);
    pct.textContent = `${Math.round(p * 100)}%`;
    cells.forEach((c, i) => c.classList.toggle('on', i < lit));
    if (p >= 1) { stopped = true; onDone?.(); return; }
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
