import React from 'react';
import { ShieldCheck, Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { APP_LOGO } from '../../assets/logo';
import { buildBrandedShareUrl, getDisplayPortalHost } from '../../utils/shareLinks';

interface PoweredByFooterProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export const PoweredByFooter: React.FC<PoweredByFooterProps> = ({
  variant = 'light',
  className = '',
}) => {
  const { language, settings } = useApp();
  const currentYear = new Date().getFullYear();
  const isDark = variant === 'dark';

  const brandedPortalUrl = buildBrandedShareUrl({
    customPublicUrl: settings?.publicAppUrl,
  });
  const displayHostLabel = getDisplayPortalHost(settings?.publicAppUrl);

  const tagline =
    language === 'ta'
      ? 'இலங்கையின் உத்தியோகபூர்வ தேசிய மாணவர் போட்டித் தளம்'
      : language === 'si'
      ? 'ශ්‍රී ලංකාවේ නිල ජාතික ශිෂ්‍ය තරඟාවලි වේදිකාව'
      : "Sri Lanka's Official National Student Competition Platform";

  return (
    <footer
      aria-label="Powered by HNC Competition"
      className={`w-full border-t transition-colors ${
        isDark
          ? 'border-slate-800/80 bg-slate-950/50 text-slate-300'
          : 'border-slate-200/90 bg-white/90 text-slate-600'
      } ${className}`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Official Emblem + Powered by HNC Competition */}
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div
            className={`w-9 h-9 rounded-xl p-1 flex items-center justify-center shrink-0 border ${
              isDark
                ? 'bg-white/10 border-white/15'
                : 'bg-blue-50 border-blue-200/80 shadow-2xs'
            }`}
          >
            <img
              src={APP_LOGO}
              alt="HNC Competition Logo"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
              <span
                className={`text-xs font-medium ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Powered by
              </span>
              <span
                className={`text-xs sm:text-sm font-black tracking-tight ${
                  isDark ? 'text-white' : 'text-blue-950'
                }`}
              >
                HNC Competition
              </span>
              <ShieldCheck
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDark ? 'text-emerald-400' : 'text-emerald-600'
                }`}
                aria-hidden="true"
              />
            </div>

            <p
              className={`text-[11px] leading-snug mt-0.5 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {tagline}
            </p>
          </div>
        </div>

        {/* Right: Canonical Portal Reference & Copyright */}
        <div className="flex flex-col sm:items-end items-center gap-0.5 text-[11px]">
          <a
            href={brandedPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center gap-1.5 font-mono font-semibold hover:underline transition-colors ${
              isDark ? 'text-blue-300 hover:text-blue-200' : 'text-blue-800 hover:text-blue-950'
            }`}
          >
            <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[260px] sm:max-w-xs">{displayHostLabel}</span>
          </a>
          <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>
            © {currentYear} HNC Competition. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
};
