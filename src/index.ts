#!/usr/bin/env node

/**
 * Recruit'em Clone - LinkedIn Profile Finder
 * Main CLI entry point
 */

import { config } from 'dotenv';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { streamEmitter } from './events.js';
import type { StreamEvent, JobPosting } from './types.js';

// Load environment variables FIRST
config();

import { createInterface } from 'readline';

// ... existing imports

/**
 * Prompt user for input
 */
function promptUser(question: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer);
    });
  });
}

/**
 * Parse CLI arguments or prompt user
 */
async function getMaxResults(): Promise<number> {
  const args = process.argv.slice(2);
  let maxResults: number | null = null;

  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '-n' || args[i] === '--max-results') && args[i + 1]) {
      const parsed = parseInt(args[i + 1], 10);
      if (!isNaN(parsed) && parsed > 0 && parsed <= 100) {
        maxResults = parsed;
      }
    }
  }

  if (maxResults !== null) {
    return maxResults;
  }

  // Prompt user if not provided in args
  while (true) {
    const answer = await promptUser('❓ How many profiles would you like to fetch? (1-100, default: 10): ');
    if (!answer.trim()) return 10;

    const parsed = parseInt(answer, 10);
    if (!isNaN(parsed) && parsed > 0 && parsed <= 100) {
      return parsed;
    }
    console.log('❌ Please enter a number between 1 and 100.');
  }
}

/**
 * Main application logic
 */
async function main() {
  console.log('🔍 Recruit\'em Clone - LinkedIn Profile Finder\n');

  // Parse CLI arguments or prompt
  const maxResults = await getMaxResults();
  console.log(`⚙️  Max Results: ${maxResults}\n`);

  // Set up event listener for streaming output
  setupEventListeners();

  try {
    // Dynamically import modules that depend on environment variables
    const { analyzeJobPosting } = await import('./analyzer.js');
    const { buildSearchQuery, describeQuery } = await import('./queryBuilder.js');
    const { searchLinkedInProfiles } = await import('./search.js');
    const { parseProfiles, getProfileSummary } = await import('./parser.js');
    const { summarizeProfiles } = await import('./summarizer.js');
    const { exportToJSON } = await import('./exporter.js');

    // 1. Read job posting
    console.log('📄 Reading job posting from jobposting.txt...\n');
    const jobPostingPath = join(process.cwd(), 'jobposting.txt');
    const jobPostingContent = await readFile(jobPostingPath, 'utf-8');

    if (!jobPostingContent.trim() || jobPostingContent.includes('Paste your job posting here')) {
      console.error('❌ Error: Please fill out jobposting.txt with a real job posting.');
      process.exit(1);
    }

    const jobPosting: JobPosting = {
      raw: jobPostingContent,
    };

    // 2. Analyze job posting with Groq
    console.log('🤖 Analyzing job posting with Groq AI...\n');
    const criteria = await analyzeJobPosting(jobPosting);

    console.log('\n✅ Search Criteria Extracted:');
    console.log(`   Job Title: ${criteria.jobTitle}`);
    if (criteria.alternativeTitles && criteria.alternativeTitles.length > 0) {
      console.log(`   Alternative Titles: ${criteria.alternativeTitles.join(', ')}`);
    }
    console.log(`   Location: ${criteria.location || 'Any'}`);
    console.log(`   Skills: ${criteria.skills.join(', ')}`);
    console.log(`   Seniority: ${criteria.seniorityLevel}`);
    console.log(`   Education: ${criteria.educationLevel}`);
    if (criteria.hiringCompany) {
      console.log(`   Hiring Company (Excluded): ${criteria.hiringCompany}`);
    }
    if (criteria.targetCompanies && criteria.targetCompanies.length > 0) {
      console.log(`   Target Companies: ${criteria.targetCompanies.join(', ')}`);
    }
    console.log(`   Exclude Senior Roles: ${criteria.excludeSeniority ? 'Yes' : 'No'}`);
    console.log();

    // 3. Build search query
    console.log('🔨 Building search query...\n');
    const searchParams = buildSearchQuery(criteria);

    console.log('📋 Search Parameters:');
    console.log(`   Query: ${searchParams.q}`);
    if (searchParams.siteSearch) {
      console.log(`   Site: ${searchParams.siteSearch}`);
    }
    if (searchParams.orTerms) {
      console.log(`   OR Terms: ${searchParams.orTerms}`);
    }
    if (searchParams.excludeTerms) {
      console.log(`   Exclude: ${searchParams.excludeTerms}`);
    }
    console.log();
    console.log(`   ${describeQuery(criteria)}`);
    console.log();

    // 4. Search LinkedIn profiles
    console.log('🔎 Searching LinkedIn profiles via Google Custom Search...\n');
    const results = await searchLinkedInProfiles({
      query: searchParams.q,
      siteSearch: searchParams.siteSearch,
      orTerms: searchParams.orTerms,
      excludeTerms: searchParams.excludeTerms,
      exactTerms: searchParams.exactTerms,
      maxResults: maxResults,
    });

    console.log(`\n✅ Found ${results.length} results\n`);

    // 5. Parse profiles
    console.log('📊 Parsing profile information...\n');
    let profiles = parseProfiles(results);

    console.log(`\n✅ Parsed ${profiles.length} profiles\n`);

    // 6. Generate AI summaries
    console.log('🤖 Generating AI summaries for each profile...\n');
    profiles = await summarizeProfiles(profiles, criteria);

    console.log(`\n✅ Summaries generated\n`);

    // Display all profiles with AI summaries
    console.log('👤 Profiles Found:\n');
    for (let i = 0; i < profiles.length; i++) {
      const profile = profiles[i];
      console.log(`   ${i + 1}. ${getProfileSummary(profile)}`);
      console.log(`      URL: ${profile.url}`);
      if (profile.skills && profile.skills.length > 0) {
        console.log(`      Skills: ${profile.skills.join(', ')}`);
      }
      if (profile.aiSummary) {
        console.log(`      AI Summary: ${profile.aiSummary}`);
      }
      console.log();
    }

    // 7. Export to JSON
    console.log('💾 Exporting results to JSON...\n');
    const filepath = await exportToJSON(profiles, criteria, searchParams);

    console.log(`\n✅ Export Complete!`);
    console.log(`   File: ${filepath}`);
    console.log(`   Total Profiles: ${profiles.length}\n`);

    console.log('🎉 Done!\n');
  } catch (error) {
    console.error('\n❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/**
 * Set up event listeners for streaming output
 */
function setupEventListeners() {
  streamEmitter.on('stream', (event: StreamEvent) => {
    switch (event.type) {
      case 'analyzing':
        console.log(`   ⏳ ${event.data.stage}...`);
        break;

      case 'searching':
        console.log(`   🔍 Searching page ${event.data.page}...`);
        break;

      case 'profile_found':
        // You can optionally show each profile as it's found
        // console.log(`   ✓ Found: ${getProfileSummary(event.data)}`);
        break;

      case 'summarizing':
        console.log(`   🤖 Summarizing profile ${event.data.current}/${event.data.total}...`);
        break;

      case 'error':
        console.error(`   ❌ ${event.data.message}`);
        if (event.data.error) {
          console.error(`      ${event.data.error}`);
        }
        break;
    }
  });
}

// Run the application
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
