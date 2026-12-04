import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { TEST_COVERAGE_ANALYZER_PROMPT } from '../prompts';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Analyzes pull request changes for missing test coverage, untested code paths, edge cases, and high-priority testing opportunities.',

  tools: ['Skill'],

  prompt: TEST_COVERAGE_ANALYZER_PROMPT,

  model: 'inherit',
};