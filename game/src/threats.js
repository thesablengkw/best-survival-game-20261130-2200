// threats.js — one job: the danger. Duskfin tide-hounds hunt at dusk and
// night, led by the pack leader RUKA. They seek the survivor, shy from the
// signal fire, and fall back from a torch swing. Also owns hit particles.
(function () {
  window.SW = window.SW || {};
  var hounds = [];
  var particles = [];
  var PACK_NAMES = ['RUKA', 'SABLE', 'MIRA', 'FENN', 'ASH'];
  var spawnTimer = 0;

  function makeHoundMesh(name) {
    var g = new THREE.Group();
    var fur = new THREE.MeshStandardMaterial({ color: 0x3a3348, roughness: 1 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x241f30, roughness: 1 });
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.5), fur);
    body.position.y = 0.62;
    body.castShadow = true;
    g.add(body);
    var chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.52), fur);
    chest.position.set(0.55, 0.62, 0);
    g.add(chest);
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.42), fur);
    head.position.set(0.95, 0.85, 0);
    head.castShadow = true;
    g.add(head);
    var snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.26), dark);
    snout.position.set(1.3, 0.78, 0);
    g.add(snout);
    for (var e = 0; e < 2; e++) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), dark);
      ear.position.set(0.85, 1.12, -0.14 + e * 0.28);
      g.add(ear);
    }
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd23e });
    for (var y = 0; y < 2; y++) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), eyeMat);
      eye.position.set(1.18, 0.92, -0.14 + y * 0.28);
      g.add(eye);
    }
    var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.8, 5), dark);
    tail.position.set(-0.72, 0.85, 0);
    tail.rotation.z = 0.9;
    g.add(tail);
    for (var l = 0; l < 4; l++) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.55, 5), dark);
      leg.position.set(0.42 - Math.floor(l / 2) * 0.85, 0.28, -0.18 + (l % 2) * 0.36);
      g.add(leg);
    }
    var ridge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0x6b7a8a, roughness: 1 }));
    ridge.position.set(0, 0.95, 0);
    g.add(ridge);
    g.userData.houndName = name;
    return g;
  }

  window.SW.spawnTideHound = function (scene, nearPos, name) {
    var idx = hounds.length;
    var houndName = name || PACK_NAMES[idx % PACK_NAMES.length];
    var mesh = makeHoundMesh(houndName);
    var a = SW.randRange(0, Math.PI * 2);
    var d = SW.randRange(16, 24);
    var x = nearPos.x + Math.cos(a) * d;
    var z = nearPos.z + Math.sin(a) * d;
    mesh.position.set(x, SW.duneHeight(x, z), z);
    scene.add(mesh);
    var h = {
      name: houndName, mesh: mesh, pos: mesh.position, hp: 3,
      speed: SW.randRange(3.4, 4.4), attackCd: 0, state: 'stalk', phase: SW.randRange(0, 6)
    };
    hounds.push(h);
    return h;
  };

  window.SW.getHounds = function () {
    return hounds;
  };

  window.SW.nearestHound = function (pos) {
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < hounds.length; i++) {
      var dx = hounds[i].pos.x - pos.x;
      var dz = hounds[i].pos.z - pos.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < bestD) { bestD = d; best = hounds[i]; }
    }
    return best ? { hound: best, dist: bestD } : null;
  };

  // Torch swing: knock back + damage hounds within 2.6 m in front.
  window.SW.torchHit = function (heroPos, heroAngle) {
    var hits = 0;
    for (var i = hounds.length - 1; i >= 0; i--) {
      var h = hounds[i];
      var dx = h.pos.x - heroPos.x;
      var dz = h.pos.z - heroPos.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d > 2.8) continue;
      var facing = Math.atan2(dx, dz);
      var diff = Math.abs(facing - heroAngle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.2) continue;
      h.hp -= 1;
      var kb = 5;
      h.pos.x += (dx / (d || 1)) * kb * 0.3;
      h.pos.z += (dz / (d || 1)) * kb * 0.3;
      SW.spawnHitBurst(h.pos, 0xffc46b);
      SW.playHit();
      if (h.hp <= 0) {
        SW.addScore(150, 'repel');
        var surv = SW.getSurvival();
        if (surv) surv.houndsRepelled += 1;
        SW.showBanner(h.name + ' REPELLED! +150', 'Ember pelt claimed. The pack remembers.');
        h.mesh.visible = false;
        hounds.splice(i, 1);
        hits++;
      } else {
        h.state = 'flee';
        h.fleeTimer = 2.5;
      }
    }
    return hits;
  };

  window.SW.tickHounds = function (dt, heroPos, campPos, mood, fireOn, scene) {
    spawnTimer -= dt;
    if ((mood === 'dusk' || mood === 'night') && hounds.length < (mood === 'night' ? 5 : 3) && spawnTimer <= 0) {
      SW.spawnTideHound(scene, heroPos);
      spawnTimer = mood === 'night' ? 9 : 14;
      if (mood === 'night' && hounds.length === 1) SW.showBanner('THE PACK IS HUNTING', 'RUKA leads the Duskfins tonight.');
    }
    var surv = SW.getSurvival();
    for (var i = hounds.length - 1; i >= 0; i--) {
      var h = hounds[i];
      h.phase += dt * 9;
      var dx = heroPos.x - h.pos.x;
      var dz = heroPos.z - h.pos.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (h.state === 'flee') {
        h.fleeTimer -= dt;
        h.pos.x -= (dx / (d || 1)) * h.speed * dt;
        h.pos.z -= (dz / (d || 1)) * h.speed * dt;
        if (h.fleeTimer <= 0) h.state = 'stalk';
      } else {
        var fireDx = h.pos.x - campPos.x;
        var fireDz = h.pos.z - campPos.z;
        var fireD = Math.sqrt(fireDx * fireDx + fireDz * fireDz);
        if (fireOn && fireD < 9) {
          h.pos.x += (fireDx / (fireD || 1)) * h.speed * 0.7 * dt;
          h.pos.z += (fireDz / (fireD || 1)) * h.speed * 0.7 * dt;
        } else if (d > 1.6) {
          h.pos.x += (dx / d) * h.speed * dt;
          h.pos.z += (dz / d) * h.speed * dt;
        } else {
          h.attackCd -= dt;
          if (h.attackCd <= 0) {
            h.attackCd = 1.4;
            if (surv) SW.hurtSurvivor(9);
            SW.spawnHitBurst(heroPos, 0xff4d2e);
            SW.showBanner('BITTEN BY ' + h.name + '!', 'Health -9. Keep the torch swinging.');
            SW.playHurt();
          }
        }
      }
      h.pos.y = SW.duneHeight(h.pos.x, h.pos.z);
      h.mesh.position.copy(h.pos);
      h.mesh.rotation.y = Math.atan2(dx, dz);
      h.mesh.position.y += Math.abs(Math.sin(h.phase)) * 0.08;
    }
  };

  // --- particles: gold pickup bursts and hit sparks ---
  window.SW.spawnPickupBurst = function (pos) {
    spawnBurst(pos, 0xffd23e, 14);
  };
  window.SW.spawnHitBurst = function (pos, color) {
    spawnBurst(pos, color, 18);
  };
  function spawnBurst(pos, color, count) {
    var geo = new THREE.BufferGeometry();
    var arr = new Float32Array(count * 3);
    var vel = [];
    for (var i = 0; i < count; i++) {
      arr[i * 3] = pos.x;
      arr[i * 3 + 1] = pos.y + 1;
      arr[i * 3 + 2] = pos.z;
      vel.push(new THREE.Vector3(SW.randRange(-2, 2), SW.randRange(1, 4), SW.randRange(-2, 2)));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var mat = new THREE.PointsMaterial({ color: color, size: 0.22, transparent: true, opacity: 1 });
    var pts = new THREE.Points(geo, mat);
    var scene = SW.getScene();
    if (scene) scene.add(pts);
    particles.push({ points: pts, vel: vel, life: 0.8 });
  }

  window.SW.tickParticles = function (dt) {
    var scene = SW.getScene();
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      var attr = p.points.geometry.attributes.position;
      for (var v = 0; v < p.vel.length; v++) {
        p.vel[v].y -= 6 * dt;
        attr.array[v * 3] += p.vel[v].x * dt;
        attr.array[v * 3 + 1] += p.vel[v].y * dt;
        attr.array[v * 3 + 2] += p.vel[v].z * dt;
      }
      attr.needsUpdate = true;
      p.points.material.opacity = Math.max(0, p.life / 0.8);
      if (p.life <= 0) {
        if (scene) scene.remove(p.points);
        particles.splice(i, 1);
      }
    }
  };
})();
