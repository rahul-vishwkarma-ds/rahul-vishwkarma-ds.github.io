# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Jekyll with the Academic Pages template (MIT licence, fork of Minimal Mistakes), default theme. Content is Markdown in `_pages/`, `_portfolio/` and `_teaching/`; site settings in `_config.yml`; header links in `_data/navigation.yml`. Built and deployed to GitHub Pages by `.github/workflows/jekyll.yml` on every push to `main`. User chose this format on 2026-12-21, replacing the earlier hand-built static site (engineering-pad design; still in git history).

## Users

Primary (inferred from CV, not confirmed): recruiters, hiring managers and researchers evaluating Rahul Vishwkarma for Data Scientist, ML Engineer or Research Scientist roles, who skim first and then check one or two projects in depth. Secondary: academic collaborators and the founder-program network.

## Product Purpose

A personal portfolio for Rahul Vishwkarma, an MSc Data Science candidate at TU Dortmund (thesis submission end of March 2027, available full-time from April 2027) specialising in Bayesian deep learning, simulation-based inference and uncertainty quantification. It should make a stranger understand in seconds who he is, what he is good at, and let them verify it through real projects and links. Success is unconfirmed: the user said he is "not still sure" what the main target is beyond "not just visual". Working assumption: it supports job search from April 2027.

## Positioning

Few junior data scientists show end-to-end simulation-based inference on real astronomical data (JWST COSMOS-Web) alongside rigorous Bayesian modelling in R/Stan and an applied AI venture build. The work is quantitative and result-driven; the portfolio should read as evidence, not self-promotion.

## Operating Context

Source of truth is the CV LaTeX file `CV_Rahul_Vishwkarma_all.tex` (ATS single-column), kept outside this repo. Projects live on GitHub under `rahul-vishwkarma-ds` (plus one team repo under `LongbowHood`). Based in Dortmund, Germany; English C2, German B1 in progress.

## Capabilities and Constraints

- Contact for the site: email `rahul.vishwkarma@outlook.com` (from CV), GitHub, LinkedIn. **Do not publish the phone number.**
- Confirmed by user (2026-12-21): show a small photo; **no CV download link** (the PDF carries the phone number).
- Confirmed by user (2026-12-21): thesis repository is private (show "Code: Private", no link). Wording should come from the CV (or LinkedIn), not invented copy. HERE GOES: pitched December 2026, not funded; idea continues, prototype may be released as open source.
- Hosting: GitHub Pages (user's choice), user site at https://rahul-vishwkarma-ds.github.io/ from the public repo `rahul-vishwkarma-ds.github.io`. The Jekyll build excludes PRODUCT.md, README.md and `notes/` (see `exclude` in `_config.yml`). CV sources (phone number, cover letter, signature) are never added to the repo.
- Do not use any other email address.
- All claims, numbers and dates must come from the CV; nothing invented. The thesis is in progress (calibration diagnostics being refined); word it as in progress, not finished.
- Steady (side project) has no public repo link in the CV; do not invent one.
- Format: Academic Pages (https://academicpages.github.io/), used as the actual template (MIT; LICENSE kept, footer credit kept).

## Brand Commitments

User-stated, binding: minimal; must not look AI-generated. Layout and styling follow the Academic Pages template (user's explicit choice, 2026-12-21): left sidebar with avatar and links, top navigation (Portfolio, Teaching, CV). Fig. 1 galaxy simulator lives on the thesis portfolio page.

## Evidence on Hand

- CV with nine projects, quantified results, two roles, three degrees, skills (CV kept outside the repo).
- Photo: `photo_office.png` from the CV folder, cropped square into `images/profile.jpg` for the sidebar avatar (portrait, smiling, grey blazer, office background).
- GitHub repo URLs for eight projects (in the CV).
- Absent, must not be fabricated: project figures/plots (none provided yet), testimonials, publications, a blog, a project demo, an artifact for Steady.

## Product Principles

- Evidence over adjectives: lead with specific results and real links.
- Quiet and specific: restraint reads as confidence; no decoration that a template would also have.
- Honest about status: in-progress work is labelled as such.
- Scannable first, deep on demand: a recruiter gets the picture in seconds, a researcher can go deeper.

## Accessibility & Inclusion

No product-specific requirement stated. Baseline: semantic HTML, WCAG AA contrast, keyboard-navigable, responsive, respects reduced motion.
