export type GameGenre =
  | 'Arcade'
  | 'Action'
  | 'Puzzle'
  | 'Platformer'
  | 'Rhythm'
  | 'Strategy'
  | 'Retro'
  | 'Indie';

export type GameDifficulty = 'Casual' | 'Arcade' | 'Hardcore';

export interface GameScreenshot {
  id: string;
  url: string;
  caption: string;
  tag: 'Key Art' | 'Gameplay' | 'Boss / Stage' | 'UI / Preview';
}

export interface GameItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  genre: GameGenre;
  techStack: string[];
  deployUrl: string;
  repoUrl: string;
  coverImage: string;
  screenshots: GameScreenshot[];
  featured?: boolean;
  isBuiltInDemo?: boolean;
  githubStars?: number;
  updatedAt: string;
  controls: string;
  accentColor: string;
  source: 'curated' | 'github-sync' | 'custom';
  githubOwner?: string;
  githubRepo?: string;
  difficulty?: GameDifficulty;
  estimatedSession?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
}
