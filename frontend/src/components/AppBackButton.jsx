import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { navigateBack } from '../lib/navigation';

const AppBackButton = ({ fallbackPath = '/', className = '', iconOnly = false, onBack }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigateBack(navigate, fallbackPath);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label={iconOnly ? 'Go back' : undefined}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium text-[#2C5530] transition-colors hover:bg-[#E8EBE8] active:bg-[#DDE5DD] ${className}`}
    >
      <ArrowLeft className="h-5 w-5 shrink-0" />
      {!iconOnly && <span>Back</span>}
    </button>
  );
};

export default AppBackButton;
