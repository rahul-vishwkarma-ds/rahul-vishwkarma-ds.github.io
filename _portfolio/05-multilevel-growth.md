---
title: "Multilevel models for longitudinal growth data"
excerpt: "Team project, 10/2025 – 03/2026. Multilevel growth-curve models in R (lme4) for 477 children; AIC improved from 7,708 to 4,081 over a random-intercept baseline."
collection: portfolio
permalink: /portfolio/multilevel-growth/
---

Team project · 10/2025 – 03/2026 · [Code on GitHub](https://github.com/LongbowHood/multilevel-models)

**Tools:** R, lme4, multilevel growth-curve models

* Improved model fit by 47% (AIC reduced from 7,708 to 4,081) against a random-intercept baseline, by progressively extending a multilevel growth-curve model (R, lme4) with random slopes and a quadratic time effect on longitudinal weight data from 477 children (1,481 repeated measurements).
* Identified statistically significant drivers of early-life growth, birth weight (p < 2e-16) and gender (p = 4.58e-09), by fitting a conditional multilevel model with time-by-covariate interaction terms.
* Preserved all 477 usable subjects despite highly imbalanced observation counts (1 to 5 clinic visits per child) by applying multilevel modelling in place of repeated-measures ANOVA, which would have required discarding any child with missing time points.
