---
title: "Surrogate modelling and uncertainty quantification for solar-sail membranes"
excerpt: "10/2025 – 01/2026. A Gaussian process surrogate for expensive finite-element simulations, with 93% lower test MSE than a support vector regression baseline, plus Monte Carlo uncertainty quantification."
collection: portfolio
permalink: /portfolio/solar-sail-surrogate/
---

10/2025 – 01/2026 · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Surrogate-Modeling)

**Tools:** Gaussian process regression, support vector regression, polynomial regression, Latin hypercube sampling, Monte Carlo, Kratos (finite elements)

* Reduced surrogate-model prediction error by 93% (test MSE) versus a support vector regression baseline by developing a Gaussian process regression (GPR) surrogate to approximate expensive finite-element (Kratos) simulations of the maximum Cauchy stress in a solar-sail membrane.
* Built a 200-point optimized Latin hypercube sampling design (genetic-algorithm based) to train and benchmark three surrogate models (GPR, SVR, polynomial regression) against costly finite-element simulations.
* Quantified structural-response uncertainty by running 10,000-sample Monte Carlo simulations on the GPR surrogate, fitting and comparing lognormal and gamma distributions (via AIC) to characterize the resulting stress distribution.
