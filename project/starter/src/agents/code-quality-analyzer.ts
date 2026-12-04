import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { CODE_QUALITY_ANALYZER_PROMPT } from '../prompts';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Analyzes pull request code changes for security vulnerabilities, performance issues, maintainability problems, and coding best practices.',

  tools: ['Skill'],

  prompt: CODE_QUALITY_ANALYZER_PROMPT,

  model: 'inherit',
};