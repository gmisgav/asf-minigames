// Slot multipliers, left to right. MULT = regular balls, GOLD = gold balls and Golden Rounds.
// Re-run `node tools/sim.js` after changing these or physics.js.
(function (root) {
  const L = {
    MULT: [10, 'B2', 2, 0.5, 0.2, 0, 0, 0.2, 0.5, 2, 'B2', 10],
    GOLD: [45, 'B2', 6, 2, 0.5, 0, 0, 0.5, 2, 6, 'B2', 45],
    // coin pot bumper, in stakes of the ball that hits it: starts at BASE, grows ADD per ball fired
    POT: { BASE: 0.4, ADD: 0.03 },
  };
  if (typeof module != 'undefined') module.exports = L; else Object.assign(root, L);
})(this);
