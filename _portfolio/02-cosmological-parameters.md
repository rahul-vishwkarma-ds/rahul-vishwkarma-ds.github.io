---
title: "Amortized Bayesian inference for cosmological parameters"
excerpt: "04/2025 – 08/2025. Simulation-based inference with BayesFlow: a network trained once on CAMB simulations returns the posterior of three cosmological parameters for any new power spectrum."
collection: portfolio
permalink: /portfolio/cosmological-parameters/
---

{% include base_path %}

04/2025 – 08/2025 · Course project with Maria Levina, Simulation-Based Inference, TU Dortmund · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Estimating-Cosmological-Parameters)
{: .cosmo-meta}

Three numbers shape how matter clusters in the universe: the Hubble constant H₀, the matter density Ωₘ and the spectral index nₛ. Given one noisy matter power spectrum, which values produced it, and how sure can we be?
{: .cosmo-lead}

The posterior has no closed form, but we can simulate from the model. With amortized Bayesian inference (ABI), we trained neural networks on simulations to approximate it. On 1,000 test spectra, the estimates correlate with the true values at 0.95 to 0.98, and the 90% credible intervals contain the true value about 90% of the time.

## Pipeline

{% include cosmology-pipeline.html %}

Simulation and training are paid for once. After that, the same networks return posterior samples for any new spectrum $$\mathcal{D}_\text{new}$$ from the same model. This is what *amortized* means. CAMB is slow, so we used offline training: all spectra were simulated in advance, 10,000 for training, 1,000 for validation and 1,000 for testing.

## From prior to posterior

Follow one test spectrum through the whole pipeline. The network never saw these spectra in training.

<div class="cosmo-demo" data-cosmo-demo data-src="{{ base_path }}/assets/data/cosmological-parameters/demo.json">
  <p class="cosmo-status" data-status hidden>Loading the examples…</p>
  <div data-body hidden>
    <div class="cosmo-controls">
      <button type="button" class="cosmo-button" data-next>Draw a new universe</button>
      <span data-which aria-live="polite"></span>
    </div>
    <figure class="cosmo-panel">
      <figcaption><strong>1. Draw from the prior.</strong> Each parameter has a uniform prior: the density is constant inside the range and zero outside. Marker: this universe.</figcaption>
      <div class="cosmo-grid" data-prior></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>2. Simulate the spectrum.</strong> CAMB gives the smooth curve; Gaussian noise (σ = 0.2) is added. The network sees only the noisy one.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--clean"></i>CAMB, no noise</span> <span><i class="cosmo-key cosmo-key--noisy"></i>with noise</span></span>
      </figcaption>
      <div class="cosmo-plot" data-spectrum></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>3. Infer the posterior.</strong> The grey box is the prior from step 1, on the same density scale. The narrower and taller the posterior, the more the spectrum has told us.
        <span class="cosmo-legend"><span><i class="cosmo-key cosmo-key--prior"></i>prior</span> <span><i class="cosmo-key cosmo-key--bar"></i>posterior samples</span> <span><i class="cosmo-key cosmo-key--interval"></i>90% credible interval</span> <span><i class="cosmo-key cosmo-key--truth"></i>true value</span></span>
      </figcaption>
      <div class="cosmo-grid" data-posteriors></div>
    </figure>
  </div>
  <noscript>
    <img src="{{ base_path }}/images/projects/cosmological-parameters/recovery.png" alt="Estimated against true values of the three parameters on 1,000 test spectra; the points lie close to the diagonal.">
  </noscript>
</div>

## Network architecture

{% include cosmology-network.html %}

The CNN suits the spectrum because neighbouring wavenumbers belong together. In each coupling layer, two small networks use the summaries to decide how to shift and scale the parameters.

