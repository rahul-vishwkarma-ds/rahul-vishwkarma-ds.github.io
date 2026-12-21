---
title: "Galaxy morphology with amortized Bayesian inference"
excerpt: "MSc thesis, supervised by Prof. Paul Bürkner (06/2026 – present, in progress). An end-to-end simulation-based inference pipeline for JWST NIRCam imaging from COSMOS-Web, trained on up to 250,000 simulated galaxy images."
collection: portfolio
permalink: /portfolio/galaxy-morphology/
---

{% include base_path %}

**MSc thesis**, supervised by Prof. Paul Bürkner · 06/2026 – present · *in progress* · code private

**Tools:** PyTorch, BayesFlow, GalSim, PSFEx, CNN summary networks, flow matching

The goal is to replace traditional galaxy-fitting tools like GALFIT with amortized simulation-based inference: a network trained once on simulated galaxies that then infers morphology parameters for real JWST observations.

* Built an end-to-end amortized simulation-based-inference (SBI) pipeline, automating extraction of real noise, PSF and catalog data across 20 JWST NIRCam tiles from the COSMOS-Web DR1 survey.
* Designed a physically realistic simulator (GalSim Sérsic profiles, empirical PSFEx convolution, real injected empty-sky noise) generating up to 250,000 mock galaxy images via a 6-core CPU-parallelized pipeline, with priors grounded in 51,623 real COSMOS-Web galaxies (43,049 after trimming outliers).
* Achieved strong posterior parameter recovery with stable, converging training loss by training a CNN summary network and a flow-matching normalizing flow on the simulated dataset; currently refining calibration diagnostics (SBC, ECDF difference) ahead of final inference.

Try it: a forward simulator in your browser
------

<figure class="fig1" data-fig1 aria-labelledby="fig1-cap">
  <ol class="fig1__stamps" role="list">
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
    <li class="stamp"><canvas width="48" height="48" role="img"></canvas><span class="stamp__p"></span></li>
  </ol>
  <div class="fig1__controls">
    <button type="button" class="btn" data-resim>Re-simulate</button>
    <span class="fig1__meta"><span data-seed>seed –</span> <span data-frames aria-hidden="true"></span></span>
    <span class="sr-only" data-status aria-live="polite"></span>
  </div>
  <figcaption id="fig1-cap">Eight synthetic galaxies, simulated in your browser: Sérsic light profiles blurred by a point-spread function and stacked out of sky noise, frame by frame. Parameters like these (Sérsic index n, axis ratio q, effective radius R<sub>e</sub>, position angle) are what an amortized inference network learns to recover. The galaxies are synthetic and illustrative.</figcaption>
</figure>
<script src="{{ base_path }}/assets/js/fig1.js" defer></script>
