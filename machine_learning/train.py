from pathlib import Path
import json, joblib, hashlib
import numpy as np, pandas as pd
from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    log_loss,
    brier_score_loss,
    confusion_matrix,
)
from xgboost import XGBClassifier

F = ["ssc_p", "hsc_p", "degree_p"]


def prepare(path):
    d = pd.read_csv(path) if path.suffix == ".csv" else pd.read_excel(path)
    x = d[F].apply(pd.to_numeric)
    y = d.status.map({"Placed": 1, "Not Placed": 0})
    if (
        not x.ge(0).all().all()
        or not x.le(100).all().all()
        or y.isna().any()
        or len(y.unique()) != 2
        or y.value_counts().min() < 15
    ):
        raise ValueError("Invalid scores or target")
    if x.duplicated().any():
        raise ValueError("Review duplicate academic triples before splitting")
    return d, x, y


def train(path):
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt, seaborn as sns

    d, x, y = prepare(path)
    a, b, c, e = train_test_split(x, y, test_size=0.2, stratify=y, random_state=42)
    results = {}
    models = {}
    for m, g in [
        (DummyClassifier(), {}),
        (LogisticRegression(class_weight="balanced"), {"C": [0.1, 1, 10]}),
        (DecisionTreeClassifier(random_state=42), {"max_depth": [2, 4]}),
        (RandomForestClassifier(random_state=42), {"max_depth": [3, 6]}),
        (SVC(), {"C": [1, 5]}),
        (KNeighborsClassifier(), {"n_neighbors": [5, 11]}),
        (GradientBoostingClassifier(random_state=42), {"n_estimators": [30, 80]}),
        (XGBClassifier(random_state=42, n_jobs=1), {"max_depth": [2, 4]}),
    ]:
        name = type(m).__name__
        pipe = make_pipeline(ColumnTransformer([("scale", StandardScaler(), F)]), m)
        search = GridSearchCV(
            CalibratedClassifierCV(pipe, cv=3),
            {"estimator__" + name.lower() + "__" + k: v for k, v in g.items()},
            scoring="neg_log_loss",
            cv=StratifiedKFold(4, shuffle=True, random_state=42),
        ).fit(a, c)
        results[name] = -search.best_score_
        models[name] = search.best_estimator_
    winner = min(results, key=results.get)
    model = models[winner]
    p = model.predict_proba(b)[:, 1]
    metrics = {
        fn.__name__: float(fn(e, p if i >= 4 else p >= 0.5))
        for i, fn in enumerate(
            [
                accuracy_score,
                precision_score,
                recall_score,
                f1_score,
                roc_auc_score,
                average_precision_score,
                log_loss,
                brier_score_loss,
            ]
        )
    }
    version = hashlib.sha256(path.read_bytes()).hexdigest()[:12]
    summary = dict(
        version=version,
        selected=winner,
        validation_loss=results,
        test=metrics,
        matrix=confusion_matrix(e, p >= 0.5).tolist(),
        rows=len(d),
        classes=d.status.value_counts().to_dict(),
        missing=d.isna().sum().to_dict(),
        statistics=x.describe().to_dict(),
    )
    fig, ax = plt.subplots(2, 3, figsize=(14, 8))
    sns.heatmap(a.corr(), annot=True, ax=ax[0, 0])
    a.plot.hist(alpha=0.5, ax=ax[0, 1])
    c.value_counts().plot.bar(ax=ax[0, 2], title="Training classes")
    d.isna().sum().plot.bar(ax=ax[1, 0], title="Missing")
    obs, pred = calibration_curve(e, p, n_bins=5)
    ax[1, 1].plot(pred, obs, "o-")
    ax[1, 1].plot([0, 1], [0, 1], "--")
    ax[1, 1].set_title("Test calibration")
    pd.Series(results).plot.barh(ax=ax[1, 2], title="Validation log loss")
    fig.tight_layout()
    fig.savefig("documentation/evaluation.png")
    joblib.dump(
        (model, a.median().to_dict()), "machine_learning/" + version + ".joblib"
    )
    Path("machine_learning/results.json").write_text(json.dumps(summary, indent=2))
    print(winner, metrics)


if __name__ == "__main__":
    import sys

    train(
        Path(sys.argv[1])
        if len(sys.argv) > 1
        else Path("datasets/raw/Placement_Data_Full_Class.csv")
    )
