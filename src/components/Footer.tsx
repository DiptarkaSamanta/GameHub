import { Github, Gamepad2, Heart } from 'lucide-react';

interface FooterProps {
  githubUsername: string;
  totalGames: number;
  totalImages: number;
}

export function Footer({ githubUsername, totalGames, totalImages }: FooterProps) {
  const cleanUser = githubUsername.trim();

  return (
    <footer className="border-t border-white/[0.08] bg-[#06070B] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5 text-cyan-400" />
            <span className="font-display font-bold text-lg text-white">
              Game<span className="text-cyan-400">Hub</span>
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-slate-400">
              {totalGames} Games • {totalImages} Captures
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            Built for launching and showcasing browser games deployed on GitHub Pages. Press{' '}
            <kbd className="font-mono px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-slate-300">
              Ctrl+K
            </kbd>{' '}
            anytime to jump to search.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
          <a href="#hero" data-cursor="link" className="nav-underline hover:text-cyan-300 transition-colors">
            Overview
          </a>
          <a href="#games" data-cursor="link" className="nav-underline hover:text-cyan-300 transition-colors">
            Games
          </a>
          <a href="#gallery" data-cursor="link" className="nav-underline hover:text-cyan-300 transition-colors">
            Image Gallery
          </a>
          <a href="#github-sync" data-cursor="link" className="nav-underline hover:text-cyan-300 transition-colors">
            GitHub Sync
          </a>
          {cleanUser && (
            <a
              href={`https://github.com/${encodeURIComponent(cleanUser)}`}
              data-cursor="link"
              target="_blank"
              rel="noreferrer"
              className="nav-underline inline-flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              <span>@{cleanUser}</span>
            </a>
          )}
          <span className="inline-flex items-center gap-1 text-slate-500">
            Made with <Heart className="w-3 h-3 text-[#FF5C39]" /> for web games
          </span>
        </div>
      </div>
    </footer>
  );
}
