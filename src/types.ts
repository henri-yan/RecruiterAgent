/**
 * Type definitions for the recruit-em clone
 */

import type { SearchParameters } from './queryBuilder.js';

export interface JobPosting {
  raw: string;
}

export interface SearchCriteria {
  jobTitle: string;
  alternativeTitles: string[];
  location: string;
  skills: string[];
  hiringCompany: string;
  seniorityLevel: 'entry' | 'mid' | 'senior' | 'any';
  educationLevel: 'bachelors' | 'masters' | 'phd' | 'any';
  targetCompanies?: string[];
  excludeSeniority?: boolean;
}

export interface LinkedInProfile {
  name?: string;
  title?: string;
  company?: string;
  location?: string;
  summary?: string;
  skills?: string[];
  education?: string;
  aiSummary?: string;
  url: string;
  snippet: string;
  rawResult: SearchResult;
}

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  displayLink?: string;
  formattedUrl?: string;
  htmlSnippet?: string;
  pagemap?: any;
}

export interface SearchResponse {
  items?: SearchResult[];
  searchInformation?: {
    totalResults: string;
    searchTime: number;
  };
  queries?: {
    request?: any[];
    nextPage?: any[];
  };
}

export interface ExportData {
  searchCriteria: SearchCriteria;
  searchParameters: SearchParameters;
  timestamp: string;
  totalResults: number;
  profiles: LinkedInProfile[];
}

// Event types for CLI streaming
export type StreamEvent =
  | { type: 'analyzing'; data: { stage: string } }
  | { type: 'criteria_extracted'; data: SearchCriteria }
  | { type: 'query_built'; data: { query: string } }
  | { type: 'searching'; data: { page: number } }
  | { type: 'profile_found'; data: LinkedInProfile }
  | { type: 'parsing_complete'; data: { count: number } }
  | { type: 'summarizing'; data: { current: number; total: number } }
  | { type: 'export_complete'; data: { path: string } }
  | { type: 'error'; data: { message: string; error?: any } };
