import React from 'react';

const Loader = ({ size = 'md', text = '' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} border-2 border-white/10 border-t-blood-600 rounded-full animate-spin`}
      />
      {text && <p className="text-sm text-dark-100">{text}</p>}
    </div>
  );
};

export const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <Loader size="lg" text="Loading..." />
  </div>
);

export default Loader;
