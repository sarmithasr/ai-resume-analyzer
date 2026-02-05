import React, { useState, useRef } from 'react';
import { Upload, FileText, Sparkles, CheckCircle, AlertCircle, TrendingUp, Target, Zap, Award } from 'lucide-react';

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
      setAnalysis(null);
    } else {
      setError('Please upload a PDF file');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      setError(null);
      setAnalysis(null);
    } else {
      setError('Please upload a PDF file');
    }
  };

  const analyzeResume = async () => {
    if (!file) return;

    setAnalyzing(true);
    setError(null);

    try {
      // Convert PDF to base64
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      // Call Claude API
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'document',
                  source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64Data
                  }
                },
                {
                  type: 'text',
                  text: `Analyze this resume and provide a comprehensive evaluation. Return ONLY a JSON object with this exact structure (no markdown, no preamble):

{
  "overallScore": <number 0-100>,
  "strengths": [<array of 3-4 specific strengths as strings>],
  "improvements": [<array of 3-4 specific improvement suggestions as strings>],
  "keywords": [<array of 5-7 relevant industry keywords found or missing>],
  "sections": {
    "formatting": <number 0-100>,
    "content": <number 0-100>,
    "impact": <number 0-100>,
    "clarity": <number 0-100>
  },
  "summary": <2-3 sentence overall assessment string>
}`
                }
              ]
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error('Failed to analyze resume');
      }

      const data = await response.json();
      const textContent = data.content
        .filter(item => item.type === 'text')
        .map(item => item.text)
        .join('\n')
        .trim();

      // Clean and parse JSON
      const cleanJson = textContent.replace(/```json|```/g, '').trim();
      const parsedAnalysis = JSON.parse(cleanJson);
      setAnalysis(parsedAnalysis);
    } catch (err) {
      console.error('Analysis error:', err);
      setError('Failed to analyze resume. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'from-emerald-400 to-teal-400';
    if (score >= 60) return 'from-amber-400 to-orange-400';
    return 'from-rose-400 to-pink-400';
  };

  const getScoreEmoji = (score) => {
    if (score >= 80) return '🚀';
    if (score >= 60) return '📈';
    return '💡';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 p-6 font-sans">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 blur-3xl"></div>
          <div className="relative">
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 mb-4 tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>
              Resume Analyzer
            </h1>
            <p className="text-slate-400 text-lg">AI-powered insights to optimize your career profile</p>
          </div>
        </div>

        {/* Upload Section */}
        {!analysis && (
          <div className="bg-gradient-to-br from-slate-900/90 to-purple-900/30 backdrop-blur-sm rounded-3xl p-8 border border-purple-500/20 shadow-2xl">
            <div
              className={`border-3 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
                file ? 'border-purple-400 bg-purple-500/10' : 'border-slate-700 hover:border-purple-500/50 bg-slate-800/30'
              }`}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              style={{ cursor: 'pointer' }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {!file ? (
                <>
                  <Upload className="w-20 h-20 text-purple-400 mx-auto mb-4 animate-bounce" style={{ animationDuration: '2s' }} />
                  <h3 className="text-2xl font-bold text-white mb-2">Drop your resume here</h3>
                  <p className="text-slate-400 mb-4">or click to browse (PDF only)</p>
                </>
              ) : (
                <>
                  <FileText className="w-20 h-20 text-purple-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-white mb-2">{file.name}</h3>
                  <p className="text-slate-400 mb-4">{(file.size / 1024).toFixed(1)} KB</p>
                </>
              )}
            </div>

            {error && (
              <div className="mt-4 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-rose-400" />
                <p className="text-rose-300">{error}</p>
              </div>
            )}

            {file && (
              <button
                onClick={analyzeResume}
                disabled={analyzing}
                className="mt-6 w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-4 px-8 rounded-xl font-bold text-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl hover:shadow-purple-500/50 flex items-center justify-center gap-3"
              >
                {analyzing ? (
                  <>
                    <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-6 h-6" />
                    Analyze Resume
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-6 animate-fadeIn">
            {/* Overall Score */}
            <div className="bg-gradient-to-br from-slate-900/90 to-purple-900/30 backdrop-blur-sm rounded-3xl p-8 border border-purple-500/20 shadow-2xl text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5"></div>
              <div className="relative">
                <div className="text-7xl mb-4">{getScoreEmoji(analysis.overallScore)}</div>
                <div className={`text-8xl font-black bg-gradient-to-r ${getScoreColor(analysis.overallScore)} bg-clip-text text-transparent mb-2`} style={{ fontFamily: 'Georgia, serif' }}>
                  {analysis.overallScore}
                </div>
                <p className="text-2xl text-slate-300 font-semibold">Overall Score</p>
                <p className="text-slate-400 mt-4 max-w-2xl mx-auto">{analysis.summary}</p>
              </div>
            </div>

            {/* Section Scores */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(analysis.sections).map(([section, score], idx) => (
                <div key={section} className="bg-gradient-to-br from-slate-900/90 to-purple-900/30 backdrop-blur-sm rounded-2xl p-6 border border-purple-500/20 shadow-xl" style={{ animationDelay: `${idx * 100}ms` }}>
                  <div className="flex items-center gap-3 mb-3">
                    {section === 'formatting' && <Target className="w-5 h-5 text-purple-400" />}
                    {section === 'content' && <FileText className="w-5 h-5 text-pink-400" />}
                    {section === 'impact' && <Zap className="w-5 h-5 text-amber-400" />}
                    {section === 'clarity' && <Award className="w-5 h-5 text-teal-400" />}
                    <h3 className="text-slate-300 font-semibold capitalize">{section}</h3>
                  </div>
                  <div className="text-4xl font-bold text-white">{score}</div>
                  <div className="mt-2 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-gradient-to-r ${getScoreColor(score)} transition-all duration-1000`}
                      style={{ width: `${score}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Strengths */}
            <div className="bg-gradient-to-br from-slate-900/90 to-emerald-900/20 backdrop-blur-sm rounded-3xl p-8 border border-emerald-500/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <CheckCircle className="w-7 h-7 text-emerald-400" />
                <h2 className="text-3xl font-bold text-white">Strengths</h2>
              </div>
              <ul className="space-y-3">
                {analysis.strengths.map((strength, idx) => (
                  <li key={idx} className="flex items-start gap-3 p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/10">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                    </div>
                    <p className="text-slate-300">{strength}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvements */}
            <div className="bg-gradient-to-br from-slate-900/90 to-amber-900/20 backdrop-blur-sm rounded-3xl p-8 border border-amber-500/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <TrendingUp className="w-7 h-7 text-amber-400" />
                <h2 className="text-3xl font-bold text-white">Suggested Improvements</h2>
              </div>
              <ul className="space-y-3">
                {analysis.improvements.map((improvement, idx) => (
                  <li key={idx} className="flex items-start gap-3 p-4 bg-amber-500/5 rounded-xl border border-amber-500/10">
                    <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-amber-400"></div>
                    </div>
                    <p className="text-slate-300">{improvement}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Keywords */}
            <div className="bg-gradient-to-br from-slate-900/90 to-purple-900/30 backdrop-blur-sm rounded-3xl p-8 border border-purple-500/20 shadow-2xl">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-7 h-7 text-purple-400" />
                <h2 className="text-3xl font-bold text-white">Key Terms & Skills</h2>
              </div>
              <div className="flex flex-wrap gap-3">
                {analysis.keywords.map((keyword, idx) => (
                  <span 
                    key={idx} 
                    className="px-5 py-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400/30 rounded-full text-purple-200 font-medium hover:from-purple-500/30 hover:to-pink-500/30 transition-all duration-300"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

            {/* Analyze Another */}
            <button
              onClick={() => {
                setFile(null);
                setAnalysis(null);
                setError(null);
              }}
              className="w-full bg-gradient-to-r from-slate-700 to-slate-600 text-white py-4 px-8 rounded-xl font-bold text-lg hover:from-slate-600 hover:to-slate-500 transition-all duration-300 shadow-xl"
            >
              Analyze Another Resume
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out;
        }
      `}</style>
    </div>
  );
}
