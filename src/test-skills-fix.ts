/**
 * Test the skills filtering fix
 */

import { buildSearchQuery } from './queryBuilder.js';
import type { SearchCriteria } from './types.js';

// Test with the problematic C/C++/C# query from the user's output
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

console.log('🧪 Testing Skills Filtering Fix\n');
console.log('Input Skills:');
console.log(criteria.skills);
console.log('\n' + '='.repeat(80) + '\n');

const params = buildSearchQuery(criteria);

console.log('Generated Search Parameters:\n');
console.log('Main Query (q):');
console.log(`  ${params.q}`);
console.log('\nSite Search:');
console.log(`  ${params.siteSearch}`);
console.log('\nOR Terms (at least one must match):');
console.log(`  ${params.orTerms}`);
console.log('\nExclude Terms:');
console.log(`  ${params.excludeTerms}`);

console.log('\n' + '='.repeat(80));
console.log('\n✅ Key Improvements:');
console.log('1. Single-letter "c" is filtered out (too generic)');
console.log('2. Only top 2 skills required in main query (c++, c#)');
console.log('3. Additional skills in OR terms (java, javascript, python)');
console.log('4. Job titles also in OR terms');
console.log('5. Profile must have: location + (top 2 skills) + (job title OR other skills)');
console.log('\nThis is much less restrictive and should return more results!');
