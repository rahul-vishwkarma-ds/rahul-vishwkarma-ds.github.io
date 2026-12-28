---
title: "Surrogate modelling and uncertainty quantification for a sun sail"
excerpt: "10/2025 – 01/2026. A Gaussian process trained on 160 finite element simulations predicts the largest stress in a sun sail and its whole distribution."
collection: portfolio
permalink: /portfolio/sun-sail-surrogate/
redirect_from:
  - /portfolio/solar-sail-surrogate/
---

{% include base_path %}

10/2025 – 01/2026 · Course project with Anirudh Parameswaran and Harsh Yadav, TU Dortmund · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Surrogate-Modeling)
{: .cosmo-meta}

A sun sail must carry snow without tearing. How large does the stress in its membrane get when the load, the pre-stress and the material are uncertain?
{: .cosmo-lead}

A finite element model answers this for one set of inputs at a time. We trained surrogate models on 160 simulations. The best one, a Gaussian process, predicts the largest stress with a typical error of 24 kPa at stresses around 5,300 kPa, and reproduces the whole stress distribution.

## Pipeline

{% include sunsail-pipeline.html %}

## Design of experiments

We could run at most 200 simulations, so the points had to be chosen well. A Latin hypercube covers every input evenly. A genetic algorithm then spreads the points out in all six dimensions.

<div class="cosmo-diagnostics" data-sail-design data-src="{{ base_path }}/assets/data/sun-sail-surrogate/design.json">
  <p class="cosmo-status" data-status hidden>Loading the figures…</p>
  <div data-body hidden>
    <figure class="cosmo-panel">
      <figcaption><strong>Three ways to place 200 points.</strong> Two of the six inputs are shown. The grey bars count the points along each input: equal bars mean even coverage. The force treats the points as electric charges in all six dimensions; lower means better spread.</figcaption>
      <div class="cosmo-grid" data-designs></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>From the design to the simulations.</strong> Left: the best design in each generation. Right: the same points as real input values. 160 train the models, 40 test them.</figcaption>
      <div class="cosmo-grid cosmo-grid--two">
        <div><span class="cosmo-param">Genetic algorithm</span><div class="cosmo-plot" data-force></div></div>
        <div><span class="cosmo-param">Simulated points</span><span class="cosmo-legend cosmo-detail"><span><i class="cosmo-key cosmo-key--dot"></i>training</span> <span><i class="cosmo-key cosmo-key--dot cosmo-key--dot2"></i>test</span></span><div class="cosmo-plot" data-points></div></div>
      </div>
    </figure>
  </div>
</div>

## Surrogate models

We compared the models on 1,000 further simulations with randomly drawn inputs. The Gaussian process has the smallest error, but the polynomial is about as good: the difference is too small to be sure. The support vector regression is far behind, mostly because our tuning grid was too small.

| Model | MSE (kPa²) | RMSE (kPa) | Largest error (kPa) |
|---|---|---|---|
| Gaussian process | 582 | 24 | 328 |
| Polynomial of degree 2 | 637 | 25 | 205 |
| Support vector regression | 8,633 | 93 | 847 |
{: .cosmo-table}

<div class="cosmo-diagnostics" data-sail-models data-src="{{ base_path }}/assets/data/sun-sail-surrogate/models.json">
  <p class="cosmo-status" data-status hidden>Loading the figures…</p>
  <div data-body hidden>
    <figure class="cosmo-panel">
      <figcaption><strong>Errors on the check points.</strong> 47 of the 1,000 points lie outside the training range in at least one input. There, all three models are less accurate.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--dot"></i>inside the training range</span> <span><i class="cosmo-key cosmo-key--dot cosmo-key--dot2"></i>outside</span></span></figcaption>
      <div class="cosmo-grid" data-errors></div>
    </figure>
  </div>
  <noscript>
    <img src="{{ base_path }}/images/projects/sun-sail-surrogate/errors.png" alt="Simulated minus predicted stress of the three models on 1,000 check points; the errors of the support vector regression are much larger.">
  </noscript>
</div>

## Uncertainty quantification

