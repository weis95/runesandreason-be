-- Store the content index, independent of the order displayed to each player.
-- Older verdicts predate choice tracking and cannot be reconstructed.
ALTER TABLE explanations ADD COLUMN choice smallint CHECK (choice BETWEEN 0 AND 2);
