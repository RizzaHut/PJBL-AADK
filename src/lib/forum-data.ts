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
  contentImage?: string | null;
  commentsData: ForumComment[];
  isLiked: boolean;
}
