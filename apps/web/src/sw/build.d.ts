/** Written in front of the worker by vite-plugins/service-worker.ts. */
interface WorkerGlobalScope {
  readonly BUILD: {
    version: string;
    entry: string;
    /** index.html and the icons: one copy per version. */
    shell: string[];
    /** What every page needs. */
    first: string[];
    /** Every other script, style and wasm file, in the order they should be fetched. */
    rest: string[];
    /** Files without a hash in their name, with the key of this version. */
    keys: Record<string, string>;
  };
}

interface SyncEvent extends ExtendableEvent {
  readonly tag: string;
}
interface ServiceWorkerGlobalScopeEventMap {
  sync: SyncEvent;
}
