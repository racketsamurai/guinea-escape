import { paginate, formatPlaytime } from './hall-store.js';
import { recordRows, commentBubble } from './hall-view.js';

// 홈·이름 화면 왼쪽 위 '명예의 전당' 판(12/15).
// 엔딩까지 깬 사람을 먼저 깬 사람부터 8명씩 보여 줍니다(이름 + 플레이타임). 번호 = 몇 번째로 깼는지(엔딩 명예의 전당 사람 목록과 같은 순서).
// 이름을 누르면 가운데에 소감·두 게임 기록·등록한 날짜와 시간 카드가 뜹니다. 동작은 app/main.js가 data-action(board-*)으로 받습니다.
export const BOARD_PAGE = 8;
export const BOARD_REFRESH_MS = 60000; // 홈에 머무는 동안 1분마다 새로 불러옴(다른 컴퓨터에서 깬 사람도 보이게)

// board = { entries, loading, error, page, detail }
export function boardHtml(board, safe) {
  const { entries, loading, error, page = 0 } = board;
  const order = new Map((entries ?? []).map((e, i) => [e.id, i + 1])); // 등록 순 = 깬 순서
  let body;
  if (!entries && (loading || !error)) body = '<p class="board-empty">불러오는 중…</p>';
  else if (!entries) body = `<p class="board-empty">${safe(error)}</p>`;
  else if (!entries.length) body = '<p class="board-empty">아직 아무도 없어요.<br>첫 번째 주인공이 되어 보세요!</p>';
  else {
    const p = paginate(entries, page, BOARD_PAGE); // entries = 등록 순(hall-store list)
    const rows = p.items.map((e) => `<li><button type="button" class="board-row" data-action="board-person" data-id="${safe(e.id)}"><span class="no">${order.get(e.id)}</span><span class="nm">${safe(e.name)}</span><span class="tm">${safe(formatPlaytime(e.playtimeMs))}</span></button></li>`).join('');
    const pager = p.pages > 1 ? `<div class="board-pager"><button type="button" class="hall-page" data-action="board-page" data-id="-1" aria-label="앞 쪽"${p.page === 0 ? ' disabled' : ''}>◀</button><span>${p.page + 1} / ${p.pages}</span><button type="button" class="hall-page" data-action="board-page" data-id="1" aria-label="다음 쪽"${p.page + 1 >= p.pages ? ' disabled' : ''}>▶</button></div>` : '';
    body = `<ol class="board-list">${rows}</ol>${pager}`;
  }
  return `<aside id="home-board" class="brief-card home-board" aria-label="명예의 전당"><header class="brief-ribbon"><span class="chapter">HALL OF FAME</span><h2>명예의 전당</h2></header><div class="board-body"><div class="board-head" aria-hidden="true"><span class="no">No.</span><span class="nm">이름</span><span class="tm">플레이타임</span></div>${body}</div></aside>`;
}

// 이름을 누르면 뜨는 카드(안내·결과 카드와 같은 나무 리본 + 종이 몸통)
export function boardDetailHtml(board, safe, button) {
  const list = board.entries ?? [], e = board.detail ? list.find((x) => x.id === board.detail) : null;
  if (!e) return '';
  const no = list.indexOf(e) + 1;
  return `<div class="dim-back notice-dim" data-action="board-close"></div><section class="brief-card board-detail" role="dialog" aria-modal="true" aria-labelledby="board-detail-title"><header class="brief-ribbon"><span class="chapter">HALL OF FAME · No.${no}</span><h1 id="board-detail-title">${safe(e.name)}</h1></header><div class="brief-body">${commentBubble(e, safe)}${recordRows(e, list, safe)}<div class="brief-start">${button('board-close', '닫기', false, { mark: false })}</div></div></section>`;
}

export const boardPageCount = (board) => Math.max(1, Math.ceil((board.entries?.length ?? 0) / BOARD_PAGE));
