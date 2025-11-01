import {
  CLAUSE_ANALYSIS_PROMPT,
  CONTRACT_ANALYSIS_PROMPT,
  SIMPLIFY_PROMPT,
  COMPARE_PROMPT,
} from './utils/prompts';
import { ClauseAnalysis, AnalysisResult, ContractAnalysis, ClauseResult } from './types';

// Initialize context menu
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'analyzeClause',
    title: 'Analyze Clause with ContractSight',
    contexts: ['selection'],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'analyzeClause' && info.selectionText && tab?.id) {
    const selectedText = info.selectionText.trim();

    // Store selection for popup access
    await chrome.storage.local.set({ lastSelection: selectedText });

    // Open popup or send message to analyze
    chrome.runtime.sendMessage({
      action: 'analyzeClause',
      text: selectedText,
    }).catch(() => {
      // If popup is not open, just store the selection
      console.log('Selection stored:', selectedText);
    });
  }
});

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'analyzeClause') {
    handleClauseAnalysis(message.text)
      .then((result) => {
        sendResponse({ status: 'success', data: result });
      })
      .catch((error) => {
        console.error('AI analysis error:', error);
        sendResponse({ status: 'error', error: String(error) });
      });
    return true; // Keep channel open for async response
  }

  if (message.action === 'analyzeContract') {
    handleContractAnalysis(message.text)
      .then((result) => {
        sendResponse({ status: 'success', data: result });
      })
      .catch((error) => {
        console.error('Contract analysis error:', error);
        sendResponse({ status: 'error', error: String(error) });
      });
    return true;
  }

  if (message.action === 'simplifyClause') {
    handleClauseSimplification(message.text)
      .then((result) => {
        sendResponse({ status: 'success', data: { simplified: result } });
      })
      .catch((error) => {
        console.error('Simplification error:', error);
        sendResponse({ status: 'error', error: String(error) });
      });
    return true;
  }

  if (message.action === 'compareContracts') {
    handleContractComparison(message.text1, message.text2)
      .then((result) => {
        sendResponse({ status: 'success', data: result });
      })
      .catch((error) => {
        console.error('Comparison error:', error);
        sendResponse({ status: 'error', error: String(error) });
      });
    return true;
  }

  if (message.action === 'storeSelection') {
    chrome.storage.local.set({ lastSelection: message.text });
    sendResponse({ status: 'success' });
    return true;
  }

  if (message.action === 'saveAnalysis') {
    saveAnalysisToStorage(message.analysis as ClauseAnalysis)
      .then(() => sendResponse({ status: 'success' }))
      .catch((error) => sendResponse({ status: 'error', error: String(error) }));
    return true;
  }

  if (message.action === 'saveContractAnalysis') {
    saveContractAnalysisToStorage(message.analysis as ContractAnalysis)
      .then(() => sendResponse({ status: 'success' }))
      .catch((error) => sendResponse({ status: 'error', error: String(error) }));
    return true;
  }

  if (message.action === 'getAllAnalyses') {
    getAllAnalyses()
      .then((analyses) => sendResponse({ status: 'success', data: analyses }))
      .catch((error) => sendResponse({ status: 'error', error: String(error) }));
    return true;
  }

  if (message.action === 'getAllContractAnalyses') {
    getAllContractAnalyses()
      .then((analyses) => sendResponse({ status: 'success', data: analyses }))
      .catch((error) => sendResponse({ status: 'error', error: String(error) }));
    return true;
  }

  return false;
});

