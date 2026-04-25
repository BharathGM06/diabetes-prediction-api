import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, HeartPulse, RefreshCw, Download, Moon, Sun } from 'lucide-react';
import { PieChart, Pie, Cell } from 'recharts';

function App() {
  const [formData, setFormData] = useState({
    pregs: '', gluc: '', bp: '', skin: '', insulin: '', bmi: '', func: '', age: ''
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleReset = () => {
    setFormData({
      pregs: '', gluc: '', bp: '', skin: '', insulin: '', bmi: '', func: '', age: ''
    });
    setResult(null);
    setError(null);
  };

  const validate = () => {
    for (const key in formData) {
      if (formData[key] === '' || parseFloat(formData[key]) < 0) return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setError("Please fill all fields with valid non-negative numbers.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('http://127.0.0.1:5000/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch prediction');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    window.print();
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-200 ${darkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Navbar */}
      <nav className={`shadow-sm py-4 px-8 flex justify-between items-center border-b transition-colors duration-200 no-print ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center space-x-2 text-teal-600 font-bold text-xl">
          <Activity size={28} />
          <span>Smart Predictor</span>
        </div>
        <div className="flex items-center space-x-6">
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-full transition-colors ${darkMode ? 'bg-slate-700 text-yellow-400 hover:bg-slate-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </nav>

      <div className="hidden print-only text-center py-4 bg-teal-600 text-white font-bold text-2xl mb-8">
        Smart Diabetes Risk Predictor - Official Report
      </div>

      {/* Hero Section */}
      <div className="bg-teal-600 text-white py-12 px-6 text-center shadow-inner no-print">
        <h1 className="text-4xl capitalize font-extrabold mb-3 tracking-tight">Assess Your Diabetes Risk</h1>
        <p className="text-teal-100 max-w-2xl mx-auto text-lg leading-relaxed">
          Leverage our advanced Random Forest model to get personalized risk assessment and health insights.
        </p>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Input Form Card */}
        <div className={`rounded-2xl shadow-xl overflow-hidden border transition-colors duration-200 no-print ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
          <div className={`px-6 py-5 border-b flex justify-between items-center ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <HeartPulse className="text-teal-500" size={20}/>
              Health Parameters
            </h2>
            <button type="button" onClick={handleReset} className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm font-medium transition-colors">
              <RefreshCw size={16} /> Reset
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { id: 'pregs', label: 'Pregnancies', tooltip: 'Number of times pregnant' },
              { id: 'gluc', label: 'Glucose Level', tooltip: 'Plasma glucose concentration' },
              { id: 'bp', label: 'Blood Pressure', tooltip: 'Diastolic blood pressure' },
              { id: 'skin', label: 'Skin Thickness', tooltip: 'Triceps skin fold thickness' },
              { id: 'insulin', label: 'Insulin', tooltip: '2-Hour serum insulin' },
              { id: 'bmi', label: 'BMI', tooltip: 'Body mass index (weight in kg/(height in m)^2)' },
              { id: 'func', label: 'Diabetes Pedigree', tooltip: 'Diabetes pedigree function' },
              { id: 'age', label: 'Age (years)', tooltip: 'Age of the patient' }
            ].map((field) => (
              <div key={field.id} className="relative group">
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-slate-300' : 'text-slate-700'}`} title={field.tooltip}>
                  {field.label}
                </label>
                <input
                  type="number"
                  step="any"
                  name={field.id}
                  value={formData[field.id]}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none transition-shadow ${darkMode ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-white border-slate-300 placeholder-slate-400'}`}
                  placeholder={`Enter ${field.label.split(' ')[0].toLowerCase()}`}
                  required
                />
              </div>
            ))}
            <div className="md:col-span-2 pt-2">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-lg hover:bg-teal-700 transition-colors shadow-md disabled:bg-slate-400 flex justify-center items-center h-12"
              >
                {loading ? <RefreshCw className="animate-spin text-white" size={24} /> : 'Predict Risk'}
              </button>
              {error && <p className="text-red-500 text-sm mt-3 text-center bg-red-100 py-2 rounded">{error}</p>}
            </div>
          </form>
        </div>

        {/* Result Area */}
        <div className="flex flex-col gap-6">
          {!result && !loading && (
            <div className={`rounded-2xl shadow-sm border flex flex-col items-center justify-center p-12 h-full print-only-hide ${darkMode ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-white border-slate-100 text-slate-400'}`}>
              <ShieldCheck size={64} className="mb-4 opacity-50" />
              <p className="text-center font-medium">Fill out the form and submit to see your prediction results here.</p>
            </div>
          )}

          {loading && (
             <div className={`rounded-2xl shadow-sm border flex flex-col items-center justify-center p-12 h-full text-teal-600 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <RefreshCw size={48} className="animate-spin mb-4" />
                <p className="font-medium animate-pulse">Analyzing health patterns...</p>
             </div>
          )}

          {result && !loading && (
            <div className="flex flex-col gap-6" id="report-content">
              {/* Score Card */}
              <div className={`rounded-2xl shadow-xl border p-6 flex flex-col sm:flex-row items-center justify-between ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <div className="mb-4 sm:mb-0 text-center sm:text-left">
                  <h3 className={`font-medium text-sm mb-1 uppercase tracking-wider ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>Assessment Result</h3>
                  <div className="text-3xl font-bold mb-2">{result.risk_level} Risk</div>
                  <p className={`text-sm py-1 px-3 rounded-full inline-block font-medium ${
                    result.risk_level === 'Low' ? 'bg-green-100 text-green-700' :
                    result.risk_level === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {result.message}
                  </p>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="h-32 w-32 relative">
                    <PieChart width={128} height={128}>
                      <Pie
                        data={[
                          { name: 'Risk', value: result.probability },
                          { name: 'Safe', value: 100 - result.probability }
                        ]}
                        innerRadius={35}
                        outerRadius={50}
                        startAngle={90}
                        endAngle={-270}
                        dataKey="value"
                        stroke="none"
                      >
                        <Cell key="cell-0" fill={
                            result.risk_level === 'Low' ? '#10b981' : 
                            result.risk_level === 'Medium' ? '#f59e0b' : '#ef4444'
                        } />
                        <Cell key="cell-1" fill={darkMode ? '#334155' : '#f1f5f9'} />
                      </Pie>
                    </PieChart>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className={`text-lg font-bold ${darkMode ? 'text-slate-200' : 'text-slate-600'}`}>{result.probability}%</span>
                    </div>
                  </div>
                  
                  {/* Download Button */}
                  <button 
                    onClick={handleDownload}
                    className="mt-4 no-print flex items-center gap-1 text-sm font-medium text-teal-600 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <Download size={16} /> Download Report
                  </button>
                </div>
              </div>

              {/* Suggestions Card */}
              <div className={`rounded-2xl shadow-xl border p-6 ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <span>💡</span> Personalized Health Insights
                </h3>
                <ul className="space-y-3">
                  {result.suggestions.map((sug, idx) => (
                    <li key={idx} className={`border p-3 rounded-lg text-sm flex gap-3 leading-relaxed ${darkMode ? 'bg-blue-900/30 border-blue-800 text-blue-200' : 'bg-blue-50 border-blue-100 text-blue-900'}`}>
                      <span className="text-blue-500 font-bold mt-0.5">•</span>
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Feature Importance visual */}
              <div className={`rounded-2xl shadow-xl border p-6 no-print ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <h3 className="font-bold text-lg mb-4">Model Feature Analytics</h3>
                <p className={`text-sm mb-4 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Below is the analysis of which health variables contributed most heavily across the predictive Random Forest algorithm during its training phase.
                </p>
                <div className="rounded-lg overflow-hidden border border-slate-200 bg-white">
                  <img src="/feature_importance.png" alt="Feature Importance Graph" className="w-full h-auto object-contain" />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
