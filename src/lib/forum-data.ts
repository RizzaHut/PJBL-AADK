import type { ForumPostCardProps } from "@/components/forum/ForumPostCard";

export interface ForumComment {
  id: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: string;
  content: string;
}

export interface ForumPostDetail extends ForumPostCardProps {
  content: string[];
  contentImages: { src: string; alt: string }[];
  commentsData: ForumComment[];
  commentPage: number;
  commentPageCount: number;
  commentCount: number;
  isLiked: boolean;
}
