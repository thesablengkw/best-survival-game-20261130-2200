// hud.js — one job: the HUD. Glassmorphic panels in the same art as the
// world, legible at contact-sheet size. Ten systems, always on screen:
// health, hunger, day + clock, score + combo, inventory, build panel,
// threat panel, objective, compass, celebration banner.
(function () {
  window.SW = window.SW || {};

  function el(id) {
    return document.getElementById(id);
  }
  function setText(id, text) {
    var n = el(id);
    if (n && n.textContent !== text) n.textContent = text;
  }
  function setWidth(id, pct) {
    var n = el(id);
    if (n) n.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function setVisible(id, on) {
    var n = el(id);
    if (n) n.style.display = on ? '' : 'none';
  }

  var INV_LABEL = { driftwood: 'DRIFTWOOD', kelp: 'KELP', stone: 'STONE', rope: 'ROPE' };

  window.SW.refreshHud = function (state) {
    var surv = state.survival;
    if (!surv) return;
    setWidth('hud-health-fill', surv.health);
    setText('hud-health-num', Math.round(surv.health) + '');
    setWidth('hud-hunger-fill', surv.hunger);
    setText('hud-hunger-num', Math.round(surv.hunger) + '');
    setText('hud-day', 'DAY ' + surv.day);
    setText('hud-clock', SW.clockLabel(surv.clock));
    var mood = SW.moodOfClock(surv.clock);
    setText('hud-mood', mood.toUpperCase());
    setText('hud-score', '' + surv.score);
    setText('hud-combo', surv.combo > 1 ? 'COMBO x' + surv.combo : '');
    var inv = state.inventory;
    var invHtml = '';
    var keys = Object.keys(INV_LABEL);
    for (var i = 0; i < keys.length; i++) {
      invHtml += '<div class="inv-slot"><span class="inv-name">' + INV_LABEL[keys[i]] + '</span><span class="inv-count">' + (inv[keys[i]] || 0) + '</span></div>';
    }
    var invNode = el('hud-inventory');
    if (invNode && invNode.innerHTML !== invHtml) invNode.innerHTML = invHtml;
    var builds = state.builds;
    var buildHtml = '';
    for (var b = 0; b < SW.RECIPES.length; b++) {
      var r = SW.RECIPES[b];
      var done = builds && builds[r.id] === 1;
      var afford = SW.canAfford(r, inv);
      buildHtml += '<div class="build-row' + (done ? ' built' : '') + (afford && !done ? ' afford' : '') + '">'
        + '<span class="build-name">' + r.name + '</span>'
        + '<span class="build-state">' + (done ? 'BUILT' : SW.costText(r, inv)) + '</span>'
        + '<span class="build-key">[' + (b + 1) + ']</span></div>';
    }
    var buildNode = el('hud-builds');
    if (buildNode && buildNode.innerHTML !== buildHtml) buildNode.innerHTML = buildHtml;
    var near = state.nearestHound;
    if (near) {
      setVisible('hud-threat', true);
      setText('hud-threat-name', near.hound.name + ' · DUSKFIN TIDE-HOUND');
      setText('hud-threat-dist', Math.round(near.dist) + 'm');
      setText('hud-threat-state', near.dist < 6 ? 'CLOSING IN!' : near.dist < 14 ? 'STALKING' : 'CIRCLING');
    } else {
      setVisible('hud-threat', false);
    }
    var obj = 'Gather driftwood and stone for the signal fire.';
    if (builds && builds.signalFire === 1 && builds.shelter !== 1) obj = 'Signal fire lit. Raise the shelter before dark.';
    else if (builds && builds.shelter === 1 && builds.tideNet !== 1) obj = 'Shelter up. Set the tide net for morning kelp.';
    else if (builds && builds.tideNet === 1) obj = 'Camp complete. Survive the night — dawn is coming.';
    if (mood === 'night') obj = 'NIGHT: stay in the firelight. Swing the torch [SPACE].';
    setText('hud-objective', '◆ ' + obj);
    var ch = state.channel;
    setVisible('hud-gather-bar', !!ch);
    if (ch) {
      setWidth('hud-gather-fill', (ch.t / 1.2) * 100);
      setText('hud-gather-label', 'GATHERING ' + ch.node.label + '…');
    }
    if (surv.banner && surv.bannerTimer > 0) {
      setVisible('hud-banner', true);
      setText('hud-banner-text', surv.banner.text);
      setText('hud-banner-sub', surv.banner.sub);
    } else {
      setVisible('hud-banner', false);
    }
    var yaw = state.camYaw || 0;
    var deg = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
    var dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    setText('hud-compass', '◀ ' + dirs[Math.round(deg / 45) % 8] + ' ' + Math.round(deg) + '° ▶');
    setVisible('hud-title', state.mode === 'title');
    setVisible('hud-over', surv.gameOver);
    if (surv.gameOver) {
      setText('hud-over-score', 'SCORE ' + surv.score + ' · DAY ' + surv.day + ' · ' + surv.nightsSurvived + ' NIGHTS SURVIVED');
    }
    setVisible('hud-build-menu', state.buildMenuOpen);
  };

  window.SW.setBuildMenu = function (open) {
    setVisible('hud-build-menu', open);
  };
})();
