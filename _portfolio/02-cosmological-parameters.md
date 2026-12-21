---
title: "Cosmological parameter estimation with simulation-based inference"
excerpt: "04/2025 – 08/2025. Spline-based normalizing flows in BayesFlow recover cosmological parameters from noisy galaxy power spectra with r = 0.985, against 0.894 for an affine-flow baseline."
collection: portfolio
permalink: /portfolio/cosmological-parameters/
---

04/2025 – 08/2025 · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Estimating-Cosmological-Parameters)

**Tools:** BayesFlow, spline-based normalizing flows, simulation-based calibration

* Achieved highly accurate posterior recovery (r = 0.985 and r = 0.982 on two of three cosmological parameters) by building a simulation-based-inference (SBI) pipeline in BayesFlow using spline-based normalizing flows, outperforming an affine-flow baseline (r = 0.894 and r = 0.882).
* Trained neural posterior estimators on 10,000 simulated galaxy power-spectrum observations (40,000 gradient updates) to infer three cosmological parameters (Hubble constant, matter density, spectral index) from noisy data.
* Validated model calibration via simulation-based calibration (SBC) and ECDF-difference diagnostics, confirming no statistically significant miscalibration across all three parameters.
