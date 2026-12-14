import { ranking, paginate, peoplePerPage, PEOPLE_PAGE, RANK_PAGE, COMMENT_MAX, formatPlaytime, formatFood, formatDodge } from './hall-store.js';

// 엔딩 뒤 화면들의 HTML(명예의 전당·게임 즐기기). 동작은 app/main.js가 data-action으로 받습니다.
// button(action, label, sub, opts)·safe(text)는 main.js의 공통 버튼·글자 이스케이프를 넘겨받습니다.

export const ARCADE = {
  food: { id: 'food', title: '먹이 게임 HARD', field: 'food', format: formatFood, music: 'seed',
    rules: ['음식 하나에 1.8초', '금지 음식은 ↓ 7번 + → 1번', '한 번이라도 틀리면 끝'], unit: '성공한 개수' },
  dodge: { id: 'dodge', title: '글자 피하기 HARD', field: 'dodgeMs', format: formatDodge, music: 'press',
    rules: ['"기" "니"가 끝없이 날아와요', '갈수록 빨라져요', '3번 맞으면 끝'], unit: '버틴 시간' },
};
export const HALL_TABS = [['people', '사람 목록'], ['food', '먹이 게임 순위'], ['dodge', '글자 피하기 순위']];
// 지금 탭의 전체 쪽 수(쪽 넘기기 범위)
export function hallPageCount({ tab = 'people', entries }) {
  const list = entries ?? [];
  if (tab === 'people') return Math.max(1, Math.ceil(list.length / peoplePerPage()));
  return Math.max(1, Math.ceil(ranking(list, ARCADE[tab]?.field).length / RANK_PAGE));
}

