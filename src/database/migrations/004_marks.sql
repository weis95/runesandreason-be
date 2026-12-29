-- Best result per quest: 1 bronze, 2 silver, 3 gold, 4 Keeper's Vow. Earlier stars start at bronze.
ALTER TABLE progress ADD COLUMN mark smallint NOT NULL DEFAULT 1 CHECK (mark BETWEEN 1 AND 4);
