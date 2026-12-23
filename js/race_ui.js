// レースの表示に共通する部品（結果・カレンダー・予測のページ）。2026-12-06
// 天候のアイコン・馬場の4段階・1走のカード（1頭2行。横にはみ出さない）・枠の色。
// 天候と馬場は色で見分けられるようにする（2026-12-23 オーナー依頼）：晴＝黄・曇＝灰・雨＝青・雪＝水色、馬場は良＝緑 → 稍重＝黄 → 重＝橙 → 不良＝赤。
// 色だけに頼らず文字（晴・良など）と棒の段数も出す。
(function () {
  const VENUE = { '01': '札幌', '02': '函館', '03': '福島', '04': '新潟', '05': '東京', '06': '中山', '07': '中京', '08': '京都', '09': '阪神', '10': '小倉' };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ICON = {
    sun: '<circle cx="8" cy="8" r="3.2" fill="currentColor"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    cloud: '<path d="M4.5 12.5h7a3 3 0 0 0 .3-6 4 4 0 0 0-7.6 1A2.5 2.5 0 0 0 4.5 12.5z" fill="currentColor"/>',
    rain: '<path d="M4.5 9.5h7a3 3 0 0 0 .3-6 4 4 0 0 0-7.6 1A2.5 2.5 0 0 0 4.5 9.5z" fill="currentColor"/><path d="M5 11.5l-.8 2M8 11.5l-.8 2M11 11.5l-.8 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    snow: '<path d="M4.5 9.5h7a3 3 0 0 0 .3-6 4 4 0 0 0-7.6 1A2.5 2.5 0 0 0 4.5 9.5z" fill="currentColor"/><circle cx="5" cy="12.6" r="1" fill="currentColor"/><circle cx="8" cy="13.6" r="1" fill="currentColor"/><circle cx="11" cy="12.6" r="1" fill="currentColor"/>',
  };
  const WEATHER = { '晴': 'sun', '曇': 'cloud', '小雨': 'rain', '雨': 'rain', '小雪': 'snow', '雪': 'snow' };
  const TRACK = ['良', '稍重', '重', '不良'];

  function weather(w) {
    if (!w || !WEATHER[w]) return '<span class="rw rw-none">天候 —</span>';
    return `<span class="rw rw-${WEATHER[w]}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${ICON[WEATHER[w]]}</svg>${esc(w)}</span>`;
  }
  // 馬場：4つの目盛りのうち何段目か（良＝1 … 不良＝4）。announced=false なら「未発表（計算は良）」
  function track(t, announced) {
    if (announced === false) return '<span class="rt rt-pending">馬場 未発表<small>（計算は良）</small></span>';
    const i = TRACK.indexOf(t);
    if (i < 0) return '<span class="rt rt-none">馬場 —</span>';
    const bars = TRACK.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
    return `<span class="rt rt-l${i + 1}" title="馬場 ${esc(t)}（良・稍重・重・不良の${i + 1}段目）"><span class="rt-bars" aria-hidden="true">${bars}</span>${esc(t)}</span>`;
  }
  function margin(m, pos) {
    if (m == null) return '';
    if (pos === 1) return `${Math.abs(m).toFixed(1)}秒差で勝ち`;
    return `1着と${m.toFixed(1)}秒差`;
  }
  // 1走（馬の全出走）のカード。x は fields の並び（H = {名前: 位置}）
  function runCard(x, H, here) {
    const pos = x[H.finish_pos], d = x[H.date] || '';
    const md = d ? `${d.substring(0, 4)}/${parseInt(d.substring(5, 7), 10)}/${parseInt(d.substring(8, 10), 10)}` : '';
    const top = pos != null && pos <= 3 ? ` p${pos}` : '';
    const sub = [x[H.popularity] != null ? `${x[H.popularity]}番人気` : '', x[H.win_odds] != null ? `単勝${x[H.win_odds]}` : '',
                 margin(x[H.margin_sec], pos), x[H.jockey] || ''].filter(Boolean).join('・');
    const isHere = here && H.race_id != null && x[H.race_id] === here;
    const link = !isHere && H.race_id != null && x[H.race_id] ? ` href="races.html?date=${d.replace(/-/g, '')}#${x[H.race_id]}"` : '';
    return `<a class="run-card${isHere ? ' here' : ''}"${link}><span class="run-pos${top}">${pos != null ? pos : '—'}<small>${pos != null && x[H.head_count] ? '/' + x[H.head_count] : ''}</small></span>
      <span class="run-main"><span class="run-l1">${esc(md)} ${esc(VENUE[x[H.venue]] || '')} <b>${esc(x[H.race_name])}</b> <span class="nw">${esc(x[H.surface])}${x[H.distance] ? x[H.distance] + 'm' : ''}</span>${isHere ? ' <span class="run-here">このレース</span>' : ''}</span>
      <span class="run-l2">${esc(sub)}</span></span></a>`;
  }
  function waku(post) {
    return post != null ? `<span class="rc-waku w${post}">${post}</span>` : '<span class="rc-waku w0">—</span>';
  }
  window.DHRace = { VENUE, esc, weather, track, runCard, waku, margin, TRACK };
})();
