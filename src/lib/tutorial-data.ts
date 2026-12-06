import type { Difficulty, EstimatedTime } from "@/lib/console-data";

export interface TutorialStepDetail {
  number: number;
  title?: string;
  paragraphs: string[];
  bullets?: string[];
  imageUrls?: string[];
}

export interface TutorialCommentDetail {
  id: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: string;
  content: string;
}

export interface TutorialDetail {
  id: string;
  consoleId: string;
  consoleName: string;
  title: string;
  authorName: string;
  date: string;
  difficulty: Difficulty;
  estimatedTime: EstimatedTime;
  items: string[];
  warnings: string[];
  steps: TutorialStepDetail[];
  comments: TutorialCommentDetail[];
  commentPage: number;
  commentPageCount: number;
  commentCount: number;
}
