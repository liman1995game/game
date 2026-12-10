/* Motor · zamanın akışı (motor/hafta.js)
   Hafta başı, saatlik dilim (slice), hafta sonu, ilerletme. slice içinde doğrusal olmayan iş yapma: saatlik = haftalık bozulur.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { BETA, C, QCOST, QUTIL, SEC, W0, addNews, alert, allSectors, applyEvent, avg, cardShare, cashWeek, commRate, demandOf, firm, fmt, goldAsk, hasPos, lvl, netWorth, overheadOf, player, printPaper, rentOf, shopsOf, supplyFactor, wageRate, weightsFor } = LM;
  Object.assign(LM, { weekStart, slice, fixedOf, chargeFixed, weekEnd, advanceTo, peekHour, endWeekManual });

  /* ---------- haftanın başı ---------- */
  function weekStart(g) {
    const t = g.t; g.weekStarted = t;
    C.events.forEach(ev => { if (ev.week === t && !g.fired[ev.key]) { g.fired[ev.key] = 1; applyEvent(g, ev); } });
    if (t > 0) allSectors(g).forEach(sec => {
      if (sec.unlock === t && !sec.invented) { const msg = sec.unlockNews || (sec.name + ' artık açılabilir.'); addNews(g, msg, 'event'); alert(g, msg + ' Haritada yeni sektör var.', 'info'); }
    });
    g.effects = g.effects.filter(e => e.end > t);
    g.crises.forEach(c => { if (!c.done && t >= c.end) { c.done = true; if (c.hadShop && shopsOf(g, 'p').length && netWorth(g, player(g)) > 0 && !g.bankrupt) g.flags.crisis = true; } });
    g.firms.forEach(f => { f.wk = { rev: 0, shopProfit: 0, fines: 0, net: 0, salary: 0 }; });
    g.shops.forEach(s => { s.sold = 0; s.desired = 0; s.tenderUnits = 0; s.tenderRev = 0; s.revenue = 0; s.cost = 0; s.tWeek = 0; s.tRevWeek = 0; });
    LM.tenderLifecycle(g);
    g.tenders.forEach(td => { if (td.state === 'active' || td.state === 'npc') LM.reserveTender(g, td); });
    const secs = allSectors(g);
    C.districts.forEach(d => secs.forEach(sec => {
      const key = d.id + ':' + sec.id, old = g.market[key];
      g.market[key] = { D: demandOf(g, d, sec, t), served: 0, hD: 0, hServed: 0, lw: old ? old.lw : null };
    }));
    const staffIn = {}; C.districts.forEach(d => { staffIn[d.id] = 0; });
    g.shops.forEach(s => { staffIn[s.district] = (staffIn[s.district] || 0) + s.staff; });
    g.shops.forEach(s => { s.wageRate = wageRate(g, C.DIST[s.district], firm(g, s.firm), staffIn[s.district]); });
    if (g.mode === 'canli') LM.refreshJobs(g);
    printPaper(g);
  }

  /* ---------- bir zaman dilimi: saat ya da bütün hafta ---------- */
  function slice(g, how, dry) {
    const whole = how === 'week', secs = allSectors(g);
    for (const d of C.districts) for (const sec of secs) {
      const mk = g.market[d.id + ':' + sec.id]; if (!mk) continue;
      const frac = whole ? 1 : weightsFor(d, sec)[how];
      const list = g.shops.filter(s => s.district === d.id && s.sector === sec.id);
      if (!whole) { mk.hD = mk.D * frac; mk.hServed = 0; }
      if (!list.length) continue;
      if (!(frac > 0) || !(mk.D > 0)) { list.forEach(s => { s.hSold = 0; s.hDes = 0; s.hTU = 0; s.hRev = 0; s.hProfit = 0; }); if (frac > 0 && !dry) chargeFixed(g, list, d, sec, frac); continue; }
      let W = 0;
      list.forEach(s => {
        const f = firm(g, s.firm);
        const U = -BETA * (s.price / sec.ref - 1) + QUTIL[s.quality] + 0.8 * f.brand
          - (f.isPlayer && supplyFactor(g, f, sec.id) > 1.3 ? 0.15 : 0) + (f.isPlayer ? 0.04 * lvl(g, 'satis') : 0);
        /* kartla ödemek isteyen müşterinin bir kısmı POS'u olmayan dükkândan vazgeçer */
        s.hCS = cardShare(g, d.id, s.quality, sec.id); s.hPos = hasPos(g, s);
        s.w = Math.exp(U) * (s.hPos ? 1 : 1 - s.hCS * C.pay.noPos); W += s.w;
      });
      const served = mk.D * frac * W / (W + W0);
      let over = 0;
      list.forEach(s => {
        const capH = sec.cap * s.staff * frac;
        s.hTU = Math.min(s.tWeek * frac, capH);
        s.hCapR = Math.max(0, capH - s.hTU);
        s.hDes = served * s.w / W; s.hSold = Math.min(s.hDes, s.hCapR); over += s.hDes - s.hSold;
      });
      if (over > 1e-9) {
        let sw = 0; list.forEach(s => { if (s.hCapR - s.hSold > 1e-9) sw += s.w; });
        if (sw > 0) list.forEach(s => { const sp = s.hCapR - s.hSold; if (sp > 1e-9) s.hSold += Math.min(sp, over * 0.6 * s.w / sw); });
      }
      list.forEach(s => {
        const f = firm(g, s.firm);
        const tp = s.tWeek > 0 ? s.tRevWeek / s.tWeek : 0;
        const sales = s.hSold * s.price, rev = sales + s.hTU * tp;
        /* ihale parası havaleyle gelir; dükkân satışının kartlı kısmı komisyonla bir hafta sonra yatar */
        const card = s.hPos ? sales * s.hCS : 0, comm = card * commRate(g);
        const cost = (s.hSold + s.hTU) * sec.unit * QCOST[s.quality] * supplyFactor(g, f, sec.id) + fixedOf(g, s, d, sec) * frac + comm;
        s.hRev = rev; s.hProfit = rev - cost;
        if (dry) return;
        s.sold += s.hSold; s.desired += s.hDes; s.tenderUnits += s.hTU; s.tenderRev += s.hTU * tp; s.revenue += rev; s.cost += cost;
        if (f.isPlayer) {
          f.cash += rev - card - (cost - comm); f.cardDue += card - comm;
          /* çekmece: nakit satış girer, ücret, kira ve mal parası önce çekmeceden çıkar (hafta kapanışında eksi kalırsa banka kapatır) */
          if (!f.nakliye) s.till = (s.till || 0) + (sales - card) - (cost - comm);
        } else f.cash += rev - cost;
        f.wk.rev += rev; f.wk.shopProfit += rev - cost; f.wk.comm = (f.wk.comm || 0) + comm;
        mk.served += s.hSold; if (!whole) mk.hServed += s.hSold;
      });
    }
  }

  /* haftalık sabit gider: kira, ücret, POS kirası */
  function fixedOf(g, s, d, sec) { return rentOf(g, d) * sec.rentF + (s.wageRate || d.wage) * (sec.wageF || 1) * s.staff + (hasPos(g, s) ? C.pay.posRent : 0); }

  function chargeFixed(g, list, d, sec, frac) {
    list.forEach(s => {
      const f = firm(g, s.firm), cost = fixedOf(g, s, d, sec) * frac;
      s.cost += cost; s.hProfit = -cost; f.cash -= cost; f.wk.shopProfit -= cost;
      if (f.isPlayer && !f.nakliye) s.till = (s.till || 0) - cost;
    });
  }

  /* ---------- haftanın sonu ---------- */
  function weekEnd(g) {
    const t = g.t, p = player(g);
    g.shops.forEach(s => {
      const sec = SEC(g, s.sector); if (!sec) return;
      s.profit = s.revenue - s.cost;
      s.profitHist.push(s.profit); if (s.profitHist.length > 13) s.profitHist.shift();
      s.revHist.push(s.revenue); if (s.revHist.length > 13) s.revHist.shift();
      s.util = (s.sold + s.tenderUnits) / Math.max(1, sec.cap * s.staff); s.age++;
      const mkD = g.market[s.district + ':' + s.sector];
      s.lwPrev = s.lw;
      s.lw = { t, sold: s.sold, desired: s.desired, tenderUnits: s.tenderUnits, revenue: s.revenue, cost: s.cost, profit: s.profit, util: s.util, staff: s.staff, price: s.price,
        rv: g.shops.filter(x => x.district === s.district && x.sector === s.sector && x.firm !== s.firm && x.age > 0).length,
        sup: s.firm === 'p' ? supplyFactor(g, player(g), s.sector) : 1, D: mkD ? mkD.D : 0, cap: sec.cap * s.staff };
      s.thought = LM.thoughtFor(g, s, sec);
    });
    Object.keys(g.market).forEach(k => { const mk = g.market[k]; mk.lw = { D: mk.D, served: mk.served, n: g.shops.filter(s => s.district + ':' + s.sector === k).length }; });

    g.firms.forEach(f => {
      if (f.bankrupt) return;
      const n = g.shops.filter(s => s.firm === f.id).length;
      const overhead = overheadOf(n, f.isPlayer ? g : null), mgr = f.manager ? 900 : 0, interest = f.debt * g.rate / 52;
      const nak = f.isPlayer && f.nakliye ? C.pay.transport * n : 0;
      const pre = f.wk.shopProfit - overhead - f.ads - mgr - interest - f.wk.fines - nak;
      f.p52.push(pre); if (f.p52.length > 52) f.p52.shift();
      const annual = avg(f.p52) * 52;
      const taxRate = 0.15 + 0.30 * (1 - Math.exp(-Math.max(0, annual) / 1.5e6));
      const tax = pre > 0 ? pre * taxRate : 0;
      f.cash -= overhead + f.ads + mgr + interest + f.wk.fines + nak + tax;
      Object.assign(f.wk, { overhead, mgr, interest, tax, taxRate, pre, net: pre - tax, n, nak });
      const target = 0.12 * Math.log(1 + f.ads / 400) + 0.025 * Math.min(n, 8) + (f.isPlayer ? 0 : 0.08);
      f.brand += (target - f.brand) * 0.04;
      if (!f.isPlayer) {
        /* rakipler kasada tuttukları payın üstünü her hafta dağıtır: bir kısmı ortaklara temettü (şehirden çıkar), kalanı altına gider */
        const N = C.npcCash[f.style === 'holding' ? 'holding' : 'other'];
        if (f.cash > N.keep) { const amt = (f.cash - N.keep) * N.rate; f.cash -= amt; f.gold = (f.gold || 0) + amt * N.gold / goldAsk(t); }
        f.idle = n ? 0 : f.idle + 1;
        if (f.idle >= 26 && !f.retired) f.retired = true;
      }
    });

    cashWeek(g);
    LM.payJob(g);
    p.lastWk = Object.assign({ t }, p.wk);
    LM.devWeek(g);
    LM.contractsTick(g);
    LM.auctionsTick(g);
    g.firms.forEach((f, i) => { if (!f.isPlayer && !f.bankrupt && !f.retired) LM.npcAct(g, f, i); });
    LM.entrants(g);
    LM.solvency(g);
    if (!g.over) LM.advisor(g);

    const nw = netWorth(g, p);
    if (p.gold >= C.gold.medalTam * C.gold.perTam && !g.flags.gold100) { g.flags.gold100 = true; addNews(g, p.name + ' kasasında ' + fmt(C.gold.medalTam) + ' tam altın biriktirdi! Kuyumcular Çarşısı bunu konuşuyor.', 'you'); }
    if (t % 4 === 0) {
      const r = LM.cityRanks(g), me = r.find(x => x.f.isPlayer);
      g.hist.push({ t, you: Math.round(nw), top: Math.round(r[0].nw), topName: r[0].f.name, s: +(me ? me.score : 0).toFixed(1), ts: +r[0].score.toFixed(1) });
    }
    if (t % 52 === 51) LM.yearAwards(g);
    /* yapay zekâ deneyimi (motor/yz.js): müdavimler, hayal basamakları, köşe zamanı */
    if (g.yz && LM.yzHafta) LM.yzHafta(g);
    g.lastWeek = { t, net: Math.round(p.wk.net || 0), salary: Math.round(p.wk.salary || 0), cash: Math.round(p.cash) };
    g.t = t + 1;
    if (g.t >= C.WEEKS) LM.finish(g);
  }

  /* ---------- zamanı ilerlet ---------- */
  function advanceTo(g, target) {
    target = Math.min(Math.floor(target), C.HOURS);
    let lastWhole = false;
    while (g.H < target && !g.over) {
      if (g.weekStarted !== g.t) weekStart(g);
      const how = g.H % 168;
      /* hourTick: gün kapanışında yevmiye, süresi dolan ek iş (motor/gundelik.js) */
      if (how === 0 && target - g.H >= 168) { slice(g, 'week'); g.H += 168; LM.hourTick(g); weekEnd(g); lastWhole = true; }
      else { slice(g, how); g.H += 1; lastWhole = false; LM.hourTick(g); if (g.H % 168 === 0) weekEnd(g); }
    }
    if (g.H >= C.HOURS && !g.over) LM.finish(g);
    if (lastWhole && !g.over) peekHour(g);
    return g;
  }

  function peekHour(g) {
    if (g.over) return;
    if (g.weekStarted !== g.t) return;
    slice(g, g.H % 168, true);
  }

  function endWeekManual(g) { const target = (Math.floor(g.H / 168) + 1) * 168; return advanceTo(g, target); }
})(typeof window !== 'undefined' ? window : globalThis);
