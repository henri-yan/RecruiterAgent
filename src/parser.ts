/**
 * LinkedIn profile parser
 * Extracts recruiter-relevant details from search results
 */

import type { SearchResult, LinkedInProfile } from './types.js';
import { emitProfileFound, emitParsingComplete } from './events.js';

/**
 * Parse search results into LinkedIn profiles
 * Extracts recruiter-relevant information from snippets and titles
 */
export function parseProfiles(results: SearchResult[]): LinkedInProfile[] {
  const profiles: LinkedInProfile[] = [];

  for (const result of results) {
    try {
      const profile = parseProfile(result);
      profiles.push(profile);
      emitProfileFound(profile);
    } catch (error) {
      // Skip profiles that fail to parse
      console.error(`Failed to parse profile: ${result.link}`, error);
    }
  }

  emitParsingComplete(profiles.length);
  return profiles;
}

/**
 * Parse a single search result into a LinkedIn profile
 */
function parseProfile(result: SearchResult): LinkedInProfile {
  const profile: LinkedInProfile = {
    url: result.link,
    snippet: result.snippet,
    rawResult: result,
  };

  // Extract name from title
  // LinkedIn titles are typically: "Name - Title - Company | LinkedIn"
  const titleParts = result.title.split(/[-|]/);
  if (titleParts.length > 0) {
    profile.name = titleParts[0].trim().replace('LinkedIn', '').trim();
  }

  if (titleParts.length > 1) {
    profile.title = titleParts[1].trim();
  }

  if (titleParts.length > 2) {
    // Company might be in the third part
    const companyPart = titleParts[2].trim().replace('LinkedIn', '').trim();
    if (companyPart) {
      profile.company = companyPart;
    }
  }

  // Extract information from snippet
  const snippetData = extractFromSnippet(result.snippet);

  // Merge snippet data (don't overwrite if already extracted from title)
  if (!profile.title && snippetData.title) {
    profile.title = snippetData.title;
  }
  if (!profile.company && snippetData.company) {
    profile.company = snippetData.company;
  }
  if (snippetData.location) {
    profile.location = snippetData.location;
  }
  if (snippetData.summary) {
    profile.summary = snippetData.summary;
  }
  if (snippetData.skills && snippetData.skills.length > 0) {
    profile.skills = snippetData.skills;
  }
  if (snippetData.education) {
    profile.education = snippetData.education;
  }

  return profile;
}

/**
 * Extract structured data from snippet text
 */
function extractFromSnippet(snippet: string): Partial<LinkedInProfile> {
  const data: Partial<LinkedInProfile> = {};

  // Common patterns in LinkedIn snippets
  // Location patterns: "Location: City, Country" or "City, Province/State"
  const locationMatch = snippet.match(/(?:Location|Based in|Located in|From)[\s:]+([A-Z][a-zA-Z\s]+(?:,\s*[A-Z][a-zA-Z\s]+)?)/i);
  if (locationMatch) {
    data.location = locationMatch[1].trim();
  }

  // Title patterns: "Title at Company" or "Title - Company"
  const titleCompanyMatch = snippet.match(/([A-Z][a-zA-Z\s]+(?:Engineer|Developer|Scientist|Analyst|Manager|Designer|Architect|Consultant|Director|Lead|Specialist))[:\s]+at\s+([A-Z][a-zA-Z\s&.]+)/i);
  if (titleCompanyMatch) {
    data.title = titleCompanyMatch[1].trim();
    data.company = titleCompanyMatch[2].trim();
  }

  // Education patterns
  const educationMatch = snippet.match(/(Bachelor|Master|MBA|PhD|B\.S\.|M\.S\.|Ph\.D\.|BSc|MSc|Doctorate)[a-zA-Z\s,']*(?:in|of)\s+([A-Z][a-zA-Z\s]+)/i);
  if (educationMatch) {
    data.education = educationMatch[0].trim();
  }

  // Skills extraction - look for common tech keywords
  const skillsPattern = /(Python|JavaScript|Java|C\+\+|React|Node\.js|Angular|Vue\.js|Django|Flask|TypeScript|Ruby|Go|Rust|Swift|Kotlin|SQL|MongoDB|PostgreSQL|AWS|Azure|GCP|Docker|Kubernetes|Machine Learning|Data Science|AI|TensorFlow|PyTorch)/gi;
  const skillsMatches = snippet.match(skillsPattern);
  if (skillsMatches) {
    // Deduplicate and normalize
    const uniqueSkills = Array.from(new Set(skillsMatches.map(s => s.toLowerCase())));
    data.skills = uniqueSkills;
  }

  // Summary - use the full snippet as a basic summary if it's informative
  if (snippet.length > 50 && !snippet.includes('...')) {
    data.summary = snippet;
  }

  return data;
}

/**
 * Get a human-readable summary of a profile
 */
export function getProfileSummary(profile: LinkedInProfile): string {
  const parts: string[] = [];

  if (profile.name) {
    parts.push(profile.name);
  }

  if (profile.title) {
    parts.push(`(${profile.title})`);
  }

  if (profile.company) {
    parts.push(`@ ${profile.company}`);
  }

  if (profile.location) {
    parts.push(`- ${profile.location}`);
  }

  return parts.join(' ') || profile.url;
}
