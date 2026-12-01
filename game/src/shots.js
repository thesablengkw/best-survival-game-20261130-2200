// shots.js — one job: staged screenshot states. Each ?shot= value is a
// believable mid-run moment with fixed seed, clock, positions and HUD numbers
// — a real render of the game's own code, never a mockup. The clock and the
// score are consistent with the scene (no frozen 0:00 / SCORE 000000 tell).
(function () {
  window.SW = window.SW || {};

  // stage: apply a shot's state to the live game objects, then freeze.
  window.SW.applyShot = function (shot, game) {
    var hero = SW.getHero();
    var surv = SW.getSurvival();
    var world = SW.getWorld();
    SW.resetRng(1);
    game.inventory = { driftwood: 0, kelp: 0, stone: 0, rope: 0 };
    if (shot === 'cover') {
      surv.day = 2; surv.clock = 0.60; surv.health = 86; surv.hunger = 64;
      surv.score = 2840; surv.combo = 3; surv.gathered = 21; surv.built = 2;
      game.inventory = { driftwood: 4, kelp: 3, stone: 2, rope: 1 };
      game.builds.signalFire = 1;
      game.builds.shelter = 1;
      SW.buildSignalFireMesh(game.scene, world.campPos);
      SW.buildShelterMesh(game.scene, world.campPos);
      hero.pos.set(2.5, 0, 3.5);
      hero.camYaw = 2.6; hero.camPitch = 0.3; hero.camDist = 10;
      SW.spawnTideHound(game.scene, hero.pos, 'RUKA');
      SW.spawnTideHound(game.scene, hero.pos, 'SABLE');
      var h = SW.getHounds();
      if (h[0]) { h[0].pos.set(-5, 0, 11); h[0].pos.y = SW.duneHeight(-5, 11); }
      if (h[1]) { h[1].pos.set(7, 0, 13); h[1].pos.y = SW.duneHeight(7, 13); }
      SW.showBanner('SIGNAL FIRE LIT! +250', 'The hounds will think twice now.');
    } else if (shot === 'day') {
      surv.day = 1; surv.clock = 0.25; surv.health = 94; surv.hunger = 82;
      surv.score = 1240; surv.combo = 2; surv.gathered = 9; surv.built = 0;
      game.inventory = { driftwood: 2, kelp: 4, stone: 1, rope: 0 };
      hero.pos.set(15, 0, 11);
      hero.camYaw = 2.2; hero.camPitch = 0.34; hero.camDist = 9;
      var near = SW.nearestNode(hero.pos, 30);
      if (near) { hero.pos.set(near.pos.x - 1.5, 0, near.pos.z + 1.5); }
      SW.spawnTideHound(game.scene, hero.pos, 'FENN');
      var hf = SW.getHounds();
      if (hf[0]) { hf[0].pos.set(8, 0, 16); hf[0].pos.y = SW.duneHeight(8, 16); }
      SW.showBanner('GATHERED +2 KELP', 'Score +20  ·  COMBO x2');
    } else if (shot === 'night') {
      surv.day = 2; surv.clock = 0.82; surv.health = 71; surv.hunger = 48;
      surv.score = 4210; surv.combo = 4; surv.gathered = 26; surv.built = 3;
      game.inventory = { driftwood: 1, kelp: 2, stone: 0, rope: 0 };
      game.builds.signalFire = 1;
      game.builds.shelter = 1;
      game.builds.tideNet = 1;
      SW.buildSignalFireMesh(game.scene, world.campPos);
      SW.buildShelterMesh(game.scene, world.campPos);
      SW.buildTideNetMesh(game.scene, world.campPos);
      hero.pos.set(1.5, 0, 2.5);
      hero.camYaw = 2.9; hero.camPitch = 0.26; hero.camDist = 8.5;
      hero.swing = 0.5;
      SW.applyTorchSwingPose();
      SW.spawnTideHound(game.scene, hero.pos, 'RUKA');
      SW.spawnTideHound(game.scene, hero.pos, 'SABLE');
      SW.spawnTideHound(game.scene, hero.pos, 'MIRA');
      var hn = SW.getHounds();
      var spots = [[-3, 9], [5, 10], [1, 12]];
      for (var i = 0; i < hn.length && i < 3; i++) {
        hn[i].pos.set(spots[i][0], 0, spots[i][1]);
        hn[i].pos.y = SW.duneHeight(spots[i][0], spots[i][1]);
      }
      SW.showBanner('RUKA REPELLED! +150', 'Ember pelt claimed. The pack remembers.');
    } else if (shot === 'craft') {
      surv.day = 1; surv.clock = 0.58; surv.health = 90; surv.hunger = 70;
      surv.score = 1980; surv.combo = 0; surv.gathered = 14; surv.built = 2;
      game.inventory = { driftwood: 2, kelp: 3, stone: 2, rope: 2 };
      game.builds.signalFire = 1;
      game.builds.shelter = 1;
      SW.buildSignalFireMesh(game.scene, world.campPos);
      SW.buildShelterMesh(game.scene, world.campPos);
      hero.pos.set(1.5, 0, 0.5);
      hero.camYaw = 2.5; hero.camPitch = 0.3; hero.camDist = 8;
      game.buildMenuOpen = true;
      SW.showBanner('SHELTER RAISED! +400', 'Lantern Roost has a roof.');
    }
    hero.pos.y = SW.duneHeight(hero.pos.x, hero.pos.z);
    hero.group.position.copy(hero.pos);
    hero.group.rotation.y = hero.angle;
    game.mode = 'shot';
  };
})();
