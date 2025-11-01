import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ContractAnalysis } from '../types';
import './Popup.css';

type ViewMode = 'clause' | 'contract' | 'compare';

const Popup: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('contract');
  const [contractText, setContractText] = useState('');
  const [contractResult, setContractResult] = useState<ContractAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [simplifiedText, setSimplifiedText] = useState<string | null>(null);
  const [compareText1, setCompareText1] = useState('');
  const [compareText2, setCompareText2] = useState('');
  const [compareResult, setCompareResult] = useState<any>(null);

  useEffect(() => {
    // Load last selection from storage
    chrome.storage.local.get('lastSelection', (data) => {
      if (data.lastSelection) {
        setContractText(data.lastSelection);
      }
    });

    // Try to get selection from content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'getSelection' }, (response) => {
          if (response?.text && response.text.length > 10) {
            setContractText(response.text);
          }
        });
      }
    });
  }, []);

  const analyzeContract = async () => {
    if (!contractText.trim()) {
      setError('Please enter or select contract text to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    setContractResult(null);
    setSimplifiedText(null);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'analyzeContract',
        text: contractText.trim(),
      });

      if (response.status === 'success') {
        setContractResult(response.data);
      } else {
        setError(response.error || 'Failed to analyze contract.');
      }
    } catch (err) {
      setError(`Error: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const simplifyContract = async () => {
    if (!contractText.trim()) {
      setError('Please enter text to simplify.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'simplifyClause',
        text: contractText.trim(),
      });

      if (response.status === 'success') {
        setSimplifiedText(response.data.simplified);
      } else {
        setError(response.error || 'Failed to simplify text.');
      }
    } catch (err) {
      setError(`Error: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const compareContracts = async () => {
    if (!compareText1.trim() || !compareText2.trim()) {
      setError('Please enter both contract versions to compare.');
      return;
    }

    setLoading(true);
    setError(null);
    setCompareResult(null);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'compareContracts',
        text1: compareText1.trim(),
        text2: compareText2.trim(),
      });

      if (response.status === 'success') {
        setCompareResult(response.data);
      } else {
        setError(response.error || 'Failed to compare contracts.');
      }
    } catch (err) {
      setError(`Error: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const saveContractAnalysis = async () => {
    if (!contractResult || !contractText.trim()) return;

    const analysis: ContractAnalysis = {
      ...contractResult,
      originalText: contractText.trim(),
    };

    try {
      await chrome.runtime.sendMessage({
        action: 'saveContractAnalysis',
        analysis,
      });

      alert('Analysis saved successfully!');
    } catch (err) {
      setError(`Failed to save: ${String(err)}`);
    }
  };

  const exportAsJSON = () => {
    if (!contractResult || !contractText.trim()) return;

    const analysis: ContractAnalysis = {
      ...contractResult,
      originalText: contractText.trim(),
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

  const filteredClauses = contractResult
    ? contractResult.clauses.filter(
        (c) => selectedRiskFilter === 'All' || c.riskLevel === selectedRiskFilter
      )
    : [];

  return (
    <div className="popup-container w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden flex flex-col h-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
          <h1 className="text-2xl font-bold">ContractSight</h1>
          <p className="text-sm opacity-90 mt-1">AI Contract Clause Scanner</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Mode Toggle */}
          <div className="flex gap-2 p-1 bg-gray-100 rounded-lg">
            <button
              onClick={() => setViewMode('contract')}
              className={`flex-1 py-2 px-2 rounded-md font-medium transition-colors text-xs ${
                viewMode === 'contract'
                  ? 'bg-blue-600 text-white'
                  : 'bg-transparent text-gray-600 hover:bg-gray-200'
              }`}
            >
              Full Contract
            </button>
            <button
              onClick={() => setViewMode('clause')}
              className={`flex-1 py-2 px-2 rounded-md font-medium transition-colors text-xs ${
                viewMode === 'clause'
                  ? 'bg-blue-600 text-white'
                  : 'bg-transparent text-gray-600 hover:bg-gray-200'
              }`}
            >
              Single Clause
            </button>
            <button
              onClick={() => setViewMode('compare')}
              className={`flex-1 py-2 px-2 rounded-md font-medium transition-colors text-xs ${
                viewMode === 'compare'
                  ? 'bg-blue-600 text-white'
                  : 'bg-transparent text-gray-600 hover:bg-gray-200'
              }`}
            >
              Compare
            </button>
          </div>

          {/* Input Area */}
          {viewMode === 'compare' ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Contract Version 1</label>
                <textarea
                  value={compareText1}
                  onChange={(e) => setCompareText1(e.target.value)}
                  placeholder="Paste first contract version..."
                  className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Contract Version 2</label>
                <textarea
                  value={compareText2}
                  onChange={(e) => setCompareText2(e.target.value)}
                  placeholder="Paste second contract version..."
                  className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                {viewMode === 'contract' ? 'Contract Text' : 'Contract Clause'}
              </label>
              <textarea
                value={contractText}
                onChange={(e) => setContractText(e.target.value)}
                placeholder={
                  viewMode === 'contract'
                    ? 'Paste or highlight full contract or T&Cs...'
                    : 'Paste or highlight a specific clause...'
                }
                className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 flex-wrap">
            {viewMode === 'compare' ? (
              <button
                onClick={compareContracts}
                disabled={loading || !compareText1.trim() || !compareText2.trim()}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Comparing...' : 'Compare Contracts'}
              </button>
            ) : (
              <>
                <button
                  onClick={analyzeContract}
                  disabled={loading || !contractText.trim()}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-w-[150px]"
                >
                  {loading ? 'Analyzing...' : viewMode === 'contract' ? 'Analyze Contract' : 'Analyze Clause'}
                </button>
                <button
                  onClick={simplifyContract}
                  disabled={loading || !contractText.trim()}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  Simplify
                </button>
              </>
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

          {/* Simplified Text */}
          {simplifiedText && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 space-y-3"
            >
              <h3 className="font-semibold text-indigo-900 mb-2">Simplified Text</h3>
              <p className="text-sm text-indigo-800 leading-relaxed whitespace-pre-wrap">
                {simplifiedText}
              </p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(simplifiedText);
                  alert('Copied to clipboard!');
                }}
                className="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
              >
                Copy
              </button>
            </motion.div>
          )}

          {/* Contract Analysis Results */}
          {contractResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Summary */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg text-gray-800">Analysis Summary</h3>
                  <span className="text-sm font-medium text-gray-600">
                    {contractResult.clauses.length} {contractResult.clauses.length === 1 ? 'clause' : 'clauses'} found
                  </span>
                </div>
                {contractResult.summary && (
                  <p className="text-sm text-gray-700">{contractResult.summary}</p>
                )}
              </div>

              {/* Risk Filter */}
              {contractResult.clauses.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {['All', 'High', 'Medium', 'Low'].map((level) => (
                    <button
                      key={level}
                      onClick={() => setSelectedRiskFilter(level as any)}
                      className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                        selectedRiskFilter === level
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {level} ({level === 'All' ? contractResult.clauses.length : contractResult.clauses.filter((c) => c.riskLevel === level).length})
                    </button>
                  ))}
                </div>
              )}

              {/* Clauses List */}
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredClauses.map((clause, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white border border-gray-200 rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-gray-800 text-sm">{`Clause ${idx + 1}`}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${getRiskColor(clause.riskLevel)}`}>
                        {clause.riskLevel}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded p-2 border border-gray-100">
                      <p className="text-xs text-gray-600 line-clamp-3">{clause.clause}</p>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-700 text-xs mb-1">Explanation</h5>
                      <p className="text-xs text-gray-600 leading-relaxed">{clause.explanation}</p>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-700 text-xs mb-1">Suggested Redline</h5>
                      <div className="bg-blue-50 rounded p-2 border border-blue-100">
                        <p className="text-xs text-gray-700 leading-relaxed">{clause.redlineSuggestion}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(clause.redlineSuggestion);
                        alert('Redline copied!');
                      }}
                      className="w-full text-xs py-2 px-3 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Copy Redline
                    </button>
                  </motion.div>
                ))}

                {filteredClauses.length === 0 && contractResult.clauses.length > 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    No clauses match the selected filter.
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-gray-200">
                <button
                  onClick={saveContractAnalysis}
                  className="flex-1 text-sm py-2 px-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save Analysis
                </button>
                <button
                  onClick={exportAsJSON}
                  className="flex-1 text-sm py-2 px-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Export JSON
                </button>
              </div>
            </motion.div>
          )}

          {/* Compare Results */}
          {viewMode === 'compare' && compareResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
                <h3 className="font-semibold text-lg text-gray-800 mb-3">Comparison Results</h3>
                {compareResult.message && (
                  <p className="text-sm text-gray-700 mb-2">{compareResult.message}</p>
                )}
              </div>

              {/* Added Clauses */}
              {compareResult.added && compareResult.added.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
                  <h4 className="font-semibold text-red-900">
                    Added ({compareResult.added.length})
                  </h4>
                  {compareResult.added.map((item: any, idx: number) => (
                    <div key={idx} className="bg-white rounded-lg p-3 border border-red-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-700">New Clause {idx + 1}</span>
                        {item.riskLevel && (
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${getRiskColor(item.riskLevel)}`}>
                            {item.riskLevel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{item.clause}</p>
                      <p className="text-xs text-gray-700">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Removed Clauses */}
              {compareResult.removed && compareResult.removed.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                  <h4 className="font-semibold text-blue-900">
                    Removed ({compareResult.removed.length})
                  </h4>
                  {compareResult.removed.map((item: any, idx: number) => (
                    <div key={idx} className="bg-white rounded-lg p-3 border border-blue-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-700">Removed Clause {idx + 1}</span>
                        {item.impact && (
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            item.impact === 'Positive' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {item.impact}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{item.clause}</p>
                      <p className="text-xs text-gray-700">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Modified Clauses */}
              {compareResult.modified && compareResult.modified.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 space-y-3">
                  <h4 className="font-semibold text-yellow-900">
                    Modified ({compareResult.modified.length})
                  </h4>
                  {compareResult.modified.map((item: any, idx: number) => (
                    <div key={idx} className="bg-white rounded-lg p-3 border border-yellow-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-700">Modified Clause {idx + 1}</span>
                        {item.impact && (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">
                            Changed
                          </span>
                        )}
                      </div>
                      <div className="mb-2">
                        <p className="text-xs text-gray-600 font-medium mb-1">Old:</p>
                        <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded">{item.old}</p>
                      </div>
                      <div className="mb-2">
                        <p className="text-xs text-gray-600 font-medium mb-1">New:</p>
                        <p className="text-xs text-gray-600 bg-yellow-50 p-2 rounded">{item.new}</p>
                      </div>
                      <p className="text-xs text-gray-700">{item.change || item.impact}</p>
                    </div>
                  ))}
                </div>
              )}

              {compareResult.added && compareResult.removed && compareResult.modified &&
               compareResult.added.length === 0 && compareResult.removed.length === 0 && compareResult.modified.length === 0 && (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No significant differences found between the two versions.
                </div>
              )}
            </motion.div>
          )}

          {/* Disclaimer */}
          <p className="text-xs text-gray-500 text-center italic border-t pt-4">
            This is not legal advice. For professional review, consult a lawyer.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Popup;
