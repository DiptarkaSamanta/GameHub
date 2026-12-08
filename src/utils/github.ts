import type { GameGenre, GameItem } from '../types/game';

interface GitHubRepoApi {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  has_pages: boolean;
  language: string | null;
  stargazers_count: number;
  topics?: string[];
  updated_at: string;
  fork: boolean;
  archived: boolean;
  owner: {
    login: string;
    avatar_url: string;
  };
}

export interface DiscoveredGitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string;
  repoUrl: string;
  deployUrl: string;
  hasLiveDeployment: boolean;
  language: string;
  stars: number;
  topics: string[];
  updatedAt: string;
  previewImage: string;
  looksLikeGame: boolean;
}

const GAME_KEYWORDS = [
  'game',
  'arcade',
  'puzzle',
  'chess',
  'snake',
  'tetris',
  'pong',
  'platformer',
  'shooter',
  'rpg',
  'phaser',
  'threejs',
  'canvas',
  '2048',
  'flappy',
  'minesweeper',
  'sudoku',
  'tic-tac-toe',
  'wordle',
  'racing',
  'space',
  'pixel',
  'unity',
  'godot',
];

function inferGenre(text: string, topics: string[]): GameGenre {
  const hay = `${text} ${topics.join(' ')}`.toLowerCase();
  if (hay.includes('puzzle') || hay.includes('2048') || hay.includes('sudoku') || hay.includes('word')) {
    return 'Puzzle';
  }
  if (hay.includes('platform') || hay.includes('jump') || hay.includes('mario')) {
    return 'Platformer';
  }
  if (hay.includes('strategy') || hay.includes('chess') || hay.includes('tactic') || hay.includes('tower')) {
    return 'Strategy';
  }
  if (hay.includes('rhythm') || hay.includes('music') || hay.includes('audio') || hay.includes('beat')) {
    return 'Rhythm';
  }
  if (hay.includes('shooter') || hay.includes('space') || hay.includes('action') || hay.includes('combat')) {
    return 'Action';
  }
  if (hay.includes('retro') || hay.includes('snake') || hay.includes('pong') || hay.includes('tetris')) {
    return 'Retro';
  }
  return 'Arcade';
}

function formatRepoTitle(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function buildGitHubPagesUrl(owner: string, repoName: string): string {
  if (repoName.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
    return `https://${owner}.github.io/`;
  }
  return `https://${owner}.github.io/${repoName}/`;
}

export async function fetchGitHubRepos(username: string): Promise<{
  repos: DiscoveredGitHubRepo[];
  avatarUrl: string | null;
}> {
  const cleanUser = username.trim();
  if (!cleanUser) {
    throw new Error('Please enter a GitHub username.');
  }

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?sort=updated&per_page=100`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    }
  );

  if (res.status === 404) {
    throw new Error(`GitHub user "${cleanUser}" was not found.`);
  }
  if (res.status === 403) {
    throw new Error('GitHub API rate limit reached. Try again in a minute or add games manually below.');
  }
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status}).`);
  }

  const data = (await res.json()) as GitHubRepoApi[];
  const avatarUrl = data[0]?.owner?.avatar_url ?? null;

  const repos: DiscoveredGitHubRepo[] = data
    .filter((repo) => !repo.archived)
    .map((repo) => {
      const owner = repo.owner.login;
      const homepage = repo.homepage?.trim() || '';
      const hasValidHomepage = /^https?:\/\//i.test(homepage);
      const pagesUrl = buildGitHubPagesUrl(owner, repo.name);
      const deployUrl = hasValidHomepage ? homepage : pagesUrl;
      const hasLiveDeployment = repo.has_pages || hasValidHomepage;
      const topics = repo.topics || [];
      const searchable = `${repo.name} ${repo.description || ''} ${topics.join(' ')}`.toLowerCase();
      const looksLikeGame =
        GAME_KEYWORDS.some((kw) => searchable.includes(kw)) || repo.has_pages;

      return {
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || 'Deployed web game repository on GitHub.',
        repoUrl: repo.html_url,
        deployUrl,
        hasLiveDeployment,
        language: repo.language || 'Web',
        stars: repo.stargazers_count,
        topics,
        updatedAt: repo.updated_at.slice(0, 10),
        previewImage: `https://opengraph.githubassets.com/1/${repo.full_name}`,
        looksLikeGame,
      };
    });

  return { repos, avatarUrl };
}

export function repoToGameItem(repo: DiscoveredGitHubRepo): GameItem {
  const owner = repo.fullName.split('/')[0];
  const genre = inferGenre(`${repo.name} ${repo.description}`, repo.topics);
  const stack = [repo.language, ...repo.topics.slice(0, 2)].filter(Boolean);

  return {
    id: `gh-${repo.id}`,
    slug: repo.name.toLowerCase(),
    title: formatRepoTitle(repo.name),
    tagline: `Deployed from github.com/${repo.fullName}`,
    description: repo.description,
    genre,
    techStack: stack.length > 0 ? stack : ['GitHub Pages'],
    deployUrl: repo.deployUrl,
    repoUrl: repo.repoUrl,
    coverImage: repo.previewImage,
    screenshots: [
      {
        id: `gh-shot-${repo.id}`,
        url: repo.previewImage,
        caption: `${formatRepoTitle(repo.name)} — Repository Preview Card`,
        tag: 'UI / Preview',
      },
    ],
    featured: false,
    isBuiltInDemo: false,
    githubStars: repo.stars,
    updatedAt: repo.updatedAt,
    controls: 'Keyboard / Mouse (see game page)',
    accentColor: '#22D3EE',
    source: 'github-sync',
    githubOwner: owner,
    githubRepo: repo.name,
  };
}
