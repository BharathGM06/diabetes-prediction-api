from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np

app = Flask(__name__)
# Enable CORS for all domains so React frontend can easily connect
CORS(app)

# Load dependencies safely
try:
    scaler = joblib.load('scaler.pkl')
    model = joblib.load('rf_model.pkl')
except Exception as e:
    print("Failed to load model or scaler. Ensure backend/train_model.py was executed.")
    print("Error:", e)

def get_health_suggestions(features):
    suggestions = []
    # pregs, gluc, bp, skin, insulin, bmi, func, age = features
    gluc, bp, bmi, age = features[1], features[2], features[5], features[7]

    if gluc > 140:
        suggestions.append("High Glucose: Limit sugar and refined carbs. Consider a low-glycemic index diet.")
    if bp > 80:
        suggestions.append("High Blood Pressure: Reduce sodium intake, manage stress, and monitor regularly.")
    if bmi > 25:
        suggestions.append("Overweight (High BMI): Maintain a consistent exercise routine (150 mins/week) and balanced portion-controlled diet.")
    if age > 45:
        suggestions.append("Age Factor: Regular medical screenings and blood tests are highly recommended.")
    
    if len(suggestions) == 0:
        suggestions.append("Maintain your current healthy lifestyle with a balanced diet and regular physical activity.")
    
    return suggestions

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        # Expected input features in exact order: Pregnancies, Glucose, BloodPressure, SkinThickness, Insulin, BMI, DiabetesPedigreeFunction, Age
        features = [
            float(data.get('pregs', 0)),
            float(data.get('gluc', 0)),
            float(data.get('bp', 0)),
            float(data.get('skin', 0)),
            float(data.get('insulin', 0)),
            float(data.get('bmi', 0)),
            float(data.get('func', 0)),
            float(data.get('age', 0))
        ]
        
        # Scale input
        input_scaled = scaler.transform([features])
        
        # Get probability of class 1 (Diabetic)
        proba = model.predict_proba(input_scaled)[0][1]
        
        probability_percentage = round(proba * 100, 2)
        
        # Determine risk level
        if probability_percentage <= 40:
            risk_level = "Low"
            color = "green"
            message = "Low risk of diabetes."
        elif probability_percentage <= 70:
            risk_level = "Medium"
            color = "yellow"
            message = "Medium risk of diabetes. Preventative care advising."
        else:
            risk_level = "High"
            color = "red"
            message = "High risk of diabetes. Medical consultation recommended."

        response = {
            "probability": probability_percentage,
            "probability_decimal": float(proba),
            "risk_level": risk_level,
            "color": color,
            "message": message,
            "suggestions": get_health_suggestions(features)
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({"error": str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)