<div class="cosmo-demo" data-sail-demo data-src="{{ base_path }}/assets/data/sun-sail-surrogate/demo.json">
  <p class="cosmo-status" data-status hidden>Loading the examples…</p>
  <div data-body hidden>
    <div class="cosmo-controls">
      <button type="button" class="cosmo-button" data-next>Draw new conditions</button>
      <span data-which aria-live="polite"></span>
    </div>
    <figure class="cosmo-panel">
      <figcaption><strong>1. Draw the inputs.</strong> Each curve is the distribution of one input. Marker: this case.</figcaption>
      <div class="cosmo-grid cosmo-grid--inputs" data-inputs></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>2. Simulate the sail.</strong> The colour shows the stress in each part of the membrane. The circle marks the largest one.
        <span class="cosmo-legend"><span>stress <span data-low></span><i class="cosmo-key cosmo-key--ramp"></i><span data-high></span></span></span>
      </figcaption>
      <div class="cosmo-plot" data-sail></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>3. Predict the largest stress.</strong> The models only see the six inputs. Only the Gaussian process also gives an interval.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--dot"></i>prediction</span> <span><i class="cosmo-key cosmo-key--soft"></i>95% interval</span> <span><i class="cosmo-key cosmo-key--truth"></i>simulation</span></span>
      </figcaption>
      <div class="cosmo-plot" data-predict></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>4. Place it in the distribution.</strong> 95% of the predicted stresses lie between 4,238 and 6,649 kPa. The predictions match the simulations closely.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--bar"></i>10,000 predictions</span> <span><i class="cosmo-key cosmo-key--outline"></i>1,000 simulations</span> <span><i class="cosmo-key cosmo-key--truth"></i>this case</span></span>
      </figcaption>
      <div class="cosmo-plot" data-distribution></div>
    </figure>
  </div>
</div>

<details class="cosmo-maths">
  <summary>The maths</summary>
  <p><strong>Design.</strong> The genetic algorithm makes the force between the points \(u_i \in [0, 1]^6\) as small as possible:</p>
  <div class="cosmo-formula">\[G(L) = \sum_{i=1}^{n} \sum_{j=i+1}^{n} \frac{1}{\lVert u_i - u_j \rVert^2}\]</div>
  <p>The inverse distribution function of each input then turns a coordinate into a real input value:</p>
  <div class="cosmo-formula">\[x_{ij} = F_j^{-1}(u_{ij})\]</div>
  <p><strong>Gaussian process.</strong> The kernel says how similar the stresses at two input points are:</p>
  <div class="cosmo-formula">\[k(x, x') = c \, \exp\!\left(-\frac{\lVert x - x' \rVert^2}{2 \ell^2}\right)\]</div>
  <p>The mean and the variance of a prediction at \(x_*\) are:</p>
  <div class="cosmo-formula">\[\begin{aligned} \mu_* &= k_*^\top (K + \sigma^2 I)^{-1} y \\ \sigma_*^2 &= k(x_*, x_*) - k_*^\top (K + \sigma^2 I)^{-1} k_* \end{aligned}\]</div>
</details>

## Conclusion

160 well-chosen simulations are enough to predict the stress and its distribution.

**Limits:** Outside the training range, the Gaussian process is too sure of itself: its 95% intervals contain only 87% of the simulated stresses there. It also predicts most of the very high stresses too low. One simulation takes only 0.3 seconds, so a surrogate is not strictly needed here, but that let us check it against 1,000 real simulations.

**Note on the report:** Our submitted report called the structure a solar sail; it is a sun sail. Its design was too narrow because of a wrong formula, and its AIC did not measure the fit. Both are corrected here. The original simulator belonged to the course, so it was rebuilt; it matches all 200 course results within 0.5 kPa.

**Tools:** Python, scikit-learn, Kratos Multiphysics.
**Reference:** [Liefvendahl & Stocki (2006)](https://doi.org/10.1016/j.jspi.2005.01.007), optimised Latin hypercubes.
{: .cosmo-meta}

<script src="{{ base_path }}/assets/js/figures.js" defer></script>
<script src="{{ base_path }}/assets/js/sunsail.js" defer></script>
