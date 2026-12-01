// random.js — one job: deterministic seeded randomness for Saltwind Keel.
// The game never calls Math.random or Date.now for logic; every roll comes
// from here so staged screenshots reproduce exactly and live runs stay stable.
(function () {
  window.SW = window.SW || {};
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var current = mulberry32(7);
  window.SW.resetRng = function (seed) {
    current = mulberry32(seed);
  };
  window.SW.rng = function () {
    return current();
  };
  window.SW.randRange = function (min, max) {
    return min + current() * (max - min);
  };
  window.SW.randInt = function (min, max) {
    return Math.floor(min + current() * (max - min + 1));
  };
  window.SW.pick = function (list) {
    return list[Math.floor(current() * list.length)];
  };
})();
