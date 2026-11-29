import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { PlusIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { SegmentDot } from '@/components/shared/segment-badge';
import { listHabits } from '@/features/habits/queries';
import type { SegmentRef } from '@/features/life-segments/types';
import { getPreferences } from '@/features/settings/service';
import { listStudyTargets } from '@/features/study/queries';
import { toDateKey, todayInZone } from '@/lib/dates';
import { listCompletionsBetween, listRoutines } from '../queries';
import { describeSchedule, isDueOn, nextDueOn } from '../schedule';
import { RoutineChecklist } from './routine-checklist';
import { RoutineFormDialog } from './routine-form-dialog';

/**
 * The study routines of one course or subject, or every study routine: each
 * is a scheduled set of study tasks (its steps) that comes round on its own
 * cadence and resets each time, so a missed day never rolls over
 * (instructions.md 8.3). Today's are ticked off here; the rest say when they
 * are next due.
 */
export async function StudySchedule({
  userId,
  segments,
  match,
  defaultSegmentId,
  title = 'Study schedule',
  emptyText,
}: {
  userId: string;
  segments: SegmentRef[];
  match: { courseId: string } | { subjectId: string } | { all: true };
  defaultSegmentId?: string;
  title?: string;
  emptyText: string;
}) {
  const prefs = await getPreferences(userId);
  const todayKey = toDateKey(todayInZone(prefs.timeZone));
  const filters =
    'courseId' in match
      ? { courseId: match.courseId }
      : 'subjectId' in match
        ? { subjectId: match.subjectId }
        : {};
  const [routines, completions, habits, studyOptions] = await Promise.all([
    listRoutines(userId, { kind: 'study', ...filters }),
    listCompletionsBetween(userId, todayKey, todayKey),
    listHabits(userId),
    listStudyTargets(userId),
  ]);
  const habitOptions = habits.map((h) => ({ id: h.id, name: h.name }));
  const defaultStudyTarget =
    'courseId' in match
      ? `course:${match.courseId}`
      : 'subjectId' in match
        ? `subject:${match.subjectId}`
        : undefined;

  return (
    <section className="flex flex-col gap-3" data-slot="study-schedule">
      <div className="flex items-center gap-2">
        <h3 className="font-heading text-xl">{title}</h3>
        <span className="ml-auto">
          <RoutineFormDialog
            segments={segments}
            habitOptions={habitOptions}
            studyOptions={studyOptions}
            defaultSegmentId={defaultSegmentId}
            defaultKind="study"
            defaultStudyTarget={defaultStudyTarget}
            variant="outline"
            size="xs"
            trigger={
              <>
                <PlusIcon data-icon="inline-start" />
                Study routine
              </>
            }
          />
        </span>
      </div>
      <Card size="sm">
        <CardContent>
          {routines.length === 0 ? (
            <p className="text-muted-foreground text-sm">{emptyText}</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {routines.map((r) => {
                const dueToday = isDueOn(r, todayKey, prefs.weekStartsOn);
                const next = dueToday ? todayKey : nextDueOn(r, todayKey, prefs.weekStartsOn);
                const completedIds =
                  completions.find((c) => c.routineId === r.id)?.completedStepIds ?? [];
                const belongsTo = r.course?.title ?? r.subject?.name;
                return (
                  <li key={r.id} className="flex flex-col gap-1.5" data-slot="study-routine">
                    <div className="flex items-baseline gap-2">
                      <SegmentDot accent={r.segment.accent} className="size-2" />
                      <Link href="/routines" className="link min-w-0 truncate text-sm font-medium">
                        {r.name}
                      </Link>
                      <span className="text-muted-foreground min-w-0 truncate text-xs">
                        {describeSchedule(r)}
                        {!('courseId' in match) && belongsTo && ` · ${belongsTo}`}
                      </span>
                    </div>
                    {dueToday ? (
                      <RoutineChecklist
                        key={`${r.id}:${todayKey}:${completedIds.join(',')}`}
                        routineId={r.id}
                        routineName={r.name}
                        dateKey={todayKey}
                        steps={r.steps}
                        completedStepIds={completedIds}
                        compact
                      />
                    ) : (
                      <p className="text-muted-foreground pl-4 text-xs">
                        {r.steps.length} step{r.steps.length === 1 ? '' : 's'} ·{' '}
                        {next ? `next ${format(parseISO(next), 'EEE d MMM')}` : 'not scheduled'}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
