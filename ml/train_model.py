"""
EIRIS ML Training Script
Trains a Random Forest classifier on synthetic candidate data.
Features: skills_match_pct, experience_ratio, interview_score, has_degree, degree_required
Label: 0 = accepted, 1 = rejected

Run: python train_model.py
Outputs: model/model.pkl, model/scaler.pkl, model/feature_importance.json
"""

import numpy as np
import pandas as pd
import json
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib

SEED = 42
np.random.seed(SEED)
N = 2000

os.makedirs("model", exist_ok=True)

# ── Generate synthetic training data ─────────────────────────────────────────
skills_match   = np.random.uniform(0, 100, N)       # % of required skills matched
exp_ratio      = np.random.uniform(0, 2.0, N)       # candidate_exp / required_exp (capped at 2)
interview_score = np.random.uniform(0, 100, N)
has_degree     = np.random.randint(0, 2, N).astype(float)
degree_required = np.random.randint(0, 2, N).astype(float)

# Label logic (mirrors the rule engine, with some noise for realism)
rejected = (
    (skills_match < 60) |
    (exp_ratio < 0.8) |
    (interview_score < 55) |
    ((degree_required == 1) & (has_degree == 0))
).astype(int)

# Add 5% label noise for realism
noise_mask = np.random.rand(N) < 0.05
rejected[noise_mask] = 1 - rejected[noise_mask]

df = pd.DataFrame({
    "skills_match_pct": skills_match,
    "experience_ratio": np.clip(exp_ratio, 0, 2),
    "interview_score":  interview_score,
    "has_degree":       has_degree,
    "degree_required":  degree_required,
    "rejected":         rejected,
})

FEATURES = ["skills_match_pct", "experience_ratio", "interview_score", "has_degree", "degree_required"]
X = df[FEATURES].values
y = df["rejected"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=SEED)

# ── Scale ─────────────────────────────────────────────────────────────────────
scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s  = scaler.transform(X_test)

# ── Train ─────────────────────────────────────────────────────────────────────
clf = RandomForestClassifier(
    n_estimators=200,
    max_depth=8,
    min_samples_leaf=5,
    random_state=SEED,
    class_weight="balanced",
)
clf.fit(X_train_s, y_train)

# ── Evaluate ──────────────────────────────────────────────────────────────────
y_pred = clf.predict(X_test_s)
acc = accuracy_score(y_test, y_pred)
print(f"\n✅ Accuracy: {acc:.4f}")
print(classification_report(y_test, y_pred, target_names=["accepted", "rejected"]))

# ── Feature importance ────────────────────────────────────────────────────────
importance = dict(zip(FEATURES, clf.feature_importances_.tolist()))
print("\nFeature Importances:")
for k, v in sorted(importance.items(), key=lambda x: -x[1]):
    print(f"  {k}: {v:.4f}")

# ── Save ──────────────────────────────────────────────────────────────────────
joblib.dump(clf,    "model/model.pkl")
joblib.dump(scaler, "model/scaler.pkl")
with open("model/feature_importance.json", "w") as f:
    json.dump(importance, f, indent=2)

print("\n✅ Saved: model/model.pkl, model/scaler.pkl, model/feature_importance.json")
