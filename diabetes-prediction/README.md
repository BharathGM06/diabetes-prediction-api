# Smart Diabetes Risk Predictor

A full-stack healthcare web application to predict diabetes risk using an optimized Random Forest machine learning pipeline and a modern React frontend.

## Table of contents
* [About](#about)
* [Features](#features)
* [Tech Stack](#tech-stack)
* [Setup Instructions](#setup-instructions)

## About
- Diabetes can be better managed if it is predicted early. This project aims to perform an early prediction of Diabetes risk by applying an optimized Machine Learning pipeline.
- The backend utilizes a Random Forest Classifier enhanced with SMOTE (Synthetic Minority Over-sampling Technique) and GridSearchCV for robust performance.
- The web app provides probability-based risk assessments, personalized health insights, and a polished user experience.

## Features
- **Probability-Based Risk Assessment**: Calculates the precise probability of diabetes risk and categorizes it into Low, Medium, or High.
- **Personalized Health Insights**: Gives actionable feedback based on metrics like Glucose, Blood Pressure, BMI, and Age.
- **Modern Dashboard**: A responsive and interactive UI built with React, Vite, and Tailwind CSS.
- **RESTful API**: A robust Flask backend serving the ML model and processing predictions.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend**: Flask, Flask-CORS
- **Machine Learning**: Python, scikit-learn, joblib, pandas, numpy (Random Forest Classifier)

## Setup Instructions

### Backend Setup
1. Navigate to the `backend` directory.
2. Create a virtual environment: `python -m venv venv`
3. Activate the virtual environment:
   - Windows: `venv\Scripts\activate`
   - Mac/Linux: `source venv/bin/activate`
4. Install dependencies (e.g., Flask, Flask-CORS, scikit-learn, pandas, joblib).
5. Ensure `rf_model.pkl` and `scaler.pkl` are present or generated.
6. Start the Flask server: `python app.py`
   - The backend runs on `http://localhost:5000`

### Frontend Setup
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`
3. Start the Vite development server: `npm run dev`
4. Access the application in your browser at the provided localhost URL.
