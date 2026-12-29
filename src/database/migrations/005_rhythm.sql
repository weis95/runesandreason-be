-- Daily watch, banked embers, spaced review and the opt-in reminder for each learner.
ALTER TABLE learners ADD COLUMN rhythm jsonb NOT NULL DEFAULT '{}'::jsonb;
-- At most one reminder per learner per day; the row is the delivery job and its receipt.
CREATE TABLE watch_reminders (
  learner text NOT NULL REFERENCES learners ON DELETE CASCADE,
  day text NOT NULL,
  template smallint NOT NULL,
  retry_at bigint NOT NULL DEFAULT 0,
  sent_at bigint,
  PRIMARY KEY (learner, day)
);
CREATE INDEX watch_reminders_due ON watch_reminders(retry_at) WHERE sent_at IS NULL;
-- Weekly guild totals read completions by date.
CREATE INDEX progress_completed ON progress(completed_at);