<details class="cosmo-maths">
  <summary>The maths</summary>
  <p><strong>Model.</strong> The parameters are \(\theta = (H_0, \Omega_m, n_s)\), and the data \(\mathcal{D}\) are the 256 values of one spectrum. The simulator defines the joint model \(p(\theta, \mathcal{D}) = p(\mathcal{D} \mid \theta)\, p(\theta)\):</p>
  <div class="cosmo-formula">\[\theta \sim p(\theta), \qquad \mathcal{D} = \mathrm{Sim}(\theta, \xi) = \log_{10} P(k; \theta) + \xi\]</div>
  <div class="cosmo-formula">\[\xi_i \sim \mathrm{Normal}(0,\, 0.2), \qquad i = 1, \dots, 256\]</div>
  <p><strong>Target.</strong> We want the posterior \(p(\theta \mid \mathcal{D}) \propto p(\mathcal{D} \mid \theta)\, p(\theta)\).</p>
  <p><strong>Training.</strong> The summary network \(h(\mathcal{D}) \in \mathbb{R}^{32}\) and the inference network \(q\) are trained together on \(B = 10{,}000\) simulations:</p>
  <div class="cosmo-formula">\[\begin{aligned} \hat{q} &= \operatorname*{argmin}_{q}\; \mathbb{E}_{(\theta, \mathcal{D}) \sim p(\theta, \mathcal{D})} \big[ \mathcal{J}\big(q(\cdot \mid h(\mathcal{D})),\, \theta\big) \big] \\ &\approx \operatorname*{argmin}_{q}\; \frac{1}{B} \sum_{b=1}^{B} \mathcal{J}\big(q(\cdot \mid h(\mathcal{D}^{(b)})),\, \theta^{(b)}\big) \end{aligned}\]</div>
  <p>\(\mathcal{J}\) is a strictly proper scoring rule. We use the log score, \(\mathcal{J} = -\log q(\theta \mid h(\mathcal{D}))\), so training is maximum likelihood.</p>
</details>

<details class="cosmo-maths">
  <summary>Training settings and loss</summary>
  <p>Up to 200 epochs with batches of 128, about 15,800 updates, using Adam with warm-up and cosine decay. We kept the weights with the lowest validation loss, from epoch 190.</p>
  <div class="cosmo-plot" data-loss></div>
</details>

## Results

| Parameter | NRMSE | Calibration Error | Posterior Contraction |
|---|---|---|---|
| Hubble constant H₀ | 0.078 | 0.019 | 0.977 |
| Matter density Ωₘ | 0.124 | 0.012 | 0.901 |
| Spectral index nₛ | 0.080 | 0.008 | 0.959 |
{: .cosmo-table}

NRMSE is the error of the posterior draws relative to the range of the true values. Calibration error is the typical gap between the stated and the actual coverage of the credible intervals. For both, 0 is best. Posterior contraction is the share of the prior variance that the data remove; 1 is best. Matter density is the hardest to pin down.

<div class="cosmo-diagnostics" data-cosmo-diagnostics data-src="{{ base_path }}/assets/data/cosmological-parameters/diagnostics.json">
  <p class="cosmo-status" data-status hidden>Loading the figures…</p>
  <div data-body hidden>
    <figure class="cosmo-panel">
      <figcaption><strong>Parameter recovery.</strong> Posterior mean against the true value for each test spectrum. Points on the diagonal mean perfect recovery.</figcaption>
      <div class="cosmo-grid" data-recovery></div>
    </figure>
    <figure class="cosmo-panel">
      <figcaption><strong>Calibration ECDF.</strong> Ranks of the true values among the posterior draws, as ECDF difference. For calibrated posteriors, the line stays inside the 95% band. It does here, apart from touching the edge for matter density.</figcaption>
      <div class="cosmo-grid" data-calibration></div>
    </figure>
  </div>
  <noscript><p>The recovery figure is shown further up the page.</p></noscript>
</div>

## Conclusion

One trained network gives fast posteriors that recover all three parameters, with credible intervals that can be trusted on simulated data.

**Limits:** the spectra are simulated, not telescope data, and the noise is simple Gaussian noise. The network was trained once, so we did not measure how much results vary between trainings.

**Note on the report:** Our submitted report preferred a spline flow, because the affine flow reached only r&nbsp;=&nbsp;0.766 in the recovery of matter density. That comparison used BayesFlow 2.0.4, which passed the spectra to the network 16 times too small. With version 2.0.5, the affine flow reaches r&nbsp;=&nbsp;0.953, as good as the spline flow.

**Tools:** Python, BayesFlow, CAMB, TensorFlow.
**References:** Kühmichel et al. (2026), *BayesFlow 2: Multi-Backend Amortized Bayesian Inference in Python*, [arXiv:2602.07098](https://arxiv.org/abs/2602.07098) · [CAMB](https://camb.info) (Lewis et al.)
{: .cosmo-meta}

<script src="{{ base_path }}/assets/js/figures.js" defer></script>
<script src="{{ base_path }}/assets/js/cosmology.js" defer></script>
