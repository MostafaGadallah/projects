export function App() {
  return (
    <div className="min-h-screen bg-surface-950 text-surface-50 flex items-center justify-center">
      <div className="text-center space-y-6">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3">
          <div className="w-14 h-14 bg-gradient-to-br from-brand-500 to-accent-500 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/30">
            <span className="text-2xl font-bold text-white">G</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-brand-400 to-accent-400 bg-clip-text text-transparent">
            GymOS
          </h1>
        </div>

        {/* Status */}
        <p className="text-surface-200 text-lg">
          Gym Management & AI Coaching Platform
        </p>

        {/* Phase indicator */}
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-surface-850 rounded-full border border-surface-700">
          <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
          <span className="text-sm text-surface-200">
            Phase 2 Complete — Foundation Ready
          </span>
        </div>

        {/* Tech stack badges */}
        <div className="flex flex-wrap justify-center gap-2 max-w-md">
          {['React 19', 'TypeScript', 'Vite', 'Tailwind 4', 'Express 5', 'Prisma', 'Socket.IO'].map(
            (tech) => (
              <span
                key={tech}
                className="px-3 py-1 text-xs font-medium bg-surface-800 text-surface-200 rounded-full border border-surface-700 hover:border-brand-500/50 transition-colors"
              >
                {tech}
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}
