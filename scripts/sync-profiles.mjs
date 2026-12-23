import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(__dirname, '..');
const DIARY_ROOT =
  process.env.WORKOUT_DIARY_PATH || '/Users/rrish/Documents/Creative/Workout_Diary';

const CLIENTS_DIR = resolve(DIARY_ROOT, '05 - Coaching & Programs/individual_clients');
const PUBLIC_PROFILES_DIR = resolve(APP_ROOT, 'public/data/profiles');
const PUBLIC_IMAGES_DIR = resolve(APP_ROOT, 'public/images/exercises');

function toKebabFilename(originalPath) {
  const ext = extname(originalPath).toLowerCase();
  const stem = basename(originalPath, extname(originalPath))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${stem}${ext}`;
}

function normalizeExercises(exercises, profileId, dayId) {
  return exercises.map((ex) => {
    if (!ex.id || !ex.name || !ex.phase || !ex.position || !Array.isArray(ex.steps)) {
      throw new Error(`Invalid exercise in profile ${profileId}, day ${dayId}`);
    }

    for (const step of ex.steps) {
      if (step.type === 'time' && !(step.durationSec > 0)) {
        throw new Error(`Timed step missing positive durationSec in ${profileId}/${ex.id}`);
      }
      if (step.type === 'reps' && !step.repsLabel) {
        throw new Error(`Rep step missing repsLabel in ${profileId}/${ex.id}`);
      }
    }

    const normalizedImages = (ex.images ?? []).map((imgPath) => {
      if (imgPath.startsWith('images/exercises/')) {
        const existing = resolve(APP_ROOT, 'public', imgPath);
        if (!existsSync(existing)) {
          throw new Error(`Referenced public image not found: ${existing}`);
        }
        return imgPath;
      }

      const sourceImage = resolve(DIARY_ROOT, imgPath);
      if (!existsSync(sourceImage)) {
        throw new Error(`Missing source image "${sourceImage}" referenced by ${profileId}/${ex.id}`);
      }

      const kebabName = toKebabFilename(sourceImage);
      const destImage = resolve(PUBLIC_IMAGES_DIR, kebabName);
      copyFileSync(sourceImage, destImage);
      return `images/exercises/${kebabName}`;
    });

    return {
      ...ex,
      ...(typeof ex.optional === 'boolean' ? { optional: ex.optional } : {}),
      images: normalizedImages,
    };
  });
}

if (!existsSync(CLIENTS_DIR)) {
  console.log(`Workout_Diary not found at ${CLIENTS_DIR}; keeping existing public/data/profiles.`);
  process.exit(0);
}

const clientFolders = readdirSync(CLIENTS_DIR, { withFileTypes: true }).filter((entry) =>
  entry.isDirectory()
);

const profileFiles = clientFolders
  .map((folder) => resolve(CLIENTS_DIR, folder.name, 'profile.json'))
  .filter((filePath) => existsSync(filePath));

if (profileFiles.length === 0) {
  console.log(
    `No profile.json files found under ${CLIENTS_DIR}; keeping existing public/data/profiles.`
  );
  process.exit(0);
}

rmSync(PUBLIC_PROFILES_DIR, { recursive: true, force: true });
mkdirSync(PUBLIC_PROFILES_DIR, { recursive: true });
mkdirSync(PUBLIC_IMAGES_DIR, { recursive: true });

const summaries = [];
const seenIds = new Set();

for (const profileFile of profileFiles) {
  const raw = readFileSync(profileFile, 'utf8');
  const profile = JSON.parse(raw);

  if (!profile.id || !profile.name || !profile.avatarInitials || !Array.isArray(profile.days)) {
    throw new Error(`Invalid profile schema in ${profileFile}`);
  }
  if (seenIds.has(profile.id)) {
    throw new Error(`Duplicate profile id "${profile.id}" in ${profileFile}`);
  }
  seenIds.add(profile.id);

  const isDaily = profile.scheduleMode === 'daily';

  const normalizedDays = profile.days.map((day) => {
    if (!day.id || !Array.isArray(day.exercises)) {
      throw new Error(`Invalid day in profile ${profile.id}`);
    }

    if (isDaily) {
      if (day.exercises.length < 1) {
        throw new Error(`Daily profile ${profile.id} day ${day.id} must have at least 1 exercise`);
      }
    } else {
      const mainCount = day.exercises.filter((ex) => ex.phase === 'main').length;
      if (mainCount !== 4) {
        throw new Error(
          `Profile ${profile.id} day ${day.id} must have 4 main exercises (found ${mainCount})`
        );
      }
    }

    return {
      ...day,
      exercises: normalizeExercises(day.exercises, profile.id, day.id),
    };
  });

  let normalizedQuickCooldownDay;
  if (profile.quickCooldownDay) {
    if (!profile.quickCooldownDay.id || !Array.isArray(profile.quickCooldownDay.exercises)) {
      throw new Error(`Invalid quickCooldownDay in profile ${profile.id}`);
    }
    if (profile.quickCooldownDay.exercises.length < 1) {
      throw new Error(`Profile ${profile.id} quickCooldownDay must have at least 1 exercise`);
    }
    normalizedQuickCooldownDay = {
      ...profile.quickCooldownDay,
      exercises: normalizeExercises(
        profile.quickCooldownDay.exercises,
        profile.id,
        profile.quickCooldownDay.id
      ),
    };
  }

  const normalizedProfile = {
    id: profile.id,
    name: profile.name,
    avatarInitials: profile.avatarInitials,
    tagline: profile.tagline ?? `${normalizedDays.length} Workout Days`,
    daysCount: normalizedDays.length,
    ...(profile.scheduleMode ? { scheduleMode: profile.scheduleMode } : {}),
    ...(profile.weeklySchedule ? { weeklySchedule: profile.weeklySchedule } : {}),
    ...(typeof profile.allowReorder === 'boolean' ? { allowReorder: profile.allowReorder } : {}),
    ...(profile.completeNote ? { completeNote: profile.completeNote } : {}),
    ...(normalizedQuickCooldownDay ? { quickCooldownDay: normalizedQuickCooldownDay } : {}),
    days: normalizedDays,
  };

  if (normalizedProfile.scheduleMode === 'weekday') {
    const weekdays = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ];
    const validIds = new Set(normalizedDays.map((d) => d.id));
    for (const dayName of weekdays) {
      const target = normalizedProfile.weeklySchedule?.[dayName];
      if (!target || (target !== 'rest' && !validIds.has(target))) {
        throw new Error(
          `Profile ${profile.id} weeklySchedule.${dayName} ("${target}") must be "rest" or a valid day id`
        );
      }
    }
  }

  writeFileSync(
    resolve(PUBLIC_PROFILES_DIR, `${profile.id}.json`),
    `${JSON.stringify(normalizedProfile, null, 2)}\n`
  );

  summaries.push({
    id: normalizedProfile.id,
    name: normalizedProfile.name,
    avatarInitials: normalizedProfile.avatarInitials,
    tagline: normalizedProfile.tagline,
    daysCount: normalizedProfile.daysCount,
  });
}

summaries.sort((a, b) => a.name.localeCompare(b.name));

writeFileSync(
  resolve(PUBLIC_PROFILES_DIR, 'index.json'),
  `${JSON.stringify(summaries, null, 2)}\n`
);

console.log(`Synced ${summaries.length} profile(s): ${summaries.map((s) => s.id).join(', ')}`);
