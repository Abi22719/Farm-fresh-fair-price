import { MapPin, Star, BadgeCheck, ArrowUpRight } from 'lucide-react';

export default function FeaturedFarmersSection({ farmers, onFilterByFarmer }) {
  const handleShopFarmer = (farmerId) => {
    onFilterByFarmer(farmerId);
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="farmers" className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <span className="inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#2D6A4F] mb-2">
              Meet Your Growers
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#143627] tracking-tight">
              Featured Partner Farmers
            </h2>
            <p className="text-sm sm:text-base text-[#4B6356] mt-2 max-w-2xl">
              Every farm in our network is field-verified for sustainable soil
              stewardship, transparent pricing, and zero-residue harvesting.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {farmers.map((farmer) => (
            <article
              key={farmer.id}
              className="group rounded-2xl bg-white border border-[#DCE8E0] hover:border-[#2D6A4F] hover:shadow-xl hover:shadow-[#1B4332]/8 transition-all duration-300 overflow-hidden flex flex-col"
            >
              {/* Farmer Photo */}
              <div className="relative h-60 overflow-hidden bg-[#EDF5F0]">
                <img
                  src={farmer.avatarUrl}
                  alt={`${farmer.name} — ${farmer.farmName}`}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B2218]/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display font-bold text-lg leading-tight">
                        {farmer.name}
                      </h3>
                      {farmer.verified && (
                        <BadgeCheck className="w-4 h-4 text-[#95D5B2] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#D8F3DC] font-medium">
                      {farmer.farmName}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold">
                    <Star className="w-3 h-3 fill-[#E9A825] text-[#E9A825]" />
                    {farmer.rating}
                  </span>
                </div>
              </div>

              {/* Details */}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] mb-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {farmer.location} • {farmer.yearsFarming} yrs experience
                    </span>
                  </div>

                  <p className="text-xs font-bold text-[#143627] mb-1.5">
                    Specialty: {farmer.specialty}
                  </p>
                  <p className="text-xs text-[#526B5D] leading-relaxed line-clamp-3">
                    {farmer.story}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {farmer.badges.map((badge) => (
                      <span
                        key={badge}
                        className="px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#1B4332] text-[11px] font-semibold"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFF5F1] flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="block text-[#6B8074]">Settlement</span>
                    <span className="font-bold text-[#1B4332]">
                      Verified Ledger
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleShopFarmer(farmer.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6FAF7] hover:bg-[#1B4332] text-[#1B4332] hover:text-white border border-[#DCE8E0] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Shop Harvest ({farmer.productCount})</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
