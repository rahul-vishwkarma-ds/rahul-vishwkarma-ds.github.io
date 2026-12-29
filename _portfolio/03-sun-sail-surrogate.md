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

A finite element model answers this for one set of inputs at a time. We trained surrogate models on 160 simulations. The one we chose, a Gaussian process, was tested on 40 simulations it had not seen. Its predictions of the maximal stress are typically off by 13 kPa, while the mean stress is about 5,300 kPa.

## Pipeline

{% include sunsail-pipeline.html %}

## Design of experiments

Our budget was <i>n</i><sub>max</sub> = 200 simulations, so every point had to count. A Latin hypercube covers each input evenly, but its points can still be close together in six dimensions. A genetic algorithm therefore moves them apart: it makes the force between them, seen as electric charges, as small as possible.

<div class="cosmo-diagnostics" data-sail-design data-src="{{ base_path }}/assets/data/sun-sail-surrogate/design.json">
  <p class="cosmo-status" data-status hidden>Loading the figures…</p>
  <div data-body hidden>
    <figure class="cosmo-panel">
      <figcaption><strong>The design in three of the six inputs.</strong> The project used 200 points; with fewer points, the effect is easier to see. The optimisation starts from a random Latin hypercube and ends with no close points. Drag a cube to turn it.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--dot cosmo-key--close"></i>closer than <span data-limit></span> to another point in 6D</span></span></figcaption>
      <div class="cosmo-grid cosmo-grid--two">
        <div><span class="cosmo-param">Random points</span><span class="cosmo-detail" data-random-text></span><div class="sail-choice" role="group" aria-label="Number of points"><span class="cosmo-detail">points</span><button type="button" class="cosmo-button" data-size="10" aria-pressed="false">10</button><button type="button" class="cosmo-button" data-size="20" aria-pressed="false">20</button><button type="button" class="cosmo-button" data-size="50" aria-pressed="true">50</button><button type="button" class="cosmo-button" data-size="100" aria-pressed="false">100</button><button type="button" class="cosmo-button" data-size="200" aria-pressed="false">200</button></div><div data-random></div><div data-random-distances></div></div>
        <div><span class="cosmo-param" data-name>Latin hypercube</span><span class="cosmo-detail" data-moving-text></span><div class="sail-choice"><button type="button" class="cosmo-button cosmo-button--main" data-optimize>Optimise</button><button type="button" class="cosmo-button" data-replay disabled>Replay</button></div><div data-moving></div><div data-moving-distances></div></div>
      </div>
      <div class="cosmo-plot" data-force></div>
    </figure>
  </div>
</div>

## Surrogate models

We split the 200 points into 160 for training and 40 for testing. The Gaussian process has the smallest error on both. On the test points it is clearly better than the polynomial, but not certainly better than the support vector regression. It also gives the uncertainty of each prediction, so we chose it.

| Model | MSE training (kPa²) | MSE test (kPa²) | RMSE test (kPa) |
|---|---|---|---|
| Gaussian process | 111 | 157 | 12.5 |
| Polynomial of degree 2 | 363 | 399 | 20.0 |
| Support vector regression | 121 | 273 | 16.5 |
{: .cosmo-table .cosmo-table--best}

<div class="cosmo-diagnostics" data-sail-models data-src="{{ base_path }}/assets/data/sun-sail-surrogate/models.json">
  <p class="cosmo-status" data-status hidden>Loading the figures…</p>
  <div data-body hidden>
    <figure class="cosmo-panel">
      <figcaption><strong>Residuals of the 200 points.</strong>
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--dot"></i>training (160)</span> <span><i class="cosmo-key cosmo-key--dot cosmo-key--test"></i>test (40)</span></span></figcaption>
      <div class="cosmo-grid" data-residuals></div>
    </figure>
  </div>
  <noscript>
    <img src="{{ base_path }}/images/projects/sun-sail-surrogate/residuals.png" alt="Residuals of the three models on the 160 training and 40 test points against the predicted stress; most are below 50 kPa.">
  </noscript>
</div>

## Uncertainty quantification

