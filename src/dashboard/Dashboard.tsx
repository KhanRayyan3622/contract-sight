import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ClauseAnalysis } from '../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const [analyses, setAnalyses] = useState<ClauseAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnalysis, setSelectedAnalysis] = useState<ClauseAnalysis | null>(null);

  useEffect(() => {
    loadAnalyses();
  }, []);

  const loadAnalyses = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getAllAnalyses',
      });

      if (response.status === 'success') {
        // Sort by date, newest first
        const sorted = (response.data || []).sort(
          (a: ClauseAnalysis, b: ClauseAnalysis) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setAnalyses(sorted);
      }
    } catch (err) {
      console.error('Failed to load analyses:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteAnalysis = async (id: string) => {
    const updated = analyses.filter((a) => a.id !== id);
    await chrome.storage.local.set({ analyses: updated });
    setAnalyses(updated);
    if (selectedAnalysis?.id === id) {
      setSelectedAnalysis(null);
    }
  };

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(analyses, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contract-analyses-${Date.now()}.json`;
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

  if (loading) {
    return (
      <div className="dashboard-container flex items-center justify-center h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">ContractSight Dashboard</h1>
              <p className="text-gray-500 mt-1">
                View and manage your saved contract analyses
              </p>
            </div>
            {analyses.length > 0 && (
              <button
                onClick={exportAll}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Export All
              </button>
            )}
          </div>
        </div>

        {analyses.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <p className="text-gray-500 text-lg">No saved analyses yet.</p>
            <p className="text-gray-400 text-sm mt-2">
              Analyze clauses in the popup to save them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Analysis List */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">
                Saved Analyses ({analyses.length})
              </h2>
              {analyses.map((analysis) => (
                <motion.div
                  key={analysis.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => setSelectedAnalysis(analysis)}
                  className={`bg-white rounded-lg shadow-md p-4 cursor-pointer border-2 transition-all ${
                    selectedAnalysis?.id === analysis.id
                      ? 'border-blue-500'
                      : 'border-transparent hover:border-gray-300'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">{analysis.clauseType}</h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold border ${getRiskColor(
                        analysis.riskLevel
                      )}`}
                    >
                      {analysis.riskLevel}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                    {analysis.originalText.substring(0, 100)}...
                  </p>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400">
                      {new Date(analysis.date).toLocaleDateString()}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this analysis?')) {
                          deleteAnalysis(analysis.id);
                        }
                      }}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Detail View */}
            <div className="lg:sticky lg:top-6 h-fit">
              {selectedAnalysis ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white rounded-xl shadow-md p-6 space-y-4"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800">
                        {selectedAnalysis.clauseType}
                      </h2>
                      <span
                        className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold border ${getRiskColor(
                          selectedAnalysis.riskLevel
                        )}`}
                      >
                        {selectedAnalysis.riskLevel} Risk
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">Original Clause</h3>
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {selectedAnalysis.originalText}
                      </p>
                    </div>
                  </div>

                  {selectedAnalysis.summary && (
                    <div>
                      <h3 className="font-semibold text-gray-700 mb-2">Summary</h3>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-sm text-blue-900">{selectedAnalysis.summary}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">Explanation</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {selectedAnalysis.explanation}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-700 mb-2">Suggested Redline</h3>
                    <div className="bg-gray-100 rounded-lg p-3 border border-gray-200">
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {selectedAnalysis.suggestedRedline}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4 border-t">
                    <button
                      onClick={() =>
                        navigator.clipboard.writeText(selectedAnalysis.suggestedRedline)
                      }
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      Copy Redline
                    </button>
                    <button
                      onClick={() => {
                        const blob = new Blob(
                          [JSON.stringify(selectedAnalysis, null, 2)],
                          { type: 'application/json' }
                        );
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `analysis-${selectedAnalysis.id}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors text-sm"
                    >
                      Export
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="bg-white rounded-xl shadow-md p-12 text-center">
                  <p className="text-gray-500">Select an analysis to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

