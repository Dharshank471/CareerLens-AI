# Training and inference

1. Read the campus CSV and validate percentages and status. Reject missing predictors, invalid labels and duplicate academic triples. Ignore salary, including its missing values.
2. Map placement to the positive class. Use raw school and degree percentages. Exclude identifiers, gender and post-placement salary to limit leakage.
3. Stratify by status with seed 42. Reserve 43 rows and compare eight models on 172 training rows. Fit scaling inside the pipeline, with three-fold sigmoid calibration and four-fold grid search.
4. Minimize validation log loss, then evaluate only the winner on the holdout. Persist the estimator and training medians with joblib. The version identifies dataset bytes.
5. FastAPI loads the selected artifact. Shapley contributions compare all eight feature subsets against those medians. They describe associations. Quiz results affect the separate weighted rubric, while role suggestions use exact keyword coverage.

[Rubric weights and document checks](../documentation/ML_METHODOLOGY.md)
