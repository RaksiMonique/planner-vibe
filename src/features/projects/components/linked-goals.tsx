import Link from 'next/link';
import { Link2Icon, PlusIcon, Unlink2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GoalFormDialog } from '@/features/goals/components/goal-form-dialog';
import type { GoalOption, GoalRow } from '@/features/goals/queries';
import { HORIZON_LABELS } from '@/features/goals/schema';
import { ChoiceSelect } from '@/features/life-segments/components/choice-select';
import type { SegmentRef } from '@/features/life-segments/types';
import { linkGoalAction, unlinkGoalAction } from '../actions';
import type { ProjectOption } from '../queries';

export type SupportedGoal = {
  goal: GoalRow;
  /** The linked goal this one sits above; null when the project is linked to it directly. */
  via: { id: string; title: string } | null;
};

/**
 * The goals one project supports: link an existing goal, unlink one, or
 * create a new goal with this project already ticked, so it is linked on save.
 * A goal above a linked one is listed too, named after the goal it comes
 * through, and is unlinked there (inherited-links.ts). `projectOptions` must
 * include this project, whatever its status.
 */
export function LinkedGoals({
  projectId,
  lifeSegmentId,
  linked,
  options,
  segments,
  projectOptions,
}: {
  projectId: string;
  lifeSegmentId: string;
  linked: SupportedGoal[];
  options: GoalOption[];
  segments: SegmentRef[];
  projectOptions: ProjectOption[];
}) {
  const available = options.filter((o) => !linked.some((l) => l.goal.id === o.id));
  return (
    <div className="flex flex-col gap-3">
      {linked.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          This project is not linked to a goal yet. Link one below or start a new one.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {linked.map(({ goal: g, via }) => (
            <li
              key={g.id}
              data-slot="linked-goal"
              className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <Link href={`/goals/${g.id}`} className="link truncate">
                  {g.title}
                </Link>
                {via && (
                  <span className="text-muted-foreground truncate text-xs">
                    through{' '}
                    <Link href={`/goals/${via.id}`} className="link">
                      {via.title}
                    </Link>
                  </span>
                )}
              </span>
              <span className="text-muted-foreground text-xs">{HORIZON_LABELS[g.horizon]}</span>
              {via ? (
                <span className="size-6" aria-hidden />
              ) : (
                <form action={unlinkGoalAction}>
                  <input type="hidden" name="goalId" value={g.id} />
                  <input type="hidden" name="projectId" value={projectId} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Unlink ${g.title}`}
                  >
                    <Unlink2Icon />
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        {available.length > 0 ? (
          <form action={linkGoalAction} className="flex min-w-0 flex-1 items-end gap-2">
            <input type="hidden" name="projectId" value={projectId} />
            <div className="min-w-0 flex-1">
              <ChoiceSelect
                name="goalId"
                placeholder="Link a goal"
                options={available.map((o) => ({
                  value: o.id,
                  label: `${o.title} · ${HORIZON_LABELS[o.horizon]}`,
                }))}
                required
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              <Link2Icon data-icon="inline-start" />
              Link
            </Button>
          </form>
        ) : (
          <p className="text-muted-foreground min-w-0 flex-1 text-sm">
            {options.length === 0
              ? 'There are no open goals to link yet.'
              : 'Every open goal is linked already.'}
          </p>
        )}
        <GoalFormDialog
          segments={segments}
          goalOptions={options}
          projectOptions={projectOptions}
          linkedProjectIds={[projectId]}
          defaults={{ lifeSegmentId }}
          variant="outline"
          trigger={
            <>
              <PlusIcon data-icon="inline-start" />
              New goal
            </>
          }
        />
      </div>
    </div>
  );
}
