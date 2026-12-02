# Spool / Pocket Rhythm Instrument
Open the hardware deck and tap any cassette bank to play. No accounts, remote samples or telemetry. Everything runs locally in the browser.

- Tap a step to toggle it. Tap a voice label or use **A S D F** to jam kick, snare, hats and chords.
- Drag a knob up/right to turn it up; use arrow keys on a focused knob for fine control.
- Hold **Z X C V** or the four effect pads; release to disengage. Space toggles transport when the page background has focus.
- **WAV** renders the programmed 16 steps as a loop. **Share** copies a URL containing the active bank, pattern, tempo and knobs. Temporary punch-ins and live jams aren't recorded into the pattern.
- Choose a bank to load its default pattern and play from step one. Loading a bank replaces unshared edits.
- Static ES modules. For local development: `python3 -m http.server 8000` from this directory, then open localhost:8000.
