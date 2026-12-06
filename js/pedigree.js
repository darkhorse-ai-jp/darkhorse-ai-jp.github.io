// 血統（馬名を押したシートの中）。データは data/pedigree/<race_id>.json（src/pedigree_view.py が書く）。2026-12-06
// 使い方: DHPedigree.load(raceId).then(file => el.replaceChildren(DHPedigree.element(file, horseId)))
// 予測には使っていない（表示だけ）。見た目と決まりは docs/ui/mock_pedigree/README.md（本体のリポジトリ）。
(function () {
  const SURF = { turf: '芝', dirt: 'ダート' };
  const MIN_SHOW = 20, MIN_BAR = 100, MIN_CELL = 30, BAR_MAX = 50;
  const cache = {};
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct = c => c && c[0] ? c[1] / c[0] * 100 : null;
  const f1 = x => x.toFixed(1);
  const money = v => v >= 10000 ? `${(v / 10000).toFixed(2).replace(/\.?0+$/, '')}億円` : `${v.toLocaleString()}万円`;

  function load(raceId) {
    if (!/^\d{12}$/.test(raceId || '')) return Promise.resolve(null);
    if (!cache[raceId]) {
      cache[raceId] = fetch(`data/pedigree/${raceId}.json`)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(() => { delete cache[raceId]; return null; });
    }
    return cache[raceId];
  }

  function record(p) {
    if (p.kind === 'record') {
      let s = `<div class="pd-rec"><b>${p.starts}戦${p.wins}勝</b> <span class="pd-gray">（2着${p.seconds}・3着${p.thirds}）</span>`;
      if (p.prize) s += `・獲得 ${money(p.prize)}`;
      s += '</div>';
      if (p.main_wins) s += `<div class="pd-mw">主な勝ち鞍 ${esc(p.main_wins)}</div>`;
      return s;
    }
    if (p.kind === 'overseas') return '<span class="pd-na">海外の成績は未収録</span>';
    if (p.kind === 'unraced') return '<div class="pd-rec pd-gray">未出走</div>';
    return '<span class="pd-na">成績の記録なし</span>';
  }
  function node(role, p, child) {
    const meta = [p.origin, p.birth_year ? p.birth_year + '年生' : ''].filter(Boolean).join('・');
    return `<div class="pd-node${child ? ' child' : ''}"><span class="pd-role">${role}</span><span class="pd-nm">${esc(p.name || '不明')}</span><span class="pd-meta">${esc(meta)}</span>${record(p)}</div>`;
  }
  function bar(label, cell, base) {
    if (!cell || cell[0] < MIN_SHOW) {
      return `<div class="pd-bar"><div class="pd-lbl"><span>${label}</span><small>${cell ? cell[0] : 0}走</small></div><div class="pd-thin">走った数が少ないので出していません</div></div>`;
    }
    const v = pct(cell), avg = pct(base), d = v - avg, weak = cell[0] < MIN_BAR;
    return `<div class="pd-bar"><div class="pd-lbl"><span>${label}</span><span><b>${f1(v)}%</b> <small>${cell[0].toLocaleString()}走</small></span></div>
      <div class="pd-track" role="img" aria-label="${label} 3着以内 ${f1(v)}%、平均 ${f1(avg)}%"><div class="pd-fill${weak ? ' weak' : ''}" style="width:${Math.min(v, BAR_MAX) / BAR_MAX * 100}%"></div><div class="pd-avg" style="left:${Math.min(avg, BAR_MAX) / BAR_MAX * 100}%"></div></div>
      <div class="pd-scale"><span>0%</span><span>${BAR_MAX}%</span></div>
      <div class="pd-avgl">平均 ${f1(avg)}% より <span class="pd-diff${d < 0 ? ' neg' : ''}">${d >= 0 ? '+' : '−'}${f1(Math.abs(d))}ポイント</span>${weak ? '（走った数が少なく、目安です）' : ''}</div></div>`;
  }
  function cellStyle(d) {
    // 同じ条件の全馬の平均との差で濃さを変える（紺の濃淡だけ。赤・青・緑・橙は買い目の色なので使わない）
    if (d >= 6) return ['#1a3a5c', '#fff', ''];
    if (d >= 2) return ['#476685', '#fff', ''];
    if (d > -2) return ['#e2e8f0', '#0f172a', ''];
    return ['#fff', '#475569', ' low'];
  }
  function grid(file, g) {
    if (!g) return '<div class="pd-thin">この親の子・孫は、手元の記録にいません。</div>';
    let h = '<div class="pd-grid"><div></div><div class="hd">芝</div><div class="hd">ダート</div>';
    file.bands.forEach(bd => {
      h += `<div class="rl">${bd}</div>`;
      ['turf', 'dirt'].forEach(sf => {
        const c = g[sf][bd], today = sf === file.race.surface && bd === file.race.band ? ' today' : '';
        if (c[0] < MIN_CELL) { h += `<div class="pd-cell few${today}"><b>—</b><small>${c[0]}走</small></div>`; return; }
        const [bg, fg, cls] = cellStyle(pct(c) - pct(file.base[sf][bd]));
        h += `<div class="pd-cell${cls}${today}" style="background:${bg};color:${fg}"><b>${f1(pct(c))}%</b><small>${c[0].toLocaleString()}走</small></div>`;
      });
    });
    return h + `</div><div class="pd-thin">色は、同じ条件（芝・ダートと距離）の全馬の平均と比べた高さです。</div>
      <div class="pd-legend"><span><i style="background:#1a3a5c"></i>平均より6ポイント以上高い</span><span><i style="background:#476685"></i>2〜6高い</span><span><i style="background:#e2e8f0"></i>平均並み</span><span><i style="background:#fff;border:1px solid #94a3b8"></i>▼低い</span><span><i style="background:#fff;border:1px dashed #cbd5e1"></i>— ${MIN_CELL}走未満で出さない</span><span><i style="background:#fff;border:2px solid #0f172a"></i>今日の条件</span></div>`;
  }
  function sib(s) {
    const meta = [s.sire ? '父 ' + esc(s.sire) : '', s.birth_year ? s.birth_year + '年生' : ''].filter(Boolean).join('・');
    return `<div class="pd-sib"><span class="pd-nm">${esc(s.name)}</span><span class="rk"><b>${s.starts}戦${s.wins}勝</b><br>3着以内 ${s.top3}回</span><span class="sm">${meta}${s.last_win ? '<br>主な勝ち鞍 ' + esc(s.last_win) : ''}</span></div>`;
  }

  // シートの一番上に置く「血統」の1行と、開いたときの中身
  function element(file, horseId) {
    const ico = '<span class="pd-ico" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="4" cy="10" r="2"/><circle cx="16" cy="4.5" r="2"/><circle cx="16" cy="15.5" r="2"/><path d="M6 10h4M10 4.5v11M10 4.5h4M10 15.5h4"/></svg></span>';
    const h = file && file.horses ? file.horses[horseId] : null;
    if (!h || h.status !== 'ok') {
      const why = !file ? '血統を読み込めませんでした。時間をおいて開き直してください。' : '血統はまだ取れていません（次の更新で入ります）。';
      const div = document.createElement('div');
      div.innerHTML = `<button type="button" class="pd-toggle" disabled>${ico}<span class="pd-sum"><b>血統</b><i>${why}</i></span></button>`;
      return div;
    }
    const t = h.tree, race = file.race;
    const head = `<button type="button" class="pd-toggle" aria-expanded="false" data-pd-toggle>${ico}<span class="pd-sum"><b>血統</b><i><em>父</em>${esc(t.sire.name)}</i><i><em>母の父</em>${esc(t.bms.name)}</i></span><svg class="pd-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    let b = `<p class="pd-notai">血統は参考の情報です。AIの予測にはまだ使っていません。</p>
      <div class="pd-h">血統表<small>上が父方、下が母方</small></div><div class="pd-tree">
      <div class="pd-line">${node('父', t.sire)}${node('父の父', t.sire_sire, true)}</div>
      <div class="pd-line dam">${node('母', t.dam)}${node('母の父', t.bms, true)}</div></div>`;
    if (race.surface && race.band) {
      const base = file.base[race.surface][race.band];
      const pick = g => g ? g[race.surface][race.band] : null;
      b += `<div class="pd-h">${SURF[race.surface]}${esc(race.band)}で3着以内に入った割合<small>今日は${SURF[race.surface]}${race.distance}m</small></div><div class="pd-cond">
        ${bar(`父 ${esc(t.sire.name)} の子`, pick(h.sire_grid), base)}
        ${bar(`母の父 ${esc(t.bms.name)} の孫`, pick(h.bms_grid), base)}</div>
        <div class="pd-thin">縦の線が、同じ条件の全馬の平均です。</div>`;
    }
    b += `<div class="pd-h">得意な条件<small>3着以内に入った割合</small></div>
      <div class="pd-seg" role="group" aria-label="だれの成績を見るか"><button type="button" data-pd-grid="sire" aria-pressed="true">父の子</button><button type="button" data-pd-grid="bms" aria-pressed="false">母の父の孫</button></div>
      <div data-pd-gridbox>${grid(file, h.sire_grid)}</div>`;
    const sibs = h.siblings || [];
    b += `<div class="pd-h">きょうだい<small>母 ${esc(t.dam.name)} の子 ${sibs.length}頭</small></div>`;
    if (sibs.length) {
      b += `<div class="pd-sibs">${sibs.slice(0, 3).map(sib).join('')}</div>`;
      if (sibs.length > 3) b += `<div class="pd-sibs" data-pd-more hidden style="margin-top:6px">${sibs.slice(3).map(sib).join('')}</div><button type="button" class="pd-btn" data-pd-morebtn>ほか${sibs.length - 3}頭を見る</button>`;
    } else b += '<div class="pd-thin">2022年以降にJRAで走ったきょうだいはいません。</div>';
    b += `<p class="pd-foot">子・孫・きょうだいの数字は2022年以降のJRAのレース（障害を除く）から数えています。親の成績は通算（中央・地方）。海外で走った馬の海外の成績は入っていません。</p>
      <button type="button" class="pd-btn" data-pd-close>血統を閉じる ▲</button>`;
    const wrap = document.createElement('div');
    wrap.className = 'pd-wrap';
    wrap.innerHTML = head + `<div class="pd-body" hidden>${b}</div>`;
    wrap._pd = { file, h };
    return wrap;
  }

  document.addEventListener('click', e => {
    const wrap = e.target.closest('.pd-wrap');
    if (!wrap) return;
    const toggle = wrap.querySelector('[data-pd-toggle]'), body = wrap.querySelector('.pd-body');
    if (e.target.closest('[data-pd-toggle]') || e.target.closest('[data-pd-close]')) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', open);
      body.hidden = !open;
      if (!open) toggle.scrollIntoView({ block: 'nearest' });
      return;
    }
    const g = e.target.closest('[data-pd-grid]');
    if (g) {
      wrap.querySelectorAll('[data-pd-grid]').forEach(x => x.setAttribute('aria-pressed', x === g));
      wrap.querySelector('[data-pd-gridbox]').innerHTML = grid(wrap._pd.file, g.dataset.pdGrid === 'sire' ? wrap._pd.h.sire_grid : wrap._pd.h.bms_grid);
      return;
    }
    if (e.target.closest('[data-pd-morebtn]')) {
      wrap.querySelector('[data-pd-more]').hidden = false;
      e.target.closest('[data-pd-morebtn]').remove();
    }
  });

  window.DHPedigree = { load, element };
})();
