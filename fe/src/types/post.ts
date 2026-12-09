import type { Report } from '@/types/report';

export type PostAuthor = {
  id: string;
  displayName: string;
  avatarImgUrl?: string | null;
};

export type PostRecipeSummary = {
  id: string;
  title: string;
  coverImgUrl: string | null;
};

export type PostTag = {
  id: string;
  postId: string;
  name: string;
};

export type Post = {
  id: string;
  authorId: string | null;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: PostAuthor | null;
  recipe: PostRecipeSummary | null;
  tags: PostTag[];
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
};

export type PostCursor = {
  createdAt: string;
  id: string;
};

export type PostsPage = {
  posts: Post[];
  cursor: PostCursor | null;
};

export type PostFeedDirection = 'initial' | 'newer' | 'older';

export type PostFeedPage = {
  newerPosts: Post[];
  olderPosts: Post[];
  pageSize: 10;
  hasMoreNewer: boolean;
  hasMoreOlder: boolean;
};

export type PostSearchParams = {
  q?: string;
  tag?: string;
};

export type PostComment = {
  id: string;
  postId: string;
  userId: string | null;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  author: PostAuthor | null;
};

export type PostCreatePayload = {
  title: string;
  content: string;
  tags: string[];
  // Id một công thức của chính người viết (không phải snapshot). BE sao chép thành bản snapshot
  // gắn vào bài và thêm token [[recipe:<id bản snapshot>]] vào cuối content.
  recipeId?: string;
};

export type PostUpdatePayload = {
  title: string;
  content: string;
  tags: string[];
};

export type PostLikeStatus = {
  liked: boolean;
  likeCount: number;
};

export type PostSaveStatus = {
  saved: boolean;
};

export type PostReport = Report & { target: { id: string } };

export type SessionUser = {
  id: string;
  displayName: string;
};
