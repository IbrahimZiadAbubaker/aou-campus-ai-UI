/**
 * AOU AI Campus Assistant — file purpose
 * Reusable copy-to-clipboard control with a short success state.
 */

import React, { useState } from 'react';

interface CopyButtonProps {
  text: string;
  label?: string;
}

/**
 * Copies message text to the clipboard and briefly reports success.
 */
export const CopyButton: React.FC<CopyButtonProps> = ({ text, label = 'Copy' }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard access can be blocked by browser permissions.
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? 'Copied' : label}
      title={copied ? 'Copied' : label}
      className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
    >
      <span className="material-symbols-outlined text-[17px]">
        {copied ? 'check' : 'content_copy'}
      </span>
    </button>
  );
};
