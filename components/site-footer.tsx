export function SiteFooter() {
  return (
    <footer className="bg-white border-t border-pale-sage mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-hunter">
        <span>
          <span className="font-semibold text-pine">Composio 2026</span> — platform
          kompetisi pemrograman.
        </span>
        <span className="font-mono-data">17 tabel · PostgreSQL</span>
      </div>
    </footer>
  );
}
