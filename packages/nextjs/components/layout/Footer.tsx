export function Footer() {
  return (
    <footer className="bg-dark border-t border-white/10 mt-auto pt-8 pb-4">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-white/50 text-sm">
          <p>SportDashBoard — analytický dashboard pro sázkové poradenství.</p>
          <p>
            Odhady nejsou zárukou výsledku ani doporučením výše vkladu. Hazardní hry mohou být návykové. Hrajte
            zodpovědně.
          </p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-white transition-colors">
              GitHub
            </a>
            <a href="#" className="hover:text-white transition-colors">
              Kontakt
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
