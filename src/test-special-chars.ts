/**
 * Test if c++ and c# are causing issues
 */

import { google } from 'googleapis';
import * as dotenv from 'dotenv';

dotenv.config();

const customsearch = google.customsearch('v1');

async function testSpecialChars() {
  const apiKey = process.env.GOOGLE_API_KEY;
  const cseId = process.env.GOOGLE_CSE_ID;

  if (!apiKey || !cseId) {
    throw new Error('Missing credentials');
  }

  const tests = [
    {
      name: 'Test 1: Without special chars (python java)',
      q: '"vancouver" "python" "java"',
    },
    {
      name: 'Test 2: With c++ (quoted)',
      q: '"vancouver" "c++"',
    },
    {
      name: 'Test 3: With c# (quoted)',
      q: '"vancouver" "c#"',
    },
    {
      name: 'Test 4: Just vancouver + Software Engineer in OR',
      q: '"vancouver"',
      orTerms: '"Software Engineer"',
    },
    {
      name: 'Test 5: Vancouver + cpp (spelled out)',
      q: '"vancouver" "cpp"',
    },
  ];

  for (const test of tests) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(test.name);
    console.log('='.repeat(80));
    console.log(`Query: ${test.q}`);
    if (test.orTerms) console.log(`OR Terms: ${test.orTerms}`);

    try {
      const response = await customsearch.cse.list({
        auth: apiKey,
        cx: cseId,
        q: test.q,
        num: 3,
        siteSearch: 'ca.linkedin.com/in/',
        siteSearchFilter: 'i',
        ...(test.orTerms && { orTerms: test.orTerms }),
      });

      const data = response.data as any;
      const count = data.items?.length || 0;
      console.log(`\n✅ Results: ${data.searchInformation?.totalResults || 0} (returned ${count})`);

      if (data.items && data.items.length > 0) {
        console.log(`First result: ${data.items[0].title}`);
      }
    } catch (error: any) {
      console.log(`\n❌ Error: ${error.message}`);
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

testSpecialChars().catch(console.error);
