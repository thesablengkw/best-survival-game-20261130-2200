// lighting.js — one job: the three mood lighting rigs of Kalapara Isle.
// Day, dusk and night each get their own rig; the game never ships one flat
// midday light. buildLightingRig(scene) creates the lights once;
// applyMoodLighting(mood, fireLevel) retunes them for the current moment.
(function () {
  window.SW = window.SW || {};
  var rig = null;

  window.SW.buildLightingRig = function (scene) {
    var hemi = new THREE.HemisphereLight(0xbfd9ff, 0xc2a878, 0.9);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xffe6b0, 1.4);
    sun.position.set(40, 60, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.camera.far = 160;
    scene.add(sun);
    var fire = new THREE.PointLight(0xff8c2e, 0, 26, 1.6);
    fire.position.set(0, 2.2, 0);
    scene.add(fire);
    var moon = new THREE.DirectionalLight(0x8fa8ff, 0);
    moon.position.set(-30, 50, -25);
    scene.add(moon);
    var lantern = new THREE.PointLight(0xffc46b, 0.7, 9, 1.8);
    scene.add(lantern);
    rig = { hemi: hemi, sun: sun, fire: fire, moon: moon, lantern: lantern };
    return rig;
  };

  window.SW.getLightingRig = function () {
    return rig;
  };

  // mood: 'day' | 'dusk' | 'night'. fireLevel 0..1 = how strongly the camp
  // fire burns (0 = unbuilt, 1 = roaring signal fire). Returns sky + fog
  // colors so the world can match the rig.
  window.SW.applyMoodLighting = function (mood, fireLevel) {
    if (!rig) return { sky: 0x9fc8e8, fog: 0x9fc8e8 };
    var sky = 0x9fc8e8;
    var fog = 0x9fc8e8;
    if (mood === 'day') {
      rig.hemi.color.setHex(0xbfd9ff);
      rig.hemi.groundColor.setHex(0xc2a878);
      rig.hemi.intensity = 0.95;
      rig.sun.color.setHex(0xffe6b0);
      rig.sun.intensity = 1.5;
      rig.sun.position.set(40, 60, 20);
      rig.moon.intensity = 0;
      rig.fire.intensity = 0.4 + fireLevel * 1.2;
      rig.lantern.intensity = 0.25;
      sky = 0x8ec3e8;
      fog = 0xa8c8dd;
    } else if (mood === 'dusk') {
      rig.hemi.color.setHex(0x8a6fb0);
      rig.hemi.groundColor.setHex(0x7a5a48);
      rig.hemi.intensity = 0.55;
      rig.sun.color.setHex(0xff7a2e);
      rig.sun.intensity = 1.1;
      rig.sun.position.set(-60, 16, 20);
      rig.moon.intensity = 0.08;
      rig.fire.intensity = 1.6 + fireLevel * 2.4;
      rig.lantern.intensity = 0.9;
      sky = 0xe87a3a;
      fog = 0xc97a52;
    } else {
      rig.hemi.color.setHex(0x2a3560);
      rig.hemi.groundColor.setHex(0x1a2233);
      rig.hemi.intensity = 0.35;
      rig.sun.color.setHex(0x8090c0);
      rig.sun.intensity = 0.08;
      rig.sun.position.set(-30, 50, -25);
      rig.moon.color.setHex(0x8fa8ff);
      rig.moon.intensity = 0.5;
      rig.fire.intensity = 2.2 + fireLevel * 3.0;
      rig.lantern.intensity = 1.4;
      sky = 0x0e1633;
      fog = 0x141d38;
    }
    return { sky: sky, fog: fog };
  };

  // Cheap golden-hour glow sprite texture (radial gradient canvas).
  window.SW.makeGlowTexture = function (inner, outer) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
})();
