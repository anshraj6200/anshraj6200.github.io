# Ansh Raj — Portfolio

Personal portfolio of Ansh Raj, ML Engineer (deep reinforcement learning, robotics, edge AI), IIT Patna '27.

Live at **https://anshraj6200.github.io**

## Structure

```
index.html              page content
assets/css/style.css    styles (colours are CSS variables at the top)
assets/js/main.js       nav, scroll reveals, and the hero "trajectory tracking" canvas
assets/img/ansh.jpg     your photo (portrait, about 480x560); falls back to "AR" if missing
assets/Ansh_Raj_Resume.pdf
```

No build step: open `index.html` in a browser, or use VS Code's **Live Server** extension.

## Edit common things

- **Text / projects:** edit `index.html` (each section is marked with a comment, e.g. `<!-- PROJECTS -->`).
- **Colours:** change `--accent` and `--accent-2` at the top of `assets/css/style.css`.
- **Resume:** replace `assets/Ansh_Raj_Resume.pdf` with the same file name.
- **Project links:** each card's "View on GitHub" points to the profile; swap in the repo URL.

## Publish (GitHub Pages)

The repo is named `anshraj6200.github.io`, so GitHub Pages serves it at https://anshraj6200.github.io from the `main` branch.
After editing in VS Code: Source Control → Commit → Sync / Push. The site updates in about a minute.
