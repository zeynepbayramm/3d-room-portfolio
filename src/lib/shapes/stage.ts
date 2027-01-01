/**
 * Must be the worker's first import. The build takes "is there a window?" as answered with yes,
 * and three.js then writes its version onto it; a worker has only `self`.
 */
(globalThis as { window?: unknown }).window ??= globalThis;

export {};
