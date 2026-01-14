/**
 * Groq-powered profile summarizer
 * Generates recruiter-focused summaries of LinkedIn profiles
 */

import Groq from 'groq-sdk';
import type { LinkedInProfile, SearchCriteria } from './types.js';
import { emitSummarizing, emitError } from './events.js';

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Summarize all profiles using Groq AI
 * Adds aiSummary field to each profile
 */
export async function summarizeProfiles(
  profiles: LinkedInProfile[],
  criteria: SearchCriteria
): Promise<LinkedInProfile[]> {
  const summarizedProfiles: LinkedInProfile[] = [];

  for (let i = 0; i < profiles.length; i++) {
    const profile = profiles[i];
    emitSummarizing(i + 1, profiles.length);

    try {
      const summary = await summarizeProfile(profile, criteria);
      summarizedProfiles.push({
        ...profile,
        aiSummary: summary,
      });

      // Small delay to respect rate limits
      if (i < profiles.length - 1) {
        await delay(200);
      }
    } catch (error) {
      // If summarization fails, keep the profile without summary
      emitError(`Failed to summarize profile ${i + 1}`, error);
      summarizedProfiles.push(profile);
    }
  }

  return summarizedProfiles;
}

/**
 * Summarize a single profile using Groq
 */
async function summarizeProfile(
  profile: LinkedInProfile,
  criteria: SearchCriteria
): Promise<string> {
  // Build profile context
  const profileContext = buildProfileContext(profile);

  try {
    const response = await client.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are an expert recruiter reviewing candidate profiles. Your task is to provide a concise, actionable summary of each candidate that helps recruiters quickly assess fit for a role.

Focus on:
- Current role and experience level
- Key technical skills and expertise
- Relevant past experience
- Education background
- Notable companies worked at
- Geographic location

Keep summaries to 2-3 sentences, professional and factual. Highlight the most relevant information for recruiting purposes.`,
        },
        {
          role: 'user',
          content: `Job Requirements:
- Job Title: ${criteria.jobTitle}
- Required Skills: ${criteria.skills.join(', ')}
- Location: ${criteria.location || 'Any'}
- Seniority Level: ${criteria.seniorityLevel}
- Education Level: ${criteria.educationLevel}

Candidate Profile:
${profileContext}

Provide a brief recruiter-focused summary of this candidate.`,
        },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 150,
    });

    const summary = response.choices[0].message.content;
    if (!summary) {
      throw new Error('No summary generated');
    }

    return summary.trim();
  } catch (error) {
    if (error instanceof Groq.APIError) {
      throw new Error(`Groq API Error: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Build a text representation of profile data for Groq
 */
function buildProfileContext(profile: LinkedInProfile): string {
  const parts: string[] = [];

  if (profile.name) {
    parts.push(`Name: ${profile.name}`);
  }

  if (profile.title) {
    parts.push(`Current Title: ${profile.title}`);
  }

  if (profile.company) {
    parts.push(`Company: ${profile.company}`);
  }

  if (profile.location) {
    parts.push(`Location: ${profile.location}`);
  }

  if (profile.skills && profile.skills.length > 0) {
    parts.push(`Skills: ${profile.skills.join(', ')}`);
  }

  if (profile.education) {
    parts.push(`Education: ${profile.education}`);
  }

  if (profile.summary) {
    parts.push(`Summary: ${profile.summary}`);
  } else if (profile.snippet) {
    parts.push(`Profile Snippet: ${profile.snippet}`);
  }

  parts.push(`LinkedIn URL: ${profile.url}`);

  return parts.join('\n');
}

/**
 * Helper function to delay execution
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
