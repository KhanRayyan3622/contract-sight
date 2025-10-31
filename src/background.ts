import { CLAUSE_ANALYSIS_PROMPT, SUMMARY_PROMPT } from './utils/prompts';
import { ClauseAnalysis, AnalysisResult } from './types';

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
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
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

  if (message.action === 'getAllAnalyses') {
    getAllAnalyses()
      .then((analyses) => sendResponse({ status: 'success', data: analyses }))
      .catch((error) => sendResponse({ status: 'error', error: String(error) }));
    return true;
  }

  return false;
});

async function handleClauseAnalysis(clause: string): Promise<AnalysisResult> {
  try {
    // Use Chrome AI APIs to analyze the clause
    // Note: These APIs may not be available in all Chrome versions
    // We'll use fallback JSON parsing if needed
    
    let analysisResult: AnalysisResult;
    
    try {
      // Try to use chrome.ai.prompt if available
      if (chrome.ai?.prompt?.generate) {
        const promptResult = await chrome.ai.prompt.generate({
          prompt: CLAUSE_ANALYSIS_PROMPT + '\n\nClause to analyze:\n' + clause,
        });
        
        const outputText = promptResult.outputText || '';
        analysisResult = parseAnalysisOutput(outputText);
      } else {
        // Fallback: Use AI summarizer and construct response
        // This is a workaround if prompt API is not available
        analysisResult = await fallbackAnalysis(clause);
      }
    } catch (error) {
      // If AI APIs are not available, use fallback
      console.warn('Chrome AI APIs not available, using fallback:', error);
      analysisResult = await fallbackAnalysis(clause);
    }

    // Get summary using AI summarizer if available
    let summary = '';
    try {
      if (chrome.ai?.summarizer?.summarize) {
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

function parseAnalysisOutput(outputText: string): AnalysisResult {
  try {
    // Try to extract JSON from the output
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

  // Fallback parsing
  return {
    clauseType: 'General',
    riskLevel: 'Medium',
    explanation: 'Unable to fully parse AI response. Please review the clause manually.',
    suggestedRedline: outputText.substring(0, 200),
  };
}

async function fallbackAnalysis(clause: string): Promise<AnalysisResult> {
  // Fallback analysis when Chrome AI APIs are not available
  // This provides a basic structure that can be enhanced
  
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

async function saveAnalysisToStorage(analysis: ClauseAnalysis): Promise<void> {
  const { analyses = [] } = await chrome.storage.local.get('analyses');
  analyses.push(analysis);
  await chrome.storage.local.set({ analyses });
}

async function getAllAnalyses(): Promise<ClauseAnalysis[]> {
  const { analyses = [] } = await chrome.storage.local.get('analyses');
  return analyses;
}

