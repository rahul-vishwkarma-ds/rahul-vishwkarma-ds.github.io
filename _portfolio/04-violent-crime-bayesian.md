---
title: "Hierarchical and spatial Bayesian regression of U.S. violent-crime rates"
excerpt: "10/2024 – 03/2025. Hierarchical, spatial and zero-one-inflated Bayesian models in brms/Stan across 1,994 U.S. communities; 12.5% better out-of-sample ELPD than a pooled baseline."
collection: portfolio
permalink: /portfolio/violent-crime-bayesian/
---

10/2024 – 03/2025 · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Analyzing-Violent-Crime-Rates)

**Tools:** R, brms, Stan, Gaussian processes, model comparison (ELPD/LOO)

* Improved out-of-sample predictive accuracy by 12.5% (ELPD) over a pooled baseline by building a hierarchical Bayesian regression model in R (brms/Stan) that captured state-level variation across 1,994 U.S. communities and 127 socioeconomic predictors.
* Outperformed a cubic-spline spatial model by nearly 20% in predictive accuracy (ELPD) by fitting a Gaussian process regression model to capture spatial dependency in California crime-rate data.
* Diagnosed and resolved boundary-value bias in a beta-regression response by developing a zero-one-inflated beta model, lifting model fit by 13% (ELPD) while validating convergence via R-hat and effective sample size diagnostics.
