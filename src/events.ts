/**
 * Event emitter for CLI streaming
 */

import { EventEmitter } from 'events';
import type { StreamEvent, LinkedInProfile, SearchCriteria } from './types.js';

export class StreamEventEmitter extends EventEmitter {
  emit(event: 'stream', data: StreamEvent): boolean {
    return super.emit(event, data);
  }

  on(event: 'stream', listener: (data: StreamEvent) => void): this {
    return super.on(event, listener);
  }
}

export const streamEmitter = new StreamEventEmitter();

// Helper functions to emit specific events
export function emitAnalyzing(stage: string) {
  streamEmitter.emit('stream', { type: 'analyzing', data: { stage } });
}

export function emitCriteriaExtracted(criteria: SearchCriteria) {
  streamEmitter.emit('stream', { type: 'criteria_extracted', data: criteria });
}

export function emitQueryBuilt(query: string) {
  streamEmitter.emit('stream', { type: 'query_built', data: { query } });
}

export function emitSearching(page: number) {
  streamEmitter.emit('stream', { type: 'searching', data: { page } });
}

export function emitProfileFound(profile: LinkedInProfile) {
  streamEmitter.emit('stream', { type: 'profile_found', data: profile });
}

export function emitParsingComplete(count: number) {
  streamEmitter.emit('stream', { type: 'parsing_complete', data: { count } });
}

export function emitSummarizing(current: number, total: number) {
  streamEmitter.emit('stream', { type: 'summarizing', data: { current, total } });
}

export function emitExportComplete(path: string) {
  streamEmitter.emit('stream', { type: 'export_complete', data: { path } });
}

export function emitError(message: string, error?: any) {
  streamEmitter.emit('stream', { type: 'error', data: { message, error } });
}
