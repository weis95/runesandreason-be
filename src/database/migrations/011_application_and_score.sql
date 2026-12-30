-- A choice index belongs to either the original question or its boss application.
-- Existing answers used the original choices, including the old shuffled boss rounds.
ALTER TABLE explanations ADD COLUMN boss smallint CHECK (boss IN (5,28,43,58,73,88,103));

-- A newly graded quest is worth one point, regardless of the personal mark.
-- Leave older scores and non-quest awards (overnight errands) unattributed.
ALTER TABLE board_points ADD COLUMN quest smallint
  CHECK (quest IS NULL OR (quest BETWEEN 0 AND 103 AND points = 1));
CREATE UNIQUE INDEX board_quest_once ON board_points (learner, quest) WHERE quest IS NOT NULL;
