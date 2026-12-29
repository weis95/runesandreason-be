-- Familiar errands: one row per errand sent. The finish time is fixed when it starts.
CREATE TABLE familiar_errands (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner text NOT NULL REFERENCES learners ON DELETE CASCADE,
  slot smallint NOT NULL CHECK (slot BETWEEN 0 AND 2),
  errand text NOT NULL,
  choice smallint NOT NULL CHECK (choice BETWEEN 0 AND 2),
  -- Display order of the three options as the player saw them.
  shown smallint[] NOT NULL,
  hours numeric(4, 2) NOT NULL CHECK (hours IN (0.25, 3, 9)),
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  success boolean NOT NULL,
  collected_at timestamptz
);
-- At most one errand in flight or uncollected per familiar.
CREATE UNIQUE INDEX familiar_busy ON familiar_errands(learner, slot) WHERE collected_at IS NULL;
CREATE INDEX familiar_history ON familiar_errands(learner, errand);
-- Optional heads-up when an errand returns, combined with the daily watch email.
CREATE INDEX familiar_due ON familiar_errands(ends_at) WHERE collected_at IS NULL;
