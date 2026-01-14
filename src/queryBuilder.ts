/**
 * Google Custom Search query builder
 * Constructs queries following the recruit'em pattern
 */

import type { SearchCriteria } from './types.js';

// Country code mapping for LinkedIn
const COUNTRY_CODES: { [key: string]: string } = {
  vancouver: 'ca',
  toronto: 'ca',
  montreal: 'ca',
  calgary: 'ca',
  ottawa: 'ca',
  'new york': 'us',
  'san francisco': 'us',
  'los angeles': 'us',
  seattle: 'us',
  boston: 'us',
  chicago: 'us',
  austin: 'us',
  london: 'uk',
  paris: 'fr',
  berlin: 'de',
  amsterdam: 'nl',
  dublin: 'ie',
  sydney: 'au',
  melbourne: 'au',
  singapore: 'sg',
  tokyo: 'jp',
  // Add more as needed
};

// Education keywords by level
const EDUCATION_KEYWORDS = {
  bachelors: ['bachelor', 'bachelors', 'bsc', 'ba', 'bs', 'undergraduate', 'licence', 'licenciatura'],
  masters: ['masters', 'mba', 'master', 'msc', 'ma', 'ms', 'diplome', 'magister', 'magisteres', 'maitrise'],
  phd: ['phd', 'doctorate', 'doctoral', 'doctor', 'doctorat', 'dphil'],
};

// Common soft skills to exclude from search queries
const SOFT_SKILLS = new Set([
  'communication',
  'teamwork',
  'team work',
  'leadership',
  'problem solving',
  'problem-solving',
  'critical thinking',
  'time management',
  'collaboration',
  'adaptability',
  'creativity',
  'work ethic',
  'interpersonal',
  'organizational',
  'organization',
  'presentation',
  'analytical',
  'detail oriented',
  'detail-oriented',
  'multitasking',
  'multi-tasking',
  'self-motivated',
  'team player',
  'fast learner',
  'quick learner',
  'motivated',
  'dedicated',
  'reliable',
  'flexible',
  'enthusiastic',
  'professional',
  'responsible',
  'punctual',
  'customer service',
  'client facing',
  'conflict resolution',
  'emotional intelligence',
  'empathy',
  'negotiation',
  'public speaking',
  'networking',
  'mentoring',
  'coaching',
]);

/**
 * Filter out soft skills, keeping only technical/practical skills
 */
function filterHardSkills(skills: string[]): string[] {
  return skills.filter(skill => {
    const normalized = skill.toLowerCase().trim();
    return !SOFT_SKILLS.has(normalized);
  });
}

/**
 * Map of programming language/technology special cases to their searchable aliases.
 * Google CSE has trouble with special characters like ++ and #.
 * We use multiple aliases that are commonly found on LinkedIn profiles.
 */
const SKILL_ALIASES: { [key: string]: string[] } = {
  // C++ variations - include original AND spelled-out versions
  // The API should URL-encode special chars properly
  'c++': ['C++', 'cplusplus'],
  'cpp': ['C++', 'cplusplus'],

  // C# variations - include original AND spelled-out versions
  'c#': ['C#', 'csharp'],
  'csharp': ['C#', 'csharp'],
  'c sharp': ['C#', 'csharp'],

  // F# variations
  'f#': ['fsharp', 'f sharp'],
  'fsharp': ['fsharp', 'f sharp'],

  // .NET variations
  '.net': ['dotnet', 'dot net'],
  'dotnet': ['dotnet', 'dot net'],

  // Node.js variations
  'node.js': ['nodejs', 'node js'],
  'nodejs': ['nodejs', 'node js'],

  // Vue.js variations
  'vue.js': ['vuejs', 'vue js', 'vue'],
  'vuejs': ['vuejs', 'vue js', 'vue'],

  // React.js variations
  'react.js': ['reactjs', 'react'],
  'reactjs': ['reactjs', 'react'],

  // Next.js variations
  'next.js': ['nextjs', 'next js'],
  'nextjs': ['nextjs', 'next js'],

  // Objective-C
  'objective-c': ['objective c', 'objectivec', 'objc'],
  'objective c': ['objective c', 'objectivec', 'objc'],
};

/**
 * Structured search parameters for Google Custom Search API
 */
export interface SearchParameters {
  q: string;                // Main query string
  siteSearch?: string;      // Site to restrict search to
  excludeTerms?: string;    // Terms to exclude
  orTerms?: string;         // Terms where at least one must match
  exactTerms?: string;      // Exact phrase that must be present
}

/**
 * Count words in a query string (operators like OR, site:, -intitle: count as 1 word each)
 */
function countWords(query: string): number {
  // Split on whitespace and count non-empty tokens
  return query.split(/\s+/).filter(token => token.length > 0).length;
}

/**
 * Build a Google Custom Search query using API parameters to avoid term limits
 *
 * Strategy:
 * - Use siteSearch parameter for LinkedIn domain restriction
 * - Use excludeTerms parameter for exclusions (seniority, company)
 * - Use orTerms for alternative job titles
 * - Keep only essential terms in the main q parameter
 *
 * IMPORTANT:
 * - Modern LinkedIn profiles use /in/ (not /pub/)
 * - API parameters don't count toward the 10-term limit in q
 */
