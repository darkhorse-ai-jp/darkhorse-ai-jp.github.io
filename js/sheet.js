// シート（下から出るポップアップ）。予測・成績のページで使う（2026-12-04 作り替え）
// 使い方: <button data-sheet="sheet-x"> で開く。<div id="sheet-x" class="sheet" hidden role="dialog"> の中の .sheet-close・背景・Esc で閉じる。
// 開いたら閉じるボタンへ、閉じたら開いたボタンへ戻る（キーボード・読み上げで迷わないように）。開いている間は後ろをスクロールさせない。
(function () {
  const stack = [];
  function openSheet(id, opener) {
    const el = document.getElementById(id);
    if (!el || !el.hidden) return;
    stack.push({ el, opener: opener || document.activeElement });
    el.hidden = false;
    document.body.classList.add('sheet-open');
    const btn = el.querySelector('.sheet-close');
    if (btn) btn.focus();
  }
  function closeSheet() {
    const top = stack.pop();
    if (!top) return;
    top.el.hidden = true;
    if (!stack.length) document.body.classList.remove('sheet-open');
    if (top.opener && top.opener.focus) top.opener.focus();
  }
  document.addEventListener('click', e => {
    const op = e.target.closest('[data-sheet]');
    if (op) { e.preventDefault(); openSheet(op.dataset.sheet, op); return; }
    if (e.target.classList.contains('sheet') || e.target.closest('.sheet-close')) closeSheet();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  window.openSheet = openSheet;
  window.closeSheet = closeSheet;
})();
