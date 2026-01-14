/**
 * Live test with Google CSE to verify the fix works
 */

import { google } from 'googleapis';
import * as dotenv from 'dotenv';
import { buildSearchQuery } from './queryBuilder.js';
import type { SearchCriteria } from './types.js';

dotenv.config();

const customsearch = google.customsearch('v1');

async function testLiveFix() {
  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;

  if (!apiKey || !cseId) {
    throw new Error('Missing GOOGLE_API_KEY or GOOGLE_CSE_ID');
  }

  // Use the same criteria from the user's failed search
  const criteria: SearchCriteria = {
    jobTitle: 'Software Engineer',
    alternativeTitles: ['Software Developer', 'Full Stack Engineer'],
    location: 'vancouver',
    skills: ['c', 'c++', 'c#', 'java', 'javascript', 'python', 'typescript', 'object-oriented design', 'debugging', 'analytics'],
    hiringCompany: 'Microsoft',
    seniorityLevel: 'mid',
    educationLevel: 'bachelors',
    excludeSeniority: true,
  };

  console.log('🔍 Live Test: C/C++/C# Software Engineers in Vancouver\n');
  console.log('='.repeat(80) + '\n');

  const params = buildSearchQuery(criteria);

  console.log('Search Parameters:');
  console.log(`  q: ${params.q}`);
  console.log(`  siteSearch: ${params.siteSearch}`);
  console.log(`  orTerms: ${params.orTerms?.substring(0, 100)}...`);
  console.log(`  excludeTerms: ${params.excludeTerms?.substring(0, 60)}...`);
  console.log('\n' + '='.repeat(80) + '\n');

  try {
    const response = await customsearch.cse.list({
      auth: apiKey,
      cx: cseId,
      q: params.q,
      num: 10,
      ...(params.siteSearch && { siteSearch: params.siteSearch, siteSearchFilter: 'i' }),
      ...(params.excludeTerms && { excludeTerms: params.excludeTerms }),
      ...(params.orTerms && { orTerms: params.orTerms }),
    });

    const data = response.data as any;

    console.log('✅ SUCCESS!\n');
    console.log(`Total Results: ${data.searchInformation?.totalResults || 0}`);
    console.log(`Returned: ${data.items?.length || 0} profiles\n`);

    if (data.items && data.items.length > 0) {
      console.log('📋 First 5 Results:\n');
      data.items.slice(0, 5).forEach((item: any, index: number) => {
        console.log(`${index + 1}. ${item.title}`);
        console.log(`   ${item.link}`);
        console.log(`   ${item.snippet?.substring(0, 150)}...`);
        console.log();
      });
    } else {
      console.log('⚠️  No results found');
    }

  } catch (error: any) {
    console.log('❌ ERROR\n');
    console.log(`Message: ${error.message}`);
  }
}

testLiveFix().catch(console.error);
