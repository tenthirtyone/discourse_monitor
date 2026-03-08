import { loadConfig } from "./config.js";
import { PostStore } from "./db.js";
import { fetchTopic, fetchPostById, type DiscoursePost } from "./discourse.js";
import { screenshotPost, closeBrowser } from "./screenshot.js";

const config = loadConfig();
const store = new PostStore(config.dbPath);

function log(msg: string) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

async function processNewPost(post: DiscoursePost) {
  log(`New post #${post.post_number} by ${post.username} in topic ${post.topic_id}`);

  store.insertPost({
    post_id: post.id,
    topic_id: post.topic_id,
    post_number: post.post_number,
  });

  try {
    const screenshotPath = await screenshotPost(
      config.forumUrl,
      post.topic_id,
      post.post_number,
      config.screenshotDir
    );
    store.setScreenshot(post.id, screenshotPath);
    log(`Screenshot saved: ${screenshotPath}`);
  } catch (err) {
    log(`Screenshot failed for post ${post.id}: ${err}`);
  }
}

async function pollTopic(topicId: number) {
  log(`Polling topic ${topicId}...`);

  const topic = await fetchTopic(config.forumUrl, topicId);
  const inlinePosts = topic.post_stream.posts;
  const allStreamIds = topic.post_stream.stream;

  const inlineMap = new Map(inlinePosts.map((p) => [p.id, p]));
  const newPostIds: number[] = [];

  for (const postId of allStreamIds) {
    if (!store.hasPost(postId)) {
      newPostIds.push(postId);
    }
  }

  for (const postId of newPostIds) {
    let post = inlineMap.get(postId);
    if (!post) {
      try {
        post = await fetchPostById(config.forumUrl, postId);
      } catch (err) {
        log(`Failed to fetch post ${postId}: ${err}`);
        continue;
      }
    }
    await processNewPost(post);
  }
}

async function poll() {
  for (const topicId of config.topicIds) {
    try {
      await pollTopic(topicId);
    } catch (err) {
      log(`Error polling topic ${topicId}: ${err}`);
    }
  }
}

async function main() {
  log(`Discourse Monitor started`);
  log(`Forum: ${config.forumUrl}`);
  log(`Topics: ${config.topicIds.join(", ")}`);
  log(`Poll interval: ${config.pollIntervalMs / 1000}s`);
  log(`Screenshots: ${config.screenshotDir}`);
  log(`Database: ${config.dbPath}`);

  await poll();

  const interval = setInterval(poll, config.pollIntervalMs);

  const shutdown = async () => {
    log("Shutting down...");
    clearInterval(interval);
    await closeBrowser();
    store.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
