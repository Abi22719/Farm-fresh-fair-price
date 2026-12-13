import { Link, Navigate } from 'react-router-dom';
import { ShoppingBasket, Sprout, Shield, ArrowRight } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getDashboardPath, useAuth } from '../context/AuthContext';

export default function AuthPortalChoicePage({ mode = 'login' }) {
  const { user, authLoading } = useAuth();

  if (!authLoading && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  const isLogin = mode === 'login';

  return (
    <AuthShell
      badge={isLogin ? 'Account Sign In' : 'Create Account'}
      title={
        isLogin
          ? 'Choose Your Farm Fresh Sign-In Portal'
          : 'Join the Direct Farm-to-Table Marketplace'
      }
      subtitle={
        isLogin
          ? 'Separate portals keep customer shopping baskets and farmer harvest operations clearly organized.'
          : 'Whether you are buying morning-harvested produce for your home or selling direct from your farm, start with the right account.'
      }
    >
      <div className="space-y-6">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#143627]">
            {isLogin ? 'Select Login Portal' : 'Select Account Type'}
          </h2>
          <p className="text-sm text-[#526B5D] mt-1">
            {isLogin
              ? 'Sign in with your verified email and password.'
              : 'Dedicated registration workflows for households and growers.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Link
            to={isLogin ? '/login/customer' : '/register/customer'}
            className="group p-5 rounded-2xl border border-[#DCE8E0] hover:border-[#1B4332] bg-[#F6FAF7] hover:bg-[#EDF5F0] transition-all flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <span className="w-12 h-12 rounded-xl bg-[#1B4332] text-white flex items-center justify-center shrink-0">
                <ShoppingBasket className="w-6 h-6 text-[#95D5B2]" />
              </span>
              <div>
                <h3 className="font-display font-bold text-lg text-[#143627]">
                  {isLogin ? 'Customer Login' : 'Customer Registration'}
                </h3>
                <p className="text-xs sm:text-sm text-[#526B5D] mt-0.5">
                  {isLogin
                    ? 'Track direct farm orders, rescue deals, and your fair-price impact.'
                    : 'Shop morning harvests directly from regional farms at fair prices.'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#1B4332] group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>

          <Link
            to={isLogin ? '/login/farmer' : '/register/farmer'}
            className="group p-5 rounded-2xl border border-[#DCE8E0] hover:border-[#1B4332] bg-white hover:bg-[#F6FAF7] transition-all flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <span className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center shrink-0">
                <Sprout className="w-6 h-6 text-[#D8F3DC]" />
              </span>
              <div>
                <h3 className="font-display font-bold text-lg text-[#143627]">
                  {isLogin ? 'Farmer Login' : 'Farmer Registration'}
                </h3>
                <p className="text-xs sm:text-sm text-[#526B5D] mt-0.5">
                  {isLogin
                    ? 'Manage farm listings, harvest schedules, and itemized payouts.'
                    : 'Register your farm, location, experience, and produce categories.'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#1B4332] group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>

          {isLogin && (
            <Link
              to="/login/admin"
              className="group px-5 py-3.5 rounded-2xl border border-[#E5EFE8] hover:border-[#2D6A4F] bg-white transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-[#2D6A4F]" />
                <span className="text-sm font-semibold text-[#2D4237]">
                  Administrator Portal Sign In
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#2D6A4F] group-hover:translate-x-1 transition-transform" />
            </Link>
          )}
        </div>

        <div className="pt-4 border-t border-[#E5EFE8] text-xs sm:text-sm text-[#526B5D] flex items-center justify-between">
          <span>
            {isLogin ? "Don't have an account?" : 'Already registered?'}
          </span>
          <Link
            to={isLogin ? '/register' : '/login'}
            className="font-bold text-[#1B4332] hover:underline"
          >
            {isLogin ? 'Create an account →' : 'Sign in here →'}
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
