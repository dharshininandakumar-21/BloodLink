import React, { useState, useEffect } from 'react';

const Alert = ({ type = 'info', message, onClose, autoClose = 4000 }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (autoClose) {
      const t = setTimeout(() => {
        setVisible(false);
        onClose?.();
      }, autoClose);
      return () => clearTimeout(t);
    }
  }, [autoClose, onClose]);

  if (!visible || !message) return null;

  const styles = {
    success: 'bg-emerald-900/30 border-emerald-500/40 text-emerald-300',
    error:   'bg-blood-900/30  border-blood-500/40  text-blood-300',
    warning: 'bg-amber-900/30  border-amber-500/40  text-amber-300',
    info:    'bg-blue-900/30   border-blue-500/40   text-blue-300',
  };

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm mb-4 ${styles[type]}`}>
      <span className="text-base flex-shrink-0">{icons[type]}</span>
      <p className="flex-1">{message}</p>
      <button onClick={() => { setVisible(false); onClose?.(); }} className="opacity-60 hover:opacity-100 text-lg leading-none">
        ×
      </button>
    </div>
  );
};

// Toast notification (fixed bottom-right)
export const Toast = ({ toasts, removeToast }) => (
  <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm">
    {toasts.map((t) => (
      <div
        key={t.id}
        className="flex items-start gap-3 bg-dark-600 border border-white/10 border-l-4 border-l-blood-600 rounded-xl px-4 py-3 shadow-2xl animate-fadeIn"
      >
        <span className="text-lg flex-shrink-0">{t.icon || '🔔'}</span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-dark-50">{t.title}</p>
          <p className="text-xs text-dark-100 mt-0.5">{t.message}</p>
        </div>
        <button onClick={() => removeToast(t.id)} className="text-dark-200 hover:text-dark-50 text-lg leading-none">×</button>
      </div>
    ))}
  </div>
);

export default Alert;
