-- "Why did that work?" answers. One row per quest per player: the first answer is the one
-- that counts toward rewards, and wrong answers mark a principle the player confuses.
CREATE TABLE explanations (
  learner text NOT NULL REFERENCES learners ON DELETE CASCADE,
  quest smallint NOT NULL CHECK (quest BETWEEN 0 AND 103),
  correct boolean NOT NULL,
  -- Wrong answers since the last right one; reset when the player explains it correctly.
  misses smallint NOT NULL DEFAULT 0,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner, quest)
);
CREATE INDEX explanations_weak ON explanations(learner) WHERE misses > 0;
