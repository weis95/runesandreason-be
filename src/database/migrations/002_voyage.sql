-- Campaign choices and successful dispatches are part of the learner's save.
ALTER TABLE learners ADD COLUMN voyage jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE progress ADD COLUMN moves integer[];
