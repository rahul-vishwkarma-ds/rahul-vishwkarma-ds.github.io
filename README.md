# Rahul Vishwkarma — portfolio

Personal website, live at **https://rahul-vishwkarma-ds.github.io/**.

Built with the [Academic Pages](https://github.com/academicpages/academicpages.github.io) Jekyll template (MIT, see `LICENSE`) and deployed to GitHub Pages by GitHub Actions on every push to `main`.

## Where things are

| To change | Edit |
|---|---|
| Name, sidebar bio, location, email, GitHub/LinkedIn links | `_config.yml` (the `author:` block) |
| Header menu | `_data/navigation.yml` |
| Home page (About me) | `_pages/about.md` |
| CV page | `_pages/cv.md` |
| Projects | `_portfolio/` (one Markdown file each; the number prefix sets the order) |
| Teaching | `_teaching/` |
| Profile photo, favicons | `images/` |
| Fig. 1 galaxy simulator (thesis page) | `assets/js/fig1.js`, styles in `_sass/_fig1.scss`, notes in `notes/fig1-philosophy.md` |

`PRODUCT.md`, `README.md` and `notes/` are kept out of the published site.

## Preview locally

Needs Ruby and Bundler (`gem install --user-install bundler`).

```sh
bundle config set --local path vendor/bundle
bundle install
npx -y uglify-js assets/js/plugins/jquery.greedy-navigation.js assets/js/_main.js assets/js/theme.js -c -m -o assets/js/main.min.js
bundle exec jekyll serve
```

Then open http://localhost:4000.

## Publish a change

Commit and push to `main`. The workflow in `.github/workflows/jekyll.yml` builds and deploys in a couple of minutes; progress is under the repository's **Actions** tab.
