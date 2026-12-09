/* Motor · kayıt uzlaştırma ve dışa açılan API (motor/son.js)
   Yüklenen kaydı veriyle uzlaştırır (eski sürüm alanları burada doldurulur), LimanMotor API'sini kurar. En son yüklenir.
   Parçalar index.html'deki sırayla yüklenir; ortak tanımlar LM nesnesinde durur.
   Önceki parçalardan gelenler en üstte alınır; sonraki parçalardakilere LM.ad ile erişilir. */
(function (root) {
  'use strict';
  const LM = root.LimanMotorIc || (root.LimanMotorIc = {});
  const { C, DAYS, LOGO, LONG_WEEKS, MONTHS, PLAYER_COLOR, SEC, SHORT_WEEKS, SUPPLY, acceptJob, acceptTender, addXP, advanceTo, allSectors, avg, borrow, buyGold, buySafe, canOpen, cardShare, cheat, cityRanks, clock, closeShop, commRate, createWorld, dateLabel, dayToDate, demandOf, deposit, devSummary, diagnose, districtRanks, effectMult, endWeekManual, equipValue, eraMult, expectedDemand, exposedOf, firm, fmt, forceEntrant, forceJobs, forceTender, goldAsk, goldBid, goldPrice, hasPos, init, invent, isOpen, jobCapped, levelOf, loanLimit, logoId, marketEstimate, marketShares, netWorth, normDev, openShop, overheadOf, parseDate, peekHour, player, printPaper, quitJob, refreshJobs, rentOf, repay, robChance, scoreOf, seasonMult, sellGold, setAds, setLogo, setManager, setNakliye, setPos, setPrice, setQuality, setStaff, shopValue, shopsOf, signContract, startAuction, supplyFactor, tillOf, wageRate, wealthOf, weekIn, weightsFor, yearOf } = LM;
  Object.assign(LM, { reconcile });

  /* ---------- kayıttan dönen dünyayı veriyle uzlaştır ---------- */
  function reconcile(g) {
    if (!C) init();
    g.shops = g.shops.filter(s => SEC(g, s.sector) && C.DIST[s.district]);
    g.dev = normDev(g.dev); g.devLog = g.devLog || [];
    /* 0.3 kayıtları: altın, nakit ve kart alanları yoksa varsayılanla doldur (kayıt biçimi yine v:2) */
    g.firms.forEach(f => {
      if (!(f.gold >= 0)) f.gold = 0;
      if (f.isPlayer) { ['goldCost', 'cardIn', 'cardDue'].forEach(k => { if (!isFinite(f[k])) f[k] = 0; }); f.nakliye = !!f.nakliye; f.logo = logoId(f.logo); }
    });
    g.shops.forEach(s => {
      if (!isFinite(s.till)) s.till = 0;
      s.safe = !!s.safe;
      if (s.firm === 'p' && typeof s.pos !== 'boolean') s.pos = cardShare(g, s.district, s.quality, s.sector) >= C.pay.posDefault;
    });
    /* 0.4.1 ve öncesi: ek iş ve mesai alanları yok; işteki yevmiye bu haftadan başlar */
    const p = player(g);
    if (p) {
      if (p.gig === undefined) p.gig = null;
      if (!isFinite(p.gigDay)) p.gigDay = -1;
      if (!isFinite(p.gigN)) p.gigN = 0;
      if (!Array.isArray(p.gigIds)) p.gigIds = [];
      if (!isFinite(p.shiftDay)) p.shiftDay = -1;
      if (!Array.isArray(p.shiftSeen)) p.shiftSeen = [];
    }
    g.robLog = Array.isArray(g.robLog) ? g.robLog : [];
    if (g.paper === undefined) g.paper = null;
    if (!isFinite(g.tillWarned)) g.tillWarned = 0;
    g.flags = Object.assign({ gold100: false, goldCrisis: false }, g.flags || {});
    return g;
  }

  const api = {
    init, config: () => C, createWorld, advanceTo, endWeekManual, peekHour, reconcile,
    clock, dateLabel, yearOf, weekIn, parseDate, dayToDate, MONTHS, DAYS,
    SEC, allSectors, firm, player, shopsOf, isOpen, weightsFor,
    eraMult, seasonMult, effectMult, demandOf, supplyFactor, wageRate, rentOf, overheadOf, equipValue, shopValue, netWorth, loanLimit,
    cityRanks, districtRanks, marketShares, marketEstimate, expectedDemand, diagnose,
    canOpen, openShop, closeShop, setPrice, setStaff, setQuality, signContract, acceptTender, startAuction, setAds, setManager, borrow, repay, cheat, invent,
    acceptJob, quitJob, forceJobs, forceEntrant, forceTender, refreshJobs,
    devSummary, levelOf, normDev, addXP, fmt, avg, SUPPLY, LONG_WEEKS, SHORT_WEEKS, PLAYER_COLOR,
    /* 0.4: nakit, kart, altın, gazete, marka */
    jobCapped, cardShare, commRate, hasPos, tillOf, exposedOf, robChance, deposit, setNakliye, setPos, buySafe,
    goldPrice, goldBid, goldAsk, scoreOf, wealthOf, buyGold, sellGold, printPaper, setLogo, logoId, LOGO,
    /* 0.4.2: yevmiye, ek iş panosu, mesai */
    gigBoard: LM.gigBoard, gigStatus: LM.gigStatus, takeGig: LM.takeGig, shiftToday: LM.shiftToday, answerShift: LM.answerShift
  };

  root.LimanMotor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  Object.assign(LM, { api });
})(typeof window !== 'undefined' ? window : globalThis);
