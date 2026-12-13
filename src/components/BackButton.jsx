import { ArrowLeft } from 'lucide-react';
import { useAppNavigation } from '../context/NavigationContext';

export default function BackButton({
  fallbackPath = null,
  skipPaths = [],
  confirmMessage = '',
  onCustomBack = null,
  className = '',
}) {
  const { goBack } = useAppNavigation();

  const handleClick = (e) => {
    e.preventDefault();
    if (onCustomBack) {
      const handled = onCustomBack();
      if (handled) return;
    }
    goBack({ fallbackPath, skipPaths, confirmMessage });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Back to previous page"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E5DD] bg-white hover:bg-[#EDF5F0] hover:border-[#2D6A4F]/60 text-xs sm:text-sm font-semibold text-[#1B4332] shadow-xs transition-colors cursor-pointer ${className}`}
    >
      <ArrowLeft className="w-4 h-4 shrink-0" />
      <span>Back</span>
    </button>
  );
}
