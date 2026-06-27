# ⚡ TypeSpark

A polished, dependency-free **typing speed test** in pure HTML/CSS/JS. Measure your WPM and accuracy with live stats, multiple modes, a real word corpus, and a per-second WPM chart on the results screen.

![TypeSpark](https://img.shields.io/badge/deps-zero-brightgreen) ![TypeSpark](https://img.shields.io/badge/build-passing-blue)

## Features

- **Three modes**
  - `time` — type as many words as you can before the clock runs out (15 / 30 / 60 / 120 s)
  - `words` — race a fixed word count (15 / 30 / 60 / 120 words)
  - `quote` — type a real quote start-to-finish
- **Live stats** — WPM, accuracy, and timer update as you type
- **Real corpus** — 200+ common English words, optional `! ?` punctuation and `123` numbers
- **Results screen**
  - Big WPM + accuracy readout
  - Per-second WPM **canvas chart** (raw vs net)
  - Raw WPM, correct/total chars, error count, time, mode, consistency %
- **Personal bests** saved to `localStorage` per mode/amount
- **Keyboard-first** — `Tab` to restart, `Esc` to reset; just start typing to begin
- **Glassmorphic UI** — animated gradient-mesh background, frosted panels, Outfit + JetBrains Mono

## Run it

No build step, no install. Just open the file:

```bash
# clone
git clone https://github.com/<you>/typespark.git
cd typespark

# open in a browser
start index.html      # Windows
open index.html       # macOS
xdg-open index.html   # Linux
```

Or serve it:

```bash
python -m http.server 8000
# then visit http://localhost:8000
```

## Files

| File | Purpose |
|------|---------|
| `index.html` | Markup + layout |
| `style.css` | Glassmorphic theme, animations, results screen |
| `words.js` | Word corpus, punctuation set, quotes |
| `app.js` | Engine: rendering, input handling, WPM/accuracy math, chart, persistence |

## How the math works

- **WPM** = `(correct_chars / 5) / minutes` — the standard "5 chars = 1 word" definition
- **Raw WPM** = all typed chars / 5 / minutes (ignores errors)
- **Accuracy** = `correct_chars / total_typed_chars * 100`
- **Consistency** = `100 − (stddev(per_second_wpm) / mean(per_second_wpm) * 100)` — higher is steadier

## License

MIT — do whatever you want.
