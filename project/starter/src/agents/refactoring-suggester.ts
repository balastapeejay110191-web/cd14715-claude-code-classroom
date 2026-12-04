import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { REFACTORING_SUGGESTER_PROMPT } from '../prompts';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Analyzes pull request changes and recommends practical refactoring, simplification, modernization, and design improvements.',

  tools: ['Skill'],

  prompt: REFACTORING_SUGGESTER_PROMPT,

  model: 'inherit',
};