export function createHallView({ button, safe }) {
  const card = (cls, kicker, title, body) => `<div class="dim-back"></div><section class="brief-card extra-card ${cls}" role="dialog" aria-modal="true" aria-labelledby="extra-title"><header class="brief-ribbon"><span class="chapter">${kicker}</span><h1 id="extra-title">${title}</h1></header><div class="brief-body">${body}</div></section>`;
  const personButton = (entry, me) => `<button type="button" class="hall-name${entry.id === me ? ' me' : ''}" data-action="hall-person" data-id="${safe(entry.id)}">${safe(entry.name)}</button>`;

  // 게임 즐기기: 하드 모드 두 개 고르기
  function arcadeMenu(run) {
    const pick = (game, primary) => `<button type="button" class="arcade-pick" data-action="arcade-${game.id}"${primary ? ' data-primary' : ''}><b>${game.title}</b><ul>${game.rules.map((r) => `<li>${safe(r)}</li>`).join('')}</ul><span class="best">내 최고 · ${safe(game.format(run[game.field]))}</span></button>`;
    return card('arcade-card', 'BONUS STAGE', '게임 즐기기', `<div class="arcade-picks">${pick(ARCADE.food, true)}${pick(ARCADE.dodge)}</div><div class="brief-start">${button('extra-back', '뒤로', false, { alt: true, mark: false })}</div>`);
  }
  // 하드 모드 한 판 결과
  function arcadeResult({ game, score, best, newBest, registered, saveNote }) {
    const g = ARCADE[game];
    const note = !registered ? '명예의 전당에 등록하면 최고 기록이 같이 남아요.' : saveNote ?? (newBest ? '명예의 전당 기록도 바꿨어요.' : '명예의 전당에는 최고 기록이 남아 있어요.');
    return card('arcade-result result-card win', g.title, `${safe(g.format(score))}${game === 'food' ? ' 성공!' : ' 버텼어요!'}`,
      `<ul class="brief-rules"><li><span class="chip${newBest ? ' good' : ''}">${newBest ? '최고 기록!' : '내 최고'}</span>${safe(g.format(best))}</li><li><span class="chip info">명예의 전당</span>${safe(note)}</li></ul>
      <div class="brief-start">${button(`arcade-${game}`, '다시 하기', false, { mark: false })}${button('hall', '명예의 전당', false, { alt: true, mark: false })}${button('arcade', '게임 목록', false, { alt: true, mark: false })}</div>`);
  }

  // 명예의 전당 판
  function hall(view, run) {
    const { tab = 'people', page = 0, entries, loading, error, detail, form, online } = view;
    const tabs = `<nav class="hall-tabs" role="tablist">${HALL_TABS.map(([id, label]) => `<button type="button" role="tab" class="hall-tab${tab === id && !detail && !form ? ' on' : ''}" aria-selected="${tab === id}" data-action="hall-tab" data-id="${id}">${label}</button>`).join('')}</nav>`;
    const canRegister = !run.entry && !form;
    const foot = (pager, extra = '') => `<div class="hall-foot"><div class="hall-pager">${pager}</div><div class="hall-acts">${extra}${canRegister ? button('hall-register', '등록하기', false, { mark: false }) : ''}${button('extra-back', '뒤로', false, { alt: true, mark: false })}</div></div>`;
    const pager = (p) => (p.pages > 1 ? `<button type="button" class="hall-page" data-action="hall-page" data-id="-1" aria-label="앞 쪽"${p.page === 0 ? ' disabled' : ''}>◀</button><span>${p.page + 1} / ${p.pages}</span><button type="button" class="hall-page" data-action="hall-page" data-id="1" aria-label="다음 쪽"${p.page + 1 >= p.pages ? ' disabled' : ''}>▶</button>` : '');
    const offline = online === false ? '<p class="hall-offline">지금은 이 컴퓨터에만 저장돼요(Supabase 연결 전).</p>' : '';
    if (form) return card('hall-card', 'HALL OF FAME', '명예의 전당 등록', hallForm(form, run));
    if (loading) return card('hall-card', 'HALL OF FAME', '명예의 전당', `${tabs}<div class="hall-board hall-empty">불러오는 중…</div>${foot('')}`);
    if (error) return card('hall-card', 'HALL OF FAME', '명예의 전당', `${tabs}<div class="hall-board hall-empty">${safe(error)}<br>${button('hall-reload', '다시 불러오기', false, { mark: false })}</div>${foot('')}`);
    const list = entries ?? [];
    if (detail) {
      const e = list.find((x) => x.id === detail);
      if (e) return card('hall-card', 'HALL OF FAME', safe(e.name), `${hallDetail(e, list)}<div class="hall-foot"><div class="hall-pager"></div><div class="hall-acts">${button('hall-list', '목록으로', false, { mark: false })}</div></div>`);
    }
    if (tab === 'people') {
      const p = paginate(list, page, peoplePerPage());
      const board = list.length ? `<ol class="hall-people" style="--rows:${PEOPLE_PAGE.rows};--cols:${PEOPLE_PAGE.cols}">${p.items.map((e) => `<li>${personButton(e, run.entry?.id)}</li>`).join('')}</ol>` : '<p class="hall-empty">아직 아무도 없어요. 첫 번째로 이름을 남겨 보세요!</p>';
      return card('hall-card', 'HALL OF FAME', '명예의 전당', `${tabs}<div class="hall-board">${board}</div>${offline}${foot(pager(p))}`);
    }
    const game = ARCADE[tab], ranked = ranking(list, game.field), p = paginate(ranked, page, RANK_PAGE);
    const board = ranked.length ? `<ol class="hall-rank">${p.items.map(({ rank, entry }) => `<li class="r${rank}"><span class="rank">${rank}</span>${personButton(entry, run.entry?.id)}<span class="score">${safe(game.format(entry[game.field]))}</span></li>`).join('')}</ol>` : `<p class="hall-empty">아직 ${game.title} 기록이 없어요.<br>엔딩 화면의 '게임 즐기기'에서 도전해 보세요!</p>`;
    return card('hall-card', 'HALL OF FAME', '명예의 전당', `${tabs}<div class="hall-board">${board}</div>${offline}${foot(pager(p))}`);
  }
  // 한 사람: 소감 + 기록
  function hallDetail(e, list) {
    const place = (field) => { const r = ranking(list, field).find((x) => x.entry.id === e.id); return r ? ` · ${r.rank}등` : ''; };
    const date = e.createdAt ? new Date(e.createdAt) : null, when = date && !Number.isNaN(date.getTime()) ? `${date.getMonth() + 1}월 ${date.getDate()}일` : '';
    return `<div class="hall-board hall-detail"><p class="hall-comment">${e.comment ? safe(e.comment) : '<span class="muted">남긴 소감이 없어요.</span>'}</p>
      <ul class="brief-rules"><li><span class="chip">플레이타임</span>${safe(formatPlaytime(e.playtimeMs))}</li><li><span class="chip good">먹이 HARD</span>${safe(formatFood(e.food))}${place('food')}</li><li><span class="chip bad">글자 피하기 HARD</span>${safe(formatDodge(e.dodgeMs))}${place('dodgeMs')}</li>${when ? `<li><span class="chip info">등록한 날</span>${when}</li>` : ''}</ul></div>`;
  }
  // 등록하기: 이름(이번 판 이름) + 소감
  function hallForm(form, run) {
    return `<form id="hall-form" class="hall-board hall-form"><p class="hall-form-name"><span class="chip">이름</span><b>${safe(form.name)}</b></p>
      <label class="hall-form-label" for="hall-comment">소감 <small>(${COMMENT_MAX}글자까지)</small></label>
      <textarea id="hall-comment" maxlength="${COMMENT_MAX}" rows="2" placeholder="기니에게 한마디 남겨 주세요" autocomplete="off">${safe(form.comment ?? '')}</textarea>
      <ul class="brief-rules"><li><span class="chip">플레이타임</span>${safe(formatPlaytime(run.playMs))}</li><li><span class="chip good">먹이 HARD</span>${safe(formatFood(run.food))}</li><li><span class="chip bad">글자 피하기 HARD</span>${safe(formatDodge(run.dodgeMs))}</li></ul>
      ${form.error ? `<p class="hall-error">${safe(form.error)}</p>` : ''}
      <div class="brief-start"><button type="submit" class="btn plain" data-primary${form.busy ? ' disabled' : ''}>${form.busy ? '저장하는 중…' : '등록하기'}</button>${button('hall-cancel', '취소', false, { alt: true, mark: false })}</div></form>`;
  }
  return { arcadeMenu, arcadeResult, hall };
}
