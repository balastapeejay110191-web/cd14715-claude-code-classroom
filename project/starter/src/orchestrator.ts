import { query } from '@anthropic-ai/claude-agent-sdk';

import {
  ReviewReport,
  ReviewReportJSONSchema,
  ReviewReportSchema,
} from './types/report-types';

import {
  codeQualityAnalyzer,
  testCoverageAnalyzer,
  refactoringSuggester,
} from './agents';

import { buildOrchestratorPrompt } from './prompts';
import { mcpServersConfig } from './config/mcp.config';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
  model?: string;
  maxTurns?: number;
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate
 * comprehensive reports.
 */
export class CodeReviewOrchestrator {
  private readonly model: string;
  private readonly maxTurns: number;

  constructor(options: OrchestratorOptions = {}) {
    this.model =
      options.model ||
      process.env.ANTHROPIC_MODEL ||
      'claude-sonnet-4-5-20250929';

    this.maxTurns = options.maxTurns ?? 20;
  }

  /**
   * Review a pull request using specialized subagents.
   */
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const prompt = buildOrchestratorPrompt(owner, repo, prNumber);

    const reviewQuery = query({
      prompt,
      options: {
  model: this.model,
  maxTurns: this.maxTurns,

  allowedTools: [
    'Task',
  'mcp__github__get_pull_request',
  'mcp__github__get_pull_request_files',
  ],

  agents: {
    codeQualityAnalyzer,
    testCoverageAnalyzer,
    refactoringSuggester,
  },

  mcpServers: mcpServersConfig,

  outputFormat: {
    type: 'json_schema',
    schema: ReviewReportJSONSchema,
  },
},
    });


    for await (const message of reviewQuery) {
      if (
        message.type === 'result' &&
        'structured_output' in message &&
        message.structured_output
      ) {
const report = ReviewReportSchema.parse(
  message.structured_output
);

report.summary.totalFiles = report.fileReviews.length;

return report;
      }
    }

    throw new Error(
      `Code review completed without a structured report for ${owner}/${repo}#${prNumber}`
    );
  }
}