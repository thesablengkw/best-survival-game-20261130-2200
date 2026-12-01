// world.js — one job: Kalapara Isle itself. Terrain, palms, rocks, the wreck
// of the SS Meridian, Lantern Roost camp, tide pools, sky, clouds and sea.
// Hero objects are sculpted multi-part meshes; repeats go through InstancedMesh.
(function () {
  window.SW = window.SW || {};
  var world = null;

  function hash2(x, z) {
    var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function smoothNoise(x, z) {
    var xi = Math.floor(x);
    var zi = Math.floor(z);
    var xf = x - xi;
    var zf = z - zi;
    var u = xf * xf * (3 - 2 * xf);
    var v = zf * zf * (3 - 2 * zf);
    var a = hash2(xi, zi);
    var b = hash2(xi + 1, zi);
    var c = hash2(xi, zi + 1);
    var d = hash2(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function duneHeight(x, z) {
    var d = Math.sqrt(x * x + z * z);
    var h = (smoothNoise(x * 0.06 + 9, z * 0.06 + 4) - 0.5) * 2.4;
    h += (smoothNoise(x * 0.18 + 3, z * 0.18 + 8) - 0.5) * 0.7;
    var flat = Math.max(0, 1 - d / 16);
    h *= 1 - flat * 0.85;
    if (d > 52) h -= (d - 52) * 0.12;
    return h;
  }
  window.SW.duneHeight = duneHeight;

  function textTexture(text, w, h, fg, bg, font) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = font || 'bold 44px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
    return new THREE.CanvasTexture(c);
  }

  function makePalm(height) {
    var palm = new THREE.Group();
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95 });
    var lean = 0.12;
    var y = 0;
    var x = 0;
    for (var i = 0; i < 5; i++) {
      var segH = height / 5;
      var seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.018, 0.2 - i * 0.018, segH, 7), trunkMat);
      x += lean * segH;
      y += segH / 2;
      seg.position.set(x, y, 0);
      seg.rotation.z = -lean * (i + 1) * 0.35;
      seg.castShadow = true;
      palm.add(seg);
      y += segH / 2;
    }
    var frondMat = new THREE.MeshStandardMaterial({ color: 0x2f7a3d, roughness: 0.9, side: THREE.DoubleSide });
    for (var f = 0; f < 7; f++) {
      var frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 4), frondMat);
      frond.scale.set(1, 1, 0.18);
      var ang = (f / 7) * Math.PI * 2;
      frond.position.set(x + Math.cos(ang) * 0.9, y - 0.1, Math.sin(ang) * 0.9);
      frond.rotation.set(Math.sin(ang) * 1.1, 0, -Math.cos(ang) * 1.1 - 0.5);
      frond.castShadow = true;
      palm.add(frond);
    }
    var nutMat = new THREE.MeshStandardMaterial({ color: 0x6b4a26, roughness: 0.9 });
    for (var n = 0; n < 2; n++) {
      var nut = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), nutMat);
      nut.position.set(x + 0.3 - n * 0.5, y - 0.35, 0.25 - n * 0.4);
      palm.add(nut);
    }
    palm.position.y = 0;
    return palm;
  }

  window.SW.buildKalaparaIsle = function (scene) {
    SW.resetRng(7);
    var isle = new THREE.Group();
    scene.add(isle);

    // --- terrain: sand with dunes, vertex-colored grass and wet-sand pools ---
    var geo = new THREE.PlaneGeometry(150, 150, 56, 56);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    var sand = new THREE.Color(0xd9b878);
    var grass = new THREE.Color(0x7a9a4d);
    var wet = new THREE.Color(0x8a6f4d);
    var rock = new THREE.Color(0x9a8a7a);
    var pools = [{ x: 18, z: 14, r: 7 }, { x: -20, z: 10, r: 6 }, { x: 8, z: -22, r: 6 }];
    for (var i = 0; i < pos.count; i++) {
      var px = pos.getX(i);
      var pz = pos.getZ(i);
      var h = duneHeight(px, pz);
      pos.setY(i, h);
      var c = sand.clone();
      var g = smoothNoise(px * 0.11 + 31, pz * 0.11 + 17);
      if (g > 0.58) c.lerp(grass, Math.min(1, (g - 0.58) * 3));
      for (var p = 0; p < pools.length; p++) {
        var dd = Math.sqrt((px - pools[p].x) * (px - pools[p].x) + (pz - pools[p].z) * (pz - pools[p].z));
        if (dd < pools[p].r) c.lerp(wet, 0.7);
      }
      if (h > 1.4) c.lerp(rock, Math.min(1, (h - 1.4) * 0.8));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    var terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    terrain.receiveShadow = true;
    isle.add(terrain);

    // --- sea ring ---
    var sea = new THREE.Mesh(
      new THREE.CircleGeometry(220, 48),
      new THREE.MeshStandardMaterial({ color: 0x1e6f8e, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.94 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.55;
    isle.add(sea);

    // --- hero palms near camp (sculpted, multi-part) ---
    var heroPalms = [[-9, -6, 5.2], [10, -8, 4.6], [-13, 5, 5.6], [13, 7, 4.9], [-5, 13, 4.4], [16, -2, 5.0]];
    for (var hp = 0; hp < heroPalms.length; hp++) {
      var palm = makePalm(heroPalms[hp][2]);
      palm.position.set(heroPalms[hp][0], duneHeight(heroPalms[hp][0], heroPalms[hp][1]), heroPalms[hp][1]);
      palm.rotation.y = SW.randRange(0, Math.PI * 2);
      isle.add(palm);
    }

    // --- background palms, rocks, grass (instanced) ---
    var dummy = new THREE.Object3D();
    var trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 4.6, 6);
    var trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95 }), 34);
    var frondGeo = new THREE.ConeGeometry(0.6, 2.4, 4);
    var fronds = new THREE.InstancedMesh(frondGeo, new THREE.MeshStandardMaterial({ color: 0x2f7a3d, roughness: 0.9, side: THREE.DoubleSide }), 34 * 5);
    var fi = 0;
    for (var b = 0; b < 34; b++) {
      var bx = SW.randRange(-58, 58);
      var bz = SW.randRange(-58, 58);
      if (Math.sqrt(bx * bx + bz * bz) < 18) { b--; continue; }
      var by = duneHeight(bx, bz);
      dummy.position.set(bx, by + 2.3, bz);
      dummy.rotation.set(SW.randRange(-0.08, 0.08), SW.randRange(0, 6.28), SW.randRange(-0.08, 0.08));
      dummy.scale.setScalar(SW.randRange(0.85, 1.25));
      dummy.updateMatrix();
      trunks.setMatrixAt(b, dummy.matrix);
      for (var f2 = 0; f2 < 5; f2++) {
        var a2 = (f2 / 5) * Math.PI * 2 + b;
        dummy.position.set(bx + Math.cos(a2) * 0.9, by + 4.4, bz + Math.sin(a2) * 0.9);
        dummy.rotation.set(Math.sin(a2) * 1.0, 0, -Math.cos(a2) * 1.0 - 0.4);
        dummy.scale.set(1, 1, 0.2);
        dummy.updateMatrix();
        fronds.setMatrixAt(fi++, dummy.matrix);
      }
    }
    trunks.castShadow = true;
    isle.add(trunks);
    isle.add(fronds);

    var rockGeo = new THREE.DodecahedronGeometry(1, 0);
    var rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 1 }), 60);
    for (var r = 0; r < 60; r++) {
      var rx = SW.randRange(-58, 58);
      var rz = SW.randRange(-58, 58);
      dummy.position.set(rx, duneHeight(rx, rz) + 0.1, rz);
      dummy.rotation.set(SW.randRange(0, 3), SW.randRange(0, 3), SW.randRange(0, 3));
      dummy.scale.set(SW.randRange(0.3, 1.4), SW.randRange(0.25, 0.8), SW.randRange(0.3, 1.4));
      dummy.updateMatrix();
      rocks.setMatrixAt(r, dummy.matrix);
    }
    rocks.castShadow = true;
    isle.add(rocks);

    var tuftGeo = new THREE.ConeGeometry(0.35, 1.1, 5);
    var tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ color: 0x5d8a3c, roughness: 1 }), 260);
    for (var t = 0; t < 260; t++) {
      var tx = SW.randRange(-55, 55);
      var tz = SW.randRange(-55, 55);
      dummy.position.set(tx, duneHeight(tx, tz) + 0.4, tz);
      dummy.rotation.set(0, SW.randRange(0, 6.28), 0);
      dummy.scale.setScalar(SW.randRange(0.6, 1.5));
      dummy.updateMatrix();
      tufts.setMatrixAt(t, dummy.matrix);
    }
    isle.add(tufts);

    // --- tide pools (kelp beds live here) ---
    var poolMat = new THREE.MeshStandardMaterial({ color: 0x1d5f6e, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 });
    for (var pi = 0; pi < pools.length; pi++) {
      var pool = new THREE.Mesh(new THREE.CylinderGeometry(pools[pi].r, pools[pi].r, 0.25, 20), poolMat);
      pool.position.set(pools[pi].x, duneHeight(pools[pi].x, pools[pi].z) + 0.05, pools[pi].z);
      isle.add(pool);
      for (var k = 0; k < 5; k++) {
        var kelp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0x2e7d4f, roughness: 0.9 }));
        kelp.position.set(pools[pi].x + SW.randRange(-4, 4), duneHeight(pools[pi].x, pools[pi].z) + 0.7, pools[pi].z + SW.randRange(-4, 4));
        kelp.rotation.z = SW.randRange(-0.3, 0.3);
        isle.add(kelp);
      }
    }

    // --- wreck of the SS Meridian (multi-part: hull, mast, torn sail, planks) ---
    var wreck = new THREE.Group();
    var hullMat = new THREE.MeshStandardMaterial({ color: 0x5d3f28, roughness: 0.95 });
    var hull = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 3.2), hullMat);
    hull.position.y = 1.0;
    hull.rotation.z = 0.1;
    hull.castShadow = true;
    wreck.add(hull);
    var bow = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 4), hullMat);
    bow.rotation.set(0, Math.PI / 4, -Math.PI / 2);
    bow.position.set(6, 1.1, 0);
    bow.castShadow = true;
    wreck.add(bow);
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7, 7), new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 }));
    mast.position.set(0.5, 4.6, 0);
    mast.rotation.z = 0.35;
    mast.castShadow = true;
    wreck.add(mast);
    var sail = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 1, side: THREE.DoubleSide })
    );
    sail.position.set(1.4, 5.4, 0);
    sail.rotation.set(0.15, 0.4, 0.5);
    sail.castShadow = true;
    wreck.add(sail);
    var nameBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.7),
      new THREE.MeshBasicMaterial({ map: textTexture('SS MERIDIAN', 512, 112, '#f5e6c4', '#4a2f1c') })
    );
    nameBoard.position.set(0, 1.6, 1.65);
    wreck.add(nameBoard);
    for (var pl = 0; pl < 6; pl++) {
      var plank = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), hullMat);
      plank.position.set(SW.randRange(-6, 6), 0.15, SW.randRange(3, 8));
      plank.rotation.y = SW.randRange(0, 3);
      wreck.add(plank);
    }
    wreck.position.set(-26, duneHeight(-26, -16), -16);
    wreck.rotation.y = 0.7;
    isle.add(wreck);

    // --- Lantern Roost camp: fire pit, sign, crates ---
    var camp = new THREE.Group();
    var pitStoneMat = new THREE.MeshStandardMaterial({ color: 0x7d7468, roughness: 1 });
    for (var s = 0; s < 8; s++) {
      var stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), pitStoneMat);
      var sa = (s / 8) * Math.PI * 2;
      stone.position.set(Math.cos(sa) * 1.1, 0.15, Math.sin(sa) * 1.1);
      stone.castShadow = true;
      camp.add(stone);
    }
    var logMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 1 });
    for (var l = 0; l < 3; l++) {
      var log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (l / 3) * Math.PI;
      log.position.y = 0.25;
      camp.add(log);
    }
    var signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 6), logMat);
    signPost.position.set(4.8, 1.2, -3.2);
    camp.add(signPost);
    var sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.6),
      new THREE.MeshBasicMaterial({ map: textTexture('LANTERN ROOST', 512, 118, '#ffe9b0', '#3a2a18') })
    );
    sign.position.set(4.8, 2.3, -3.2);
    sign.rotation.y = -0.98;
    camp.add(sign);
    var crateMat = new THREE.MeshStandardMaterial({ color: 0x9a7a4a, roughness: 1 });
    for (var cr = 0; cr < 3; cr++) {
      var crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
      crate.position.set(-2.4 + cr * 0.4, 0.45 + (cr === 2 ? 0.9 : 0), 1.8 - cr * 0.5);
      crate.rotation.y = SW.randRange(0, 1);
      crate.castShadow = true;
      camp.add(crate);
    }
    camp.position.set(0, duneHeight(0, 0), 0);
    isle.add(camp);

    // --- sun disc + glow, clouds, stars ---
    var glowTex = SW.makeGlowTexture('rgba(255,220,140,1)', 'rgba(255,140,40,0)');
    var sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
    sunSprite.scale.set(26, 26, 1);
    sunSprite.position.set(-90, 26, 30);
    isle.add(sunSprite);
    var cloudTex = SW.makeGlowTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
    var clouds = [];
    for (var cl = 0; cl < 18; cl++) {
      var cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.75, depthWrite: false }));
      cloud.position.set(SW.randRange(-120, 120), SW.randRange(28, 55), SW.randRange(-120, 40));
      cloud.scale.set(SW.randRange(18, 38), SW.randRange(5, 9), 1);
      isle.add(cloud);
      clouds.push(cloud);
    }
    var starGeo = new THREE.BufferGeometry();
    var starPos = new Float32Array(200 * 3);
    for (var st = 0; st < 200; st++) {
      var th = SW.randRange(0, Math.PI * 2);
      var ph = SW.randRange(0.15, 1.4);
      starPos[st * 3] = Math.cos(th) * Math.sin(ph) * 180;
      starPos[st * 3 + 1] = Math.cos(ph) * 180 + 10;
      starPos[st * 3 + 2] = Math.sin(th) * Math.sin(ph) * 180;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, transparent: true, opacity: 0, fog: false }));
    isle.add(stars);

    world = {
      group: isle, pools: pools, campPos: new THREE.Vector3(0, duneHeight(0, 0), 0),
      wreckPos: new THREE.Vector3(-26, duneHeight(-26, -16), -16),
      sunSprite: sunSprite, clouds: clouds, stars: stars,
      nodeSpots: {
        driftwood: [[6, 6], [-7, 9], [12, -10], [-14, -9], [20, 2]],
        kelp: [[18, 14], [-20, 10], [8, -22], [16, 12]],
        stone: [[-4, -14], [15, 12], [-18, -4], [22, -6]],
        rope: [[-24, -14], [-28, -18], [-22, -12]]
      }
    };
    return world;
  };

  window.SW.getWorld = function () {
    return world;
  };

  // Retune sky dressing for the mood: stars only at night, clouds dim after
  // dark, the sun disc smaller and lower at dusk.
  window.SW.applySkyMood = function (mood) {
    if (!world) return;
    world.stars.material.opacity = mood === 'night' ? 0.9 : 0;
    var cloudOpacity = mood === 'day' ? 0.75 : mood === 'dusk' ? 0.45 : 0.15;
    for (var i = 0; i < world.clouds.length; i++) {
      world.clouds[i].material.opacity = cloudOpacity;
    }
    if (mood === 'day') {
      world.sunSprite.position.set(90, 55, 30);
      world.sunSprite.scale.set(26, 26, 1);
    } else if (mood === 'dusk') {
      world.sunSprite.position.set(-90, 20, 30);
      world.sunSprite.scale.set(17, 17, 1);
    } else {
      world.sunSprite.position.set(-90, 26, 30);
      world.sunSprite.scale.set(10, 10, 1);
    }
  };
})();
