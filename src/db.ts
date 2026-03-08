import Database from "better-sqlite3";

export class PostStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.init();
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS posts (
        post_id INTEGER PRIMARY KEY,
        topic_id INTEGER NOT NULL,
        post_number INTEGER NOT NULL,
        screenshot_path TEXT,
        first_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_topic ON posts(topic_id);
    `);
  }

  hasPost(postId: number): boolean {
    const row = this.db
      .prepare("SELECT 1 FROM posts WHERE post_id = ?")
      .get(postId);
    return !!row;
  }

  insertPost(post: { post_id: number; topic_id: number; post_number: number }) {
    this.db
      .prepare(
        `INSERT OR IGNORE INTO posts (post_id, topic_id, post_number)
         VALUES (@post_id, @topic_id, @post_number)`
      )
      .run(post);
  }

  setScreenshot(postId: number, path: string) {
    this.db
      .prepare("UPDATE posts SET screenshot_path = ? WHERE post_id = ?")
      .run(path, postId);
  }

  close() {
    this.db.close();
  }
}
