export interface ClauseAnalysis {
  id: string;
  originalText: string;
  clauseType: string;
  riskLevel: "Low" | "Medium" | "High";
  explanation: string;
  suggestedRedline: string;
  summary: string;
  date: string;
}

export interface AnalysisResult {
  clauseType: string;
  riskLevel: "Low" | "Medium" | "High";
  explanation: string;
  suggestedRedline: string;
  summary?: string;
}

export interface ChromeAIPromptResponse {
  outputText: string;
}

export interface ChromeAISummarizerResponse {
  outputText: string;
}

