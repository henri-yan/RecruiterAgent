/**
 * Test script to compare different Google CSE query approaches
 * Run with: npx tsx test-query-approaches.ts
 */

import { google } from 'googleapis';
import * as dotenv from 'dotenv';

dotenv.config();

const customsearch = google.customsearch('v1');

interface TestCase {
  name: string;
  description: string;
  params: any;
}

async function testSearch(testCase: TestCase): Promise<void> {
  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;

  if (!apiKey || !cseId) {
    throw new Error('Missing GOOGLE_API_KEY or GOOGLE_CSE_ID');
  }

  console.log(`\n${'='.repeat(80)}`);
  console.log(`TEST: ${testCase.name}`);
  console.log(`DESC: ${testCase.description}`);
  console.log(`${'='.repeat(80)}`);

  const params = {
    auth: apiKey,
    cx: cseId,
    num: 5, // Just get 5 results for testing
    ...testCase.params
  };

  console.log('\nRequest Parameters:');
  console.log(JSON.stringify(params, null, 2));

  try {
    const response = await customsearch.cse.list(params);
    const data = response.data as any;

    console.log(`\n✅ SUCCESS`);
    console.log(`Total Results: ${data.searchInformation?.totalResults || 0}`);
    console.log(`Returned: ${data.items?.length || 0} items`);

    if (data.items && data.items.length > 0) {
      console.log('\nFirst 3 Results:');
      data.items.slice(0, 3).forEach((item: any, index: number) => {
        console.log(`\n${index + 1}. ${item.title}`);
        console.log(`   URL: ${item.link}`);
        console.log(`   Snippet: ${item.snippet?.substring(0, 100)}...`);
      });
    } else {
      console.log('\n⚠️  No results returned');
    }

    // Show the actual query that was executed
    if (data.queries?.request?.[0]) {
      console.log('\nActual Query Executed:');
      console.log(JSON.stringify(data.queries.request[0], null, 2));
    }

  } catch (error: any) {
    console.log(`\n❌ ERROR`);
    console.log(`Code: ${error.code}`);
    console.log(`Message: ${error.message}`);
    if (error.errors) {
      console.log('Details:', JSON.stringify(error.errors, null, 2));
    }
  }
}

async function runTests() {
  console.log('🧪 Google Custom Search API - Query Approach Testing\n');

  const testCases: TestCase[] = [
    // Current approach - everything in q parameter
    {
      name: 'Current Approach (All in q)',
      description: 'Site restriction, job title, location, skills all in q parameter',
      params: {
        q: 'site:ca.linkedin.com/in/ ("Software Engineer" OR "Software Developer") "vancouver" ("python" OR "javascript") -"CEO" -"manager" -intitle:"profiles"'
      }
    },

    // Simplified current approach
    {
      name: 'Simplified Current Approach',
      description: 'Fewer terms in q parameter',
      params: {
        q: 'site:ca.linkedin.com/in/ "Software Engineer" "vancouver" "python" -intitle:"profiles"'
      }
    },

    // Using API parameters - Approach 1
    {
      name: 'API Parameters Approach 1',
      description: 'Use siteSearch parameter instead of site: operator',
      params: {
        q: '"Software Engineer" "vancouver" "python"',
        siteSearch: 'ca.linkedin.com/in/',
        siteSearchFilter: 'i', // include
        excludeTerms: 'CEO manager profiles'
      }
    },

    // Using API parameters - Approach 2
    {
      name: 'API Parameters Approach 2',
      description: 'Use orTerms for alternative job titles',
      params: {
        q: '"vancouver" "python"',
        siteSearch: 'ca.linkedin.com/in/',
        siteSearchFilter: 'i',
        orTerms: '"Software Engineer" "Software Developer"',
        excludeTerms: 'CEO manager'
      }
    },

    // Using API parameters - Approach 3
    {
      name: 'API Parameters Approach 3',
      description: 'Use exactTerms for location and siteSearch',
      params: {
        q: 'Software Engineer python',
        exactTerms: 'vancouver',
        siteSearch: 'ca.linkedin.com/in/',
        siteSearchFilter: 'i',
        excludeTerms: 'CEO manager profiles'
      }
    },

    // Minimal query test
    {
      name: 'Minimal Query Test',
      description: 'Absolute minimum to see if CSE is working',
      params: {
        q: 'Software Engineer vancouver',
        siteSearch: 'ca.linkedin.com',
        siteSearchFilter: 'i'
      }
    },

    // Test without site restriction
    {
      name: 'No Site Restriction Test',
      description: 'Test query without site restriction to verify API is working',
      params: {
        q: '"Software Engineer" vancouver linkedin'
      }
    }
  ];

  for (const testCase of testCases) {
    await testSearch(testCase);
    // Add delay between tests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('\n' + '='.repeat(80));
  console.log('🏁 Testing Complete');
  console.log('='.repeat(80));
}

// Run the tests
runTests().catch(console.error);
