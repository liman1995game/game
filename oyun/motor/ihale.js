/* Motor · ihale, tedarik, açık artırma (motor/ihale.js)
   İhalelerin yaşam döngüsü, tedarik sözleşmeleri, şube açık artırmaları.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, SEC, SHORT_WEEKS, addNews, alert, allSectors, eraMult, firm, fmt, pick, player, rnd, shopValue } = LM;
  Object.assign(LM, { tenderName, reserveTender, tenderLifecycle, forceTender, contractsTick, auctionsTick });

  /* ---------- ihaleler ---------- */
  function tenderName(sec, did) { return (sec.tenders && sec.tenders[did]) || (C.DIST[did].name + ' ' + sec.short + ' ihalesi'); }

  function reserveTender(g, td) {
    const owner = firm(g, td.owner), sec = SEC(g, td.sector); if (!owner || !sec) return;
    const list = g.shops.filter(s => s.firm === td.owner && s.district === td.district && s.sector === td.sector);
    if (!list.length) {
      if (owner.isPlayer) {
        const fine = Math.round(td.units * td.price * 2);
        owner.wk.fines += fine; td.state = 'lost';
        alert(g, '"' + td.name + '" sözleşmesini bozdun: şube yok. Ceza ' + fmt(fine) + ' ₺', 'bad');
      } else { td.state = 'open'; td.owner = null; td.deadline = g.t + 6; }
      return;
    }
    const total = list.reduce((a, s) => a + sec.cap * s.staff, 0);
    const served = Math.min(td.units, total);
    list.forEach(s => { const u = served * (sec.cap * s.staff) / total; s.tWeek += u; s.tRevWeek += u * td.price; });
    if (served < td.units) {
      const fine = Math.round((td.units - served) * td.price * 0.5);
      owner.wk.fines += fine;
      if (owner.isPlayer && g.t % 4 === 0) alert(g, '"' + td.name + '" için kapasite yetmiyor: haftalık ceza ' + fmt(fine) + ' ₺', 'warn');
    }
  }

  function tenderLifecycle(g) {
    const t = g.t;
    g.tenders.forEach(td => {
      if (td.state === 'open' && t >= td.deadline) {
        const c = g.shops.filter(s => s.firm !== 'p' && s.district === td.district && s.sector === td.sector);
        if (c.length) { td.state = 'npc'; td.owner = c[0].firm; td.ends = t + td.weeks; addNews(g, firm(g, c[0].firm).name + ', "' + td.name + '" ihalesini aldı.', 'city'); }
        else td.state = 'gone';
      } else if ((td.state === 'active' || td.state === 'npc') && t >= td.ends) {
        if (td.state === 'active') { td.state = 'renewal'; td.deadline = t + 4; td.price = +(td.price * (0.97 + rnd(g) * 0.08)).toFixed(2); alert(g, '"' + td.name + '" bitti. 4 hafta içinde yenilemezsen rakibe geçer.', 'warn'); }
        else { td.state = 'open'; td.owner = null; td.deadline = t + 6; addNews(g, '"' + td.name + '" ihalesi yeniden açıldı.', 'city'); }
      } else if (td.state === 'renewal' && t >= td.deadline) {
        const c = g.shops.filter(s => s.firm !== 'p' && s.district === td.district && s.sector === td.sector);
        if (c.length) { td.state = 'npc'; td.owner = c[0].firm; td.ends = t + td.weeks; alert(g, 'Yenilemedin: "' + td.name + '" artık ' + firm(g, td.owner).name + ' yönetiyor.', 'bad'); }
        else { td.state = 'gone'; alert(g, 'Yenilemedin: "' + td.name + '" sona erdi.', 'bad'); }
      } else if (td.state === 'open' && td.deadline - t === 2) alert(g, '"' + td.name + '" ihalesine son 2 hafta.', 'info');
    });
    g.tenders = g.tenders.filter(td => td.state !== 'gone' && td.state !== 'lost');
    if (!g.calm && t > 3 && rnd(g) < 0.13 && g.tenders.filter(x => x.state === 'open').length < 3) {
      const secs = allSectors(g).filter(s => t >= s.unlock && eraMult(s, t) >= 0.5 && !s.invented);
      if (secs.length) {
        const sec = pick(g, secs);
        const ds = C.districts.filter(x => !g.tenders.some(td => td.sector === sec.id && td.district === x.id)).sort((a, b) => (sec.pref[b.id] || 1) - (sec.pref[a.id] || 1));
        const d = ds.length ? (rnd(g) < 0.6 ? ds[0] : pick(g, ds)) : null;
        if (d) {
          const units = Math.round(((120 + rnd(g) * 300) * Math.min(1, sec.cap / 450)) / 10) * 10;
          const td = { id: g.nextId++, name: tenderName(sec, d.id), sector: sec.id, district: d.id, units,
            price: +(sec.ref * (0.82 + rnd(g) * 0.12)).toFixed(2), weeks: rnd(g) < 0.5 ? 26 : 52, deadline: t + 6, state: 'open', owner: null, ends: 0 };
          g.tenders.push(td);
          alert(g, 'Yeni ihale: "' + td.name + '" (' + d.name + ', ' + td.weeks + ' hafta). 6 hafta içinde al, yoksa rakip alır.', 'warn');
        }
      }
    }
  }

  function forceTender(g, sid, did, units, weeks) {
    const sec = SEC(g, sid);
    g.tenders = g.tenders.filter(x => !(x.sector === sid && x.district === did && x.state === 'open'));
    const td = { id: g.nextId++, name: tenderName(sec, did), sector: sid, district: did, units, price: +(sec.ref * 0.9).toFixed(2), weeks, deadline: g.t + 6, state: 'open', owner: null, ends: 0 };
    g.tenders.push(td);
    alert(g, 'Yeni ihale: "' + td.name + '" (' + C.DIST[did].name + ', ' + weeks + ' hafta). 6 hafta içinde al, yoksa rakip alır.', 'warn');
    return td;
  }

  /* ---------- tedarik sözleşmeleri ---------- */
  function contractsTick(g) {
    const p = player(g);
    Object.keys(p.contracts).forEach(sid => {
      const c = p.contracts[sid], left = c.ends - g.t - 1, sec = SEC(g, sid);
      if (!sec || !g.shops.some(s => s.firm === 'p' && s.sector === sid)) return;
      if (left === 8) alert(g, sec.name + ' tedarik sözleşmen 8 hafta sonra bitiyor.', 'info');
      if (left === 4) alert(g, sec.name + ' tedarik sözleşmen 4 hafta sonra bitiyor. Yenilemezsen maliyet %45 artar.', 'warn');
      if (left === 1) alert(g, sec.name + ' tedarik sözleşmen haftaya bitiyor!', 'warn');
      if (left === 0) {
        if (p.manager) { c.type = 'short'; c.ends = g.t + 1 + SHORT_WEEKS; addNews(g, 'Müdürün ' + sec.name + ' tedarikini 26 hafta yeniledi (biraz pahalıya).', 'you'); }
        else alert(g, sec.name + ' tedarik sözleşmen bitti: artık piyasadan %45 pahalı alıyorsun.', 'bad');
      }
    });
    if (p.manager) g.shops.forEach(s => { if (s.firm !== 'p' || s.frozen) return; const sec = SEC(g, s.sector); s.price = +(s.price + (sec.ref - s.price) * 0.25).toFixed(2); });
  }

  /* ---------- açık artırma ---------- */
  function auctionsTick(g) {
    g.shops.forEach(s => {
      const a = s.auction; if (!a) return;
      const fair = shopValue(g, s);
      g.firms.filter(f => !f.isPlayer && !f.bankrupt && !f.retired && f.cash > 15000).forEach(f => {
        if (a.vals[f.id] == null) a.vals[f.id] = fair * (0.75 + rnd(g) * 0.5);
        const cap = Math.min(a.vals[f.id], f.cash * 0.9);
        if (a.highFirm === f.id || cap <= a.high * 1.03 || rnd(g) > 0.5) return;
        const bid = Math.round(Math.min(cap, Math.max(a.high * (1.03 + rnd(g) * 0.07), fair * (0.5 + rnd(g) * 0.2))) / 500) * 500;
        if (bid <= a.high) return;
        a.high = bid; a.highFirm = f.id; a.bids.unshift({ t: g.t, firm: f.name, amount: bid });
        if (a.ends - g.t <= 1 && a.ext < 2) { a.ends++; a.ext++; a.bids[0].ext = true; }
      });
      if (g.t >= a.ends) {
        const sec = SEC(g, s.sector), dn = C.DIST[s.district].name;
        if (a.highFirm) {
          const buyer = firm(g, a.highFirm), seller = firm(g, s.firm);
          buyer.cash -= a.high; seller.cash += a.high; s.firm = buyer.id; s.auction = null; s.frozen = false; s.till = 0; s.safe = false;
          if (seller.isPlayer) {
            if (a.high >= 150000) g.flags.auction = true;
            alert(g, 'İhale kapandı: ' + dn + ' ' + sec.short + ' şubeni ' + buyer.name + ' ' + fmt(a.high) + ' ₺ ile aldı.', 'info');
            addNews(g, buyer.name + ', ' + seller.name + ' şirketinin ' + dn + ' ' + sec.short + ' şubesini ihalede ' + fmt(a.high) + ' ₺ ile aldı.', 'you');
          }
        } else { s.auction = null; s.frozen = false; if (firm(g, s.firm).isPlayer) alert(g, 'İhaleye teklif gelmedi: ' + dn + ' ' + sec.short + ' şuben sende kaldı.', 'info'); }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
