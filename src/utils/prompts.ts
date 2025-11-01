export const CLAUSE_ANALYSIS_PROMPT = `
You are a contract analysis assistant. Given a clause of a legal contract, perform these tasks:
1. Identify the clause type (e.g., Liability, Indemnification, Termination, Confidentiality, Arbitration, Payment Terms, IP Ownership, Non-compete, etc.).
2. Assign a risk level (Low, Medium, High) based on potential disadvantage to the signer.
3. Provide a 2-3 sentence explanation in plain English.
4. Suggest a redline or safer rewrite of the clause (do not exceed 4 sentences).
5. Output strictly in this JSON format:

{
  "clauseType": "",
  "riskLevel": "",
  "explanation": "",
  "suggestedRedline": ""
}
`;

export const CONTRACT_ANALYSIS_PROMPT = `
You are a contract analysis assistant. Given a legal contract or website Terms & Conditions, your task is to:

1. Scan for risky clauses related to:
   - Arbitration and dispute resolution
   - Automatic renewal and cancellation
   - Liability waivers and indemnification
   - Data sharing and privacy
   - Termination and changes to terms
   - Intellectual property ownership
   - Non-compete restrictions
   - Payment and refund policies
   - Any other potentially disadvantageous terms

2. For each risky clause found:
   - Extract the exact clause text
   - Explain what it means in plain English
   - Assign a risk level: Low, Medium, or High
   - Provide a suggested redline or rewrite to better protect the signer

3. Return ONLY valid JSON in this exact format (array of clause objects):

[
  {
    "clause": "Exact text of the risky clause",
    "explanation": "Plain English explanation in 2-3 sentences",
    "riskLevel": "High",
    "redlineSuggestion": "Suggested safer rewrite or redline in 2-4 sentences"
  }
]

Important: Return ONLY the JSON array, no additional text before or after.
`;

export const SUMMARY_PROMPT = `
Summarize the following clause in one concise sentence understandable by a non-lawyer:
`;

export const SIMPLIFY_PROMPT = `
Rewrite the following legal text in simple, plain English that a non-lawyer can easily understand. 
Keep the meaning accurate but make it conversational and clear. Do not exceed 3 sentences:
`;

export const COMPARE_PROMPT = `
Compare two versions of a contract and identify:
1. What clauses were ADDED (new risky terms)
2. What clauses were REMOVED (deleted protections)
3. What clauses were MODIFIED (changed terms)

Return ONLY valid JSON in this format:
{
  "added": [
    {"clause": "text", "riskLevel": "High", "explanation": "..."}
  ],
  "removed": [
    {"clause": "text", "impact": "Positive or Negative", "explanation": "..."}
  ],
  "modified": [
    {"old": "old text", "new": "new text", "change": "what changed", "impact": "..."}
  ]
}
`;

