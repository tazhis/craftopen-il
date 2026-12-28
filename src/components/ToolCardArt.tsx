import { studioIds } from '../lib/collection';

/** Use renders of the three printable starter designs where available. */
export function ToolCardArt({ id, compact = false }: { id: string; compact?: boolean }) {
  const heightClass = compact ? 'h-32' : 'h-40';
  if (id === '3d-keycaps') return (
    <div dir="ltr" className={'flex items-center justify-center overflow-hidden bg-gradient-to-tr from-teal-100 via-slate-50 to-orange-100 '+heightClass}>
      {[2,0,3].map(i => <img key={i} src={'./samples/capsart-'+i+'.webp'} alt=""
        className={'shrink-0 object-contain transition-transform group-hover:scale-105 '+(i===0?'z-10 -mx-[13%] w-[53%]':'w-[41%]')} />)}
    </div>
  );
  if (id === '3d-terrain') return (
    <div className={'flex items-center justify-center overflow-hidden bg-gradient-to-tr from-[#102538] to-[#18565a] '+heightClass}>
      <img src="./samples/terrainart-0.webp" alt="תבליט של מכתש רמון" className="h-full object-contain transition-transform group-hover:scale-105"/>
    </div>
  );
  if (id === '3d-topology') return (
    <div dir="ltr" className={`flex w-full items-center justify-center overflow-hidden bg-gradient-to-tr from-slate-950 via-[#153347] to-slate-800 ${heightClass}`}>
      {[1,0,4].map(i => <img key={i} src={'./samples/topology-'+i+'.webp'} alt=""
        className={`h-[92%] object-contain transition-transform group-hover:scale-105 ${i===0?'z-10 -mx-[5%] w-[44%]':'w-[32%]'}`} />)}
    </div>
  );
  const studio = studioIds.find(kind => id === '3d-' + kind);
  if (studio) {
    const wide = studio === 'bookmark' || studio === 'cables';
    return (
      <div aria-hidden="true" dir="ltr"
        className={`relative isolate flex w-full items-center justify-center overflow-hidden border-b border-slate-200/80 bg-gradient-to-br from-slate-100 via-[#f5f1e8] to-[#e3e9e9] ${heightClass}`}>
        <div className="absolute inset-0 -z-10 opacity-30"
          style={{ backgroundImage: 'radial-gradient(#94a3b8 0.65px, transparent 0.8px)', backgroundSize: '13px 13px' }} />
        {wide ? [0, 1, 2].map(i => (
          <img key={i} loading="lazy" src={'./samples/' + studio + '-' + i + '.webp'} alt=""
            className="absolute h-[73%] w-[57%] object-contain transition-transform group-hover:scale-105"
            style={{ left: (21.5 + (i-1)*20) + '%', top: (13.5 + (i-1)*23) + '%', transform: studio === 'bookmark' ? 'rotate(3deg)' : 'rotate(-2deg)' }} />
        )) : [1, 0, 2].map((i, index) => (
          <img key={i} loading="lazy" src={'./samples/' + studio + '-' + i + '.webp'} alt=""
            className={`object-contain transition-transform duration-300 group-hover:scale-105 ${index === 1 ? 'z-10 -mx-[6%] h-[93%] w-[44%] drop-shadow-md' : 'h-[71%] w-[33%]'}`} />
        ))}
      </div>
    );
  }

  const renderScene = () => {
    switch (id) {
      case 'siddur':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id="art-sid-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#131C31" />
                <stop offset="100%" stopColor="#090F1D" />
              </linearGradient>
              <linearGradient id="art-sid-cover" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#26334D" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id="art-gold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F6DF93" />
                <stop offset="50%" stopColor="#D4A438" />
                <stop offset="100%" stopColor="#B88326" />
              </linearGradient>
            </defs>
            <rect width="280" height="120" fill="url(#art-sid-bg)" />
            <circle cx="215" cy="58" r="68" fill="#D4A438" fillOpacity="0.12" />
            <g transform="translate(106 10)">
              <rect x="-3" y="4" width="6" height="92" rx="2" fill="#EFE9D8" />
              <rect width="68" height="100" rx="4" fill="url(#art-sid-cover)" stroke="url(#art-gold)" strokeWidth="1.2" />
              <rect x="6" y="6" width="56" height="88" rx="2" fill="none" stroke="url(#art-gold)" strokeWidth="0.9" strokeDasharray="3 1.5" />
              <path d="M 34 18 L 38 25 L 34 32 L 30 25 Z" fill="none" stroke="url(#art-gold)" strokeWidth="1" />
              <rect x="18" y="40" width="32" height="5" rx="2.5" fill="url(#art-gold)" />
              <rect x="24" y="50" width="20" height="2.8" rx="1.4" fill="url(#art-gold)" opacity="0.7" />
              <circle cx="34" cy="68" r="10" fill="none" stroke="url(#art-gold)" strokeWidth="0.9" />
              <circle cx="34" cy="68" r="3" fill="url(#art-gold)" />
              <rect x="16" y="84" width="36" height="2" rx="1" fill="url(#art-gold)" opacity="0.55" />
            </g>
            <g transform="translate(22 30)" opacity="0.85">
              <path d="M 0 0 L 58 0 M 0 12 L 42 12 M 0 24 L 50 24" stroke="#D4A438" strokeWidth="1" strokeDasharray="2 3" opacity="0.45" />
              <rect x="0" y="38" width="46" height="18" rx="4" fill="none" stroke="#F6DF93" strokeWidth="1" opacity="0.6" />
              <text x="23" y="50" textAnchor="middle" fill="#F6DF93" fontSize="8" fontWeight="700">115×165</text>
            </g>
          </svg>
        );

      case '3d-hanukkiah':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#131B2E" />
            <circle cx="140" cy="40" r="65" fill="#F59E0B" fillOpacity="0.14" />
            <g transform="translate(36 22)">
              {/* Stepped base plinth */}
              <rect x="0" y="64" width="208" height="20" rx="3" fill="#0F172A" stroke="#334155" strokeWidth="1" />
              <rect x="0" y="62" width="208" height="3" fill="#D4A438" />
              <text x="104" y="78" textAnchor="middle" fill="#F6DF93" fontSize="9.5" fontWeight="700">נס גדול היה פה</text>
              {/* 8 cups + elevated center Shamash + warm candle flames */}
              {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((slot) => {
                const cx = 104 + slot * 22;
                const isShamash = slot === 0;
                const cupY = isShamash ? 30 : 44;
                return (
                  <g key={slot}>
                    {isShamash && <rect x={cx - 7} y="44" width="14" height="20" rx="1" fill="#1E293B" />}
                    <rect x={cx - 5.5} y={cupY} width="11" height="16" rx="2" fill="#D4A438" />
                    <path d={`M ${cx} ${cupY - 12} Q ${cx + 4} ${cupY - 5} ${cx} ${cupY - 1} Q ${cx - 4} ${cupY - 5} ${cx} ${cupY - 12} Z`} fill="#FEF08A" />
                  </g>
                );
              })}
            </g>
          </svg>
        );

      case '3d-kiddush':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#182132" />
            <circle cx="132" cy="54" r="60" fill="#D4A438" fillOpacity="0.14" />
            {/* Goblet */}
            <g transform="translate(96 14)">
              <path d="M 10 4 L 54 4 Q 52 44 35 50 L 35 76 L 50 86 L 50 92 L 14 92 L 14 86 L 29 76 L 29 50 Q 12 44 10 4 Z" fill="#0F172A" stroke="#D4A438" strokeWidth="1.6" />
              <rect x="9" y="3" width="46" height="4.5" rx="2" fill="#D4A438" />
              <ellipse cx="32" cy="62" rx="7" ry="4" fill="#D4A438" />
              <text x="32" y="31" textAnchor="middle" fill="#F6DF93" fontSize="9.5" fontWeight="700">שבת שלום</text>
            </g>
            {/* Matching saucer beside */}
            <g transform="translate(178 82)">
              <ellipse cx="30" cy="18" rx="30" ry="10" fill="#0F172A" stroke="#D4A438" strokeWidth="1.8" />
              <ellipse cx="30" cy="18" rx="16" ry="5" fill="none" stroke="#F6DF93" strokeWidth="0.8" opacity="0.65" />
            </g>
          </svg>
        );

      case '3d-cookie':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#231D2B" />
            {/* Pink cutter silhouette on left */}
            <g transform="translate(88 60)">
              <polygon points="0,-38 11,-15 36,-19 20,0 36,19 11,15 0,38 -11,15 -36,19 -20,0 -36,-19 -11,-15" fill="none" stroke="#F472B6" strokeWidth="5.5" strokeLinejoin="round" />
              <polygon points="0,-38 11,-15 36,-19 20,0 36,19 11,15 0,38 -11,15 -36,19 -20,0 -36,-19 -11,-15" fill="none" stroke="#FBCFE8" strokeWidth="1.4" strokeLinejoin="round" />
            </g>
            {/* Cream dough stamp beside */}
            <g transform="translate(192 60)">
              <circle r="33" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
              <circle r="27" fill="none" stroke="#D4A438" strokeWidth="1.4" strokeDasharray="3 2" />
              <text x="0" y="-3" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800">שנה</text>
              <text x="0" y="12" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800">טובה</text>
            </g>
          </svg>
        );

      case '3d-nameplate':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#172031" />
            <g transform="translate(56 18)">
              <path d="M 0 84 L 0 32 Q 0 0 84 0 Q 168 0 168 32 L 168 84 Z" fill="#0F172A" stroke="#D4A438" strokeWidth="2.4" />
              <path d="M 8 78 L 8 34 Q 8 8 84 8 Q 160 8 160 34 L 160 78 Z" fill="none" stroke="#F6DF93" strokeWidth="1" opacity="0.6" />
              <circle cx="84" cy="24" r="6" fill="#D4A438" />
              <text x="84" y="52" textAnchor="middle" fill="#F6DF93" fontSize="18" fontWeight="800">משפחת כהן</text>
              <text x="84" y="69" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontWeight="600">כאן גרים בכיף</text>
            </g>
          </svg>
        );

      case '3d-dreidel':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#152038" />
            <circle cx="140" cy="60" r="62" fill="#2563EB" fillOpacity="0.18" />
            <g transform="translate(114 14)">
              {/* Handle */}
              <rect x="20" y="0" width="12" height="22" rx="3" fill="#D4A438" />
              {/* Crown collar */}
              <rect x="0" y="22" width="52" height="5" rx="2" fill="#F6DF93" />
              {/* Body */}
              <rect x="2" y="27" width="48" height="44" rx="4" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="1" />
              <text x="26" y="57" textAnchor="middle" fill="#F6DF93" fontSize="24" fontWeight="800">נ</text>
              {/* Spinning cone tip */}
              <polygon points="4,71 48,71 26,95" fill="#1E40AF" />
            </g>
            <text x="58" y="64" textAnchor="middle" fill="#F6DF93" fontSize="14" fontWeight="700" opacity="0.8">נ · ג · ה · פ</text>
            <text x="222" y="64" textAnchor="middle" fill="#93C5FD" fontSize="10" fontWeight="700" opacity="0.8">ללא תמיכות</text>
          </svg>
        );

      case '3d-coaster':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#1A2232" />
            {/* Mandala coaster */}
            <g transform="translate(106 60)">
              <circle r="44" fill="#0F172A" stroke="#D4A438" strokeWidth="3" />
              <circle r="35" fill="none" stroke="#F6DF93" strokeWidth="1.2" />
              <rect x="-22" y="-22" width="44" height="44" fill="none" stroke="#D4A438" strokeWidth="2.2" />
              <rect x="-22" y="-22" width="44" height="44" transform="rotate(45)" fill="none" stroke="#F6DF93" strokeWidth="2.2" />
              <circle r="6" fill="#D4A438" />
            </g>
            {/* Ergonomic phone stand silhouette */}
            <g transform="translate(182 26)">
              <path d="M 4 68 L 56 68 L 56 62 L 26 62 L 42 8 L 34 6 L 14 62 L 10 62 L 10 52 L 4 52 Z" fill="#D4A438" />
              <text x="32" y="82" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="700">מנדלה + מעמד</text>
            </g>
          </svg>
        );

      case '3d-keychain':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#182030" />
            <path d="M 0 90 L 280 90 M 0 105 L 280 105 M 60 0 L 60 120 M 140 0 L 140 120 M 220 0 L 220 120" stroke="#94A3B8" strokeOpacity="0.12" strokeWidth="1" />
            <ellipse cx="140" cy="88" rx="88" ry="12" fill="#000" fillOpacity="0.38" />
            <g transform="translate(48 34)">
              <rect x="0" y="10" width="168" height="46" rx="23" fill="#0F172A" />
              <rect x="0" y="0" width="168" height="46" rx="23" fill="#26334D" stroke="#D4A438" strokeWidth="2.4" />
              <circle cx="144" cy="23" r="10" fill="#182030" stroke="#D4A438" strokeWidth="2" />
              <circle cx="30" cy="23" r="9" fill="#D4A438" opacity="0.92" />
              <path d="M 30 17 L 32 21 L 36 21.5 L 33 24.5 L 33.8 29 L 30 26.8 L 26.2 29 L 27 24.5 L 24 21.5 L 28 21 Z" fill="#0F172A" />
              <text x="90" y="29" textAnchor="middle" fill="#F6DF93" fontSize="22" fontWeight="800">יוסף</text>
            </g>
            <rect x="190" y="12" width="76" height="18" rx="9" fill="#059669" fillOpacity="0.22" stroke="#10B981" strokeWidth="1" />
            <text x="228" y="24" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontWeight="700">AMS 3MF</text>
          </svg>
        );

      case '3d-mezuzah':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#1A2233" />
            <path d="M 0 98 L 280 98 M 40 0 L 40 120 M 140 0 L 140 120 M 240 0 L 240 120" stroke="#CBD5E1" strokeOpacity="0.1" />
            <g transform="translate(112 10)">
              <rect x="-4" y="6" width="8" height="8" rx="2" fill="#E2E8F0" opacity="0.3" />
              <rect x="12" y="2" width="32" height="96" rx="8" fill="#F8FAFC" />
              <rect x="12" y="10" width="32" height="3" fill="#D4A438" />
              <rect x="12" y="85" width="32" height="3" fill="#D4A438" />
              <rect x="16" y="18" width="3" height="62" rx="1.5" fill="#D4A438" />
              <rect x="37" y="18" width="3" height="62" rx="1.5" fill="#D4A438" />
              <rect x="16" y="16" width="24" height="3.5" rx="1" fill="#D4A438" />
              <text x="28" y="48" textAnchor="middle" fill="#D4A438" fontSize="22" fontWeight="800">ש</text>
            </g>
            <g transform="translate(26 42)" opacity="0.82">
              <text x="0" y="0" textAnchor="start" direction="ltr" fill="#94A3B8" fontSize="8">10/12/15/20 cm</text>
              <line x1="0" y1="8" x2="66" y2="8" stroke="#D4A438" strokeWidth="1" strokeDasharray="3 2" />
              <text x="33" y="23" textAnchor="middle" fill="#F6DF93" fontSize="9.5" fontWeight="700">ללא תמיכות</text>
            </g>
          </svg>
        );

      case '3d-lithophane':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <defs>
              <radialGradient id="art-lith-glow" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#0F172A" />
              </radialGradient>
            </defs>
            <rect width="280" height="120" fill="#0B1120" />
            <circle cx="140" cy="60" r="76" fill="url(#art-lith-glow)" opacity="0.75" />
            <path d="M 88 22 Q 140 6 192 22 L 192 98 Q 140 82 88 98 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.5" />
            <path d="M 96 86 Q 118 54 138 72 Q 160 44 184 82 L 184 91 Q 140 78 96 91 Z" fill="#92400E" fillOpacity="0.45" />
            <circle cx="122" cy="40" r="9" fill="#B45309" fillOpacity="0.28" />
          </svg>
        );

      case '3d-vessel':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#1E2430" />
            <ellipse cx="140" cy="100" rx="95" ry="12" fill="#000" fillOpacity="0.42" />
            {/* Twisted vessel */}
            <g transform="translate(88 18)">
              <rect x="0" y="6" width="60" height="72" rx="10" fill="#0F172A" />
              <path d="M 8 8 Q 20 44 12 78 M 20 8 Q 32 44 24 78 M 32 8 Q 44 44 36 78 M 44 8 Q 56 44 48 78" stroke="#334155" strokeWidth="2.2" fill="none" />
              <rect x="-2" y="4" width="64" height="7" rx="3" fill="#D4A438" />
              <rect x="-1" y="34" width="62" height="22" rx="4" fill="#1E293B" />
              <text x="30" y="50" textAnchor="middle" fill="#F6DF93" fontSize="14" fontWeight="800">צדקה</text>
            </g>
            {/* Coin-slot lid beside it */}
            <g transform="translate(174 62)">
              <ellipse cx="26" cy="24" rx="26" ry="14" fill="#B88326" />
              <ellipse cx="26" cy="20" rx="26" ry="14" fill="#E6BC57" stroke="#F8E7B0" strokeWidth="1" />
              <rect x="14" y="18" width="24" height="4" rx="2" fill="#1E293B" />
            </g>
          </svg>
        );

      case 'box':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#F4EFE6" />
            <g stroke="#B45309" strokeWidth="1.6" fill="#E8CFA6">
              <path d="M 48 26 L 68 26 L 68 20 L 84 20 L 84 26 L 104 26 L 104 20 L 118 20 L 118 40 L 124 40 L 124 56 L 118 56 L 118 76 L 124 76 L 124 94 L 48 94 Z" />
              <rect x="142" y="28" width="90" height="62" rx="2" fill="#DFBE8E" />
              <path d="M 142 42 L 232 42 M 187 28 L 187 90" stroke="#92400E" strokeWidth="1.2" strokeDasharray="3 2" />
            </g>
            <text x="187" y="70" textAnchor="middle" fill="#451A03" fontSize="11" fontWeight="700">Kerf 0.15mm</text>
          </svg>
        );

      case 'batch':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#F7F4EE" />
            <rect x="20" y="14" width="240" height="92" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeDasharray="4 3" />
            {[
              [42, 32, 'נועה'],
              [106, 32, 'אורי'],
              [170, 32, 'תמר'],
              [42, 66, 'יובל'],
              [106, 66, 'מאיה'],
              [170, 66, 'עומר'],
            ].map(([x, y, name], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <rect width="58" height="24" rx="12" fill={i % 2 === 0 ? '#E8CFA6' : '#1E293B'} stroke={i % 2 === 0 ? '#8A5A2B' : '#D4A438'} strokeWidth="1.3" />
                <circle cx="48" cy="12" r="3" fill="#FFFFFF" stroke="#FF0000" strokeWidth="0.9" />
                <text x="24" y="15.5" textAnchor="middle" fill={i % 2 === 0 ? '#3B2314' : '#F6DF93'} fontSize="10" fontWeight="700">{name}</text>
              </g>
            ))}
          </svg>
        );

      case 'stencil':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#1E293B" />
            <text x="140" y="68" textAnchor="middle" fill="#FDE68A" fontSize="54" fontWeight="800" fontFamily="serif">שלום</text>
            <line x1="112" y1="30" x2="112" y2="76" stroke="#1E293B" strokeWidth="4" />
            <line x1="168" y1="24" x2="168" y2="78" stroke="#1E293B" strokeWidth="4" />
            <rect x="64" y="84" width="152" height="7" rx="3.5" fill="#D4A438" />
          </svg>
        );

      case 'judaica':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#3B2315" />
            <circle cx="140" cy="60" r="64" fill="#D4A438" fillOpacity="0.16" />
            {/* Interlaced Star of David */}
            <g transform="translate(140 60)">
              <polygon points="0,-42 36,21 -36,21" fill="none" stroke="#F6DF93" strokeWidth="3.2" />
              <polygon points="0,42 36,-21 -36,-21" fill="none" stroke="#D4A438" strokeWidth="3.2" />
              <circle r="16" fill="#5E3A24" stroke="#F6DF93" strokeWidth="1.2" />
              <text x="0" y="5" textAnchor="middle" fill="#F6DF93" fontSize="13" fontWeight="700">חי</text>
            </g>
          </svg>
        );

      case 'hebrew-fixer':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#EFF6FF" />
            <rect x="28" y="24" width="100" height="32" rx="8" fill="#FEE2E2" stroke="#FCA5A5" />
            <text x="78" y="45" textAnchor="middle" fill="#991B1B" fontSize="14" fontWeight="700">םולש</text>
            <path d="M 134 40 L 146 40 M 142 35 L 148 40 L 142 45" stroke="#1E40AF" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <rect x="152" y="24" width="100" height="32" rx="8" fill="#DCFCE7" stroke="#86EFAC" />
            <text x="202" y="45" textAnchor="middle" fill="#166534" fontSize="14" fontWeight="700">שלום</text>
            <rect x="52" y="72" width="176" height="24" rx="12" fill="#1E293B" />
            <text x="140" y="88" textAnchor="middle" fill="#F6DF93" fontSize="10" fontWeight="700">LightBurn · xTool · Cricut · AutoCAD</text>
          </svg>
        );

      case 'qr':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#F8FAFC" />
            <g transform="translate(102 22)">
              <rect width="76" height="76" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
              <rect x="10" y="10" width="20" height="20" rx="3" fill="none" stroke="#0F172A" strokeWidth="3.5" />
              <rect x="16" y="16" width="8" height="8" rx="1" fill="#D4A438" />
              <rect x="46" y="10" width="20" height="20" rx="3" fill="none" stroke="#0F172A" strokeWidth="3.5" />
              <rect x="52" y="16" width="8" height="8" rx="1" fill="#0F172A" />
              <rect x="10" y="46" width="20" height="20" rx="3" fill="none" stroke="#0F172A" strokeWidth="3.5" />
              <rect x="16" y="52" width="8" height="8" rx="1" fill="#0F172A" />
              <rect x="40" y="40" width="7" height="7" fill="#0F172A" />
              <rect x="52" y="40" width="7" height="7" fill="#D4A438" />
              <rect x="46" y="52" width="7" height="7" fill="#0F172A" />
              <rect x="58" y="58" width="7" height="7" fill="#0F172A" />
            </g>
          </svg>
        );

      case 'print-calculator':
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#172031" />
            {/* Printer with a part on the bed */}
            <g transform="translate(52 18)">
              <rect width="84" height="84" rx="8" fill="#0F172A" stroke="#475569" strokeWidth="2" />
              <path d="M 8 24 L 76 24" stroke="#94A3B8" strokeWidth="3" />
              <path d="M 34 18 L 50 18 L 50 32 L 42 40 L 34 32 Z" fill="#D4A438" />
              <path d="M 26 68 L 26 56 L 58 56 L 58 68 M 26 62 L 58 62 M 26 50 L 42 50" fill="none" stroke="#F6DF93" strokeWidth="4" />
              <rect x="12" y="70" width="60" height="5" rx="2" fill="#64748B" />
            </g>
            {/* Price tag */}
            <g transform="translate(152 34)">
              <path d="M 16 0 L 80 0 Q 86 0 86 6 L 86 46 Q 86 52 80 52 L 16 52 L 0 26 Z" fill="#D4A438" />
              <circle cx="16" cy="26" r="4" fill="#172031" />
              <text x="52" y="38" textAnchor="middle" fill="#0F172A" fontSize="34" fontWeight="800">₪</text>
            </g>
          </svg>
        );

      case 'print-pricing':
        return <svg viewBox="0 0 280 120" aria-hidden="true" className="h-full w-full bg-[#102438]" direction="ltr">
          <circle cx="69" cy="60" r="36" fill="none" stroke="#40516a" strokeWidth="14"/>
          <circle cx="69" cy="60" r="36" fill="none" stroke="#5eead4" strokeWidth="14" strokeDasharray="116 112" transform="rotate(-90 69 60)"/>
          <circle cx="69" cy="60" r="36" fill="none" stroke="#fbbf24" strokeWidth="14" strokeDasharray="46 182" transform="rotate(100 69 60)"/>
          <text x="69" y="69" fill="white" textAnchor="middle" fontSize="28">₪</text>
          {['PLA','PETG','ABS'].map((m,i)=><g key={m} transform={'translate(135 '+(36+i*28)+')'}>
            <text y="3" fontSize="10" fill="white">{m}</text>
            <rect x="36" y="-5" width={79-i*19} height="9" rx="4" fill={['#5eead4','#fbbf24','#94a3b8'][i]}/>
          </g>)}
        </svg>;
      default:
        return (
          <svg viewBox="0 0 280 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <rect width="280" height="120" fill="#F1F5F9" />
            <g transform="translate(52 20)">
              <rect width="176" height="80" rx="10" fill="#0F172A" />
              <rect x="12" y="12" width="152" height="24" rx="4" fill="#1E293B" />
              <text x="88" y="29" textAnchor="middle" fill="#F6DF93" fontSize="14" fontWeight="700">18% מע״מ · Rotary</text>
              <rect x="12" y="46" width="46" height="22" rx="4" fill="#334155" />
              <rect x="65" y="46" width="46" height="22" rx="4" fill="#334155" />
              <rect x="118" y="46" width="46" height="22" rx="4" fill="#D4A438" />
            </g>
          </svg>
        );
    }
  };

  return (
    <div className={`relative ${heightClass} w-full overflow-hidden rounded-t-2xl border-b border-slate-200/80 ${id === 'siddur' ? 'bg-[#090F1D]' : ''}`}>
      {renderScene()}
    </div>
  );
}
