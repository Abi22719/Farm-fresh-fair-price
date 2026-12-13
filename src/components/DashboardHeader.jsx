import { Link, useNavigate } from 'react-router-dom';
import { Sprout, LogOut, Store, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardHeader({ roleLabel }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="bg-white border-b border-[#DCE8E0] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#1B4332] text-white flex items-center justify-center">
              <Sprout className="w-5 h-5 text-[#95D5B2]" />
            </span>
            <span className="font-display font-bold text-base text-[#143627] hidden sm:inline">
              Farm Fresh Fair Price
            </span>
          </Link>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDF5F0] border border-[#C7DFD0] text-xs font-bold text-[#1B4332]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {roleLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6FAF7] hover:bg-[#EDF5F0] border border-[#DCE8E0] text-xs sm:text-sm font-semibold text-[#1B4332]"
          >
            <Store className="w-4 h-4" />
            <span>Marketplace</span>
          </Link>

          <div className="hidden md:block text-right px-2">
            <p className="text-xs font-bold text-[#143627]">{user?.name}</p>
            <p className="text-[11px] text-[#526B5D]">{user?.email}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143627] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
