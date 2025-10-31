import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ClauseAnalysis, AnalysisResult } from '../types';
import './Popup.css';

const Popup: React.FC = () => {
  const [clauseText, setClauseText] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    // Load last selection from storage
    chrome.storage.local.get('lastSelection', (data) => {
      if (data.lastSelection) {
        setClauseText(data.lastSelection);
      }
    });

    // Try to get selection from content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'getSelection' }, (response) => {
          if (response?.text && response.text.length > 10) {
            setClauseText(response.text);
          }
        });
      }
    });
  }, []);

  const analyzeClause = async () => {
    if (!clauseText.trim()) {
      setError('Please enter or select a clause to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setShowSummary(false);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'analyzeClause',
        text: clauseText.trim(),
      });

      if (response.status === 'success') {
        setResult(response.data);
      } else {
        setError(response.error || 'Failed to analyze clause.');
      }
    } catch (err) {
      setError(`Error: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const saveAnalysis = async () => {
    if (!result || !clauseText.trim()) return;

    const analysis: ClauseAnalysis = {
      id: Date.now().toString(),
      originalText: clauseText.trim(),
      clauseType: result.clauseType,
      riskLevel: result.riskLevel,
      explanation: result.explanation,
      suggestedRedline: result.suggestedRedline,
      summary: result.summary || '',
      date: new Date().toISOString(),
    };

    try {
      await chrome.runtime.sendMessage({
        action: 'saveAnalysis',
        analysis,
      });
      
      // Show success message
      alert('Analysis saved successfully!');
    } catch (err) {
      setError(`Failed to save: ${String(err)}`);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!');
    });
  };

  const exportAsJSON = () => {
    if (!result || !clauseText.trim()) return;

    const analysis: ClauseAnalysis = {
      id: Date.now().toString(),
      originalText: clauseText.trim(),
      clauseType: result.clauseType,
      riskLevel: result.riskLevel,
      explanation: result.explanation,
      suggestedRedline: result.suggestedRedline,
      summary: result.summary || '',
      date: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contract-analysis-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="popup-container w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
        {/* Header */}
        <div className="text-center border-b pb-4">
          <h1 className="text-2xl font-bold text-gray-800">ContractSight</h1>
          <p className="text-sm text-gray-500 mt-1">AI Contract Clause Scanner</p>
        </div>

        {/* Input Area */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Contract Clause
          </label>
          <textarea
            value={clauseText}
            onChange={(e) => setClauseText(e.target.value)}
            placeholder="Paste or highlight a contract clause..."
            className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={analyzeClause}
            disabled={loading || !clauseText.trim()}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Analyzing...' : 'Analyze Clause'}
          </button>
          {result && (
            <button
              onClick={() => setShowSummary(!showSummary)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              {showSummary ? 'Hide' : 'Simplify'}
            </button>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm"
          >
            {error}
          </motion.div>
        )}

        {/* Results Card */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-5 space-y-4"
          >
            {/* Clause Type */}
            <div>
              <h3 className="font-semibold text-lg text-gray-800 mb-2">
                {result.clauseType}
              </h3>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${getRiskColor(
                  result.riskLevel
                )}`}
              >
                {result.riskLevel} Risk
              </span>
            </div>

            {/* Summary (if shown) */}
            {showSummary && result.summary && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-blue-50 border border-blue-200 rounded-lg p-3"
              >
                <p className="text-sm text-blue-900 font-medium">{result.summary}</p>
              </motion.div>
            )}

            {/* Explanation */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-2 text-sm">Explanation</h4>
              <p className="text-sm text-gray-600 leading-relaxed">{result.explanation}</p>
            </div>

            {/* Suggested Redline */}
            <div>
              <h4 className="font-semibold text-gray-700 mb-2 text-sm">
                Suggested Redline
              </h4>
              <div className="bg-gray-100 rounded-lg p-3 border border-gray-200">
                <p className="text-sm text-gray-700 leading-relaxed">
                  {result.suggestedRedline}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2 border-t border-gray-200">
              <button
                onClick={() => copyToClipboard(result.suggestedRedline)}
                className="flex-1 text-xs py-2 px-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Copy Redline
              </button>
              <button
                onClick={saveAnalysis}
                className="flex-1 text-xs py-2 px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
              <button
                onClick={exportAsJSON}
                className="flex-1 text-xs py-2 px-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Export
              </button>
            </div>
          </motion.div>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-gray-500 text-center italic border-t pt-4">
          This is not legal advice. For professional review, consult a lawyer.
        </p>
      </div>
    </div>
  );
};

export default Popup;