async function handleClauseAnalysis(clause: string): Promise<AnalysisResult> {
  try {
    let analysisResult: AnalysisResult;

    try {
      // Try to use chrome.ai.prompt if available
      // @ts-ignore - Chrome AI APIs may not be available in all versions
      if (chrome.ai?.prompt?.generate) {
        // @ts-ignore
        const promptResult = await chrome.ai.prompt.generate({
          prompt: CLAUSE_ANALYSIS_PROMPT + '\n\nClause to analyze:\n' + clause,
        });

        const outputText = promptResult.outputText || '';
        analysisResult = parseAnalysisOutput(outputText);
      } else {
        analysisResult = await fallbackAnalysis(clause);
      }
    } catch (error) {
      console.warn('Chrome AI APIs not available, using fallback:', error);
      analysisResult = await fallbackAnalysis(clause);
    }

    // Get summary using AI summarizer if available
    let summary = '';
    try {
      // @ts-ignore - Chrome AI APIs may not be available in all versions
      if (chrome.ai?.summarizer?.summarize) {
        // @ts-ignore
        const summaryResult = await chrome.ai.summarizer.summarize({ text: clause });
        summary = summaryResult.outputText || '';
      } else {
        summary = `${analysisResult.clauseType}: ${analysisResult.explanation.split('.')[0]}.`;
      }
    } catch (error) {
      summary = `${analysisResult.clauseType}: ${analysisResult.explanation.split('.')[0]}.`;
    }

    return {
      ...analysisResult,
      summary,
    };
  } catch (error) {
    console.error('Analysis failed:', error);
    throw error;
  }
}

async function handleContractAnalysis(contractText: string): Promise<ContractAnalysis> {
  try {
    let clauses: ClauseResult[] = [];

    try {
      // Try to use chrome.ai.prompt for full contract analysis
      // @ts-ignore - Chrome AI APIs may not be available in all versions
      if (chrome.ai?.prompt?.generate) {
        // @ts-ignore
        const promptResult = await chrome.ai.prompt.generate({
          prompt: CONTRACT_ANALYSIS_PROMPT + '\n\nContract to analyze:\n' + contractText,
        });

        const outputText = promptResult.outputText || '';
        clauses = parseContractAnalysisOutput(outputText);
      } else {
        // Fallback: analyze with keyword detection
        clauses = await fallbackContractAnalysis(contractText);
      }
    } catch (error) {
      console.warn('Chrome AI APIs not available, using fallback:', error);
      clauses = await fallbackContractAnalysis(contractText);
    }

    // Get overall summary if available
    let summary = '';
    try {
      // @ts-ignore - Chrome AI APIs may not be available in all versions
      if (chrome.ai?.summarizer?.summarize && contractText.length < 10000) {
        // @ts-ignore
        const summaryResult = await chrome.ai.summarizer.summarize({ text: contractText });
        summary = summaryResult.outputText || '';
      } else {
        const highRiskCount = clauses.filter((c) => c.riskLevel === 'High').length;
        const mediumRiskCount = clauses.filter((c) => c.riskLevel === 'Medium').length;
        summary = `Found ${clauses.length} potentially risky clauses: ${highRiskCount} high-risk, ${mediumRiskCount} medium-risk.`;
      }
    } catch (error) {
      const highRiskCount = clauses.filter((c) => c.riskLevel === 'High').length;
      const mediumRiskCount = clauses.filter((c) => c.riskLevel === 'Medium').length;
      summary = `Found ${clauses.length} potentially risky clauses: ${highRiskCount} high-risk, ${mediumRiskCount} medium-risk.`;
    }

    return {
      id: Date.now().toString(),
      originalText: contractText,
      clauses,
      summary,
      date: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Contract analysis failed:', error);
    throw error;
  }
}

async function handleClauseSimplification(text: string): Promise<string> {
  try {
    // @ts-ignore - Chrome AI APIs may not be available in all versions
    if (chrome.ai?.rewriter?.rewrite) {
      // @ts-ignore
      const result = await chrome.ai.rewriter.rewrite(text, { style: 'plain' });
      return result.outputText || text;
    }

    // @ts-ignore
    if (chrome.ai?.prompt?.generate) {
      // @ts-ignore
      const result = await chrome.ai.prompt.generate({
        prompt: SIMPLIFY_PROMPT + '\n\nLegal text:\n' + text,
      });
      return result.outputText || text;
    }

    // Fallback: return original text with a note
    return text + '\n\n[Note: AI simplification not available. Manual review recommended.]';
  } catch (error) {
    console.error('Simplification failed:', error);
    return text;
  }
}

async function handleContractComparison(text1: string, text2: string): Promise<any> {
  try {
    // @ts-ignore - Chrome AI APIs may not be available in all versions
    if (chrome.ai?.prompt?.generate) {
      // @ts-ignore
      const result = await chrome.ai.prompt.generate({
        prompt: COMPARE_PROMPT + '\n\nContract Version 1:\n' + text1 + '\n\nContract Version 2:\n' + text2,
      });
      return parseComparisonOutput(result.outputText || '{}');
    }

    // Fallback: basic comparison
    return {
      added: [],
      removed: [],
      modified: [],
      message: 'AI comparison not available. Please review both versions manually.',
    };
  } catch (error) {
    console.error('Comparison failed:', error);
    return {
      added: [],
      removed: [],
      modified: [],
      error: String(error),
    };
  }
}

function parseAnalysisOutput(outputText: string): AnalysisResult {
  try {
    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        clauseType: parsed.clauseType || 'Unknown',
        riskLevel: parsed.riskLevel || 'Medium',
        explanation: parsed.explanation || '',
        suggestedRedline: parsed.suggestedRedline || '',
      };
    }
  } catch (error) {
    console.warn('Failed to parse JSON from AI output:', error);
  }

  return {
    clauseType: 'General',
    riskLevel: 'Medium',
    explanation: 'Unable to fully parse AI response. Please review the clause manually.',
    suggestedRedline: outputText.substring(0, 200),
  };
}

