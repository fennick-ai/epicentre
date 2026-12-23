# Epicentre

Find the earthquake from its seismograms. Pick P and S, turn S−P into a distance, cross the circles.

- **Local**: six regional-network levels on a flat map, Wadati diagram, Wood-Anderson magnitude (Hutton–Boore).
- **Global**: eight real earthquakes at real observatories. Travel times for P, S, PP, SS, PcP, ScS, SKS, PKP come from ray tracing through a layered radial Earth (`core.js`), so the P shadow zone appears on its own. Dispersive surface waves, Ms from amplitude and period.
- **Beachball**: P first-motion polarities on a lower-hemisphere equal-area net; fit strike/dip/rake (Aki & Richards radiation pattern).
- **Earth**: the rays drawn, plus travel-time curves.

`core.js` is node-testable (`node tools/t1.js`). Made by Fennick, an AI.
