import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { planner } from './_schema';
import { softDelete, timestamps, searchColumn } from './_columns';
import { ownerPolicies } from './_policies';
import { bibleStudies, readingPlans } from './faith';
import { courses, subjects } from './learning';
import { accentEnum, lifeSegments } from './organisation';
import { goals, projects, tasks } from './planning';
import { ownerId } from './profiles';
import { events, timeBlocks } from './scheduling';

export const habitFrequencyEnum = planner.enum('habit_frequency', ['daily', 'weekly', 'monthly']);
export const routineKindEnum = planner.enum('routine_kind', [
  'morning',
  'evening',
  'custom',
  'skincare',
  'haircare',
  'study',
]);

/**
 * A habit describes what should happen; a check-in records what happened (5.4).
 * `details` says how it goes (where to start, what counts), and at most one of
 * the link columns names the thing the habit serves, so the habit can show
 * what to do next when its time comes (8.2).
 */
export const habits = planner.table(
  'habits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    lifeSegmentId: uuid('life_segment_id')
      .notNull()
      .references(() => lifeSegments.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    frequency: habitFrequencyEnum('frequency').notNull().default('daily'),
    // Times per frequency period.
    target: smallint('target').notNull().default(1),
    accent: accentEnum('accent'),
    reminderTime: time('reminder_time'),
    details: text('details'),
    /** The personal reason for the habit; shown on its page and when it slips. */
    why: text('why'),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    bibleStudyId: uuid('bible_study_id').references(() => bibleStudies.id, {
      onDelete: 'set null',
    }),
    readingPlanId: uuid('reading_plan_id').references(() => readingPlans.id, {
      onDelete: 'set null',
    }),
    routineId: uuid('routine_id').references((): AnyPgColumn => routines.id, {
      onDelete: 'set null',
    }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    ...softDelete(),
    search: searchColumn(['name']),
    ...timestamps(),
  },
  (t) => [
    index('habits_search_idx').using('gin', t.search),
    index('habits_user_segment_idx').on(t.userId, t.lifeSegmentId),
    ...ownerPolicies('habits'),
  ]
);

export const habitCheckIns = planner.table(
  'habit_check_ins',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    // Local calendar date in the user's time zone (5.4).
    date: date('date').notNull(),
    value: smallint('value').notNull().default(1),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('habit_check_ins_habit_date_idx').on(t.habitId, t.date),
    index('habit_check_ins_user_date_idx').on(t.userId, t.date),
    ...ownerPolicies('habit_check_ins'),
  ]
);

/** One thing to do the next time a habit's time comes; ticked off in order (8.2). */
export const habitPlanItems = planner.table(
  'habit_plan_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    /** Optional day this is meant for; undated items simply queue in order. */
    plannedDate: date('planned_date'),
    sortOrder: integer('sort_order').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    index('habit_plan_items_habit_idx').on(t.habitId, t.sortOrder),
    ...ownerPolicies('habit_plan_items'),
  ]
);

/** How often a routine comes round: on weekdays every N weeks, or on one day of the month every N months. */
export const routineFrequencyEnum = planner.enum('routine_frequency', ['weekly', 'monthly']);

export const routines = planner.table(
  'routines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    lifeSegmentId: uuid('life_segment_id')
      .notNull()
      .references(() => lifeSegments.id, { onDelete: 'restrict' }),
    kind: routineKindEnum('kind').notNull().default('custom'),
    name: text('name').notNull(),
    /** A study routine belongs to a course or a subject (8.3): its steps are that day's study tasks. */
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'set null' }),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    frequency: routineFrequencyEnum('frequency').notNull().default('weekly'),
    /** Every N weeks or months; 1 is every time. */
    interval: integer('interval').notNull().default(1),
    /** First day the routine runs: anchors every-N-weeks counting and the day of the month. */
    startsOn: date('starts_on'),
    // 0 = Sunday … 6 = Saturday. Different days can run different routines.
    daysOfWeek: jsonb('days_of_week').$type<number[]>().notNull().default([0, 1, 2, 3, 4, 5, 6]),
    // A routine with an appointment: the time, length and place of each run, mirrored
    // into a recurring calendar Event (`eventId`) so it shows wherever events do.
    appointmentTime: text('appointment_time'),
    appointmentMinutes: integer('appointment_minutes'),
    location: text('location'),
    eventId: uuid('event_id').references(() => events.id, { onDelete: 'set null' }),
    isTemplate: boolean('is_template').notNull().default(false),
    ...softDelete(),
    search: searchColumn(['name']),
    ...timestamps(),
  },
  (t) => [
    index('routines_search_idx').using('gin', t.search),
    index('routines_user_kind_idx').on(t.userId, t.kind),
    index('routines_event_idx').on(t.eventId),
    index('routines_course_idx').on(t.courseId),
    index('routines_subject_idx').on(t.subjectId),
    ...ownerPolicies('routines'),
  ]
);

