-- Opt-in public name for the weekly board. NULL means the player is not listed.
ALTER TABLE learners ADD COLUMN board_name text UNIQUE CHECK (char_length(board_name) BETWEEN 3 AND 20);
-- One row per server-graded gain: a new star or a raised mark.
CREATE TABLE board_points (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner text NOT NULL REFERENCES learners ON DELETE CASCADE,
  points smallint NOT NULL CHECK (points BETWEEN 1 AND 4),
  earned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX board_points_week ON board_points(earned_at, learner);
