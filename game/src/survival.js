// survival.js — one job: the survivor's body and the run's score.
// Health, hunger, the day clock, eating, combo score and game over live here.
// A day lasts 240 seconds: day, then dusk, then a night of hounds.
(function () {
  window.SW = window.SW || {};
  var S = null;

  window.SW.newSurvivalRun = function () {
    S = {
      health: 100, hunger: 100, day: 1, clock: 0.08,
      score: 0, combo: 0, comboTimer: 0, nightsSurvived: 0,
      gathered: 0, built: 0, houndsRepelled: 0,
      gameOver: false, won: false, banner: null, bannerTimer: 0
    };
    return S;
  };

  window.SW.getSurvival = function () {
    return S;
  };

  window.SW.moodOfClock = function (clock) {
    if (clock < 0.55) return 'day';
    if (clock < 0.66) return 'dusk';
    return 'night';
  };

  window.SW.clockLabel = function (clock) {
    var minutes = Math.floor(clock * 24 * 60);
    var hh = Math.floor(minutes / 60);
    var mm = minutes % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  };

  window.SW.showBanner = function (text, sub) {
    if (!S) return;
    S.banner = { text: text, sub: sub || '' };
    S.bannerTimer = 2.6;
  };

  window.SW.addScore = function (base, reason) {
    if (!S || S.gameOver) return 0;
    S.combo = Math.min(5, S.combo + 1);
    S.comboTimer = 8;
    var gained = base * S.combo;
    S.score += gained;
    return gained;
  };

  window.SW.eatKelp = function (inv) {
    if (!S || S.gameOver) return false;
    if (inv.kelp < 1) return false;
    inv.kelp -= 1;
    S.hunger = Math.min(100, S.hunger + 26);
    S.health = Math.min(100, S.health + 6);
    SW.addScore(5, 'eat');
    SW.showBanner('ATE KELP +26 HUNGER', 'The tide provides.');
    return true;
  };

  window.SW.hurtSurvivor = function (amount) {
    if (!S || S.gameOver) return;
    S.health -= amount;
    S.combo = 0;
    if (S.health <= 0) {
      S.health = 0;
      S.gameOver = true;
      S.won = false;
    }
  };

  // Advance the body clock. dt is seconds of play. Returns the new mood.
  window.SW.tickSurvival = function (dt, mood) {
    if (!S || S.gameOver) return mood;
    var prev = SW.moodOfClock(S.clock);
    S.clock += dt / 240;
    if (S.clock >= 1) {
      S.clock -= 1;
      S.day += 1;
      S.nightsSurvived += 1;
      S.score += 1000;
      SW.showBanner('NIGHT SURVIVED! +1000', 'Day ' + S.day + ' dawns on Kalapara Isle.');
    }
    if (S.comboTimer > 0) {
      S.comboTimer -= dt;
      if (S.comboTimer <= 0) S.combo = 0;
    }
    if (S.bannerTimer > 0) S.bannerTimer -= dt;
    S.hunger -= dt * 0.55;
    if (S.hunger <= 0) {
      S.hunger = 0;
      S.health -= dt * 1.6;
      if (S.health <= 0) {
        S.health = 0;
        S.gameOver = true;
      }
    }
    if (mood === 'night') S.hunger -= dt * 0.2;
    return SW.moodOfClock(S.clock);
  };
})();
