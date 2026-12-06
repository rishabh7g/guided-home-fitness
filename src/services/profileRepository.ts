import type { WorkoutProfile, WorkoutProfileSummary } from '../types/workout';
import { resolveAssetUrl } from '../utils/assets';

/**
 * Profile data access seam.
 * Currently fetches static precached JSON files for offline-first KISS operation.
 * Future access control (PIN, magic link, or authenticated API) plugs in here
 * without requiring changes to the workout engine or UI screens.
 */
export async function listProfiles(): Promise<WorkoutProfileSummary[]> {
  const response = await fetch(resolveAssetUrl('data/profiles/index.json'));
  if (!response.ok) {
    throw new Error(`Failed to load profiles index (${response.status})`);
  }
  return (await response.json()) as WorkoutProfileSummary[];
}

export async function getProfile(profileId: string): Promise<WorkoutProfile> {
  const safeId = encodeURIComponent(profileId);
  const response = await fetch(resolveAssetUrl(`data/profiles/${safeId}.json`));
  if (!response.ok) {
    throw new Error(`Failed to load profile "${profileId}" (${response.status})`);
  }
  return (await response.json()) as WorkoutProfile;
}
