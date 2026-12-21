---
title: "Decoding Spotify: the influence of starting songs on recommendations"
excerpt: "10/2025 – 02/2026. A controlled 2 × 3 × 5 factorial experiment (90 accounts, 25 participants) with a custom drift metric; statistically significant genre-identity reinforcement (p < 0.01)."
collection: portfolio
permalink: /portfolio/decoding-spotify/
---

10/2025 – 02/2026 · [Code on GitHub](https://github.com/rahul-vishwkarma-ds/Decoding-Spotify)

**Tools:** experimental design, PCA, linear regression

* Quantified Spotify's recommendation-algorithm behaviour across five genres by designing a controlled 2 × 3 × 5 factorial experiment (90 accounts, 25 participants) and developing a custom drift metric combining Euclidean and Hamming distances.
* Reduced multicollinearity among ten correlated audio features while retaining 90.7% of total variance by applying Principal Component Analysis (PCA), enabling more robust downstream drift and regression modelling.
* Identified statistically significant genre-identity reinforcement (p < 0.01) by fitting per-genre linear regression models on 4,057 track observations, revealing that Electronic and Classical genres converge toward seed songs while contemporary genres blend styles.
