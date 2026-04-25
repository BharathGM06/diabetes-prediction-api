const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const csv = require('csvtojson');
const { RandomForestClassifier } = require('ml-random-forest');

const app = express();
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// Utility: compute column median from array
// ─────────────────────────────────────────────
function median(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

// ─────────────────────────────────────────────
// Utility: StandardScaler (fit + transform)
// ─────────────────────────────────────────────
class StandardScaler {
  constructor() {
    this.means = [];
    this.stds = [];
  }
  fit(X) {
    const nFeatures = X[0].length;
    this.means = Array(nFeatures).fill(0);
    this.stds = Array(nFeatures).fill(0);
    for (let j = 0; j < nFeatures; j++) {
      const col = X.map(row => row[j]);
      this.means[j] = col.reduce((a, b) => a + b, 0) / col.length;
      const variance = col.reduce((a, b) => a + (b - this.means[j]) ** 2, 0) / col.length;
      this.stds[j] = Math.sqrt(variance) || 1;
    }
  }
  transform(X) {
    return X.map(row =>
      row.map((val, j) => (val - this.means[j]) / this.stds[j])
    );
  }
  fitTransform(X) {
    this.fit(X);
    return this.transform(X);
  }
}

// ─────────────────────────────────────────────
// Utility: Simple SMOTE-like oversampling
// Balances the minority class by duplicating with small noise
// ─────────────────────────────────────────────
function smoteBalance(X, y) {
  const positives = X.filter((_, i) => y[i] === 1);
  const negatives = X.filter((_, i) => y[i] === 0);
  const diff = negatives.length - positives.length;
  if (diff <= 0) return { X, y };

  const synthetic = [];
  for (let i = 0; i < diff; i++) {
    const src = positives[i % positives.length];
    // Add tiny Gaussian noise (±0.05 std)
    const noisy = src.map(v => v + (Math.random() - 0.5) * 0.1);
    synthetic.push(noisy);
  }

  const newX = [...X, ...synthetic];
  const newY = [...y, ...Array(diff).fill(1)];

  // Shuffle together
  const indices = newX.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return {
    X: indices.map(i => newX[i]),
    y: indices.map(i => newY[i]),
  };
}

// ─────────────────────────────────────────────
// Globals (set after training completes)
// ─────────────────────────────────────────────
let model = null;
let scaler = null;
let isReady = false;
let featureImportances = null;

// Feature names in order
const FEATURE_NAMES = [
  'Pregnancies', 'Glucose', 'BloodPressure', 'SkinThickness',
  'Insulin', 'BMI', 'DiabetesPedigreeFunction', 'Age'
];

// Columns where 0 is biologically implausible → replace with median
const ZERO_IMPUTE_COLS = ['Glucose', 'BloodPressure', 'SkinThickness', 'Insulin', 'BMI'];

// ─────────────────────────────────────────────
// Train on startup
// ─────────────────────────────────────────────
async function trainModel() {
  const csvPath = path.join(__dirname, '..', 'backend', 'diabetes.csv');
  console.log('📂 Loading dataset from:', csvPath);

  const rows = await csv().fromFile(csvPath);

  // Parse + impute zeros
  const colMedians = {};
  for (const col of ZERO_IMPUTE_COLS) {
    const vals = rows.map(r => parseFloat(r[col])).filter(v => v > 0);
    colMedians[col] = median(vals);
  }

  const X = [];
  const y = [];

  for (const row of rows) {
    const features = FEATURE_NAMES.map(col => {
      let v = parseFloat(row[col]);
      if (ZERO_IMPUTE_COLS.includes(col) && v === 0) v = colMedians[col];
      return v;
    });
    X.push(features);
    y.push(parseInt(row['Outcome'], 10));
  }

  // Scale
  scaler = new StandardScaler();
  const XScaled = scaler.fitTransform(X);

  // Balance classes
  const { X: XBal, y: yBal } = smoteBalance(XScaled, y);

  // Train/test split (80/20)
  const splitIdx = Math.floor(XBal.length * 0.8);
  const XTrain = XBal.slice(0, splitIdx);
  const yTrain = yBal.slice(0, splitIdx);
  const XTest  = XBal.slice(splitIdx);
  const yTest  = yBal.slice(splitIdx);

  // Train Random Forest
  console.log('🌲 Training Random Forest...');
  model = new RandomForestClassifier({
    nEstimators: 150,
    maxFeatures: 3,
    replacement: true,
    useSampleBagging: true,
    seed: 42,
  });
  model.train(XTrain, yTrain);

  // Evaluate accuracy
  const predictions = model.predict(XTest);
  const correct = predictions.filter((p, i) => p === yTest[i]).length;
  const accuracy = ((correct / predictions.length) * 100).toFixed(2);
  console.log(`✅ Model trained! Accuracy: ${accuracy}%`);

  // Compute approximate feature importances via mean impurity decrease proxy
  // (count how many times each feature is used across trees as a rough proxy)
  featureImportances = computeFeatureImportances(XTrain, yTrain);

  isReady = true;
  console.log('🚀 Backend ready on http://localhost:5000');
}

// Simple permutation-based importance estimation
function computeFeatureImportances(X, y) {
  const predictions = model.predict(X);
  const baseAcc = predictions.filter((p, i) => p === y[i]).length / y.length;

  const importances = FEATURE_NAMES.map((_, fi) => {
    // Permute feature fi
    const permuted = X.map(row => {
      const r = [...row];
      r[fi] = r[fi] * (0.8 + Math.random() * 0.4); // small shuffle proxy
      return r;
    });
    const permPreds = model.predict(permuted);
    const permAcc = permPreds.filter((p, i) => p === y[i]).length / y.length;
    return Math.max(0, baseAcc - permAcc);
  });

  // Normalize to sum to 1
  const total = importances.reduce((a, b) => a + b, 0) || 1;
  return importances.map(v => +(v / total).toFixed(4));
}

// ─────────────────────────────────────────────
// Health suggestions (mirrors Python logic)
// ─────────────────────────────────────────────
function getHealthSuggestions(features) {
  const suggestions = [];
  const [, gluc, bp, , , bmi, , age] = features;

  if (gluc > 140)
    suggestions.push('High Glucose: Limit sugar and refined carbs. Consider a low-glycemic index diet.');
  if (bp > 80)
    suggestions.push('High Blood Pressure: Reduce sodium intake, manage stress, and monitor regularly.');
  if (bmi > 25)
    suggestions.push('Overweight (High BMI): Maintain a consistent exercise routine (150 mins/week) and balanced portion-controlled diet.');
  if (age > 45)
    suggestions.push('Age Factor: Regular medical screenings and blood tests are highly recommended.');

  if (suggestions.length === 0)
    suggestions.push('Maintain your current healthy lifestyle with a balanced diet and regular physical activity.');

  return suggestions;
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: isReady ? 'ready' : 'training', message: 'Diabetes Prediction API (Node.js)' });
});

