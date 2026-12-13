import { ArrowRight, Sprout } from 'lucide-react';

export default function CategorySection({
  categories,
  selectedCategory,
  onSelectCategory,
}) {
  const handlePick = (slug) => {
    onSelectCategory(slug);
    const target = document.getElementById('products');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="py-16 lg:py-20 bg-[#F6FAF7] border-b border-[#E5EFE8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#2D6A4F] mb-2">
              <Sprout className="w-3.5 h-3.5" />
              <span>Browse By Harvest</span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#143627] tracking-tight">
              Five Essential Farm Categories
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#4B6356] max-w-md">
            Explore morning-picked produce and pantry staples sourced directly
            from smallholder farms and dairy pastures.
          </p>
        </div>

        {/* 5 Category Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handlePick(cat.slug)}
                className={`group text-left rounded-2xl overflow-hidden bg-white border transition-all duration-300 cursor-pointer flex flex-col ${
                  active
                    ? 'border-[#1B4332] ring-2 ring-[#1B4332]/20 shadow-lg -translate-y-0.5'
                    : 'border-[#DCE8E0] hover:border-[#2D6A4F] hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div className="relative h-44 w-full overflow-hidden bg-[#EDF5F0]">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2218]/65 via-transparent to-transparent" />
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-sm text-[11px] font-bold text-[#1B4332] shadow-sm">
                    {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                  </span>
                  <span className="absolute bottom-3 left-3 text-xs font-medium text-[#D8F3DC]">
                    {cat.tagline}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#143627] group-hover:text-[#1B4332] flex items-center justify-between">
                      <span>{cat.name}</span>
                      <ArrowRight className="w-4 h-4 text-[#2D6A4F] opacity-70 group-hover:translate-x-1 group-hover:opacity-100 transition-all" />
                    </h3>
                    <p className="text-xs text-[#526B5D] leading-relaxed mt-1.5 line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
