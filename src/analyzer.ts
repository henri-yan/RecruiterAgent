/**
 * Groq-powered job posting analyzer
 * Extracts structured search criteria from job postings
 */

import Groq from 'groq-sdk';
import type { JobPosting, SearchCriteria } from './types.js';
import { emitAnalyzing, emitError } from './events.js';

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// JSON Schema for structured output
const searchCriteriaSchema = {
  name: 'search_criteria',
  description: 'Extract search criteria from a job posting for LinkedIn profile search',
  schema: {
    type: 'object',
    properties: {
      jobTitle: {
        type: 'string',
        description: 'The primary job title from the posting (e.g., "Data Scientist", "Software Engineer")',
      },
      location: {
        type: 'string',
        description: 'The job location or city (e.g., "vancouver", "toronto", "new york"). Return empty string if not specified.',
      },
      skills: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of required technical skills, technologies, and programming languages (e.g., ["python", "javascript", "react", "c++"])',
      },
      seniorityLevel: {
        type: 'string',
        enum: ['entry', 'mid', 'senior', 'any'],
        description: 'The seniority level required. Use "entry" for 0-2 years, "mid" for 3-5 years, "senior" for 5+ years, or "any" if not specified.',
      },
      educationLevel: {
        type: 'string',
        enum: ['bachelors', 'masters', 'phd', 'any'],
        description: 'Minimum education level required. Use "any" if not specified or open to various levels.',
      },
      targetCompanies: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of preferred or target companies mentioned (e.g., ["Meta", "Google", "Microsoft"]). Leave empty if none mentioned.',
      },
      excludeSeniority: {
        type: 'boolean',
        description: 'Set to true if the role is entry/mid-level and should exclude senior leadership titles like CEO, VP, Director, etc.',
      },
    },
    required: ['jobTitle', 'location', 'skills', 'seniorityLevel', 'educationLevel', 'excludeSeniority'],
    additionalProperties: false,
  },
  strict: true,
};

export async function analyzeJobPosting(jobPosting: JobPosting): Promise<SearchCriteria> {
  try {
    emitAnalyzing('Reading job posting');

    if (!jobPosting.raw || jobPosting.raw.trim().length === 0) {
      throw new Error('Job posting is empty');
    }

    emitAnalyzing('Extracting search criteria with Groq AI');

    const response = await client.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are an expert recruiter and HR professional. Your task is to analyze job postings and extract key search criteria that would be used to find suitable LinkedIn candidates.

For skills, extract:
- Programming languages (python, javascript, java, c++, etc.)
- Frameworks and libraries (react, next.js, django, etc.)
- Tools and technologies (docker, kubernetes, aws, etc.)
- Domain-specific skills (machine learning, data analysis, etc.)

For seniority level:
- Look for years of experience mentioned
- Keywords like "junior", "senior", "lead", "principal"
- Entry: 0-2 years
- Mid: 3-5 years
- Senior: 5+ years

For location:
- Extract city names only (e.g., "vancouver", "toronto")
- Ignore country names, provinces, or states
- Return empty string if remote or location not specified

For education:
- Bachelor's degree → "bachelors"
- Master's degree, MBA → "masters"
- PhD, Doctorate → "phd"
- If multiple accepted or not specified → "any"

For excludeSeniority:
- Set to true if role is entry or mid-level (to filter out CEOs, VPs, Directors)
- Set to false if role is senior-level or leadership

You must respond with a valid JSON object matching this exact structure:
{
  "jobTitle": "string",
  "location": "string",
  "skills": ["string"],
  "seniorityLevel": "entry" | "mid" | "senior" | "any",
  "educationLevel": "bachelors" | "masters" | "phd" | "any",
  "targetCompanies": ["string"] (optional),
  "excludeSeniority": boolean
}`,
        },
        {
          role: 'user',
          content: `Analyze this job posting and extract search criteria:\n\n${jobPosting.raw}`,
        },
      ],
      model: 'llama-3.1-8b-instant',
      response_format: {
        type: 'json_object',
      },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from Groq API');
    }

    const criteria: SearchCriteria = JSON.parse(content);

    emitAnalyzing('Search criteria extracted successfully');

    return criteria;
  } catch (error) {
    if (error instanceof Groq.APIError) {
      emitError(`Groq API Error: ${error.status} - ${error.message}`, error);
      throw new Error(`Groq API Error: ${error.message}`);
    }
    emitError('Failed to analyze job posting', error);
    throw error;
  }
}