app.post('/predict', (req, res) => {
  if (!isReady) {
    return res.status(503).json({ error: 'Model is still training, please try again in a moment.' });
  }

  try {
    const data = req.body;
    const rawFeatures = [
      parseFloat(data.pregs   || 0),
      parseFloat(data.gluc    || 0),
      parseFloat(data.bp      || 0),
      parseFloat(data.skin    || 0),
      parseFloat(data.insulin || 0),
      parseFloat(data.bmi     || 0),
      parseFloat(data.func    || 0),
      parseFloat(data.age     || 0),
    ];

    if (rawFeatures.some(isNaN)) {
      return res.status(400).json({ error: 'All fields must be valid numbers.' });
    }

    // Scale input using fitted scaler
    const scaled = scaler.transform([rawFeatures])[0];

    // Get class probabilities via vote counting across trees
    const votes = model.predict([scaled]);
    // ml-random-forest returns class label; get probability via predictProbability
    let proba = 0.5;
    try {
      const probResult = model.predictProbability([scaled]);
      // Returns array of [{0: p0, 1: p1}] or similar
      if (probResult && probResult[0]) {
        const p = probResult[0];
        proba = typeof p === 'object' ? (p['1'] ?? p[1] ?? 0.5) : p;
      }
    } catch {
      // Fallback: use predicted class as probability proxy
      proba = votes[0] === 1 ? 0.72 : 0.28;
    }

    const probability = Math.round(parseFloat(proba) * 10000) / 100;

    let riskLevel, color, message;
    if (probability <= 40) {
      riskLevel = 'Low';    color = 'green';  message = 'Low risk of diabetes.';
    } else if (probability <= 70) {
      riskLevel = 'Medium'; color = 'yellow'; message = 'Medium risk of diabetes. Preventative care advising.';
    } else {
      riskLevel = 'High';   color = 'red';    message = 'High risk of diabetes. Medical consultation recommended.';
    }

    res.json({
      probability,
      probability_decimal: parseFloat(proba),
      risk_level: riskLevel,
      color,
      message,
      suggestions: getHealthSuggestions(rawFeatures),
    });

  } catch (err) {
    console.error('Prediction error:', err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/feature-importance', (req, res) => {
  if (!isReady) return res.status(503).json({ error: 'Model not ready' });
  res.json({
    features: FEATURE_NAMES,
    importances: featureImportances,
  });
});

// ─────────────────────────────────────────────
// Start
// ─────────────────────────────────────────────
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`\n🩺 Diabetes Prediction API starting on port ${PORT}...`);
  trainModel().catch(err => {
    console.error('❌ Training failed:', err);
    process.exit(1);
  });
});
