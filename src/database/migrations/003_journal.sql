-- Preserve the actual text and measurements at the time of each successful attempt.
ALTER TABLE progress ADD COLUMN evidence jsonb;
