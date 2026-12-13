import { Star, Quote, CheckCircle2 } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'Priya Menon',
    role: 'Home Cook & Weekly Subscriber',
    location: 'Bengaluru',
    orderTag: 'Heirloom Tomatoes & A2 Milk',
    rating: 5,
    quote:
      'The difference in aroma is night and day. The tomatoes actually taste like tomatoes off the vine, and seeing exactly how much Rajesh Kulkarni receives for our basket makes every order feel meaningful.',
  },
  {
    name: 'Marcus & Hannah Thorne',
    role: 'Family of Four',
    location: 'Portland',
    orderTag: 'Smart Food Rescue 5 kg Box',
    rating: 5,
    quote:
      'We switched half our weekly grocery spend to the Smart Food Rescue crate. The carrots and peppers may be quirky shapes, but they last twice as long in our fridge and cut our produce bill by 40%.',
  },
  {
    name: 'Dr. Kavita Rao',
    role: 'Clinical Nutritionist',
    location: 'Pune',
    orderTag: 'Heritage Grains & Red Lentils',
    rating: 5,
    quote:
      'Knowing my grains and pulses are unpolished, sun-cured, and traceable to Golden Furrow Collective gives me total confidence—both for my family and the patients I advise.',
  },
];

export default function TestimonialsSection() {
  return (
    <section className="py-16 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#2D6A4F] mb-2">
            Trusted By 18,400+ Households
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#143627] tracking-tight">
            What Families &amp; Chefs Say
          </h2>
          <p className="text-sm sm:text-base text-[#4B6356] mt-2">
            Real feedback from households buying directly from partner farms
            every week.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <article
              key={t.name}
              className="rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0] p-7 flex flex-col justify-between gap-6 hover:border-[#2D6A4F]/50 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-4 h-4 fill-[#E9A825] text-[#E9A825]"
                      />
                    ))}
                  </div>
                  <Quote className="w-6 h-6 text-[#B7E4C7]" />
                </div>

                <p className="text-sm sm:text-base text-[#1F352A] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-[#DCE8E0]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-[#143627]">
                      {t.name}
                    </p>
                    <p className="text-xs text-[#526B5D]">
                      {t.role} • {t.location}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DCE8E0] text-[11px] font-semibold text-[#1B4332]">
                    <CheckCircle2 className="w-3 h-3 text-[#2D6A4F]" />
                    Verified Buyer
                  </span>
                </div>
                <p className="text-[11px] font-medium text-[#2D6A4F] mt-2">
                  Favorite order: {t.orderTag}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