<div class="cosmo-demo" data-sail-demo data-src="{{ base_path }}/assets/data/sun-sail-surrogate/demo.json">
  <p class="cosmo-status" data-status hidden>Loading the examples…</p>
  <div data-body hidden>
    <div class="cosmo-controls">
      <button type="button" class="cosmo-button" data-next>Next test point</button>
      <span data-which aria-live="polite"></span>
    </div>
    <figure class="cosmo-panel">
      <figcaption><strong>1. Inputs.</strong> Each curve is the marginal distribution of one input. Marker: this test point.</figcaption>
      <div class="cosmo-grid cosmo-grid--inputs" data-inputs></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>2. Simulate the sail.</strong> The colour shows the stress in each part of the membrane. The circle marks the largest one. Each test point has its own load and pre-stress, so the stress changes too. The colour scale is the same for all test points. Drag the sail to turn it.
        <span class="cosmo-legend"><span>stress <span data-low></span><i class="cosmo-key cosmo-key--ramp"></i><span data-high></span></span></span>
      </figcaption>
      <div class="sail-view">
        <div class="sail-zoom"><button type="button" class="cosmo-button" data-zoom="1.25" aria-label="Zoom in">+</button><button type="button" class="cosmo-button" data-zoom="0.8" aria-label="Zoom out">−</button></div>
        <div class="cosmo-plot" data-sail></div>
      </div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>3. Predict the largest stress.</strong> The models only see the six inputs. The Gaussian process gives a normal distribution, the others only one number.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--dot"></i>prediction</span> <span><i class="cosmo-key cosmo-key--soft"></i>95% interval</span> <span><i class="cosmo-key cosmo-key--truth"></i>simulation</span></span>
      </figcaption>
      <div class="cosmo-plot" data-predict></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>4. Marginal distribution of <i>σ</i><sub>mem,max</sub>.</strong> We draw 10,000 random inputs and predict the stress with the Gaussian process. 95% of the predictions lie between 4,231 and 6,656 kPa. The stress is positive and right-skewed, so we fitted a lognormal and a gamma distribution. Both fit well; the lognormal has the lower AIC (156,576 against 156,640).
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--bar cosmo-key--response"></i>10,000 predictions</span> <span><i class="cosmo-key cosmo-key--lognormal"></i>lognormal</span> <span><i class="cosmo-key cosmo-key--gamma"></i>gamma</span> <span><i class="cosmo-key cosmo-key--here"></i>this test point</span></span>
      </figcaption>
      <div class="cosmo-plot" data-distribution></div>
    </figure>
  </div>
</div>

<details class="cosmo-maths">
  <summary>The maths</summary>
  <p><strong>Design.</strong> The genetic algorithm makes the force between the points \(u_i \in [0, 1]^p\) of a Latin hypercube \(L\) as small as possible, with \(n = n_{\max} = 200\) and \(p = 6\):</p>
  <div class="cosmo-formula">\[G(L) = \sum_{i=1}^{n} \sum_{i'=i+1}^{n} \frac{1}{\lVert u_i - u_{i'} \rVert^2}\]</div>
  <p>The inverse distribution function of each input then turns a coordinate into a real input value:</p>
  <div class="cosmo-formula">\[x_{ij} = F_j^{-1}(u_{ij})\]</div>
  <p><strong>Gaussian process.</strong> The kernel says how similar the stresses at two input points are. Every input \(j\) has its own length scale \(\sigma_j\), because the stress reacts faster to some inputs than to others:</p>
  <div class="cosmo-formula">\[k(x_i, x_{i'}) = c \, \exp\!\left(-\sum_{j=1}^{p} \frac{(x_{ij} - x_{i'j})^2}{2 \sigma_j^2}\right)\]</div>
  <p>The mean and the covariance of the predictions at the inputs \(X_*\) are:</p>
  <div class="cosmo-formula">\[\begin{aligned} \bar{f}_* &= K(X_*, X) \, [K(X, X) + \sigma_n^2 I]^{-1} y \\ \operatorname{cov}(f_*) &= K(X_*, X_*) - K(X_*, X) \, [K(X, X) + \sigma_n^2 I]^{-1} K(X, X_*) \end{aligned}\]</div>
</details>

## Conclusion

200 well-chosen simulations are enough to train an accurate surrogate, which then gives the distribution of the maximal stress.

**Limits:** All results rest on one design and one split. The lognormal distribution is a convenient approximation, not a proven law.

**Note on the report:** Our submitted report called the structure a solar sail; it is a sun sail. Its design was too narrow because of a wrong formula, its AIC did not measure the fit, its support vector regression was far behind because the stress was not scaled, and its Gaussian process had only one length scale for all inputs. All four are corrected here. The original simulator belonged to the course, so it was rebuilt; it matches all 200 course results within 0.5 kPa.

**Tools:** Python, scikit-learn, Kratos Multiphysics.
**Reference:** [Liefvendahl & Stocki (2006)](https://doi.org/10.1016/j.jspi.2005.01.007), optimised Latin hypercubes.
{: .cosmo-meta}

<script src="{{ base_path }}/assets/js/figures.js" defer></script>
<script src="{{ base_path }}/assets/js/sunsail.js" defer></script>
