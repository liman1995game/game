/* Arayüz · Banka ve Gelişim sekmeleri (arayuz/sekme-banka.js)
   Paran nerede, kuyumcu, kredi, reklam, müdür, sezon puanı grafiği; gelişim.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar U nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere U.ad ile erişilir. */
(function () {
  'use strict';
  const U = window.LimanArayuzIc || (window.LimanArayuzIc = {});
  const { C, M, W, ceyrek, esc, fmt, ls, medalSvg, money, pc1, secIcon, tam } = U;
  Object.assign(U, { goldSpark, tabBanka, tabGelisim, drawChart });

  function goldSpark(w) {
    const t1 = Math.min(w.t, C().WEEKS - 1), t0 = Math.max(0, t1 - 51), pts = []; for (let t = t0; t <= t1; t++) pts.push(M.goldPrice(t));
    if (pts.length < 2) return '';
    const lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), Wd = 300, Ht = 54, x = i => 4 + (Wd - 8) * i / (pts.length - 1), y = v => 6 + (Ht - 12) * (1 - (v - lo) / Math.max(1, hi - lo));
    return '<svg class="spark" viewBox="0 0 ' + Wd + ' ' + Ht + '" preserveAspectRatio="none" aria-label="Son bir yılın altın fiyatı"><polyline fill="none" stroke="#c8961e" stroke-width="2.4" stroke-linejoin="round" points="' + pts.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ') + '"/></svg><div class="sparkl"><span>' + (t1 >= 51 ? 'Bir yıl önce ' : 'Sezon başı ') + money(pts[0]) + '</span><span>en düşük ' + money(lo) + ', en yüksek ' + money(hi) + '</span></div>';
  }

  function tabBanka() {
    const w = W(), p = M.player(w), lim = M.loanLimit(w, p), room = Math.max(0, lim - p.debt), mine = M.shopsOf(w, 'p'), owner = mine.length > 0, P = C().pay;
    const T = Math.min(M.tillOf(w), Math.max(0, p.cash)), card = (p.cardIn || 0) + (p.cardDue || 0);
    let h = '<h2>Banka</h2><p class="lede">Paranın nerede durduğu önemli: çekmecedeki nakit soyguncuları çeker, altın puanı kilitler, kredi büyütür ama faiz ister.</p>';
    h += '<div class="card" id="cashBox"><div class="chead"><b>Paran nerede?</b><b class="num">' + money(p.cash) + '</b></div><div class="kv"><div><span>Bankada</span><b class="num">' + money(p.cash - T) + '</b></div><div><span>Dükkân çekmecelerinde</span><b class="num' + (T > P.robMin ? ' neg' : '') + '">' + money(T) + '</b></div><div><span>Kart alacağı</span><b class="num">' + money(card) + '</b></div><div><span>Altın (bozdurma)</span><b class="num">' + money((p.gold || 0) * M.goldBid(w.t)) + '</b></div></div>';
    if (owner) {
      h += '<div class="acts"><button class="btn tom sm" data-act="dep" data-k="dep"' + (T < 1 || p.nakliye ? ' disabled' : '') + '>Nakdi bankaya yatır' + (T >= 1 ? ', ' + money(T) : '') + '</button></div>';
      h += '<label class="chk" style="margin-top:8px"><input type="checkbox" data-act="nak" data-k="nak"' + (p.nakliye ? ' checked' : '') + '><span>Para nakliyesi tut: ' + money(P.transport) + '/hf, dükkân başına (şimdi ' + money(P.transport * mine.length) + '/hf)<small>Zırhlı araç nakdi her gün toplar; çekmecede para birikmez.</small></span></label>';
      h += '<p class="note">Kartla ödenen satış komisyonu kesilip bir hafta sonra bankaya yatar. Nakit anında gelir ama çekmecede birikir: ' + money(P.robMin) + '\'nin üstündeki korumasız nakit soyguncuları çeker. Elle yatırmak bedava; müdür hafta kapanışında yatırır.</p>';
    } else h += '<p class="note">Dükkân açınca nakit ve kart burada görünür.</p>';
    h += '</div>';
    /* kuyumcu */
    const pr = M.goldPrice(w.t), pr0 = M.goldPrice(Math.max(0, w.t - 1)), ch = pr / pr0 - 1, ask = M.goldAsk(w.t), bid = M.goldBid(w.t);
    const ranks = M.cityRanks(w), mi = ranks.findIndex(x => x.f.isPlayer), me = ranks[mi], restV = M.netWorth(w, p), per = C().gold.perTam, half = Math.floor(Math.max(0, p.cash) / 2 / ask);
    h += '<div class="card goldc" id="goldBox"><div class="chead"><div><b>Kuyumcu</b><div class="note">Çeyrek altın, ' + esc(M.dateLabel(Math.min(w.t, C().WEEKS - 1))) + '</div></div><div style="text-align:right"><b class="num" style="font-size:20px">' + money(pr) + '</b><div class="note ' + (ch > 0.001 ? 'pos' : ch < -0.001 ? 'neg' : '') + '">' + (ch >= 0 ? '▲ ' : '▼ ') + pc1(Math.abs(ch)) + ' geçen haftaya göre</div></div></div>';
    h += goldSpark(w);
    h += '<div class="kv"><div><span>Alırsın</span><b class="num">' + money(ask) + '</b></div><div><span>Bozdurursun</span><b class="num">' + money(bid) + '</b></div><div><span>Elindeki</span><b class="num">' + tam(p.gold || 0) + '</b><span>' + ceyrek(p.gold || 0) + '</span></div><div><span>Ortalama alış</span><b class="num">' + (p.gold ? money((p.goldCost || 0) / p.gold) : '—') + '</b></div></div>';
    const can = n => Math.max(0, p.cash) >= n * ask && !w.over;
    h += '<div class="acts"><span class="lbl" style="margin:6px 4px 0 0">Al:</span><button class="btn sm" data-act="gbuy" data-v="1" data-k="gb1"' + (can(1) ? '' : ' disabled') + '>1 çeyrek</button><button class="btn sm" data-act="gbuy" data-v="' + per + '" data-k="gb4"' + (can(per) ? '' : ' disabled') + '>1 tam</button><button class="btn sm" data-act="gbuy" data-v="' + (10 * per) + '" data-k="gb40"' + (can(10 * per) ? '' : ' disabled') + '>10 tam</button><button class="btn sm" data-act="gbuy" data-v="' + half + '" data-k="gbh"' + (half > 0 && !w.over ? '' : ' disabled') + '>Kasanın yarısıyla (' + ceyrek(half) + ')</button></div>';
    h += '<div class="acts"><span class="lbl" style="margin:6px 4px 0 0">Bozdur:</span><button class="btn alt sm" data-act="gsell" data-v="1" data-k="gs1"' + ((p.gold || 0) >= 1 && !w.over ? '' : ' disabled') + '>1 çeyrek</button><button class="btn alt sm" data-act="gsell" data-v="' + per + '" data-k="gs4"' + ((p.gold || 0) >= per && !w.over ? '' : ' disabled') + '>1 tam</button><button class="btn alt sm" data-act="gsell" data-v="999999" data-k="gsa"' + ((p.gold || 0) >= 1 && !w.over ? '' : ' disabled') + '>Hepsini</button></div>';
    h += '<div class="scorebox"><b>Sezon puanın ' + tam(me ? me.score : 0) + '</b>, şehirde #' + (mi + 1) + '. Elindeki altın ' + tam(p.gold || 0) + ' + altına çevrilmemiş servetin (' + money(restV) + ') ' + (restV >= 0 ? 'yarısı' : 'tamamı, çünkü eksi') + '. Sezon bitince bu hesap kesinleşir; borç her zaman tam düşülür.</div>';
    h += '<p class="note">Altın fiyatı herkes için aynıdır ve olay takviminde görünür. Parayı işte tutmak büyütür, altına çevirmek puanı kilitler; ikisini dengelemek usta işi.</p></div>';
    h += '<h3>Kredi</h3><p class="note" style="margin-top:-4px">' + (owner ? 'Hediye para yok, kredi var. Faiz krizde uçar. Altın teminat sayılmaz.' : 'Banka sadece dükkân sahiplerine kredi açar. Önce maaşınla bir dükkân aç.') + '</p>';
    h += '<div class="kv"><div><span>Borç</span><b class="num">' + money(p.debt) + '</b></div><div><span>Yıllık faiz</span><b class="num">%' + Math.round(w.rate * 100) + '</b></div><div><span>Kredi limiti</span><b class="num">' + money(lim) + '</b></div><div><span>Kullanılabilir</span><b class="num">' + money(room) + '</b></div></div>';
    h += '<div class="acts"><button class="btn sm" data-act="borrow" data-v="2000" data-k="b2"' + (room < 2000 ? ' disabled' : '') + '>2.000 ₺ çek</button><button class="btn sm" data-act="borrow" data-v="10000" data-k="b10"' + (room < 10000 ? ' disabled' : '') + '>10.000 ₺ çek</button><button class="btn alt sm" data-act="repay" data-v="2000" data-k="r2"' + (p.debt <= 0 ? ' disabled' : '') + '>2.000 ₺ öde</button><button class="btn alt sm" data-act="repay" data-v="99999999" data-k="rall"' + (p.debt <= 0 ? ' disabled' : '') + '>Tümünü öde</button></div>';
    if (owner) {
      h += '<h3>Radyo Liman reklam kuşağı</h3><p class="note">Marka bilinirliği müşteriyi çeker, yavaş yükselir, reklamı kesince söner.</p><div class="qseg" style="margin:6px 0 8px">' + [0, 300, 1000, 3000].map(v => '<button data-act="ads" data-v="' + v + '" data-k="ads-' + v + '" aria-pressed="' + (p.ads === v) + '">' + (v ? fmt(v) + ' ₺/hf' : 'Yok') + '</button>').join('') + '</div>';
      h += '<div class="lbl">Marka bilinirliği</div><div class="meter"><i style="width:' + Math.round(Math.min(1, p.brand / 0.45) * 100) + '%"></i></div>';
      h += '<h3>Müdür</h3><label class="chk"><input type="checkbox" data-act="mgr" data-k="mgr"' + (p.manager ? ' checked' : '') + '><span>Müdür tut (900 ₺/hf). Tedarik sözleşmelerini 6 aylık yeniler, fiyatları piyasa ortalamasına çeker, hafta kapanışında nakdi bankaya taşır. Vasat ama uyumaz.</span></label>';
    }
    h += '<h3>Sezon puanı</h3><div class="fig"><svg id="chart" aria-label="Sezon puanı grafiği: sen ve şehrin birincisi, tam altın"></svg></div><p class="note"><span style="color:var(--tom);font-weight:700">━</span> sen <span style="color:#5b7c99;font-weight:700;margin-left:10px">━</span> şehrin birincisi, tam altın cinsinden</p>';
    return h;
  }

  function tabGelisim() {
    const w = W(), d = M.devSummary(w.dev), car = ls('kariyer') || { seasons: {} };
    let h = '<div id="devBox"><h2>Gelişim</h2><p class="lede">Unvanın <b>' + esc(d.title) + '</b>. Becerilerin ve bilgi defterin bu tarayıcıda saklanır ve sezonlar boyunca seninle gelir. Etkiler küçüktür; yeni sezona herkes eşite yakın başlar.</p>';
    d.skills.forEach(s => {
      const span = s.next ? s.next - s.prev : 1, prog = s.next ? Math.min(1, (s.xp - s.prev) / span) : 1;
      h += '<div class="skill"><div class="top"><b>' + esc(s.name) + '</b><span class="pips" aria-label="seviye ' + s.level + '">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k <= s.level ? 'on' : '') + '"></i>').join('') + '</span></div><div class="note">' + esc(s.desc) + '</div><div class="ubar"><i style="width:' + Math.round(prog * 100) + '%"></i></div><div class="note num">' + fmt(s.xp) + ' puan' + (s.next ? ', sonraki seviye ' + fmt(s.next) : ', en üst seviye') + '</div></div>';
    });
    h += '</div><h3>Bilgi defteri</h3><div class="book">';
    M.allSectors(w).filter(s => !s.invented).forEach(sec => {
      const on = !!w.dev.worked[sec.id];
      h += '<h4>' + secIcon(sec) + esc(sec.name) + '</h4>' + (on ? sec.insights.map(t => '<p>' + esc(t) + '</p>').join('') : '<p class="locked">Bu sektörde sözleşmeli çalışınca açılır.</p>');
    });
    h += '</div>';
    const ss = Object.keys(car.seasons).sort((a, b) => a - b);
    h += '<h3>Kariyer</h3>' + (ss.length ? '<div class="medals">' + ss.map(k => { const r = car.seasons[k]; return '<div class="medal">' + medalSvg(r.rank === 1) + '<div><b>Sezon ' + k + ': #' + r.rank + '</b><span>' + (r.medals || []).length + ' madalya, ' + esc(r.title || '') + '</span></div></div>'; }).join('') + '</div>' : '<p class="note">İlk sezonun bitince burada görünür.</p>');
    return h;
  }

  function drawChart() {
    const s = document.getElementById('chart'), w = W(); if (!s || !w) return;
    const per = C().gold.perTam, d = w.hist.filter(x => x.s != null).map(x => ({ t: x.t, you: x.s / per, top: x.ts / per }));
    const Wd = s.clientWidth, Ht = s.clientHeight; if (Wd < 20 || d.length < 2) { s.innerHTML = '<text x="8" y="20">Veri birikiyor...</text>'; return; }
    const maxV = Math.max(1, ...d.map(x => Math.max(x.you, x.top))), padL = 54, padB = 22, padT = 8;
    const x = i => padL + (Wd - padL - 8) * i / (d.length - 1), y = v => padT + (Ht - padT - padB) * (1 - Math.max(0, v) / maxV);
    const line = (k, c, sw) => '<polyline fill="none" stroke="' + c + '" stroke-width="' + sw + '" stroke-linejoin="round" points="' + d.map((pp, i) => x(i).toFixed(1) + ',' + y(pp[k]).toFixed(1)).join(' ') + '"/>';
    let g = '';
    [0, 0.5, 1].forEach(f => { const v = maxV * f; g += '<line x1="' + padL + '" x2="' + (Wd - 8) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e3e9ec"/><text x="' + (padL - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + Math.round(v) + ' tam</text>'; });
    g += '<text x="' + padL + '" y="' + (Ht - 4) + '">' + M.yearOf(d[0].t) + '</text><text x="' + (Wd - 8) + '" y="' + (Ht - 4) + '" text-anchor="end">' + M.yearOf(d[d.length - 1].t) + '</text>';
    s.innerHTML = g + line('top', '#5b7c99', 2) + line('you', '#ff4d2e', 3);
  }

  const chartRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => drawChart()) : null;

  Object.assign(U, { chartRO });
})();
