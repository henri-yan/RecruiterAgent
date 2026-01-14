# Recruit'em Clone - LinkedIn Profile Finder

A powerful CLI tool that uses AI and Google Custom Search to find LinkedIn profiles matching job requirements. Built with TypeScript, Groq AI, and Google Custom Search API.

## Features

- **AI-Powered Analysis**: Uses Groq AI to extract search criteria from job postings
- **AI Profile Summaries**: Generates recruiter-focused summaries for each profile using Groq AI
- **Advanced Search**: Constructs complex Google Custom Search queries following the recruit'em pattern
- **Configurable Results**: Specify the number of profiles to return via CLI argument (1-100)
- **Smart Parsing**: Extracts recruiter-relevant information from LinkedIn profiles
- **Enhanced Filtering**: Hard-coded exclusions for LinkedIn directories, job postings, and company pages
- **Real-time Streaming**: Live updates as the search progresses
- **JSON Export**: Saves results to timestamped JSON files
- **Rate Limiting**: Built-in delays to respect API limits

## How It Works

1. **Analyze**: Groq AI analyzes your job posting and extracts:
   - Job title
   - Required skills
   - Location
   - Seniority level
   - Education requirements
   - Target companies

2. **Search**: Constructs and executes Google Custom Search queries like:
   ```
   "Software Engineer" "vancouver python javascript react"
   -"CEO manager senior"
   -intitle:"profiles" -inurl:"dir/ "
   -inurl:"/dir/" -inurl:"/jobs/" -inurl:"/posts/" -inurl:"/company/" -inurl:"/groups/" -inurl:"/pulse/"
   site:ca.linkedin.com/in/ OR site:ca.linkedin.com/pub/
   bachelor OR degree OR "Meta"
   ```

3. **Parse**: Extracts profile information:
   - Name
   - Current title
   - Company
   - Location
   - Skills
   - Education
   - Professional summary

4. **Summarize**: Groq AI generates a recruiter-focused summary for each profile:
   - Highlights relevant experience
   - Identifies key skills match
   - Notes notable companies
   - Assesses overall fit for the role

5. **Export**: Saves all results to a JSON file in the `output/` directory

## Prerequisites

1. **Groq API Key**
   - Sign up at https://console.groq.com/
   - Create an API key

2. **Google Custom Search API Key**
   - Go to https://console.cloud.google.com/apis/credentials
   - Create a new API key
   - Enable "Custom Search API"

3. **Google Custom Search Engine ID**
   - Create a search engine at https://programmablesearchengine.google.com/
   - Configure it to search the entire web
   - Get your Search Engine ID (cx parameter)

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```

3. Edit `.env` and add your API keys:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   GOOGLE_API_KEY=your_google_api_key_here
   GOOGLE_CSE_ID=your_custom_search_engine_id_here
   ```

4. Build the project:
   ```bash
   npm run build
   ```

## Usage

1. Edit `jobposting.txt` and paste your job posting:
   ```
   We are looking for a Senior Software Engineer to join our team in Vancouver.

   Requirements:
   - 5+ years of experience with Python and JavaScript
   - Experience with React and Next.js
   - Bachelor's degree in Computer Science or related field
   - Experience at tech companies like Meta, Google, or similar
   ```

2. Run the tool:
   ```bash
   # Default: 50 profiles
   npm start

   # Specify number of profiles (1-100)
   npm start -- --max-results 20
   npm start -- -n 75
   ```

   **CLI Options:**
   - `-n, --max-results <number>`: Maximum number of profiles to return (1-100, default: 50)

3. Check the results in the `output/` directory:
   ```
   output/linkedin-profiles-2026-01-13T12-30-45-123Z.json
   ```

## Output Format

The JSON output includes:

