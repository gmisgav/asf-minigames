// Shared soft sound bus for the ASF mini games: soft sample set, rounded top end, evened-out peaks, pitch steps in the key of the music.
(function (root) {
  const STEPS = [.5, .5625, .625, .75, .84375, 1, 1.125, 1.25, 1.5, 1.6875, 2];
  root.ASFSound = {
    dir: '../../shared/sfx/soft/',
    rate: r => STEPS.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a),
    // returns the gain node every effect connects to
    bus(ac, master) {
      const g = ac.createGain(), f = ac.createBiquadFilter(), c = ac.createDynamicsCompressor();
      g.gain.value = .8; f.type = 'lowpass'; f.frequency.value = 5200; f.Q.value = .4;
      c.threshold.value = -22; c.ratio.value = 5; c.attack.value = .004; c.release.value = .18;
      g.connect(f); f.connect(c); c.connect(master); return g;
    },
  };
})(this);
