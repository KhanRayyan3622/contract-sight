import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ContractAnalysis, ClauseAnalysis } from '../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const [contractAnalyses, setContractAnalyses] = useState<ContractAnalysis[]>([]);
  const [clauseAnalyses, setClauseAnalyses] = useState<ClauseAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnalysis, setSelectedAnalysis] = useState<ContractAnalysis | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [analysisType, setAnalysisType] = useState<'contracts' | 'clauses'>('contracts');

  useEffect(() => {
    loadAnalyses();
  }, []);

  const loadAnalyses = async () => {
    try {
      // Load contract analyses
      const contractResponse = await chrome.runtime.sendMessage({
        action: 'getAllContractAnalyses',
      });

      if (contractResponse.status === 'success') {
        const sorted = (contractResponse.data || []).sort(
          (a: ContractAnalysis, b: ContractAnalysis) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setContractAnalyses(sorted);
      }

      // Load clause analyses
      const clauseResponse = await chrome.runtime.sendMessage({
        action: 'getAllAnalyses',
      });

      if (clauseResponse.status === 'success') {
        const sorted = (clauseResponse.data || []).sort(
          (a: ClauseAnalysis, b: ClauseAnalysis) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setClauseAnalyses(sorted);
      }
    } catch (err) {
      console.error('Failed to load analyses:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteContractAnalysis = async (id: string) => {
    const updated = contractAnalyses.filter((a) => a.id !== id);
    await chrome.storage.local.set({ contractAnalyses: updated });
    setContractAnalyses(updated);
    if (selectedAnalysis?.id === id) {
      setSelectedAnalysis(null);
    }
  };

  const deleteClauseAnalysis = async (id: string) => {
    const updated = clauseAnalyses.filter((a) => a.id !== id);
    await chrome.storage.local.set({ analyses: updated });
    setClauseAnalyses(updated);
  };

  const exportAll = () => {
    const data = analysisType === 'contracts' ? contractAnalyses : clauseAnalyses;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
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

  const getHighestRisk = (analysis: ContractAnalysis): 'High' | 'Medium' | 'Low' => {
    if (analysis.clauses.some((c) => c.riskLevel === 'High')) return 'High';
    if (analysis.clauses.some((c) => c.riskLevel === 'Medium')) return 'Medium';
    return 'Low';
  };

  const filteredContractAnalyses = contractAnalyses.filter((analysis) => {
    // Search filter
    const matchesSearch =
      searchQuery === '' ||
      analysis.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      analysis.clauses.some((c) => c.clause.toLowerCase().includes(searchQuery.toLowerCase()) || c.explanation.toLowerCase().includes(searchQuery.toLowerCase()));

    // Risk filter
    const matchesRisk =
      selectedRiskFilter === 'All' || getHighestRisk(analysis) === selectedRiskFilter;

    return matchesSearch && matchesRisk;
  });

  const filteredClauseAnalyses = clauseAnalyses.filter((analysis) => {
    const matchesSearch =
      searchQuery === '' ||
      analysis.originalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      analysis.explanation.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRisk = selectedRiskFilter === 'All' || analysis.riskLevel === selectedRiskFilter;

    return matchesSearch && matchesRisk;
  });

  const displayAnalyses = analysisType === 'contracts' ? filteredContractAnalyses : filteredClauseAnalyses;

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
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">ContractSight Dashboard</h1>
              <p className="text-gray-500 mt-1">View and manage your saved contract analyses</p>
            </div>
            {displayAnalyses.length > 0 && (
              <button
                onClick={exportAll}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Export All
              </button>
            )}
          </div>

          {/* Search and Filter Controls */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search analyses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {/* Analysis Type Toggle */}
              <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
                <button
                  onClick={() => {
                    setAnalysisType('contracts');
                    setSelectedAnalysis(null);
                  }}
                  className={`px-4 py-1 rounded-md font-medium text-sm transition-colors ${
                    analysisType === 'contracts'
                      ? 'bg-blue-600 text-white'
                      : 'bg-transparent text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Contracts ({contractAnalyses.length})
                </button>
                <button
                  onClick={() => {
                    setAnalysisType('clauses');
                    setSelectedAnalysis(null);
                  }}
                  className={`px-4 py-1 rounded-md font-medium text-sm transition-colors ${
                    analysisType === 'clauses'
                      ? 'bg-blue-600 text-white'
                      : 'bg-transparent text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Clauses ({clauseAnalyses.length})
                </button>
              </div>

              {/* Risk Filter */}
              {['All', 'High', 'Medium', 'Low'].map((level) => (
                <button
                  key={level}
                  onClick={() => setSelectedRiskFilter(level as any)}
                  className={`px-4 py-1 rounded-lg font-medium text-sm transition-colors ${
                    selectedRiskFilter === level
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {displayAnalyses.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <p className="text-gray-500 text-lg">No {analysisType} match your filters.</p>
            <p className="text-gray-400 text-sm mt-2">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        ) : analysisType === 'contracts' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contract Analyses List */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">
                Saved Contracts ({filteredContractAnalyses.length})
              </h2>
              {filteredContractAnalyses.map((analysis) => (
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
                    <h3 className="font-semibold text-gray-800">
                      {analysis.filename || `Contract ${analysis.id.substring(0, 8)}`}
                    </h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${getRiskColor(
                        getHighestRisk(analysis)
                      )}`}
                    >
                      {getHighestRisk(analysis)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {analysis.clauses.length} clauses found
                  </p>
                  {analysis.summary && (
                    <p className="text-xs text-gray-500 line-clamp-2 mb-2">{analysis.summary}</p>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400">
                      {new Date(analysis.date).toLocaleDateString()}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this analysis?')) {
                          deleteContractAnalysis(analysis.id);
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
                  className="bg-white rounded-xl shadow-md p-6 space-y-4 max-h-[80vh] overflow-y-auto"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800">
                        {selectedAnalysis.filename || `Contract ${selectedAnalysis.id.substring(0, 8)}`}
                      </h2>
                      <span
                        className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold border ${getRiskColor(
                          getHighestRisk(selectedAnalysis)
                        )}`}
                      >
                        {getHighestRisk(selectedAnalysis)} Risk
                      </span>
                    </div>
                  </div>

                  {selectedAnalysis.summary && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <h3 className="font-semibold text-gray-700 mb-2">Summary</h3>
                      <p className="text-sm text-blue-900">{selectedAnalysis.summary}</p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {selectedAnalysis.clauses.map((clause, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-gray-700 text-sm">
                            Clause {idx + 1}
                          </h3>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold border ${getRiskColor(
                              clause.riskLevel
                            )}`}
                          >
                            {clause.riskLevel}
                          </span>
                        </div>
                        <div className="bg-gray-50 rounded p-2 mb-2">
                          <p className="text-xs text-gray-600 line-clamp-3">{clause.clause}</p>
                        </div>
                        <div className="mb-2">
                          <h4 className="font-medium text-gray-700 text-xs mb-1">Explanation</h4>
                          <p className="text-xs text-gray-600">{clause.explanation}</p>
                        </div>
                        <div className="bg-blue-50 rounded p-2">
                          <h4 className="font-medium text-gray-700 text-xs mb-1">
                            Suggested Redline
                          </h4>
                          <p className="text-xs text-gray-700">{clause.redlineSuggestion}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-4 border-t">
                    <button
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(selectedAnalysis, null, 2)], {
                          type: 'application/json',
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `analysis-${selectedAnalysis.id}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm"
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
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Clause Analyses List */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">
                Saved Clauses ({filteredClauseAnalyses.length})
              </h2>
              {filteredClauseAnalyses.map((analysis) => (
                <motion.div
                  key={analysis.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-md p-4 border-2 border-transparent hover:border-gray-300 transition-all"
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
                      onClick={() => {
                        if (confirm('Delete this analysis?')) {
                          deleteClauseAnalysis(analysis.id);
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
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