export function buildSearchQuery(criteria: SearchCriteria): SearchParameters {
  // Filter out soft skills - only use technical/practical skills
  const hardSkills = criteria.skills ? filterHardSkills(criteria.skills) : [];

  const params: SearchParameters = {
    q: '',
  };

  // 1. LinkedIn site restriction using siteSearch parameter
  const countryCode = getCountryCode(criteria.location);
  params.siteSearch = `${countryCode}.linkedin.com/in/`;

  // 2. Build main query (q parameter) - only essential terms
  const queryParts: string[] = [];

  // Location is essential
  if (criteria.location) {
    queryParts.push(`"${criteria.location}"`);
  }

  // Filter and format skills for search
  // Skip single-letter skills (like "c") that are too generic
  // For skills with special characters, return searchable aliases
  const formatSkill = (skill: string): string[] => {
    const normalized = skill.toLowerCase().trim();

    // Skip single letters - too generic for search
    if (normalized.length === 1) {
      return [];
    }

    // Check if this skill has special character aliases
    if (SKILL_ALIASES[normalized]) {
      return SKILL_ALIASES[normalized];
    }

    // Return the original skill (no special handling needed)
    return [skill];
  };

  // For the main query (q parameter), include location + mandatory skills
  // Mandatory skills use the original format (with special chars) since
  // Google's API should URL-encode them properly
  const processedBaseSkills = new Set<string>();

  // Add top mandatory skills to main query (these are AND conditions)
  for (const skill of hardSkills) {
    if (processedBaseSkills.size >= 3) break; // Max 3 mandatory skills
    const baseSkill = skill.toLowerCase().trim();
    if (processedBaseSkills.has(baseSkill)) continue;

    const aliases = formatSkill(skill);
    if (aliases.length > 0) {
      // Use quoted phrase for exact matching
      queryParts.push(`"${aliases[0]}"`);
      processedBaseSkills.add(baseSkill);
    }
  }

  params.q = queryParts.join(' ');

  // 3. Use orTerms for job title alternatives + additional skills
  const orTermsList: string[] = [];

  // Add job titles
  const titles = [criteria.jobTitle, ...(criteria.alternativeTitles || [])].filter(Boolean);
  titles.slice(0, 3).forEach(title => orTermsList.push(title));

  // Add remaining skills (beyond mandatory ones) to orTerms
  for (const skill of hardSkills) {
    const baseSkill = skill.toLowerCase().trim();
    if (processedBaseSkills.has(baseSkill)) continue; // Skip already added

    const aliases = formatSkill(skill);
    if (aliases.length > 0) {
      orTermsList.push(aliases[0]);
      processedBaseSkills.add(baseSkill);
    }
  }

  // Add education only if critical (skip for most cases to reduce complexity)
  // Education is often implied by skills and job titles

  // Add target companies (limit to reduce complexity)
  if (criteria.targetCompanies && criteria.targetCompanies.length > 0) {
    criteria.targetCompanies.slice(0, 2).forEach(company => {
      orTermsList.push(company);
    });
  }

  if (orTermsList.length > 0) {
    params.orTerms = orTermsList.join(' ');
  }

  // 4. Use excludeTerms for exclusions
  // CRITICAL: Keep exclusions VERY minimal - each exclusion significantly reduces results
  const exclusions: string[] = [];

  // Add seniority exclusions if requested - only exclude clear job title indicators
  // NOTE: Avoid "senior" as it appears in many contexts (worked with senior devs, etc.)
  if (criteria.excludeSeniority) {
    // Only the clearest title-level indicators
    exclusions.push('director', 'manager', 'vp');
  }

  // Add hiring company exclusion
  if (criteria.hiringCompany) {
    exclusions.push(criteria.hiringCompany);
  }

  // Skip LinkedIn noise exclusions - they filter out too many valid profiles

  if (exclusions.length > 0) {
    params.excludeTerms = exclusions.join(' ');
  }

  return params;
}

/**
 * Get country code for a given location
 * Defaults to 'ca' (Canada) if not found
 */
function getCountryCode(location: string): string {
  if (!location) return 'ca';

  const locationLower = location.toLowerCase().trim();
  return COUNTRY_CODES[locationLower] || 'ca';
}

/**
 * Get human-readable description of the search query
 */
export function describeQuery(criteria: SearchCriteria): string {
  const parts: string[] = [];

  parts.push(`Searching for: ${criteria.jobTitle}`);
  if (criteria.alternativeTitles && criteria.alternativeTitles.length > 0) {
    parts.push(`Alternatives: ${criteria.alternativeTitles.join(', ')}`);
  }

  if (criteria.location) {
    parts.push(`Location: ${criteria.location}`);
  }

  // Filter out soft skills for display
  const hardSkills = criteria.skills ? filterHardSkills(criteria.skills) : [];

  if (hardSkills.length > 0) {
    const topSkills = hardSkills.slice(0, 3);
    parts.push(`Mandatory Skills: ${topSkills.join(', ')}`);

    const remainingSkills = hardSkills.slice(3);
    if (remainingSkills.length > 0) {
      parts.push(`Additional Skills (At least one): ${remainingSkills.join(', ')}`);
    }
  }

  // Show if soft skills were filtered out
  const softSkillsFiltered = criteria.skills ? criteria.skills.length - hardSkills.length : 0;
  if (softSkillsFiltered > 0) {
    parts.push(`(${softSkillsFiltered} soft skill${softSkillsFiltered > 1 ? 's' : ''} filtered out)`);
  }

  if (criteria.hiringCompany) {
    parts.push(`Excluding Current Company: ${criteria.hiringCompany}`);
  }

  parts.push(`Seniority: ${criteria.seniorityLevel}`);
  parts.push(`Education: ${criteria.educationLevel}`);

  if (criteria.targetCompanies && criteria.targetCompanies.length > 0) {
    parts.push(`Target companies: ${criteria.targetCompanies.join(', ')}`);
  }

  return parts.join(' | ');
}
