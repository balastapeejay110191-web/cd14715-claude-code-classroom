import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

import { CodeReviewOrchestrator } from './orchestrator';
import { ReportGenerator } from './utils/report-generator';
import { formatError } from './utils/error-handler';

// Load environment variables
dotenv.config();

/**
 * Main entry point for the Claude Multi-Agent Code Review System
 * Usage: npm run dev -- <owner> <repo> <pr-number>
 */
async function main(): Promise<void> {
  const [owner, repo, prStr] = process.argv.slice(2);

  // Validate command-line arguments
  if (!owner || !repo || !prStr) {
    console.error(
      'Usage: npm run dev -- <owner> <repo> <pr-number>'
    );
    process.exitCode = 1;
    return;
  }

  const prNumber = Number(prStr);

  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    console.error(
      `Invalid pull request number: ${prStr}`
    );
    process.exitCode = 1;
    return;
  }

  // Validate authentication
  const hasAnthropicApiKey = Boolean(
    process.env.ANTHROPIC_API_KEY
  );

  const hasAwsCredentials = Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
  );

  if (hasAwsCredentials) {
    if (!process.env.AWS_REGION) {
      console.error(
        'AWS_REGION is required when using AWS Bedrock authentication.'
      );
      process.exitCode = 1;
      return;
    }

    console.log('Using AWS Bedrock authentication');
  } else if (hasAnthropicApiKey) {
    console.log('Using Anthropic API authentication');
  } else {
    console.error(
      'Authentication is not configured. Set ANTHROPIC_API_KEY or AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.'
    );
    process.exitCode = 1;
    return;
  }

  // Model is required for both authentication methods
  const model = process.env.ANTHROPIC_MODEL;

  if (!model) {
    console.error(
      'ANTHROPIC_MODEL environment variable is required.'
    );
    process.exitCode = 1;
    return;
  }
// Validate GitHub authentication for MCP operations.
const githubToken = process.env.GITHUB_TOKEN;

if (!githubToken) {
  console.error(
    'GITHUB_TOKEN environment variable is required for authenticated GitHub MCP operations.'
  );
  process.exitCode = 1;
  return;
}
  try {
    console.log(
      `Reviewing pull request ${owner}/${repo}#${prNumber}...`
    );

    const startedAt = Date.now();

    const orchestrator = new CodeReviewOrchestrator({
      model,
    });

    const report = await orchestrator.reviewPullRequest(
      owner,
      repo,
      prNumber
    );

    const reportGenerator = new ReportGenerator();

    const markdown =
      reportGenerator.generateMarkdownReport(report);

    const html =
      reportGenerator.generateHTMLReport(report);

    const json =
      reportGenerator.generateJSONReport(report);

    const reportsDirectory = path.resolve('reports');

    fs.mkdirSync(reportsDirectory, {
      recursive: true,
    });

    const baseFilename =
      `${owner}-${repo}-pr-${prNumber}`;

    const markdownPath = path.join(
      reportsDirectory,
      `${baseFilename}.md`
    );

    const htmlPath = path.join(
      reportsDirectory,
      `${baseFilename}.html`
    );

    const jsonPath = path.join(
      reportsDirectory,
      `${baseFilename}.json`
    );

    fs.writeFileSync(markdownPath, markdown, 'utf8');
fs.writeFileSync(htmlPath, html, 'utf8');
fs.writeFileSync(jsonPath, json, 'utf8');

// Generate standard filenames required by the project rubric.
const standardMarkdownPath = path.join(
  reportsDirectory,
  'report.md'
);

const standardHTMLPath = path.join(
  reportsDirectory,
  'report.html'
);

const standardJSONPath = path.join(
  reportsDirectory,
  'report.json'
);

fs.writeFileSync(
  standardMarkdownPath,
  markdown,
  'utf8'
);

fs.writeFileSync(
  standardHTMLPath,
  html,
  'utf8'
);

fs.writeFileSync(
  standardJSONPath,
  json,
  'utf8'
);

    console.log('');
console.log('Code review completed successfully.');
console.log(
  `Duration: ${Date.now() - startedAt}ms`
);

console.log('PR-specific reports:');
console.log(`  Markdown: ${markdownPath}`);
console.log(`  HTML:     ${htmlPath}`);
console.log(`  JSON:     ${jsonPath}`);

console.log('Standard rubric reports:');
console.log(`  Markdown: ${standardMarkdownPath}`);
console.log(`  HTML:     ${standardHTMLPath}`);
console.log(`  JSON:     ${standardJSONPath}`);
  } catch (error) {
    console.error(
      `Code review failed: ${formatError(error)}`
    );

    process.exitCode = 1;
  }
}

void main();