import { Sunrise, BadgeDollarSign, PackageCheck, Truck } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: Sunrise,
    title: 'Harvested After You Order',
    description:
      'Partner farms receive your basket list before dawn and harvest crops at peak ripeness—never sitting in supermarket distribution warehouses for weeks.',
  },
  {
    step: '02',
    icon: BadgeDollarSign,
    title: 'Growers Set Fair Farm-Gate Prices',
    description:
      'Farmers set transparent farm-gate prices and receive verified net settlements minus disclosed platform, payment, and chilled handling fees.',
  },
  {
    step: '03',
    icon: PackageCheck,
    title: 'Quality Checked & Traceable',
    description:
      'Each crate is weighed, freshness-checked for zero chemical wax, and tagged with the exact farmer name, harvest hour, and field origin.',
  },
  {
    step: '04',
    icon: Truck,
    title: 'Chilled Doorstep Delivery in <18h',
    description:
      'Consolidated regional EV & cold-chain routes bring produce straight from the farm gate to your kitchen in returnable or plastic-free packaging.',
  },
];

export default function HowItWorksSection() {
  return (
    <section className="py-16 lg:py-24 bg-[#143627] text-white relative overflow-hidden">
      {/* Subtle decorative radial accent */}
      <div
        className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #74C69D 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-2xl mb-12">
          <span className="inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#95D5B2] mb-2">
            How It Works
          </span>
          <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white">
            From Morning Soil to Your Kitchen Table in Four Transparent Steps
          </h2>
          <p className="text-sm sm:text-base text-[#CBE6D3] mt-3 leading-relaxed">
            We rebuilt the agricultural supply chain around speed, soil health,
            and dignity for the people who grow our food.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl bg-white/7 border border-white/14 p-6 backdrop-blur-sm hover:bg-white/11 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-[#D8F3DC] flex items-center justify-center shadow-inner">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-display font-extrabold text-2xl text-[#74C69D]/60">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-white mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#D8F3DC]/85 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
