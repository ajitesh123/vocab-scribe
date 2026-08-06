import { describe, it, expect } from 'vitest';
import { TaskQueue } from '@/lib/taskQueue';

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

describe('TaskQueue', () => {
  it('runs tasks up to concurrency limit', async () => {
    const queue = new TaskQueue(2);
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    
    expect(queue.running).toBe(2);
    expect(queue.pending).toBe(2);
  });

  it('processes queued tasks as running ones complete', async () => {
    const queue = new TaskQueue(1);
    const order: number[] = [];
    
    const task1 = queue.enqueue(async () => { order.push(1); await delay(50); });
    const task2 = queue.enqueue(async () => { order.push(2); await delay(50); });
    const task3 = queue.enqueue(async () => { order.push(3); await delay(50); });
    
    await Promise.all([task1, task2, task3]);
    expect(order).toEqual([1, 2, 3]);
  });

  it('handles task failures without blocking queue', async () => {
    const queue = new TaskQueue(1);
    
    const task1 = queue.enqueue(async () => { throw new Error('Failed'); });
    const task2 = queue.enqueue(async () => { await delay(10); return 'Success'; });
    
    await expect(task1).rejects.toThrow('Failed');
    const result = await task2;
    expect(result).toBe('Success');
  });

  it('processes all tasks eventually', async () => {
    const queue = new TaskQueue(2);
    const results: number[] = [];
    
    const tasks = Array.from({ length: 5 }).map((_, i) => 
      queue.enqueue(async () => { await delay(10); results.push(i); })
    );
    
    await Promise.all(tasks);
    expect(results.length).toBe(5);
  });

  it('reports correct pending and running counts', async () => {
    const queue = new TaskQueue(1);
    expect(queue.pending).toBe(0);
    expect(queue.running).toBe(0);
    
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    
    expect(queue.running).toBe(1);
    expect(queue.pending).toBe(2);
  });

  it('updates concurrency and drains newly available slots', async () => {
    const queue = new TaskQueue(1);
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));
    queue.enqueue(() => delay(50));

    expect(queue.running).toBe(1);
    expect(queue.pending).toBe(2);

    queue.setConcurrency(3);
    expect(queue.concurrency).toBe(3);
    expect(queue.running).toBe(3);
    expect(queue.pending).toBe(0);
  });
});
