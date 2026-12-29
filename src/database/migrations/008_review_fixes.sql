-- When a quest's mark first reached gold. Embers rekindle only from gold earned that day.
ALTER TABLE progress ADD COLUMN gold_at timestamptz;
UPDATE progress SET gold_at=now() WHERE mark>=3;
-- Board names are unique regardless of case; the API stores them NFKC-normalized.
CREATE UNIQUE INDEX learners_board_name_ci ON learners (lower(board_name)) WHERE board_name IS NOT NULL;
-- Reminder queueing reads only opted-in players.
CREATE INDEX learners_reminders ON learners (id) WHERE (rhythm->>'remind')::boolean IS TRUE;
