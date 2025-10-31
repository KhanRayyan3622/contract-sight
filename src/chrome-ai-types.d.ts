// Type definitions for Chrome AI APIs
// These APIs may not be available in all Chrome versions

declare namespace chrome.ai {
  interface PromptGenerateOptions {
    prompt: string;
  }

  interface PromptGenerateResponse {
    outputText: string;
  }

  interface SummarizeOptions {
    text?: string;
  }

  interface SummarizeResponse {
    outputText: string;
  }

  interface Prompt {
    generate(options: PromptGenerateOptions): Promise<PromptGenerateResponse>;
  }

  interface Summarizer {
    summarize(options: SummarizeOptions): Promise<SummarizeResponse>;
  }

  interface Rewriter {
    rewrite(text: string, options?: any): Promise<{ outputText: string }>;
  }

  interface AI {
    prompt?: Prompt;
    summarizer?: Summarizer;
    rewriter?: Rewriter;
  }
}

interface Chrome {
  ai?: chrome.ai.AI;
}

