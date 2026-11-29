import 'server-only';
import { and, asc, eq, gte, inArray, isNull, lte } from 'drizzle-orm';
import { db } from '@/db';
import {
  courses,
  lifeSegments,
  routineCompletions,
  routineSteps,
  routines,
  subjects,
} from '@/db/schema';
import { segmentRefColumns } from '@/features/life-segments/queries';
import type { SegmentRef } from '@/features/life-segments/types';
import { getPreferences } from '@/features/settings/service';
import { isDueOn } from './schedule';

export type Routine = typeof routines.$inferSelect;
export type RoutineStep = typeof routineSteps.$inferSelect;
export type RoutineCompletion = typeof routineCompletions.$inferSelect;
export type RoutineRow = Routine & {
  segment: SegmentRef;
  steps: RoutineStep[];
  /** What a study routine belongs to, by name. */
  course: { id: string; title: string } | null;
  subject: { id: string; name: string } | null;
};

export type RoutineFilters = {
  includeTemplates?: boolean;
  kind?: Routine['kind'];
  courseId?: string;
  subjectId?: string;
};

export async function listRoutines(
  userId: string,
  opts: RoutineFilters = {}
): Promise<RoutineRow[]> {
  const conds = [eq(routines.userId, userId), isNull(routines.deletedAt)];
  if (!opts.includeTemplates) conds.push(eq(routines.isTemplate, false));
  if (opts.kind) conds.push(eq(routines.kind, opts.kind));
  if (opts.courseId) conds.push(eq(routines.courseId, opts.courseId));
  if (opts.subjectId) conds.push(eq(routines.subjectId, opts.subjectId));
  const rows = await db
    .select({
      routine: routines,
      segment: segmentRefColumns,
      courseTitle: courses.title,
      subjectName: subjects.name,
    })
    .from(routines)
    .innerJoin(lifeSegments, eq(routines.lifeSegmentId, lifeSegments.id))
    .leftJoin(courses, eq(routines.courseId, courses.id))
    .leftJoin(subjects, eq(routines.subjectId, subjects.id))
    .where(and(...conds))
    .orderBy(asc(routines.kind), asc(routines.createdAt));
  if (rows.length === 0) return [];
  const steps = await db
    .select()
    .from(routineSteps)
    .where(
      inArray(
        routineSteps.routineId,
        rows.map((r) => r.routine.id)
      )
    )
    .orderBy(asc(routineSteps.sortOrder), asc(routineSteps.createdAt));
  return rows.map((r) => ({
    ...r.routine,
    segment: r.segment,
    steps: steps.filter((s) => s.routineId === r.routine.id),
    course:
      r.routine.courseId && r.courseTitle ? { id: r.routine.courseId, title: r.courseTitle } : null,
    subject:
      r.routine.subjectId && r.subjectName
        ? { id: r.routine.subjectId, name: r.subjectName }
        : null,
  }));
}

/** Live routines that run on a yyyy-MM-dd date, by their own cadence. */
export async function listRoutinesDueOn(
  userId: string,
  dateKey: string,
  opts: RoutineFilters = {}
): Promise<RoutineRow[]> {
  const [all, prefs] = await Promise.all([listRoutines(userId, opts), getPreferences(userId)]);
  return all.filter((r) => isDueOn(r, dateKey, prefs.weekStartsOn));
}

/** Completions with yyyy-MM-dd dates in [fromKey, toKey], inclusive. */
export async function listCompletionsBetween(
  userId: string,
  fromKey: string,
  toKey: string
): Promise<RoutineCompletion[]> {
  return db
    .select()
    .from(routineCompletions)
    .where(
      and(
        eq(routineCompletions.userId, userId),
        gte(routineCompletions.date, fromKey),
        lte(routineCompletions.date, toKey)
      )
    )
    .orderBy(asc(routineCompletions.date));
}

// ── Today's routines with their completion rows ───────────────────────────────

export type RoutineDay = RoutineRow & { completion: RoutineCompletion | null };

/** Routines due on `dateKey`, with that day's completion row if any. */
export async function listRoutinesWithCompletions(
  userId: string,
  dateKey: string,
  opts: RoutineFilters = {}
): Promise<RoutineDay[]> {
  const scheduled = await listRoutinesDueOn(userId, dateKey, opts);
  if (scheduled.length === 0) return [];
  const completions = await listCompletionsBetween(userId, dateKey, dateKey);
  return scheduled.map((r) => ({
    ...r,
    completion: completions.find((c) => c.routineId === r.id) ?? null,
  }));
}