```json
{
  "searchCriteria": {
    "jobTitle": "Software Engineer",
    "location": "vancouver",
    "skills": ["python", "javascript", "react", "next.js"],
    "seniorityLevel": "senior",
    "educationLevel": "bachelors",
    "targetCompanies": ["Meta", "Google"],
    "excludeSeniority": false
  },
  "query": "\"Software Engineer\" \"vancouver python javascript...\"",
  "timestamp": "2026-01-13T12:30:45.123Z",
  "totalResults": 50,
  "profiles": [
    {
      "name": "John Doe",
      "title": "Senior Software Engineer",
      "company": "Tech Corp",
      "location": "Vancouver, BC",
      "skills": ["python", "javascript", "react"],
      "education": "Bachelor's in Computer Science",
      "aiSummary": "Senior Software Engineer with 6+ years at Tech Corp. Strong expertise in Python, JavaScript, and React. Bachelor's degree in CS. Vancouver-based with experience building scalable web applications.",
      "url": "https://ca.linkedin.com/in/johndoe",
      "snippet": "...",
      "rawResult": { ... }
    }
  ]
}
```

## Project Structure

```
recruit-em-clone/
├── src/
│   ├── index.ts           # Main CLI entry point
│   ├── analyzer.ts        # Groq job posting analyzer
│   ├── queryBuilder.ts    # Google Custom Search query builder
│   ├── search.ts          # Google Custom Search API integration
│   ├── parser.ts          # LinkedIn profile parser
│   ├── summarizer.ts      # Groq profile summarizer
│   ├── exporter.ts        # JSON export functionality
│   ├── events.ts          # Event emitter for CLI streaming
│   └── types.ts           # TypeScript type definitions
├── output/                # JSON export directory
├── jobposting.txt         # Input job posting
├── .env                   # API keys (not committed)
├── .env.example           # Environment template
├── package.json
├── tsconfig.json
└── README.md
```

## API Limits

- **Google Custom Search API**:
  - Free tier: 100 queries/day
  - Max 10 results per request
  - Max 100 results total per query

- **Groq API**:
  - Check current limits at https://console.groq.com/

## Customization

### Change Max Results

Use the CLI argument:
```bash
npm start -- --max-results 100
```

Or set a different default by editing `src/index.ts`:
```typescript
function parseArgs(): { maxResults: number } {
  let maxResults = 50; // Change this default value
  // ...
}
```

### LinkedIn URL Exclusions (Hard-Coded)

The following LinkedIn URL patterns are automatically excluded to ensure only candidate profiles are returned:
- `/dir/*` - Alphabetical member directories
- `/jobs/*` - Job postings
- `/posts/*` - Status updates/articles
- `/company/*` - Company profile pages
- `/groups/*` - Group discussion pages
- `/pulse/*` - Blog posts

These are hard-coded in `src/queryBuilder.ts` and applied to all searches.

### Add More Country Codes

Edit `src/queryBuilder.ts`:
```typescript
const COUNTRY_CODES: { [key: string]: string } = {
  vancouver: 'ca',
  toronto: 'ca',
  // Add more cities and their country codes
};
```

### Modify Education Keywords

Edit `src/queryBuilder.ts`:
```typescript
const EDUCATION_KEYWORDS = {
  bachelors: ['bachelor', 'bachelors', 'bsc', 'ba'],
  masters: ['masters', 'mba', 'master', 'msc'],
  phd: ['phd', 'doctorate', 'doctoral'],
};
```

## Troubleshooting

### "Missing GOOGLE_API_KEY or GOOGLE_CSE_ID"
- Make sure your `.env` file exists and contains valid API keys
- Check that the keys are not wrapped in quotes

### "Rate limit exceeded"
- You've hit the Google API daily limit (100 queries)
- Wait until the next day or upgrade to a paid plan

### "Groq API Error"
- Check your Groq API key is valid
- Verify your account has available credits

### Empty Results
- Try adjusting the search criteria in `jobposting.txt`
- Check if your Google Custom Search Engine is configured correctly
- Verify it's set to search the entire web, not just specific sites

## Development

### Run in Development Mode
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Type Check
```bash
npx tsc --noEmit
```

## Technologies Used

- **TypeScript**: Type-safe JavaScript
- **Groq SDK**: AI-powered job posting analysis
- **Google Custom Search API**: LinkedIn profile discovery
- **Node.js**: Runtime environment

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## Acknowledgments

- Inspired by the original Recruit'em tool
- Built with Groq's powerful LLM API
- Uses Google Custom Search for LinkedIn profile discovery
