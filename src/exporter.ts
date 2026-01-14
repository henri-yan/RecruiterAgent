/**
 * JSON export functionality
 */

import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import type { ExportData, LinkedInProfile, SearchCriteria } from './types.js';
import type { SearchParameters } from './queryBuilder.js';
import { emitExportComplete, emitError } from './events.js';

/**
 * Export profiles to a timestamped JSON file
 */
export async function exportToJSON(
  profiles: LinkedInProfile[],
  criteria: SearchCriteria,
  searchParams: SearchParameters
): Promise<string> {
  try {
    // Ensure output directory exists
    const outputDir = join(process.cwd(), 'output');
    await mkdir(outputDir, { recursive: true });

    // Generate timestamp-based filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `linkedin-profiles-${timestamp}.json`;
    const filepath = join(outputDir, filename);

    // Prepare export data
    const exportData: ExportData = {
      searchCriteria: criteria,
      searchParameters: searchParams,
      timestamp: new Date().toISOString(),
      totalResults: profiles.length,
      profiles: profiles,
    };

    // Write to file with pretty formatting
    await writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf-8');

    emitExportComplete(filepath);

    return filepath;
  } catch (error) {
    emitError('Failed to export results', error);
    throw error;
  }
}

/**
 * Export profiles to a CSV file (optional future enhancement)
 */
export async function exportToCSV(
  profiles: LinkedInProfile[],
  criteria: SearchCriteria
): Promise<string> {
  try {
    const outputDir = join(process.cwd(), 'output');
    await mkdir(outputDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `linkedin-profiles-${timestamp}.csv`;
    const filepath = join(outputDir, filename);

    // CSV headers
    const headers = ['Name', 'Title', 'Company', 'Location', 'Skills', 'Education', 'URL'];
    const rows: string[][] = [headers];

    // Convert profiles to CSV rows
    for (const profile of profiles) {
      const row = [
        profile.name || '',
        profile.title || '',
        profile.company || '',
        profile.location || '',
        profile.skills?.join('; ') || '',
        profile.education || '',
        profile.url,
      ];
      rows.push(row);
    }

    // Build CSV content
    const csvContent = rows
      .map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    await writeFile(filepath, csvContent, 'utf-8');

    emitExportComplete(filepath);

    return filepath;
  } catch (error) {
    emitError('Failed to export CSV', error);
    throw error;
  }
}
