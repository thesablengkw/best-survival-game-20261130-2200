// gather.js — one job: gathering. Driftwood piles, kelp beds, stone outcrops
// and rope coils from the wreck — named, visible, channelled with progress.
// Gathering is what funds every build, so it must read instantly.
(function () {
  window.SW = window.SW || {};
  var nodes = [];
  var channel = null;

  var KIND_LABEL = {
    driftwood: 'DRIFTWOOD PILE',
    kelp: 'KELP BED',
    stone: 'STONE OUTCROP',
    rope: 'ROPE COIL'
  };
  var KIND_COLOR = { driftwood: 0x8a6a3a, kelp: 0x2e7d4f, stone: 0x8d8578, rope: 0xc9a86a };

  function nodeMesh(kind) {
    var g = new THREE.Group();
    if (kind === 'driftwood') {
      var mat = new THREE.MeshStandardMaterial({ color: KIND_COLOR.driftwood, roughness: 1 });
      for (var i = 0; i < 3; i++) {
        var log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.8, 6), mat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = i * 0.9;
        log.position.y = 0.18 + i * 0.16;
        log.castShadow = true;
        g.add(log);
      }
    } else if (kind === 'kelp') {
      var kmat = new THREE.MeshStandardMaterial({ color: KIND_COLOR.kelp, roughness: 0.9 });
      for (var k = 0; k < 6; k++) {
        var frond = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.5, 5), kmat);
        frond.position.set(SW.randRange(-0.8, 0.8), 0.7, SW.randRange(-0.8, 0.8));
        frond.rotation.z = SW.randRange(-0.35, 0.35);
        g.add(frond);
      }
    } else if (kind === 'stone') {
      var smat = new THREE.MeshStandardMaterial({ color: KIND_COLOR.stone, roughness: 1 });
      for (var s = 0; s < 3; s++) {
        var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 - s * 0.12, 0), smat);
        rock.position.set(SW.randRange(-0.5, 0.5), 0.3, SW.randRange(-0.5, 0.5));
        rock.castShadow = true;
        g.add(rock);
      }
    } else {
      var rmat = new THREE.MeshStandardMaterial({ color: KIND_COLOR.rope, roughness: 1 });
      for (var c = 0; c < 2; c++) {
        var coil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 14), rmat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = 0.14 + c * 0.26;
        coil.castShadow = true;
        g.add(coil);
      }
    }
    return g;
  }

  window.SW.buildGatherNodes = function (scene, spots) {
    nodes = [];
    var kinds = Object.keys(spots);
    for (var ki = 0; ki < kinds.length; ki++) {
      var kind = kinds[ki];
      for (var i = 0; i < spots[kind].length; i++) {
        var spot = spots[kind][i];
        var mesh = nodeMesh(kind);
        var y = SW.duneHeight(spot[0], spot[1]);
        mesh.position.set(spot[0], y, spot[1]);
        scene.add(mesh);
        nodes.push({
          kind: kind, label: KIND_LABEL[kind], amount: kind === 'kelp' ? 4 : 3,
          pos: new THREE.Vector3(spot[0], y, spot[1]), mesh: mesh
        });
      }
    }
    return nodes;
  };

  window.SW.getGatherNodes = function () {
    return nodes;
  };

  window.SW.nearestNode = function (pos, maxDist) {
    var best = null;
    var bestD = maxDist;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].amount <= 0) continue;
      var dx = nodes[i].pos.x - pos.x;
      var dz = nodes[i].pos.z - pos.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < bestD) { bestD = d; best = nodes[i]; }
    }
    return best;
  };

  // Channel gathering on a node: 1.2 s of holding E. Returns 'done' with the
  // yield, 'busy' while channelling, or null when nothing is in reach.
  window.SW.gatherTick = function (heroPos, holdingGather, dt, inv) {
    if (channel) {
      var n = channel.node;
      var dx = n.pos.x - heroPos.x;
      var dz = n.pos.z - heroPos.z;
      if (Math.sqrt(dx * dx + dz * dz) > 3.4 || !holdingGather) {
        channel = null;
        return null;
      }
      channel.t += dt;
      if (channel.t >= 1.2) {
        var yieldCount = n.kind === 'kelp' ? 2 : 1;
        n.amount -= 1;
        inv[n.kind] = (inv[n.kind] || 0) + yieldCount;
        var surv = SW.getSurvival();
        if (surv) surv.gathered += yieldCount;
        var gained = SW.addScore(10, 'gather');
        if (n.amount <= 0) {
          n.mesh.visible = false;
          SW.showBanner('NODE DEPLETED', n.label + ' is picked clean.');
        } else {
          SW.showBanner('GATHERED +' + yieldCount + ' ' + n.label, 'Score +' + gained + (surv && surv.combo > 1 ? '  ·  COMBO x' + surv.combo : ''));
        }
        SW.spawnPickupBurst(n.pos);
        SW.playPickup();
        channel = null;
        return 'done';
      }
      return 'busy';
    }
    if (!holdingGather) return null;
    var near = SW.nearestNode(heroPos, 3.4);
    if (!near) return null;
    channel = { node: near, t: 0 };
    return 'busy';
  };

  window.SW.getGatherChannel = function () {
    return channel;
  };
})();
