CREATE TABLE learners (
  id text PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL,
  hash text NOT NULL, salt text NOT NULL, paid integer NOT NULL DEFAULT 0 CHECK (paid IN (0, 1)),
  checkout text, seal text UNIQUE, issued text, created_at text NOT NULL
);
CREATE TABLE guild_payments (
  learner text PRIMARY KEY REFERENCES learners, amount_cents integer NOT NULL,
  invoice_paid_at text, event_at text, confirmed_at text NOT NULL
);
CREATE TABLE failed_checkouts (session text PRIMARY KEY);
CREATE TABLE recovery (learner text PRIMARY KEY REFERENCES learners, digest text UNIQUE NOT NULL, expires bigint NOT NULL);
CREATE TABLE sessions (token text PRIMARY KEY, learner text NOT NULL REFERENCES learners, expires bigint NOT NULL);
CREATE INDEX session_learner ON sessions(learner);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE progress (
  learner text REFERENCES learners, quest integer, completed_at text, PRIMARY KEY (learner, quest)
);
CREATE TABLE quest_deaths (
  learner text REFERENCES learners, quest integer NOT NULL, event text, died_at bigint NOT NULL,
  PRIMARY KEY (learner, event)
);
CREATE INDEX recent_deaths ON quest_deaths(learner, quest, died_at DESC);

CREATE TABLE guild_invoice_emails (
  invoice text PRIMARY KEY, recipient text, number text, pdf text,
  retry_at bigint NOT NULL DEFAULT 0, sent_at bigint
);
CREATE TABLE guild_welcomes (
  learner text PRIMARY KEY REFERENCES learners, retry_at bigint NOT NULL DEFAULT 0, sent_at bigint
);
CREATE FUNCTION queue_guild_welcome() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO guild_welcomes(learner) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER queue_guild_welcome AFTER UPDATE OF paid ON learners
  FOR EACH ROW WHEN (OLD.paid = 0 AND NEW.paid = 1) EXECUTE FUNCTION queue_guild_welcome();
CREATE TABLE completion_emails (
  learner text PRIMARY KEY REFERENCES learners, retry_at bigint NOT NULL DEFAULT 0, sent_at bigint
);
CREATE TABLE login_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner text NOT NULL REFERENCES learners, occurred_at text NOT NULL
);
CREATE TABLE visitor_events (id text PRIMARY KEY, visitor text NOT NULL, page text NOT NULL, occurred_at text NOT NULL);
CREATE TABLE campaign_events (
  journey text NOT NULL, campaign text NOT NULL, source text NOT NULL,
  content text NOT NULL, stage text NOT NULL, occurred_at text NOT NULL,
  PRIMARY KEY (journey, stage)
);
CREATE INDEX campaign_events_date ON campaign_events(occurred_at);
CREATE INDEX visitor_events_date ON visitor_events(occurred_at);
CREATE TABLE bug_reports (id text PRIMARY KEY, message text NOT NULL, email text, created_at text NOT NULL);
CREATE INDEX login_events_learner_date ON login_events(learner, occurred_at);
CREATE TABLE raven_riddles (id text PRIMARY KEY, answer integer NOT NULL, expires bigint NOT NULL);
CREATE INDEX raven_riddle_expiry ON raven_riddles(expires);

CREATE TABLE owner_passkey (
  slot integer PRIMARY KEY CHECK (slot = 1), revision text NOT NULL, setup text,
  expires bigint, credential text, public_key bytea, counter bigint, rp_id text
);
CREATE TABLE owner_challenges (
  id text PRIMARY KEY, challenge text NOT NULL, revision text NOT NULL, expires bigint NOT NULL
);
CREATE TABLE owner_audit (
  id text PRIMARY KEY, event text NOT NULL, occurred_at bigint NOT NULL,
  occurrences integer NOT NULL DEFAULT 1, retry_at bigint, sent_at bigint
);
CREATE INDEX owner_alerts ON owner_audit(retry_at) WHERE retry_at IS NOT NULL;
CREATE TABLE admin_sessions (token text PRIMARY KEY, expires bigint NOT NULL, idle_until bigint NOT NULL);
