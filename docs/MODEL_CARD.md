# Placement estimator

Dataset version f4f6ad9e1331. LogisticRegression classified 36 of 43 holdout rows correctly. Six of 13 unplaced students were classified as placed. One of 30 placed students was missed. No external cohort has been validated. Never use this estimate for applicant screening.

| Candidate                  | Four-fold log loss |
| -------------------------- | -----------------: |
| LogisticRegression         |             0.3784 |
| RandomForestClassifier     |             0.4050 |
| XGBClassifier              |             0.4182 |
| SVC                        |             0.4237 |
| KNeighborsClassifier       |             0.4328 |
| GradientBoostingClassifier |             0.4336 |
| DecisionTreeClassifier     |             0.4913 |
| DummyClassifier            |             0.6225 |

[Evaluation artifact](../machine_learning/results.json)
