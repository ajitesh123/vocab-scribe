type Task<T = any> = {
  id: string;
  fn: () => Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: any) => void;
};

export class TaskQueue {
  private _concurrency: number;
  private _running: number = 0;
  private _queue: Task[] = [];

  constructor(concurrency: number = 3) {
    this._concurrency = Math.max(1, concurrency);
  }

  setConcurrency(concurrency: number): void {
    this._concurrency = Math.max(1, concurrency);
    this._drain();
  }

  get concurrency(): number {
    return this._concurrency;
  }

  enqueue<T>(fn: () => Promise<T>): Promise<T>;
  enqueue<T>(id: string, fn: () => Promise<T>): Promise<T>;
  enqueue<T>(arg1: string | (() => Promise<T>), arg2?: () => Promise<T>): Promise<T> {
    const id = typeof arg1 === 'string' ? arg1 : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString());
    const fn = typeof arg1 === 'function' ? arg1 : arg2!;

    return new Promise<T>((resolve, reject) => {
      this._queue.push({ id, fn, resolve, reject });
      this._drain();
    });
  }

  get pending(): number {
    return this._queue.length;
  }

  get running(): number {
    return this._running;
  }

  private _drain(): void {
    while (this._running < this._concurrency && this._queue.length > 0) {
      const task = this._queue.shift()!;
      this._running++;
      task.fn()
        .then((val) => task.resolve(val))
        .catch((err) => {
          console.error(`Task ${task.id} failed:`, err);
          task.reject(err);
        })
        .finally(() => {
          this._running--;
          this._drain();
        });
    }
  }
}

