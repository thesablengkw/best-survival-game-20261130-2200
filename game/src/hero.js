// hero.js — one job: the survivor. A sculpted multi-part hero (never one box):
// torso, head, arms, legs, satchel and a hand lantern — plus WASD movement,
// mouse-drag orbit camera, and the torch swing that answers the hounds.
(function () {
  window.SW = window.SW || {};
  var hero = null;

  window.SW.buildSurvivor = function (scene) {
    var g = new THREE.Group();
    var skin = new THREE.MeshStandardMaterial({ color: 0xc98a5e, roughness: 0.85 });
    var shirt = new THREE.MeshStandardMaterial({ color: 0x3f6d8e, roughness: 0.9 });
    var pants = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.95 });
    var hair = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 });
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.34), shirt);
    torso.position.y = 1.15;
    torso.castShadow = true;
    g.add(torso);
    var belt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.36), new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 }));
    belt.position.y = 0.82;
    g.add(belt);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skin);
    head.position.y = 1.78;
    head.castShadow = true;
    g.add(head);
    var hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, 1.4), hair);
    hairCap.position.y = 1.84;
    g.add(hairCap);
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.54), new THREE.MeshStandardMaterial({ color: 0xc94f2e, roughness: 0.9 }));
    band.position.y = 1.86;
    g.add(band);
    var armL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 7), shirt);
    armL.position.set(-0.4, 1.2, 0);
    armL.castShadow = true;
    g.add(armL);
    var armR = armL.clone();
    armR.position.x = 0.4;
    g.add(armR);
    var handR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), skin);
    handR.position.set(0.4, 0.86, 0.1);
    g.add(handR);
    var legL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.72, 7), pants);
    legL.position.set(-0.16, 0.42, 0);
    legL.castShadow = true;
    g.add(legL);
    var legR = legL.clone();
    legR.position.x = 0.16;
    g.add(legR);
    var bootMat = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 });
    var bootL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.34), bootMat);
    bootL.position.set(-0.16, 0.06, 0.06);
    g.add(bootL);
    var bootR = bootL.clone();
    bootR.position.x = 0.16;
    g.add(bootR);
    var satchel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.14), new THREE.MeshStandardMaterial({ color: 0x7a5a30, roughness: 1 }));
    satchel.position.set(0, 1.15, -0.26);
    g.add(satchel);
    // Hand lantern: brass cage + warm core (its point light lives in the rig).
    var lantern = new THREE.Group();
    var cage = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a2a, roughness: 0.6, metalness: 0.6 }));
    lantern.add(cage);
    var core = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    lantern.add(core);
    lantern.position.set(-0.42, 0.82, 0.18);
    g.add(lantern);
    // Torch in the right hand: shaft + wrapped head + flame cone.
    var torch = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6), new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 1 }));
    torch.add(shaft);
    var wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 1 }));
    wrap.position.y = 0.5;
    torch.add(wrap);
    var flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 7), new THREE.MeshBasicMaterial({ color: 0xff9a2e }));
    flame.position.y = 0.75;
    torch.add(flame);
    torch.position.set(0.44, 1.05, 0.12);
    torch.rotation.z = -0.35;
    g.add(torch);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
    hero = {
      group: g, armL: armL, armR: armR, legL: legL, legR: legR,
      torch: torch, flame: flame, lantern: lantern,
      pos: new THREE.Vector3(3, 0, 4), angle: 0, walkPhase: 0,
      camYaw: 0.6, camPitch: 0.32, camDist: 9.5, swing: 0
    };
    g.position.copy(hero.pos);
    return hero;
  };

  window.SW.getHero = function () {
    return hero;
  };

  // Move with WASD relative to the camera yaw; returns true while moving.
  window.SW.moveSurvivor = function (keys, dt, obstacles) {
    if (!hero) return false;
    var fwd = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
    var strafe = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    if (!fwd && !strafe) {
      hero.walkPhase *= 0.9;
      hero.legL.rotation.x = Math.sin(hero.walkPhase) * 0.25;
      hero.legR.rotation.x = -Math.sin(hero.walkPhase) * 0.25;
      return false;
    }
    var speed = 6.2;
    var sin = Math.sin(hero.camYaw);
    var cos = Math.cos(hero.camYaw);
    var mx = (-sin * fwd + cos * strafe) * speed * dt;
    var mz = (-cos * fwd - sin * strafe) * speed * dt;
    var nx = hero.pos.x + mx;
    var nz = hero.pos.z + mz;
    var blocked = false;
    for (var i = 0; i < obstacles.length; i++) {
      var dx = nx - obstacles[i].x;
      var dz = nz - obstacles[i].z;
      if (dx * dx + dz * dz < obstacles[i].r * obstacles[i].r) { blocked = true; break; }
    }
    var rr = Math.sqrt(nx * nx + nz * nz);
    if (rr > 58) blocked = true;
    if (!blocked) {
      hero.pos.x = nx;
      hero.pos.z = nz;
    }
    hero.pos.y = SW.duneHeight(hero.pos.x, hero.pos.z);
    hero.angle = Math.atan2(mx, mz);
    hero.group.position.copy(hero.pos);
    hero.group.rotation.y = hero.angle;
    hero.walkPhase += dt * 11;
    hero.legL.rotation.x = Math.sin(hero.walkPhase) * 0.55;
    hero.legR.rotation.x = -Math.sin(hero.walkPhase) * 0.55;
    hero.armL.rotation.x = -Math.sin(hero.walkPhase) * 0.4;
    hero.armR.rotation.x = Math.sin(hero.walkPhase) * 0.4;
    if (hero.swing > 0) {
      hero.swing -= dt * 3.2;
      SW.applyTorchSwingPose();
    } else {
      hero.torch.rotation.x = 0;
    }
    return true;
  };

  // Mid-swing torch pose, from hero.swing (1 = start, 0 = done). Shared by
  // the live loop and staged shots so the night shot shows the swing too.
  window.SW.applyTorchSwingPose = function () {
    if (!hero) return;
    hero.torch.rotation.x = -Math.sin(Math.max(0, hero.swing) * Math.PI) * 1.6;
  };

  window.SW.swingTorch = function () {
    if (hero && hero.swing <= 0) hero.swing = 1;
  };

  // Third-person orbit camera: stays behind the hero, shows danger ahead.
  window.SW.placeCamera = function (camera) {
    if (!hero) return;
    var cx = hero.pos.x + Math.sin(hero.camYaw) * Math.cos(hero.camPitch) * hero.camDist;
    var cz = hero.pos.z + Math.cos(hero.camYaw) * Math.cos(hero.camPitch) * hero.camDist;
    var cy = hero.pos.y + 2.2 + Math.sin(hero.camPitch) * hero.camDist;
    camera.position.set(cx, cy, cz);
    camera.lookAt(hero.pos.x, hero.pos.y + 1.6, hero.pos.z);
  };

  window.SW.dragCamera = function (dx, dy) {
    if (!hero) return;
    hero.camYaw -= dx * 0.005;
    hero.camPitch += dy * 0.003;
    if (hero.camPitch < 0.08) hero.camPitch = 0.08;
    if (hero.camPitch > 1.1) hero.camPitch = 1.1;
  };
})();
