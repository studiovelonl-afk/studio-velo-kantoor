CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  titel TEXT NOT NULL,
  afdeling TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  prioriteit TEXT NOT NULL DEFAULT 'middel',
  aangemaakt_op TEXT NOT NULL,
  bijgewerkt_op TEXT NOT NULL
);
