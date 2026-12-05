/** Public, non-sensitive navigation contracts for DR-DK OS. */
export type WorkspaceId =
  | "os" | "command" | "learning" | "godown" | "vault"
  | "video" | "news" | "shop" | "voyage";

export type WorkspaceAccess = "public" | "private" | "protected" | "pending";

export interface WorkspaceCard {
  id: WorkspaceId;
  en: string;
  bn: string;
  description: string;
  href: string | null;
  icon: string;
  access: WorkspaceAccess;
  status: string;
}

export interface NavigationLabels {
  home: string;
  blog: string;
  news: string;
  video: string;
  godown: string;
  vault: string;
  chat: string;
  search: string;
}

export interface DailyEditorialQueue {
  travelNews: "draft";
  freeToolUpdate: "draft";
  publicProjectDiary: "draft";
  verifiedGitHubNews: "draft";
  diamondKingAiNews: "draft";
  privateDiary: "owner-only";
}
