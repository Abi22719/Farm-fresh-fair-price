import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api/client';

export default function FooterSection({ onSelectCategory, onOpenAuth }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState({ type: '', text: '' });
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactDone, setContactDone] = useState('');
  const [contactError, setContactError] = useState('');

  const handleNewsletter = async (e) => {
    e.preventDefault();
    setNewsletterBusy(true);
    setNewsletterStatus({ type: '', text: '' });
    try {
      const res = await api.subscribeNewsletter(newsletterEmail);
      setNewsletterStatus({ type: 'ok', text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({ type: 'err', text: err.message });
    } finally {
      setNewsletterBusy(false);
    }
  };

  const handleContact = async (e) => {
    e.preventDefault();
    setContactBusy(true);
    setContactError('');
    setContactDone('');
    try {
      const res = await api.sendContact(contactForm);
      setContactDone(res.message);
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactError(err.message);
    } finally {
      setContactBusy(false);
    }
  };

  const scrollTo = (id) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        if (id === '#home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 150);
      return;
    }
    if (id === '#home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Contact Section */}
      <section id="contact" className="py-16 lg:py-20 bg-white border-t border-[#E5EFE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <span className="inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#2D6A4F] mb-2">
                Get In Touch
              </span>
              <h2 className="font-display font-bold text-3xl text-[#143627] tracking-tight mb-3">
                Questions About Harvests, Delivery, or Partnerships?
              </h2>
              <p className="text-sm sm:text-base text-[#4B6356] leading-relaxed mb-8">
                Our regional farm-support desk is available 7 days a week from
                5:30 AM to 9:00 PM to help households, restaurants, and growers.
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <MapPin className="w-5 h-5 text-[#1B4332] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#143627]">Regional Aggregation Hub</p>
                    <p className="text-xs text-[#526B5D]">
                      42 Harvest Commons Way, Greenbelt Eco Park
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <Phone className="w-5 h-5 text-[#1B4332] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#143627]">Grower &amp; Customer Desk</p>
                    <p className="text-xs text-[#526B5D]">+1 (800) 555-FARM • Daily 5:30 AM – 9:00 PM</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCE8E0]">
                  <Mail className="w-5 h-5 text-[#1B4332] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#143627]">Email Support</p>
                    <p className="text-xs text-[#526B5D]">hello@farmfreshfairprice.com</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-[#F6FAF7] border border-[#DCE8E0] p-6 sm:p-8">
                <h3 className="font-display font-bold text-xl text-[#143627] mb-1">
                  Send Us a Message
                </h3>
                <p className="text-xs sm:text-sm text-[#526B5D] mb-6">
                  Reach out for bulk household subscriptions, farm onboarding, or quality feedback.
                </p>

                {contactDone ? (
                  <div className="rounded-2xl bg-white border border-[#B7E4C7] p-6 text-center">
                    <CheckCircle2 className="w-10 h-10 text-[#1B4332] mx-auto mb-2" />
                    <p className="font-display font-bold text-lg text-[#143627]">
                      Message Received
                    </p>
                    <p className="text-sm text-[#4B6356] mt-1 mb-4">{contactDone}</p>
                    <button
                      type="button"
                      onClick={() => setContactDone('')}
                      className="px-4 py-2 rounded-xl bg-[#EDF5F0] text-[#1B4332] text-sm font-semibold cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContact} className="space-y-4">
                    {contactError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                        {contactError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="Full name"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Subject *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactForm.subject}
                        onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                        placeholder="Delivery inquiry, farmer partnership, or order help"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2D4237] mb-1">
                        Message *
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder="How can our team help you?"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE8E0] text-sm focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={contactBusy}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {contactBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>Send Message</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Forest Green Footer */}
      <footer className="bg-[#0B2218] text-[#D8F3DC] pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/12">
            {/* Brand */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#1B4332] border border-white/15 flex items-center justify-center">
                  <Sprout className="w-5 h-5 text-[#95D5B2]" />
                </span>
                <div>
                  <span className="block font-display font-bold text-lg text-white leading-tight">
                    Farm Fresh Fair Price
                  </span>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-[#74C69D] font-semibold">
                    Fresh From Farm, Fair For Everyone
                  </span>
                </div>
              </div>
              <p className="text-sm text-[#B7E4C7]/90 leading-relaxed max-w-sm">
                Connecting regional smallholder farmers directly with mindful
                households through transparent fair pricing, dawn-harvested
                quality, and zero-waste Smart Food Rescue.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/8 border border-white/12 text-xs text-[#E9D9B3]">
                <ShieldCheck className="w-4 h-4" />
                <span>Itemized Direct Farmer Payout Ledger</span>
              </div>
            </div>

            {/* Navigation */}
            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
                Explore
              </h4>
              <ul className="space-y-2.5 text-sm text-[#B7E4C7]">
                <li>
                  <button type="button" onClick={() => scrollTo('#home')} className="hover:text-white cursor-pointer">
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('#products')} className="hover:text-white cursor-pointer">
                    Products
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('#about-us')} className="hover:text-white cursor-pointer">
                    About Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('#farmers')} className="hover:text-white cursor-pointer">
                    Farmers
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('#food-rescue')} className="hover:text-white cursor-pointer">
                    Smart Food Rescue
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('#contact')} className="hover:text-white cursor-pointer">
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            {/* Categories */}
            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
                Categories
              </h4>
              <ul className="space-y-2.5 text-sm text-[#B7E4C7]">
                {[
                  { slug: 'vegetables', label: 'Vegetables' },
                  { slug: 'fruits', label: 'Fruits' },
                  { slug: 'grains', label: 'Grains' },
                  { slug: 'pulses', label: 'Pulses' },
                  { slug: 'dairy', label: 'Dairy' },
                ].map((cat) => (
                  <li key={cat.slug}>
                    <button
                      type="button"
                      onClick={() => {
                        if (location.pathname !== '/' && location.pathname !== '/marketplace') {
                          navigate(`/marketplace?category=${cat.slug}`);
                          return;
                        }
                        onSelectCategory?.(cat.slug);
                        if (location.pathname === '/marketplace') {
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        } else {
                          scrollTo('#products');
                        }
                      }}
                      className="hover:text-white cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Newsletter */}
            <div className="lg:col-span-4">
              <h4 className="font-display font-bold text-sm uppercase tracking-wider text-white mb-4">
                Harvest &amp; Rescue Alerts
              </h4>
              <p className="text-sm text-[#B7E4C7]/90 mb-4">
                Get weekly seasonal harvest lists and instant notifications when
                50%-off Smart Food Rescue crates drop.
              </p>
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Newsletter email address"
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-[#95D5B2]/70 focus:outline-none focus:border-[#74C69D]"
                />
                <button
                  type="submit"
                  disabled={newsletterBusy}
                  className="px-4 py-2.5 rounded-xl bg-[#74C69D] hover:bg-[#95D5B2] text-[#0B2218] text-sm font-bold transition-colors cursor-pointer shrink-0"
                >
                  {newsletterBusy ? '...' : 'Join'}
                </button>
              </form>
              {newsletterStatus.text && (
                <p
                  className={`mt-2.5 text-xs ${
                    newsletterStatus.type === 'ok' ? 'text-[#95D5B2]' : 'text-red-300'
                  }`}
                >
                  {newsletterStatus.text}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[#95D5B2]">
                <Link to="/login/customer" className="underline hover:text-white">
                  Customer Login
                </Link>
                <span>•</span>
                <Link to="/login/farmer" className="underline hover:text-white">
                  Farmer Login
                </Link>
                <span>•</span>
                <Link to="/register/customer" className="underline hover:text-white">
                  Create Account
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#95D5B2]/80">
            <p>© {new Date().getFullYear()} Farm Fresh Fair Price. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <span>Fair Price Charter</span>
              <span>Zero-Plastic Packaging</span>
              <span>Privacy &amp; Terms</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
