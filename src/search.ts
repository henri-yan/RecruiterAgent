/**
 * Google Custom Search API integration
 */

import { google } from 'googleapis';
import type { SearchResult, SearchResponse } from './types.js';
import { emitSearching, emitError } from './events.js';

const customsearch = google.customsearch('v1');

export interface SearchOptions {
  query: string;
  siteSearch?: string;
  excludeTerms?: string;
  orTerms?: string;
  exactTerms?: string;
  maxResults?: number;
  startIndex?: number;
}

/**
 * Search Google Custom Search API
 * @param options Search options
 * @returns Array of search results
 */
export async function searchLinkedInProfiles(options: SearchOptions): Promise<SearchResult[]> {
  const { query, siteSearch, excludeTerms, orTerms, exactTerms, maxResults = 50, startIndex = 1 } = options;

  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;

  if (!apiKey || !cseId) {
    throw new Error('Missing GOOGLE_API_KEY or GOOGLE_CSE_ID in environment variables');
  }

  const allResults: SearchResult[] = [];
  let currentStart = startIndex;
  const resultsPerPage = 10; // Google API returns max 10 per request

  try {
    // Calculate number of pages needed (max 10 results per page, max 100 total from API)
    const maxPossibleResults = Math.min(maxResults, 100);
    const pagesToFetch = Math.ceil(maxPossibleResults / resultsPerPage);

    for (let page = 0; page < pagesToFetch; page++) {
      emitSearching(page + 1);

      // Build the request parameters
      const requestParams = {
        auth: '[REDACTED]',
        cx: cseId,
        q: query,
        num: resultsPerPage,
        start: currentStart,
        ...(siteSearch && { siteSearch, siteSearchFilter: 'i' }),
        ...(excludeTerms && { excludeTerms }),
        ...(orTerms && { orTerms }),
        ...(exactTerms && { exactTerms }),
      };

      // Log the API request for debugging (only on first page)
      if (page === 0) {
        console.log('\n┌─────────────────────────────────────────────────────────────');
        console.log('│ 🔍 GOOGLE CSE API REQUEST');
        console.log('├─────────────────────────────────────────────────────────────');
        console.log('│ q (main query):    ', query);
        if (siteSearch) console.log('│ siteSearch:        ', siteSearch);
        if (orTerms) console.log('│ orTerms:           ', orTerms);
        if (excludeTerms) console.log('│ excludeTerms:      ', excludeTerms);
        if (exactTerms) console.log('│ exactTerms:        ', exactTerms);
        console.log('│ num:               ', resultsPerPage);
        console.log('│ start:             ', currentStart);
        console.log('├─────────────────────────────────────────────────────────────');

        // Build equivalent URL for manual testing
        const urlParams = new URLSearchParams();
        urlParams.set('q', query);
        if (siteSearch) urlParams.set('siteSearch', siteSearch);
        if (orTerms) urlParams.set('orTerms', orTerms);
        if (excludeTerms) urlParams.set('excludeTerms', excludeTerms);
        if (exactTerms) urlParams.set('exactTerms', exactTerms);
        urlParams.set('num', String(resultsPerPage));
        urlParams.set('start', String(currentStart));
        urlParams.set('cx', cseId || '');
        urlParams.set('key', '[YOUR_API_KEY]');

        console.log('│ 📋 Equivalent API URL (for manual testing):');
        console.log('│ https://www.googleapis.com/customsearch/v1?' + urlParams.toString());
        console.log('└─────────────────────────────────────────────────────────────\n');
      }

      const response = await customsearch.cse.list({
        auth: apiKey,
        cx: cseId,
        q: query,
        num: resultsPerPage,
        start: currentStart,
        ...(siteSearch && { siteSearch, siteSearchFilter: 'i' }),
        ...(excludeTerms && { excludeTerms }),
        ...(orTerms && { orTerms }),
        ...(exactTerms && { exactTerms }),
      });

      const data = response.data as SearchResponse;

      // Log response info for debugging
      if (page === 0) {
        const totalResults = data.searchInformation?.totalResults || '0';
        const searchTime = data.searchInformation?.searchTime || 0;
        console.log('┌─────────────────────────────────────────────────────────────');
        console.log('│ 📊 API RESPONSE');
        console.log('├─────────────────────────────────────────────────────────────');
        console.log('│ Total results:     ', totalResults);
        console.log('│ Search time:       ', searchTime.toFixed(2) + 's');
        console.log('│ Results this page: ', data.items?.length || 0);
        console.log('└─────────────────────────────────────────────────────────────\n');
      }

      if (!data.items || data.items.length === 0) {
        // No more results
        break;
      }

      // Add results
      allResults.push(...data.items);

      // Check if we've reached the desired number of results
      if (allResults.length >= maxResults) {
        break;
      }

      // Check if there are more pages
      if (!data.queries?.nextPage || data.queries.nextPage.length === 0) {
        break;
      }

      // Update start index for next page
      currentStart += resultsPerPage;

      // Respect rate limits - add a small delay between requests
      await delay(500);
    }

    return allResults.slice(0, maxResults);
  } catch (error: any) {
    if (error.code === 429) {
      emitError('Rate limit exceeded. Please try again later.', error);
      throw new Error('Google API rate limit exceeded');
    } else if (error.code === 403) {
      emitError('Access forbidden. Check your API key and CSE ID.', error);
      throw new Error('Google API access forbidden');
    }

    emitError('Google Custom Search API error', error);
    throw error;
  }
}

/**
 * Helper function to delay execution
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
