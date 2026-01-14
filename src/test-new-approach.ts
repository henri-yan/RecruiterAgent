/**
 * Quick test of the new API parameter approach
 */

import { google } from 'googleapis';
import * as dotenv from 'dotenv';
import { buildSearchQuery } from './queryBuilder.js';
import type { SearchCriteria } from './types.js';

dotenv.config();

const customsearch = google.customsearch('v1');

async function testNewApproach() {
  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;

  if (!apiKey || !cseId) {
    throw new Error('Missing GOOGLE_API_KEY or GOOGLE_CSE_ID');
  }

  // Create test search criteria
  const criteria: SearchCriteria = {
    jobTitle: 'Software Engineer',
    alternativeTitles: ['Software Developer', 'Full Stack Engineer'],
    location: 'vancouver',
    skills: ['python', 'javascript', 'react', 'node.js', 'aws'],
    hiringCompany: 'Microsoft',
    seniorityLevel: 'entry',
    educationLevel: 'bachelors',
    targetCompanies: ['Google', 'Amazon', 'Meta'],
    excludeSeniority: true,
  };

  console.log('🧪 Testing New API Parameter Approach\n');
  console.log('Search Criteria:');
  console.log(JSON.stringify(criteria, null, 2));
  console.log('\n' + '='.repeat(80) + '\n');

  // Build search parameters using new approach
  const searchParams = buildSearchQuery(criteria);

  console.log('Generated Search Parameters:');
  console.log(JSON.stringify(searchParams, null, 2));
  console.log('\n' + '='.repeat(80) + '\n');

  // Execute search
  try {
    const response = await customsearch.cse.list({
      auth: apiKey,
      cx: cseId,
      q: searchParams.q,
      num: 5,
      ...(searchParams.siteSearch && { siteSearch: searchParams.siteSearch, siteSearchFilter: 'i' }),
      ...(searchParams.excludeTerms && { excludeTerms: searchParams.excludeTerms }),
      ...(searchParams.orTerms && { orTerms: searchParams.orTerms }),
      ...(searchParams.exactTerms && { exactTerms: searchParams.exactTerms }),
    });

    const data = response.data as any;

    console.log('✅ SUCCESS!\n');
    console.log(`Total Results: ${data.searchInformation?.totalResults || 0}`);
    console.log(`Returned: ${data.items?.length || 0} items\n`);

    if (data.items && data.items.length > 0) {
      console.log('First 3 Results:\n');
      data.items.slice(0, 3).forEach((item: any, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   URL: ${item.link}`);
        console.log(`   Snippet: ${item.snippet?.substring(0, 100)}...\n`);
      });
    } else {
      console.log('⚠️  No results found\n');
    }

    console.log('Actual query executed:');
    console.log(JSON.stringify(data.queries?.request?.[0], null, 2));

  } catch (error: any) {
    console.log('❌ ERROR\n');
    console.log(`Code: ${error.code}`);
    console.log(`Message: ${error.message}`);
    if (error.errors) {
      console.log('Details:', JSON.stringify(error.errors, null, 2));
    }
  }
}

testNewApproach().catch(console.error);
