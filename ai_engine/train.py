"""
ALERTSHIELD - AI Model Training, Evaluation & SHAP Explainability Engine
Trains Random Forest, Logistic Regression, and XGBoost models.
Compares performance, selects the top performer, saves artifacts, and prepares SHAP explainer.
"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix
)
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
import xgboost as xgb
import shap

# Ensure workspace import accessibility
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from ai_engine.feature_extractor import FeatureExtractor
from datasets.generate_datasets import build_dataset_csv


def train_and_evaluate():
    dataset_path = os.path.join(os.path.dirname(__file__), "..", "datasets", "phishing_dataset.csv")
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(models_dir, exist_ok=True)

    if not os.path.exists(dataset_path):
        print(f"Dataset not found at {dataset_path}. Generating now...")
        build_dataset_csv(dataset_path)

    print(f"Loading dataset from: {dataset_path}")
    df = pd.read_csv(dataset_path)

    # Feature columns extraction
    extractor = FeatureExtractor()
    feature_cols = extractor.feature_names
    
    X = df[feature_cols].copy()
    y = df["label"].values

    print(f"Dataset Shape: {X.shape}, Positive (Phishing) Class ratio: {np.mean(y):.2%}")

    # Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    # Standard Scaling
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # Define Candidate Models
    candidate_models = {
        "RandomForest": RandomForestClassifier(n_estimators=150, max_depth=12, random_state=42, n_jobs=-1),
        "LogisticRegression": LogisticRegression(max_iter=1000, C=1.0, random_state=42),
        "XGBoost": xgb.XGBClassifier(
            n_estimators=200, learning_rate=0.08, max_depth=6,
            eval_metric="logloss", random_state=42, use_label_encoder=False
        )
    }

    results = {}
    fitted_models = {}

    print("\n==================================================")
    print("      TRAINING & EVALUATING AI MODELS            ")
    print("==================================================")

    best_name = None
    best_f1 = -1.0

    for name, model in candidate_models.items():
        print(f"\nTraining {name}...")
        if name in ["RandomForest", "XGBoost"]:
            model.fit(X_train, y_train)
            preds = model.predict(X_test)
            probs = model.predict_proba(X_test)[:, 1]
        else:
            model.fit(X_train_scaled, y_train)
            preds = model.predict(X_test_scaled)
            probs = model.predict_proba(X_test_scaled)[:, 1]

        acc = accuracy_score(y_test, preds)
        prec = precision_score(y_test, preds)
        rec = recall_score(y_test, preds)
        f1 = f1_score(y_test, preds)
        roc = roc_auc_score(y_test, probs)
        cm = confusion_matrix(y_test, preds).tolist()

        results[name] = {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "roc_auc": round(float(roc), 4),
            "confusion_matrix": cm
        }

        fitted_models[name] = model

        print(f"  Accuracy  : {acc:.4f}")
        print(f"  Precision : {prec:.4f}")
        print(f"  Recall    : {rec:.4f}")
        print(f"  F1 Score  : {f1:.4f}")
        print(f"  ROC AUC   : {roc:.4f}")
        print(f"  Confusion Matrix: {cm}")

        if f1 > best_f1 or (f1 == best_f1 and name == "XGBoost"):
            best_f1 = f1
            best_name = name

    print("\n==================================================")
    print(f"[BEST MODEL] {best_name} (F1 Score: {best_f1:.4f})")
    print("==================================================")

    best_model = fitted_models[best_name]

    # Save Model & Scaler Artifacts
    model_filepath = os.path.join(models_dir, "phishing_model.joblib")
    scaler_filepath = os.path.join(models_dir, "scaler.joblib")
    features_filepath = os.path.join(models_dir, "feature_names.joblib")
    metrics_filepath = os.path.join(models_dir, "metrics.json")

    joblib.dump(best_model, model_filepath)
    joblib.dump(scaler, scaler_filepath)
    joblib.dump(feature_cols, features_filepath)

    eval_summary = {
        "best_model_name": best_name,
        "models_comparison": results,
        "feature_count": len(feature_cols),
        "test_samples": len(y_test)
    }

    with open(metrics_filepath, "w") as f:
        json.dump(eval_summary, f, indent=2)

    # Initialize and Save SHAP Tree Explainer
    print("\nInitializing SHAP TreeExplainer for Explainable AI (XAI)...")
    try:
        if best_name in ["XGBoost", "RandomForest"]:
            explainer = shap.TreeExplainer(best_model)
        else:
            explainer = shap.LinearExplainer(best_model, X_train_scaled)
        
        explainer_filepath = os.path.join(models_dir, "shap_explainer.joblib")
        joblib.dump(explainer, explainer_filepath)
        print(f"[SUCCESS] SHAP Explainer saved to {explainer_filepath}")
    except Exception as e:
        print(f"[WARNING] SHAP Explainer initialization warning: {e}")

    print(f"\n[SUCCESS] All artifacts saved to: {models_dir}")
    return eval_summary


if __name__ == "__main__":
    train_and_evaluate()
