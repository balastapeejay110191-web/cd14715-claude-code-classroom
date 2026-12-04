import { describe, expect, it } from 'vitest';

import {
  ErrorCodes,
  ReviewError,
  withRetry,
  withTimeout,
} from '../src/utils/error-handler';

import {
  RateLimiter,
} from '../src/utils/rate-limiter';

describe('Error handling utilities', () => {
  it('retries a failed operation and eventually succeeds', async () => {
    let attempts = 0;

    const result = await withRetry(
      async () => {
        attempts += 1;

        if (attempts < 3) {
          throw new Error('Temporary failure');
        }

        return 'success';
      },
      3,
      1
    );

    expect(result).toBe('success');
    expect(attempts).toBe(3);
  });

  it('throws RETRY_EXHAUSTED after all retries fail', async () => {
    const operation = withRetry(
      async () => {
        throw new Error('Persistent failure');
      },
      2,
      1
    );

    await expect(operation).rejects.toMatchObject({
      code: ErrorCodes.RETRY_EXHAUSTED,
    });
  });

  it('returns a result when operation completes before timeout', async () => {
    const result = await withTimeout(
      async () => 'completed',
      100
    );

    expect(result).toBe('completed');
  });

  it('throws AGENT_TIMEOUT when operation exceeds timeout', async () => {
    const operation = withTimeout(
      async () => {
        await new Promise((resolve) =>
          setTimeout(resolve, 50)
        );

        return 'too late';
      },
      10,
      'Test operation timed out'
    );

    await expect(operation).rejects.toBeInstanceOf(ReviewError);

    await expect(operation).rejects.toMatchObject({
      code: ErrorCodes.AGENT_TIMEOUT,
    });
  });
});

describe('RateLimiter', () => {
  it('allows a request when limits are available', () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 1000,
      maxConcurrent: 2,
    });

    expect(limiter.canProceed(100)).toBe(true);
  });

  it('tracks active requests and token usage', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 1000,
      maxConcurrent: 2,
    });

    await limiter.acquire(100);

    const status = limiter.getStatus();

    expect(status.activeRequests).toBe(1);
    expect(status.requestsInWindow).toBe(1);
    expect(status.tokensInWindow).toBe(100);

    limiter.release(80);

    const updatedStatus = limiter.getStatus();

    expect(updatedStatus.activeRequests).toBe(0);
    expect(updatedStatus.tokensInWindow).toBe(80);
  });

  it('respects the concurrent request limit', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 1000,
      maxConcurrent: 1,
    });

    await limiter.acquire(100);

    expect(limiter.canProceed(100)).toBe(false);

    limiter.release();

    expect(limiter.canProceed(100)).toBe(true);
  });

  it('rejects a request larger than the token limit', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 10,
      maxTokensPerMinute: 500,
      maxConcurrent: 2,
    });

    await expect(
      limiter.acquire(501)
    ).rejects.toThrow(
      'exceeds the configured limit'
    );
  });
});