# Rahul Vishwkarma — portfolio

Personal portfolio, live at **https://rahul-vishwkarma-ds.github.io/**.

A static site (plain HTML, CSS and a little JavaScript, no build step) styled as an engineering computation pad. Fig. 1 is a small galaxy simulator that runs in the browser.

## Layout

```
index.html              the page
favicon.svg
assets/
  css/site.css          styles
  js/fig1.js            Fig. 1 galaxy simulator
  fonts/                Barlow (self-hosted, SIL OFL)
  img/                  portrait
notes/
  fig1-philosophy.md    how the simulator works
PRODUCT.md              who the site is for, content rules
DESIGN.md               design system (colours, type, grid, components)
.impeccable/            design-tool settings and the page's design brief
.github/workflows/      deploys the site to GitHub Pages
```

Only `index.html`, `favicon.svg` and `assets/` are published; everything else stays in the repo for reference.

## Preview locally

```sh
python3 -m http.server 8000
```

Run it in this folder, then open http://localhost:8000. Add `?seed=4821` to the URL to get the same galaxies every time.

## Update the site

Edit the files, then commit and push to `main`. The workflow redeploys in about a minute.

## Credits

Set in [Barlow](https://github.com/jpt/barlow) (SIL Open Font License, see `assets/fonts/OFL.txt`).
