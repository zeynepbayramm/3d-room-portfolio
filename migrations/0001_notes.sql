-- approved_at is empty while a note waits for Zeynep
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  paper TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  approved_at INTEGER
);
CREATE INDEX notes_approved ON notes (approved_at);

-- counts recent requests against floods; rows are deleted after a day
CREATE TABLE hits (key TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX hits_key ON hits (key, at);
