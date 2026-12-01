// main.js — one job: boot and run Saltwind Keel. Renderer, scene, the fixed
// timestep loop, keyboard + mouse input, mood changes, and ?shot= staging.
// No network, no wall-clock logic: the game clock advances by fixed dt.
(function () {
  window.SW = window.SW || {};
  var game = null;

  window.SW.getScene = function () {
    return game ? game.scene : null;
  };
  window.SW.getGame = function () {
    return game;
  };

  function readShotParam() {
    try {
      var q = new URLSearchParams(window.location.search);
      return q.get('shot');
    } catch (e) {
      return null;
    }
  }

  window.SW.bootSaltwindKeel = function () {
    var canvas = document.getElementById('game-canvas');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ec3e8);
    scene.fog = new THREE.Fog(0xa8c8dd, 55, 165);
    var camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 500);
    SW.buildLightingRig(scene);
    var world = SW.buildKalaparaIsle(scene);
    var hero = SW.buildSurvivor(scene);
    var survival = SW.newSurvivalRun();
    var builds = SW.newBuilds();
    SW.buildGatherNodes(scene, world.nodeSpots);
    var obstacles = [];
    for (var oi = 0; oi < 34; oi++) obstacles.push({ x: 0, z: 0, r: 0 });
    game = {
      renderer: renderer, scene: scene, camera: camera, world: world,
      hero: hero, survival: survival, builds: builds,
      inventory: { driftwood: 0, kelp: 0, stone: 0, rope: 0 },
      keys: {}, mode: 'title', paused: false, buildMenuOpen: false,
      obstacles: [
        { x: -26, z: -16, r: 5.5 }, { x: 0, z: 0, r: 1.6 },
        { x: -9, z: -6, r: 0.6 }, { x: 10, z: -8, r: 0.6 }, { x: -13, z: 5, r: 0.6 },
        { x: 13, z: 7, r: 0.6 }, { x: -5, z: 13, r: 0.6 }, { x: 16, z: -2, r: 0.6 }
      ],
      mood: 'day', shotTicks: 0
    };
    var shot = readShotParam();
    if (shot) {
      game.mode = 'shot';
      SW.applyShot(shot, game);
      game.mood = SW.moodOfClock(survival.clock);
      var colors = SW.applyMoodLighting(game.mood, SW.fireLevel());
      scene.background.setHex(colors.sky);
      scene.fog.color.setHex(colors.fog);
      SW.applySkyMood(game.mood);
      SW.placeCamera(camera);
      // Settle particles and fire for 30 fixed ticks, then render once frozen.
      for (var t = 0; t < 30; t++) {
        SW.tickCrafting(1 / 60, survival.clock, hero.pos, world.campPos);
        SW.tickParticles(1 / 60);
      }
      var nearH = SW.nearestHound(hero.pos);
      SW.refreshHud({
        survival: survival, inventory: game.inventory, builds: game.builds,
        nearestHound: nearH, channel: null, camYaw: hero.camYaw, mode: 'shot',
        buildMenuOpen: game.buildMenuOpen
      });
      renderer.render(scene, camera);
      window.__shotReady = true;
      return game;
    }

    window.addEventListener('keydown', function (ev) {
      game.keys[ev.code] = true;
      SW.unlockAudio();
      if (game.mode === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) startPlay();
      if (ev.code === 'KeyE') game.keys.gather = true;
      if (ev.code === 'Space') { SW.swingTorch(); SW.torchHit(hero.pos, hero.angle); }
      if (ev.code === 'KeyB') game.buildMenuOpen = !game.buildMenuOpen;
      if (ev.code === 'Digit1') SW.tryBuild('signalFire', game.inventory, scene, world.campPos);
      if (ev.code === 'Digit2') SW.tryBuild('shelter', game.inventory, scene, world.campPos);
      if (ev.code === 'Digit3') SW.tryBuild('tideNet', game.inventory, scene, world.campPos);
      if (ev.code === 'KeyF') SW.eatKelp(game.inventory);
      if (ev.code === 'KeyP') game.paused = !game.paused;
      if (ev.code === 'KeyM') SW.toggleMute();
      if (survival.gameOver && ev.code === 'KeyR') location.reload();
    });
    window.addEventListener('keyup', function (ev) {
      game.keys[ev.code] = false;
      if (ev.code === 'KeyE') game.keys.gather = false;
    });
    var dragging = false;
    var lastX = 0;
    var lastY = 0;
    canvas.addEventListener('mousedown', function (ev) { dragging = true; lastX = ev.clientX; lastY = ev.clientY; });
    window.addEventListener('mouseup', function () { dragging = false; });
    window.addEventListener('mousemove', function (ev) {
      if (!dragging) return;
      SW.dragCamera(ev.clientX - lastX, ev.clientY - lastY);
      lastX = ev.clientX;
      lastY = ev.clientY;
    });
    canvas.addEventListener('click', function () {
      SW.unlockAudio();
      if (game.mode === 'play') { SW.swingTorch(); SW.torchHit(hero.pos, hero.angle); }
    });
    document.getElementById('start-button').addEventListener('click', startPlay);
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    function startPlay() {
      if (game.mode !== 'title') return;
      game.mode = 'play';
      SW.showBanner('DAY 1 — SURVIVE KALAPARA ISLE', 'Gather. Build. Light the signal fire before dark.');
    }
    var last = performance.now();
    var acc = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (game.paused || game.mode === 'title' || survival.gameOver) {
        SW.placeCamera(camera);
        renderer.render(scene, camera);
        return;
      }
      acc += dt;
      var step = 1 / 60;
      var guard = 0;
      while (acc >= step && guard < 5) {
        acc -= step;
        guard++;
        SW.moveSurvivor(game.keys, step, game.obstacles);
        var mood = SW.tickSurvival(step, game.mood);
        if (mood !== game.mood) {
          game.mood = mood;
          var c = SW.applyMoodLighting(mood, SW.fireLevel());
          scene.background.setHex(c.sky);
          scene.fog.color.setHex(c.fog);
          SW.applySkyMood(mood);
          if (mood === 'dusk') SW.showBanner('DUSK FALLS', 'The Duskfins are stirring. Get to the firelight.');
        }
        SW.tickHounds(step, hero.pos, world.campPos, game.mood, SW.fireLevel() === 1, scene);
        SW.tickCrafting(step, survival.clock, hero.pos, world.campPos);
        SW.tickParticles(step);
        var ch = SW.gatherTick(hero.pos, !!game.keys.gather, step, game.inventory);
        if (SW.rng() < 0.02) SW.playCrackle();
        game.channel = SW.getGatherChannel();
      }
      var rig = SW.getLightingRig();
      if (rig) rig.lantern.position.set(hero.pos.x - 0.4, hero.pos.y + 0.9, hero.pos.z + 0.2);
      if (rig) rig.fire.position.set(world.campPos.x, world.campPos.y + 2, world.campPos.z);
      SW.placeCamera(camera);
      var nearHound = SW.nearestHound(hero.pos);
      SW.refreshHud({
        survival: survival, inventory: game.inventory, builds: game.builds,
        nearestHound: nearHound, channel: game.channel, camYaw: hero.camYaw,
        mode: game.mode, buildMenuOpen: game.buildMenuOpen
      });
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
    return game;
  };

  document.addEventListener('DOMContentLoaded', function () {
    try {
      SW.bootSaltwindKeel();
    } catch (err) {
      window.__bootError = String(err && err.message || err);
      var box = document.getElementById('boot-error');
      if (box) {
        box.style.display = 'block';
        box.textContent = 'Boot error: ' + window.__bootError;
      }
    }
  });
})();
