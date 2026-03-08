export interface DiscoursePost {
  id: number;
  topic_id: number;
  post_number: number;
  username: string;
  cooked: string;
  created_at: string;
}

export interface TopicResponse {
  post_stream: {
    posts: DiscoursePost[];
    stream: number[];
  };
}

export async function fetchTopic(
  forumUrl: string,
  topicId: number
): Promise<TopicResponse> {
  const url = `${forumUrl}/t/${topicId}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch topic ${topicId}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function fetchPostById(
  forumUrl: string,
  postId: number
): Promise<DiscoursePost> {
  const url = `${forumUrl}/posts/${postId}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch post ${postId}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function fetchAllPostIds(
  forumUrl: string,
  topicId: number
): Promise<number[]> {
  const topic = await fetchTopic(forumUrl, topicId);
  return topic.post_stream.stream;
}
