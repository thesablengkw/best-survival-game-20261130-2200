// crafting.js — one job: building. Gathering leads to crafting that answers
// a danger: the signal fire keeps the hounds back, the shelter heals, the
// tide net feeds. Recipes, costs, build progress and the camp structures.
(function () {
  window.SW = window.SW || {};
  var builds = null;
  var meshes = {};

  window.SW.RECIPES = [
    { id: 'signalFire', name: 'SIGNAL FIRE', cost: { driftwood: 3, stone: 2 }, desc: 'Light it: hounds keep their distance.' },
    { id: 'shelter', name: 'DRIFTWOOD SHELTER', cost: { driftwood: 5, rope: 2 }, desc: 'Sleep safe: slow healing inside.' },
    { id: 'tideNet', name: 'TIDE NET', cost: { rope: 2, kelp: 2 }, desc: 'Passive kelp every morning.' }
  ];

  window.SW.newBuilds = function () {
    builds = { signalFire: 0, shelter: 0, tideNet: 0 };
    return builds;
  };

  window.SW.getBuilds = function () {
    return builds;
  };

  window.SW.canAfford = function (recipe, inv) {
    var keys = Object.keys(recipe.cost);
    for (var i = 0; i < keys.length; i++) {
      if ((inv[keys[i]] || 0) < recipe.cost[keys[i]]) return false;
    }
    return true;
  };

  window.SW.costText = function (recipe, inv) {
    var parts = [];
    var keys = Object.keys(recipe.cost);
    for (var i = 0; i < keys.length; i++) {
      parts.push(keys[i].toUpperCase() + ' ' + (inv[keys[i]] || 0) + '/' + recipe.cost[keys[i]]);
    }
    return parts.join('  ·  ');
  };

  // Build at the camp. Returns true when the build lands.
  window.SW.tryBuild = function (recipeId, inv, scene, campPos) {
    if (!builds) return false;
    if (builds[recipeId] >= 1) return false;
    var recipe = null;
    for (var i = 0; i < SW.RECIPES.length; i++) {
      if (SW.RECIPES[i].id === recipeId) recipe = SW.RECIPES[i];
    }
    if (!recipe || !SW.canAfford(recipe, inv)) return false;
    var keys = Object.keys(recipe.cost);
    for (var k = 0; k < keys.length; k++) inv[keys[k]] -= recipe.cost[keys[k]];
    builds[recipeId] = 1;
    var surv = SW.getSurvival();
    if (surv) surv.built += 1;
    if (recipeId === 'signalFire') {
      meshes.signalFire = SW.buildSignalFireMesh(scene, campPos);
      SW.addScore(250, 'build');
      SW.showBanner('SIGNAL FIRE LIT! +250', 'The hounds will think twice now.');
    } else if (recipeId === 'shelter') {
      meshes.shelter = SW.buildShelterMesh(scene, campPos);
      SW.addScore(400, 'build');
      SW.showBanner('SHELTER RAISED! +400', 'Lantern Roost has a roof.');
    } else {
      meshes.tideNet = SW.buildTideNetMesh(scene, campPos);
      SW.addScore(300, 'build');
      SW.showBanner('TIDE NET SET! +300', 'Kelp will gather itself by morning.');
    }
    SW.playBuild();
    return true;
  };

  window.SW.buildSignalFireMesh = function (scene, campPos) {
    var g = new THREE.Group();
    var logMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 1 });
    for (var i = 0; i < 5; i++) {
      var log = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.9, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i / 5) * Math.PI;
      log.position.y = 0.55;
      log.castShadow = true;
      g.add(log);
    }
    var flameMat = new THREE.MeshBasicMaterial({ color: 0xffb03a });
    var flame = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.15, 8), flameMat);
    flame.position.y = 1.25;
    g.add(flame);
    var flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    flameInner.position.y = 1.15;
    g.add(flameInner);
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: SW.makeGlowTexture('rgba(255,170,60,0.85)', 'rgba(255,90,20,0)'), transparent: true, depthWrite: false }));
    glow.scale.set(5, 5, 1);
    glow.position.y = 1.4;
    g.add(glow);
    g.position.copy(campPos);
    g.position.y += 0.1;
    scene.add(g);
    return { group: g, flame: flame, flameInner: flameInner, glow: glow };
  };

  window.SW.buildShelterMesh = function (scene, campPos) {
    var g = new THREE.Group();
    var wood = new THREE.MeshStandardMaterial({ color: 0x7a5a30, roughness: 1 });
    var leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.95, side: THREE.DoubleSide });
    for (var i = 0; i < 4; i++) {
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 6), wood);
      var a = (i / 4) * Math.PI * 2 + 0.4;
      pole.position.set(Math.cos(a) * 1.3, 1.2, Math.sin(a) * 1.1);
      pole.rotation.z = Math.cos(a) * 0.25;
      pole.rotation.x = -Math.sin(a) * 0.25;
      pole.castShadow = true;
      g.add(pole);
    }
    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 4), leaf);
    roof.position.y = 2.6;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
    var bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.9), new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 }));
    bed.position.set(0, 0.15, 0.2);
    g.add(bed);
    g.position.set(campPos.x - 4.5, campPos.y, campPos.z + 3.5);
    g.rotation.y = 0.6;
    scene.add(g);
    return { group: g };
  };

  window.SW.buildTideNetMesh = function (scene, campPos) {
    var g = new THREE.Group();
    var netMat = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 });
    for (var i = 0; i < 2; i++) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.6, 6), netMat);
      post.position.set(-0.9 + i * 1.8, 0.8, 0);
      g.add(post);
    }
    var net = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1, 6, 4), new THREE.MeshStandardMaterial({ color: 0xd8c090, roughness: 1, side: THREE.DoubleSide, wireframe: true }));
    net.position.y = 0.9;
    g.add(net);
    g.position.set(campPos.x + 5, campPos.y, campPos.z - 4);
    g.rotation.y = -0.4;
    scene.add(g);
    return { group: g };
  };

  // Per-frame: flicker the fire, heal inside the shelter, net income at dawn.
  window.SW.tickCrafting = function (dt, clock, heroPos, campPos) {
    if (meshes.signalFire) {
      var f = 1 + Math.sin(clock * 240 * 9 + 1) * 0.12 + (SW.rng() - 0.5) * 0.1;
      meshes.signalFire.flame.scale.set(f, 1 + (SW.rng() - 0.5) * 0.15, f);
      meshes.signalFire.glow.material.opacity = 0.6 + (SW.rng() - 0.5) * 0.2;
    }
    if (builds && builds.shelter === 1) {
      var dx = heroPos.x - (campPos.x - 4.5);
      var dz = heroPos.z - (campPos.z + 3.5);
      if (dx * dx + dz * dz < 9) {
        var surv = SW.getSurvival();
        if (surv && surv.health < 100) surv.health = Math.min(100, surv.health + dt * 2.5);
      }
    }
  };

  window.SW.fireLevel = function () {
    return builds && builds.signalFire === 1 ? 1 : 0;
  };
})();
