ALTER TYPE "planner"."routine_kind" ADD VALUE 'study';--> statement-breakpoint
ALTER TABLE "planner"."routines" ADD COLUMN "course_id" uuid;--> statement-breakpoint
ALTER TABLE "planner"."routines" ADD COLUMN "subject_id" uuid;--> statement-breakpoint
ALTER TABLE "planner"."routines" ADD CONSTRAINT "routines_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "planner"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planner"."routines" ADD CONSTRAINT "routines_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "planner"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "routines_course_idx" ON "planner"."routines" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "routines_subject_idx" ON "planner"."routines" USING btree ("subject_id");