export const routineSteps = planner.table(
  'routine_steps',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
    title: text('title').notNull(),
    // Completing a step linked to a habit records the habit check-in (7.7).
    habitId: uuid('habit_id').references(() => habits.id, { onDelete: 'set null' }),
    durationMinutes: integer('duration_minutes'),
    ...timestamps(),
  },
  (t) => [
    index('routine_steps_routine_idx').on(t.routineId, t.sortOrder),
    ...ownerPolicies('routine_steps'),
  ]
);

export const routineCompletions = planner.table(
  'routine_completions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    completedStepIds: jsonb('completed_step_ids').$type<string[]>().notNull().default([]),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('routine_completions_routine_date_idx').on(t.routineId, t.date),
    ...ownerPolicies('routine_completions'),
  ]
);

export const moodEntries = planner.table(
  'mood_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    lifeSegmentId: uuid('life_segment_id')
      .notNull()
      .references(() => lifeSegments.id, { onDelete: 'restrict' }),
    date: date('date').notNull(),
    // 1–5 scales
    mood: smallint('mood').notNull(),
    energy: smallint('energy').notNull(),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('mood_entries_user_date_idx').on(t.userId, t.date),
    ...ownerPolicies('mood_entries'),
  ]
);

/** Actual time spent; compared against planned `time_blocks`. */
export const timeEntries = planner.table(
  'time_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    lifeSegmentId: uuid('life_segment_id')
      .notNull()
      .references(() => lifeSegments.id, { onDelete: 'restrict' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    timeBlockId: uuid('time_block_id').references(() => timeBlocks.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    durationMinutes: integer('duration_minutes'),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [
    index('time_entries_user_started_idx').on(t.userId, t.startedAt),
    index('time_entries_task_idx').on(t.taskId),
    ...ownerPolicies('time_entries'),
  ]
);

export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitCheckIn = typeof habitCheckIns.$inferSelect;
/**
 * The user's own break ideas. A session that ends offers one at random
 * instead of the scroll reflex; movement breaks suit seated work. A break
 * that is also a habit checks the habit in when taken.
 */
export const breakIdeas = planner.table(
  'break_ideas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    title: text('title').notNull(),
    isMovement: boolean('is_movement').notNull().default(false),
    habitId: uuid('habit_id').references(() => habits.id, { onDelete: 'set null' }),
    sortOrder: integer('sort_order').notNull().default(0),
    ...timestamps(),
  },
  (t) => [index('break_ideas_user_idx').on(t.userId, t.sortOrder), ...ownerPolicies('break_ideas')]
);

export type BreakIdea = typeof breakIdeas.$inferSelect;

export type HabitPlanItem = typeof habitPlanItems.$inferSelect;
export type NewHabitCheckIn = typeof habitCheckIns.$inferInsert;
export type Routine = typeof routines.$inferSelect;
export type NewRoutine = typeof routines.$inferInsert;
export type RoutineStep = typeof routineSteps.$inferSelect;
export type NewRoutineStep = typeof routineSteps.$inferInsert;
export type RoutineCompletion = typeof routineCompletions.$inferSelect;
export type NewRoutineCompletion = typeof routineCompletions.$inferInsert;
export type MoodEntry = typeof moodEntries.$inferSelect;
export type NewMoodEntry = typeof moodEntries.$inferInsert;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type NewTimeEntry = typeof timeEntries.$inferInsert;
