import pandas as pd
import numpy as np
import joblib
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
try:
    from imblearn.over_sampling import SMOTE
except ImportError:
    pass # Will be handled by requirements installation
import matplotlib.pyplot as plt
import seaborn as sns
import os

def check_dependencies():
    try:
        import imblearn
    except ImportError:
        print("Please ensure 'imbalanced-learn' is installed before running.")
        exit(1)

check_dependencies()
from imblearn.over_sampling import SMOTE

print("Loading dataset...")
df = pd.read_csv('diabetes.csv') # Path relative to backend execution folder usually, but let's assume it runs in root

# Handle missing values (replace 0 with median for specific columns)
cols_with_zeros = ['Glucose', 'BloodPressure', 'SkinThickness', 'Insulin', 'BMI']
for col in cols_with_zeros:
    df[col] = df[col].replace(0, df[col].median())

# Separate features and target
X = df.drop(columns=['Outcome'])
y = df['Outcome']

print("Scaling data...")
# Feature scaling
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

print("Applying SMOTE...")
# Handle class imbalance with SMOTE
smote = SMOTE(random_state=42)
X_resampled, y_resampled = smote.fit_resample(X_scaled, y)

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(X_resampled, y_resampled, test_size=0.2, random_state=42)

print("Training Random Forest with GridSearchCV...")
# Model Training with GridSearchCV for Random Forest
param_grid = {
    'n_estimators': [100, 200],
    'max_depth': [None, 10, 20],
    'min_samples_split': [2, 5]
}

rf = RandomForestClassifier(random_state=42)
grid_search = GridSearchCV(estimator=rf, param_grid=param_grid, cv=5, n_jobs=-1, scoring='accuracy')
grid_search.fit(X_train, y_train)

best_model = grid_search.best_estimator_
print(f"Best parameters: {grid_search.best_params_}")

# Evaluation
y_pred = best_model.predict(X_test)
print(f"Accuracy: {accuracy_score(y_test, y_pred)*100:.2f}%")
print(classification_report(y_test, y_pred))

# Feature Importance Graph
print("Saving feature importance plot...")
importances = best_model.feature_importances_
feature_names = X.columns
plt.figure(figsize=(10, 6))
sns.barplot(x=importances, y=list(feature_names))
plt.title('Feature Importances - Smart Diabetes Risk Predictor')
plt.savefig('feature_importance.png')

# Save Models
print("Saving model and scaler...")
joblib.dump(best_model, 'rf_model.pkl')
joblib.dump(scaler, 'scaler.pkl')
print("Model and Scaler saved successfully.")