function parseContractAnalysisOutput(outputText: string): ClauseResult[] {
  try {
    // Try to extract JSON array
    const jsonMatch = outputText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => ({
          clause: item.clause || '',
          explanation: item.explanation || '',
          riskLevel: item.riskLevel || 'Medium',
          redlineSuggestion: item.redlineSuggestion || '',
        }));
      }
    }
  } catch (error) {
    console.warn('Failed to parse contract analysis JSON:', error);
  }

  return [];
}

function parseComparisonOutput(outputText: string): any {
  try {
    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (error) {
    console.warn('Failed to parse comparison JSON:', error);
  }

  return {
    added: [],
    removed: [],
    modified: [],
  };
}

async function fallbackAnalysis(clause: string): Promise<AnalysisResult> {
  const lowerClause = clause.toLowerCase();

  let clauseType = 'General';
  let riskLevel: 'Low' | 'Medium' | 'High' = 'Medium';

  // Basic keyword detection for clause types
  if (lowerClause.includes('indemnif') || lowerClause.includes('hold harmless')) {
    clauseType = 'Indemnification';
    riskLevel = 'High';
  } else if (lowerClause.includes('liability') || lowerClause.includes('damages')) {
    clauseType = 'Liability';
    riskLevel = 'High';
  } else if (lowerClause.includes('termination') || lowerClause.includes('cancel')) {
    clauseType = 'Termination';
    riskLevel = 'Medium';
  } else if (lowerClause.includes('confidential') || lowerClause.includes('nda')) {
    clauseType = 'Confidentiality';
    riskLevel = 'Medium';
  } else if (lowerClause.includes('arbitration') || lowerClause.includes('dispute')) {
    clauseType = 'Arbitration';
    riskLevel = 'Medium';
  } else if (lowerClause.includes('payment') || lowerClause.includes('fee')) {
    clauseType = 'Payment Terms';
    riskLevel = 'Low';
  } else if (lowerClause.includes('intellectual property') || lowerClause.includes('ip') || lowerClause.includes('copyright')) {
    clauseType = 'IP Ownership';
    riskLevel = 'High';
  } else if (lowerClause.includes('non-compete') || lowerClause.includes('noncompete')) {
    clauseType = 'Non-compete';
    riskLevel = 'High';
  }

  return {
    clauseType,
    riskLevel,
    explanation: `This appears to be a ${clauseType.toLowerCase()} clause. Review carefully for terms that may disadvantage you.`,
    suggestedRedline: `Consider negotiating specific terms within this ${clauseType.toLowerCase()} clause to better protect your interests.`,
  };
}

async function fallbackContractAnalysis(contractText: string): Promise<ClauseResult[]> {
  const clauses: ClauseResult[] = [];
  const lowerText = contractText.toLowerCase();

  // Search for common risky clause patterns
  const patterns = [
    {
      keyword: 'arbitration',
      clauseType: 'Arbitration Clause',
      riskLevel: 'Medium' as const,
    },
    {
      keyword: 'automatic renewal',
      clauseType: 'Automatic Renewal',
      riskLevel: 'High' as const,
    },
    {
      keyword: 'liability waiver',
      clauseType: 'Liability Waiver',
      riskLevel: 'High' as const,
    },
    {
      keyword: 'indemnif',
      clauseType: 'Indemnification',
      riskLevel: 'High' as const,
    },
    {
      keyword: 'data sharing',
      clauseType: 'Data Sharing',
      riskLevel: 'Medium' as const,
    },
    {
      keyword: 'termination',
      clauseType: 'Termination',
      riskLevel: 'Medium' as const,
    },
    {
      keyword: 'intellectual property',
      clauseType: 'IP Ownership',
      riskLevel: 'High' as const,
    },
    {
      keyword: 'non-compete',
      clauseType: 'Non-compete',
      riskLevel: 'High' as const,
    },
  ];

  for (const pattern of patterns) {
    if (lowerText.includes(pattern.keyword)) {
      // Find the paragraph containing this keyword
      const keywordIndex = lowerText.indexOf(pattern.keyword);
      const startPos = Math.max(0, keywordIndex - 200);
      const endPos = Math.min(contractText.length, keywordIndex + 500);
      const clauseText = contractText.substring(startPos, endPos).trim();

      if (!clauses.some((c) => c.clause.includes(clauseText.substring(0, 100)))) {
        clauses.push({
          clause: clauseText,
          explanation: `This section contains a ${pattern.clauseType.toLowerCase()} clause. Review carefully as this may limit your rights or impose obligations.`,
          riskLevel: pattern.riskLevel,
          redlineSuggestion: `Consider negotiating the terms of this ${pattern.clauseType.toLowerCase()} to ensure fairness and clarity.`,
        });
      }
    }
  }

  return clauses.length > 0
    ? clauses
    : [
        {
          clause: contractText.substring(0, 300),
          explanation: 'No specific risky clauses detected automatically. Please review carefully.',
          riskLevel: 'Low' as const,
          redlineSuggestion: 'Consider having a lawyer review this document for potential issues.',
        },
      ];
}

async function saveAnalysisToStorage(analysis: ClauseAnalysis): Promise<void> {
  const { analyses = [] } = await chrome.storage.local.get('analyses');
  analyses.push(analysis);
  await chrome.storage.local.set({ analyses });
}

async function saveContractAnalysisToStorage(analysis: ContractAnalysis): Promise<void> {
  const { contractAnalyses = [] } = await chrome.storage.local.get('contractAnalyses');
  contractAnalyses.push(analysis);
  await chrome.storage.local.set({ contractAnalyses });
}

async function getAllAnalyses(): Promise<ClauseAnalysis[]> {
  const { analyses = [] } = await chrome.storage.local.get('analyses');
  return analyses;
}

async function getAllContractAnalyses(): Promise<ContractAnalysis[]> {
  const { contractAnalyses = [] } = await chrome.storage.local.get('contractAnalyses');
  return contractAnalyses;
}
