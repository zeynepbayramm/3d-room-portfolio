-- status: waiting, accepted or declined; at: start of the meeting, in ms since 1970
CREATE TABLE meetings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  zone TEXT NOT NULL,
  at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting'
);
-- one meeting at a time, even when two requests are accepted at the same moment
CREATE UNIQUE INDEX meetings_accepted ON meetings (at) WHERE status = 'accepted';
