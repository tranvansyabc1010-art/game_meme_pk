(function (root) {
  root.MemePK = root.MemePK || {};

  function svg(body) {
    return '<svg viewBox="0 0 64 64" class="skill-svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  const O = '#0b1020';

  const UTILITY = {
    kick: svg(
      '<path d="M9 48 Q26 56 54 34" fill="none" stroke="#38bdf8" stroke-width="5.5" opacity=".45"/>' +
      '<path d="M12 45 Q29 51 51 31" fill="none" stroke="#bae6fd" stroke-width="2.6"/>' +
      '<path d="M16 42 L34 26 L41 33 L24 49 Z" fill="#fef08a" stroke="' + O + '" stroke-width="2.6"/>' +
      '<path d="M35 24 L49 12 C53 10 56 14 55 18 L43 34 Z" fill="#fb923c" stroke="' + O + '" stroke-width="2.6"/>' +
      '<path d="M47 16 L51 20" stroke="#fff" stroke-width="2"/>' +
      '<polygon points="52,22 55,27 60,26 56,30 58,35 53,32 49,35 50,30 46,27 51,26" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
    ),
    dash: svg(
      '<path d="M8 22 H30 M6 32 H34 M12 42 H28" stroke="#67e8f9" stroke-width="3.4"/>' +
      '<path d="M26 20 L48 16 L56 26 L44 36 L52 46 L26 48 L36 33 Z" fill="#22d3ee" stroke="' + O + '" stroke-width="2.6"/>' +
      '<path d="M34 22 L47 20 L51 26 L41 34" fill="#cffafe" opacity=".75"/>' +
      '<circle cx="15" cy="16" r="2.6" fill="#a5f3fc"/>'
    ),
    dodge: svg(
      '<ellipse cx="21" cy="34" rx="10" ry="15" fill="#22d3ee" opacity=".32" stroke="#67e8f9" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<circle cx="21" cy="18" r="5" fill="#67e8f9" opacity=".5"/>' +
      '<path d="M20 46 C26 14, 48 14, 52 34" fill="none" stroke="#22d3ee" stroke-width="5.5"/>' +
      '<path d="M20 46 C26 14, 48 14, 52 34" fill="none" stroke="#ecfeff" stroke-width="2.2"/>' +
      '<polygon points="54,44 43,31 58,28" fill="#67e8f9" stroke="' + O + '" stroke-width="2.4"/>' +
      '<polygon points="15,28 17,32 21,33 17,35 15,39 13,35 9,33 13,32" fill="#fde047"/>'
    ),
    tag: svg(
      '<path d="M12 24 C18 10, 44 10, 52 24" fill="none" stroke="#4ade80" stroke-width="6"/>' +
      '<path d="M12 24 C18 10, 44 10, 52 24" fill="none" stroke="' + O + '" stroke-width="1.5" opacity=".5"/>' +
      '<polygon points="56,28 43,23 51,14" fill="#4ade80" stroke="' + O + '" stroke-width="2.4"/>' +
      '<path d="M52 40 C46 54, 20 54, 12 40" fill="none" stroke="#facc15" stroke-width="6"/>' +
      '<polygon points="8,36 21,41 13,50" fill="#facc15" stroke="' + O + '" stroke-width="2.4"/>' +
      '<circle cx="32" cy="32" r="6" fill="#fef08a" stroke="' + O + '" stroke-width="2.4"/>'
    )
  };

  const CHARS = {
    pepe: {
      punch: svg(
        '<circle cx="32" cy="33" r="16" fill="#4ade80" stroke="' + O + '" stroke-width="2.8"/>' +
        '<path d="M22 25 C22 18 28 18 28 24 M28 24 C28 17 36 17 36 24 M36 24 C36 18 42 18 42 25 M42 25 C42 20 47 21 47 27" fill="#4ade80" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M16 34 C13 30 16 25 22 27 L25 36 Z" fill="#22c55e" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M10 16 L18 22 M54 14 L46 21 M52 42 L44 38" stroke="#fde047" stroke-width="2.6"/>'
      ),
      skill1: svg(
        '<path d="M8 28 C12 20 22 20 26 28 C26 36 18 40 12 36 Z" fill="#4ade80" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="14" cy="24" r="3" fill="#fff" stroke="' + O + '" stroke-width="1.8"/><circle cx="15" cy="24" r="1.2" fill="' + O + '"/>' +
        '<path d="M22 30 C32 22 44 40 56 26" fill="none" stroke="#f472b6" stroke-width="10"/>' +
        '<path d="M22 30 C32 22 44 40 56 26" fill="none" stroke="' + O + '" stroke-width="2.2" opacity=".35"/>' +
        '<circle cx="55" cy="27" r="4.5" fill="#fb7185" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M52 14 L56 20 M60 22 L54 24" stroke="#fde047" stroke-width="2.2"/>'
      ),
      skill2: svg(
        '<path d="M6 42 Q18 28 30 40 T58 34 L58 52 H6 Z" fill="#38bdf8" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M12 46 Q24 38 38 46 T54 42" fill="none" stroke="#e0f2fe" stroke-width="2.4"/>' +
        '<path d="M22 10 C22 10 14 21 14 26 A8 8 0 0 0 30 26 C30 21 22 10 22 10 Z" fill="#0ea5e9" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M44 12 C44 12 38 20 38 24 A6 6 0 0 0 50 24 C50 20 44 12 44 12 Z" fill="#7dd3fc" stroke="' + O + '" stroke-width="2.2"/>'
      ),
      skill3: svg(
        '<rect x="28" y="28" width="9" height="28" rx="3" fill="#b45309" stroke="' + O + '" stroke-width="2.5"/>' +
        '<rect x="12" y="10" width="40" height="21" rx="5" fill="#22c55e" stroke="' + O + '" stroke-width="2.8"/>' +
        '<rect x="18" y="14" width="28" height="6" rx="3" fill="#86efac" opacity=".7"/>' +
        '<polygon points="48,34 42,45 48,45 44,56 56,42 50,42 55,34" fill="#fde047" stroke="' + O + '" stroke-width="2"/>' +
        '<path d="M14 40 L20 52 M20 40 L14 52 M17 38 V54 M11 46 H23" stroke="#7dd3fc" stroke-width="2.2"/>'
      ),
      skill4: svg(
        '<path d="M10 32 L58 14 L58 50 Z" fill="#22c55e" opacity=".4"/>' +
        '<rect x="14" y="24" width="44" height="16" rx="8" fill="#4ade80" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="16" y="29" width="42" height="6" rx="3" fill="#ecfdf5"/>' +
        '<circle cx="15" cy="32" r="10" fill="#86efac" stroke="' + O + '" stroke-width="2.6"/>' +
        '<circle cx="15" cy="32" r="5" fill="#fff"/>' +
        '<path d="M40 12 L46 20 M44 52 L48 44 M54 10 L58 16" stroke="#fde047" stroke-width="2.4"/>'
      )
    },
    bean: {
      punch: svg(
        '<ellipse cx="32" cy="33" rx="15" ry="18" fill="#84a98c" stroke="' + O + '" stroke-width="2.8"/>' +
        '<path d="M22 30 Q26 26 29 30 M35 30 Q38 26 42 30" fill="none" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M26 39 Q32 34 38 39" fill="none" stroke="' + O + '" stroke-width="2.5"/>' +
        '<circle cx="46" cy="24" r="7" fill="#a3c9a8" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M23 33 L21 44 M41 33 L43 44" stroke="#7dd3fc" stroke-width="2.8"/>'
      ),
      skill1: svg(
        '<path d="M13 50 L20 43 L25 48 L18 55 Z" fill="#92400e" stroke="' + O + '" stroke-width="2.3"/>' +
        '<path d="M21 44 L44 12 C49 8 56 14 52 20 L25 48 Z" fill="#d97706" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M29 38 L46 16" stroke="#fde68a" stroke-width="2.4" opacity=".8"/>' +
        '<polygon points="48,34 51,40 57,39 53,44 55,50 49,47 45,50 46,44 42,40 48,39" fill="#fde047" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill2: svg(
        '<path d="M10 26 L28 16 V48 L10 38 Z" fill="#38bdf8" stroke="' + O + '" stroke-width="2.6"/>' +
        '<rect x="6" y="27" width="6" height="10" rx="2" fill="#0284c7" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M35 20 Q43 32 35 44 M43 13 Q55 32 43 51" fill="none" stroke="#bae6fd" stroke-width="3.2"/>' +
        '<line x1="47" y1="22" x2="57" y2="42" stroke="#ef4444" stroke-width="3.6"/>' +
        '<line x1="57" y1="22" x2="47" y2="42" stroke="#ef4444" stroke-width="3.6"/>'
      ),
      skill3: svg(
        '<path d="M14 50 L42 12 C47 8 54 14 50 20 L20 55 Z" fill="#facc15" stroke="' + O + '" stroke-width="2.6"/>' +
        '<polygon points="44,24 52,18 58,28 52,40 42,36" fill="#7dd3fc" stroke="' + O + '" stroke-width="2.2" opacity=".9"/>' +
        '<path d="M14 22 L26 22 M20 16 L20 28 M16 18 L24 26 M24 18 L16 26" stroke="#e0f2fe" stroke-width="2.4"/>' +
        '<path d="M26 52 H52" stroke="#38bdf8" stroke-width="3.5"/>'
      ),
      skill4: svg(
        '<circle cx="32" cy="32" r="24" fill="#0c4a6e" opacity=".45"/>' +
        '<path d="M32 8 V56 M8 32 H56 M15 15 L49 49 M49 15 L15 49" stroke="#e0f2fe" stroke-width="3.4"/>' +
        '<path d="M32 8 L27 14 M32 8 L37 14 M32 56 L27 50 M32 56 L37 50 M8 32 L14 27 M8 32 L14 37 M56 32 L50 27 M56 32 L50 37" stroke="#7dd3fc" stroke-width="2.5"/>' +
        '<circle cx="32" cy="32" r="6" fill="#38bdf8" stroke="' + O + '" stroke-width="2.2"/>'
      )
    },
    panda: {
      punch: svg(
        '<circle cx="32" cy="36" r="16" fill="#f8fafc" stroke="' + O + '" stroke-width="2.8"/>' +
        '<circle cx="16" cy="24" r="6.5" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="26" cy="17" r="6.5" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="38" cy="17" r="6.5" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="48" cy="24" r="6.5" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<ellipse cx="32" cy="37" rx="9" ry="7.5" fill="#1e293b"/>'
      ),
      skill1: svg(
        '<path d="M32 8 L52 16 V33 C52 46 42 54 32 57 C22 54 12 46 12 33 V16 Z" fill="#fbbf24" opacity=".45" stroke="#fde047" stroke-width="2.6"/>' +
        '<path d="M22 48 L30 16 L40 18 L34 50 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M26 24 L48 34" stroke="#facc15" stroke-width="4.5"/>' +
        '<polygon points="48,30 51,36 57,36 52,40 54,46 48,42 42,46 44,40 39,36 45,36" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      ),
      skill2: svg(
        '<path d="M16 14 L48 14 L48 48 L32 56 L16 48 Z" fill="#64748b" stroke="' + O + '" stroke-width="2.5" opacity=".8"/>' +
        '<path d="M32 14 L29 28 L35 34 L30 54" fill="none" stroke="' + O + '" stroke-width="3"/>' +
        '<rect x="10" y="21" width="44" height="22" rx="4" transform="rotate(-14 32 32)" fill="#e11d48" stroke="' + O + '" stroke-width="2.6"/>' +
        '<rect x="16" y="25" width="12" height="5" rx="1.5" transform="rotate(-14 32 32)" fill="#fda4af" opacity=".6"/>' +
        '<path d="M46 10 L54 16 M52 24 L58 22" stroke="#fde047" stroke-width="2.6"/>'
      ),
      skill3: svg(
        '<path d="M6 20 H22 M4 32 H26 M8 44 H22" stroke="#fb923c" stroke-width="3.6"/>' +
        '<path d="M24 46 C20 28 32 12 46 16 C56 20 56 38 48 48 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.6"/>' +
        '<circle cx="38" cy="34" r="10" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M31 27 C34 22 42 22 45 27" fill="#1e293b"/>' +
        '<path d="M46 14 L56 22 M50 28 L58 32" stroke="#fde047" stroke-width="2.8"/>'
      ),
      skill4: svg(
        '<circle cx="32" cy="32" r="24" fill="#fbbf24" opacity=".32"/>' +
        '<rect x="20" y="8" width="24" height="16" rx="4" fill="#1e293b" stroke="#fde047" stroke-width="2.4"/>' +
        '<ellipse cx="32" cy="36" rx="17" ry="15" fill="#1e293b" stroke="#fde047" stroke-width="2.6"/>' +
        '<circle cx="19" cy="50" r="5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>' +
        '<circle cx="28" cy="53" r="5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>' +
        '<circle cx="37" cy="53" r="5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>' +
        '<circle cx="46" cy="50" r="5" fill="#1e293b" stroke="#fde047" stroke-width="2"/>' +
        '<ellipse cx="32" cy="36" rx="8.5" ry="6.5" fill="#fda4af" stroke="#fde047" stroke-width="1.8"/>'
      )
    },
    flork: {
      punch: svg(
        '<path d="M22 52 V24 C22 14 38 14 38 24 V42 L48 42 C54 42 54 52 46 52 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.8"/>' +
        '<circle cx="28" cy="24" r="1.8" fill="' + O + '"/><circle cx="34" cy="24" r="1.8" fill="' + O + '"/>' +
        '<path d="M27 29 Q31 28 35 29" stroke="' + O + '" stroke-width="1.8" fill="none"/>' +
        '<path d="M12 20 C18 28 18 36 12 44 M46 16 L54 20 M48 28 L57 28" stroke="#fb7185" stroke-width="2.6"/>'
      ),
      skill1: svg(
        '<circle cx="38" cy="28" r="17" fill="#334155" stroke="' + O + '" stroke-width="2.8"/>' +
        '<circle cx="38" cy="28" r="12" fill="#475569"/>' +
        '<path d="M32 22 A8 8 0 0 1 44 22" fill="none" stroke="#94a3b8" stroke-width="2.2"/>' +
        '<path d="M24 38 L8 52 C6 54 10 58 12 56 L27 42 Z" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<polygon points="48,10 51,15 57,14 53,18 55,23 50,20 46,23 47,18 43,15 48,14" fill="#fde047" stroke="' + O + '" stroke-width="1.5"/>'
      ),
      skill2: svg(
        '<path d="M8 26 H34 V35 H22 L19 48 H11 L13 35 H8 Z" fill="#475569" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="33" y="27" width="5" height="6" fill="#94a3b8" stroke="' + O + '" stroke-width="1.6"/>' +
        '<path d="M42 20 H56 L58 23 L56 26 H42 Z" fill="#fbbf24" stroke="' + O + '" stroke-width="2"/>' +
        '<path d="M45 30 H59 L61 33 L59 36 H45 Z" fill="#fde047" stroke="' + O + '" stroke-width="2"/>' +
        '<path d="M42 40 H55 L57 43 L55 46 H42 Z" fill="#f97316" stroke="' + O + '" stroke-width="2"/>'
      ),
      skill3: svg(
        '<path d="M6 26 H24 M4 35 H28 M10 44 H22" stroke="#ff7b54" stroke-width="3.2"/>' +
        '<path d="M18 32 L38 22 L43 32 L24 42 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M36 22 L54 16 C58 16 58 24 54 26 L40 33 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M44 46 L58 34" stroke="#38bdf8" stroke-width="3" stroke-dasharray="3 3"/>'
      ),
      skill4: svg(
        '<rect x="8" y="16" width="48" height="32" rx="6" fill="#e11d48" stroke="' + O + '" stroke-width="2.8"/>' +
        '<rect x="13" y="21" width="38" height="22" rx="3" fill="none" stroke="#fff" stroke-width="2"/>' +
        '<text x="32" y="38" text-anchor="middle" fill="#fff" font-size="18" font-weight="900" font-family="Segoe UI,sans-serif">OK</text>' +
        '<circle cx="52" cy="14" r="9" fill="#0f172a" stroke="#e879f9" stroke-width="2.2"/>' +
        '<line x1="47" y1="19" x2="57" y2="9" stroke="#e879f9" stroke-width="2.6"/>'
      )
    },
    doge: {
      punch: svg(
        '<circle cx="24" cy="24" r="11" fill="#fbbf24" stroke="' + O + '" stroke-width="2.5"/>' +
        '<circle cx="42" cy="36" r="12" fill="#f59e0b" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M8 22 H16 M8 36 H28 M12 46 H30" stroke="#fde047" stroke-width="3"/>' +
        '<path d="M42 16 L54 12 M48 22 L58 22" stroke="#fff" stroke-width="2.4"/>'
      ),
      skill1: svg(
        '<path d="M12 50 L44 12 C50 8 56 15 50 22 L19 56 Z" fill="#d97706" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M22 44 L44 18" stroke="#fef3c7" stroke-width="2.4"/>' +
        '<polygon points="18,14 21,20 28,20 22,24 24,30 18,26 12,30 14,24 8,20 15,20" fill="#fde047" stroke="' + O + '" stroke-width="1.8"/>' +
        '<circle cx="48" cy="44" r="4.5" fill="#fde047" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill2: svg(
        '<path d="M10 48 Q26 56 54 44" fill="none" stroke="#94a3b8" stroke-width="2.4" stroke-dasharray="4 3"/>' +
        '<rect x="20" y="24" width="24" height="8" rx="3" fill="#cbd5e1" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="10" y="13" width="12" height="30" rx="4" fill="#334155" stroke="' + O + '" stroke-width="2.5"/>' +
        '<rect x="42" y="13" width="12" height="30" rx="4" fill="#334155" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M16 18 V28 M48 18 V28" stroke="#64748b" stroke-width="2"/>'
      ),
      skill3: svg(
        '<path d="M20 52 C14 36 22 14 38 8 C34 22 44 26 42 40 C48 34 52 24 48 18 C56 30 52 50 36 56 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M28 50 C25 38 31 24 38 18 C40 28 46 34 40 50 Z" fill="#fde047"/>' +
        '<circle cx="34" cy="40" r="8" fill="#fbbf24" stroke="' + O + '" stroke-width="2.3"/>'
      ),
      skill4: svg(
        '<path d="M20 32 L58 10 L58 54 Z" fill="#ef4444" opacity=".45"/>' +
        '<path d="M22 32 L58 20 L58 44 Z" fill="#fff" opacity=".82"/>' +
        '<ellipse cx="44" cy="32" rx="6" ry="15" fill="none" stroke="#fff" stroke-width="2.8"/>' +
        '<circle cx="18" cy="32" r="12" fill="#f97316" stroke="' + O + '" stroke-width="2.8"/>' +
        '<path d="M14 26 H22 M13 32 H23" stroke="#fde047" stroke-width="2.4"/>'
      )
    },
    duck: {
      punch: svg(
        '<path d="M8 28 H24 C29 28 29 36 24 36 H14 V39 H8 Z" fill="#fed7aa" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M56 28 H40 C35 28 35 36 40 36 H50 V39 H56 Z" fill="#fed7aa" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="32" cy="18" r="3" fill="#fb7185"/><path d="M32 23 L32 42" stroke="#fda4af" stroke-width="2" stroke-dasharray="3 3"/>'
      ),
      skill1: svg(
        '<path d="M10 44 C10 14 52 10 54 34 C54 48 36 52 24 44" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-dasharray="5 3"/>' +
        '<polygon points="18,40 28,36 26,48" fill="#38bdf8" stroke="' + O + '" stroke-width="1.8"/>' +
        '<path d="M20 26 C26 16 42 18 44 28 C44 36 32 40 22 36 C16 34 16 30 20 26 Z" fill="#fde047" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M26 24 C32 22 36 25 36 30" fill="none" stroke="#ca8a04" stroke-width="2.4"/>'
      ),
      skill2: svg(
        '<path d="M12 46 Q32 34 54 46 Q46 56 32 54 Q16 56 12 46 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.3"/>' +
        '<circle cx="33" cy="46" r="6" fill="#f59e0b"/>' +
        '<path d="M32 10 C22 10 18 24 22 34 C26 42 38 42 42 34 C46 24 42 10 32 10 Z" fill="#fef9c3" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M26 19 Q28 14 33 14" stroke="#fff" stroke-width="2.2" fill="none"/>'
      ),
      skill3: svg(
        '<path d="M10 14 L30 34" stroke="#38bdf8" stroke-width="3.6" stroke-dasharray="4 3"/>' +
        '<path d="M22 36 C28 20 46 16 54 24 C48 34 40 44 26 46 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M28 38 L44 26" stroke="#93c5fd" stroke-width="2.4"/>' +
        '<polygon points="48,38 52,44 58,43 53,48 55,54 49,50 44,54 46,48 41,43 47,44" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      ),
      skill4: svg(
        '<path d="M8 46 Q32 52 56 46" fill="none" stroke="#38bdf8" stroke-width="3"/>' +
        '<circle cx="20" cy="36" r="9" fill="#facc15" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="17" cy="24" r="6.5" fill="#fde047" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M11 24 H8 L12 27 Z" fill="#f97316"/>' +
        '<circle cx="44" cy="32" r="11" fill="#facc15" stroke="' + O + '" stroke-width="2.5"/>' +
        '<circle cx="40" cy="18" r="8" fill="#fde047" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M32 18 H27 L33 22 Z" fill="#f97316" stroke="' + O + '" stroke-width="1.4"/>' +
        '<circle cx="38" cy="17" r="1.6" fill="' + O + '"/>'
      )
    },
    stork: {
      punch: svg(
        '<rect x="8" y="20" width="48" height="26" rx="4" fill="#e2e8f0" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M14 27 H20 M24 27 H30 M34 27 H40 M44 27 H50 M14 34 H22 M26 34 H38 M42 34 H50 M18 41 H46" stroke="#334155" stroke-width="3"/>' +
        '<path d="M26 10 L30 16 M38 10 L34 16" stroke="#38bdf8" stroke-width="2.6"/>'
      ),
      skill1: svg(
        '<rect x="9" y="12" width="46" height="32" rx="4" fill="#0f172a" stroke="' + O + '" stroke-width="2.8"/>' +
        '<rect x="13" y="16" width="38" height="24" rx="2" fill="#0284c7"/>' +
        '<path d="M24 16 L31 27 L25 32 L34 40 M31 27 L42 22" fill="none" stroke="#e0f2fe" stroke-width="2.5"/>' +
        '<rect x="26" y="44" width="12" height="6" fill="#475569" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M19 52 H45" stroke="#475569" stroke-width="4"/>'
      ),
      skill2: svg(
        '<path d="M18 18 H44 L40 52 H22 Z" fill="#92400e" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M16 18 H46 V24 H16 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="22" y="25" width="7" height="7" rx="1.5" fill="#e0f2fe" opacity=".8"/>' +
        '<rect x="31" y="28" width="7" height="7" rx="1.5" fill="#e0f2fe" opacity=".8"/>' +
        '<polygon points="48,6 41,20 48,20 44,32 58,16 50,16 55,6" fill="#38bdf8" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill3: svg(
        '<path d="M6 42 H22 M6 32 H18" stroke="#38bdf8" stroke-width="3.2"/>' +
        '<rect x="26" y="10" width="14" height="20" rx="5" fill="#334155" stroke="' + O + '" stroke-width="2.5"/>' +
        '<rect x="24" y="30" width="26" height="8" rx="3" fill="#475569" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M36 38 V49 M24 52 H48" stroke="#1e293b" stroke-width="4"/>' +
        '<circle cx="24" cy="54" r="3.5" fill="#38bdf8" stroke="' + O + '" stroke-width="1.8"/>' +
        '<circle cx="48" cy="54" r="3.5" fill="#38bdf8" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill4: svg(
        '<rect x="6" y="10" width="52" height="44" rx="5" fill="#1d4ed8" stroke="' + O + '" stroke-width="2.8"/>' +
        '<text x="16" y="33" fill="#fff" font-size="20" font-weight="900" font-family="Consolas,monospace">:(</text>' +
        '<text x="34" y="45" fill="#bae6fd" font-size="11" font-weight="900" font-family="Consolas,monospace">404</text>' +
        '<path d="M38 22 H50 M38 28 H48" stroke="#93c5fd" stroke-width="2.6"/>'
      )
    },
    carrot: {
      punch: svg(
        '<line x1="10" y1="54" x2="36" y2="28" stroke="#16a34a" stroke-width="5.5"/>' +
        '<path d="M32 22 L54 10 L42 32 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M37 25 L44 21" stroke="#fed7aa" stroke-width="2.2"/>' +
        '<path d="M50 22 L56 26 M40 12 L42 6" stroke="#fde047" stroke-width="2.4"/>'
      ),
      skill1: svg(
        '<ellipse cx="32" cy="32" rx="22" ry="22" fill="#f97316" opacity=".24" stroke="#fb923c" stroke-width="3" stroke-dasharray="9 6"/>' +
        '<path d="M16 18 C28 6 50 14 52 30" fill="none" stroke="#fde047" stroke-width="3.6"/>' +
        '<polygon points="56,34 46,27 57,23" fill="#fde047" stroke="' + O + '" stroke-width="1.8"/>' +
        '<path d="M16 48 L42 22" stroke="#16a34a" stroke-width="5"/>' +
        '<path d="M36 18 L50 14 L46 28 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.2"/>'
      ),
      skill2: svg(
        '<path d="M8 32 H34" stroke="#fed7aa" stroke-width="4"/>' +
        '<path d="M10 24 H24 M12 40 H26" stroke="#fde047" stroke-width="2.4"/>' +
        '<path d="M24 22 L58 32 L24 42 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M22 26 L12 18 L18 32 L12 46 L22 38 Z" fill="#22c55e" stroke="' + O + '" stroke-width="2.2"/>' +
        '<line x1="48" y1="12" x2="48" y2="52" stroke="#fb7185" stroke-width="2.6" stroke-dasharray="4 3"/>'
      ),
      skill3: svg(
        '<path d="M8 46 L22 34 L30 42 L16 54 Z" fill="#ef4444" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M14 44 L22 38 L24 42 Z" fill="#fde047"/>' +
        '<line x1="20" y1="40" x2="36" y2="26" stroke="#16a34a" stroke-width="6"/>' +
        '<path d="M31 20 L55 11 L44 35 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M12 24 L20 18 M40 48 L48 40" stroke="#fdba74" stroke-width="2.4"/>'
      ),
      skill4: svg(
        '<path d="M10 24 L24 10 M30 22 L44 8 M36 40 L52 24" stroke="#fde047" stroke-width="3.6"/>' +
        '<path d="M12 24 L28 36 L22 14 Z" fill="#f97316" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M26 30 L48 46 L38 18 Z" fill="#fb923c" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M38 40 L58 54 L50 28 Z" fill="#facc15" stroke="' + O + '" stroke-width="2.2"/>'
      )
    },
    lizard: {
      punch: svg(
        '<circle cx="32" cy="36" r="14" fill="#4ade80" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M20 26 L14 14 M28 22 L28 10 M38 22 L42 10 M45 28 L54 18" stroke="#4ade80" stroke-width="6"/>' +
        '<circle cx="14" cy="14" r="3.5" fill="#22c55e" stroke="' + O + '" stroke-width="1.8"/>' +
        '<circle cx="28" cy="10" r="3.5" fill="#22c55e" stroke="' + O + '" stroke-width="1.8"/>' +
        '<circle cx="42" cy="10" r="3.5" fill="#22c55e" stroke="' + O + '" stroke-width="1.8"/>' +
        '<circle cx="54" cy="18" r="3.5" fill="#22c55e" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill1: svg(
        '<path d="M12 44 C12 28 26 24 38 30 C46 34 52 24 52 16" fill="none" stroke="#22c55e" stroke-width="9"/>' +
        '<path d="M12 44 C12 28 26 24 38 30" fill="none" stroke="#86efac" stroke-width="2.6"/>' +
        '<path d="M26 20 L34 38 M34 20 L26 38" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 3"/>' +
        '<circle cx="48" cy="46" r="10" fill="#16a34a" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M48 41 V51 M43 46 H53" stroke="#fff" stroke-width="3"/>'
      ),
      skill2: svg(
        '<rect x="14" y="42" width="36" height="10" rx="3" fill="#64748b" stroke="' + O + '" stroke-width="2.5"/>' +
        '<rect x="18" y="30" width="28" height="13" rx="6" fill="#ef4444" stroke="' + O + '" stroke-width="2.6"/>' +
        '<rect x="24" y="33" width="16" height="4" rx="2" fill="#fca5a5"/>' +
        '<path d="M32 24 V9" stroke="#fde047" stroke-width="4.2"/>' +
        '<polygon points="32,6 24,16 40,16" fill="#fde047" stroke="' + O + '" stroke-width="2"/>'
      ),
      skill3: svg(
        '<path d="M10 34 C20 20 34 44 46 28" fill="none" stroke="#f472b6" stroke-width="9"/>' +
        '<circle cx="49" cy="24" r="6" fill="#fb7185" stroke="' + O + '" stroke-width="2.3"/>' +
        '<path d="M16 46 H38" stroke="#fde047" stroke-width="3.4"/>' +
        '<polygon points="10,46 20,40 20,52" fill="#fde047" stroke="' + O + '" stroke-width="2"/>'
      ),
      skill4: svg(
        '<rect x="12" y="18" width="28" height="18" rx="6" fill="#ef4444" stroke="' + O + '" stroke-width="2.4"/>' +
        '<circle cx="26" cy="27" r="4" fill="#fca5a5"/>' +
        '<path d="M12 46 H50 M12 46 L19 40 M12 46 L19 52 M50 46 L43 40 M50 46 L43 52" fill="none" stroke="#4ade80" stroke-width="3.2"/>' +
        '<polygon points="48,10 51,16 57,16 52,20 54,26 48,22 42,26 44,20 39,16 45,16" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      )
    },
    beluga: {
      punch: svg(
        '<ellipse cx="32" cy="37" rx="15" ry="13" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<circle cx="19" cy="23" r="5" fill="#fbcfe8" stroke="' + O + '" stroke-width="2.2"/>' +
        '<circle cx="28" cy="17" r="5" fill="#fbcfe8" stroke="' + O + '" stroke-width="2.2"/>' +
        '<circle cx="38" cy="17" r="5" fill="#fbcfe8" stroke="' + O + '" stroke-width="2.2"/>' +
        '<circle cx="46" cy="23" r="5" fill="#fbcfe8" stroke="' + O + '" stroke-width="2.2"/>' +
        '<ellipse cx="32" cy="38" rx="7.5" ry="5.5" fill="#f9a8d4"/>'
      ),
      skill1: svg(
        '<path d="M32 8 L52 16 V34 C52 46 42 54 32 57 C22 54 12 46 12 34 V16 Z" fill="#facc15" stroke="' + O + '" stroke-width="2.8"/>' +
        '<path d="M32 14 L46 20 V33 C46 42 39 48 32 51 C25 48 18 42 18 33 V20 Z" fill="#fef08a"/>' +
        '<path d="M22 33 L32 25 L42 33 L32 41 Z" fill="#f59e0b" stroke="' + O + '" stroke-width="2"/>' +
        '<polygon points="50,12 52,17 57,17 53,20 54,25 50,22 46,25 47,20 43,17 48,17" fill="#fff"/>'
      ),
      skill2: svg(
        '<ellipse cx="32" cy="32" rx="18" ry="23" fill="#a855f7" opacity=".4" stroke="#d8b4fe" stroke-width="3.2"/>' +
        '<ellipse cx="32" cy="32" rx="11" ry="15" fill="#6b21a8" stroke="#f0abfc" stroke-width="2.4"/>' +
        '<path d="M12 32 H34" stroke="#fde047" stroke-width="3.8"/>' +
        '<polygon points="40,32 29,24 29,40" fill="#fde047" stroke="' + O + '" stroke-width="2"/>'
      ),
      skill3: svg(
        '<path d="M18 28 H44 L40 48 H22 Z" fill="#2dd4bf" stroke="' + O + '" stroke-width="2.6"/>' +
        '<path d="M44 31 C52 31 52 43 42 43" fill="none" stroke="#2dd4bf" stroke-width="4.5"/>' +
        '<path d="M13 50 H49" stroke="#f8fafc" stroke-width="4"/>' +
        '<path d="M26 22 C24 16 28 14 26 9 M35 22 C33 16 37 14 35 9" fill="none" stroke="#99f6e4" stroke-width="2.5"/>'
      ),
      skill4: svg(
        '<path d="M26 8 H38 V13 H26 Z" fill="#eab308" stroke="' + O + '" stroke-width="2.2"/>' +
        '<circle cx="32" cy="35" r="20" fill="#facc15" stroke="' + O + '" stroke-width="2.8"/>' +
        '<circle cx="32" cy="35" r="15" fill="#fef9c3" stroke="' + O + '" stroke-width="2"/>' +
        '<path d="M32 35 V24 M32 35 L41 39" stroke="' + O + '" stroke-width="3"/>' +
        '<circle cx="32" cy="35" r="2.6" fill="#ef4444"/>'
      )
    },
    yasuo: {
      punch: svg(
        '<path d="M10 48 Q26 16 54 14" fill="none" stroke="#38bdf8" stroke-width="6" opacity=".48"/>' +
        '<path d="M14 50 L24 40 L28 44 L18 54 Z" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M22 42 L50 12 L54 16 L26 46 Z" fill="#e2e8f0" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="20" y="36" width="11" height="4" rx="1.5" transform="rotate(-45 25 38)" fill="#facc15" stroke="' + O + '" stroke-width="1.6"/>' +
        '<polygon points="48,30 51,35 57,34 53,39 55,44 49,41 45,44 46,39 42,34 48,35" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      ),
      skill1: svg(
        '<ellipse cx="32" cy="16" rx="19" ry="6.5" fill="#bae6fd" stroke="#0284c7" stroke-width="2.4"/>' +
        '<ellipse cx="32" cy="27" rx="15" ry="5.5" fill="#7dd3fc" stroke="#0284c7" stroke-width="2.2"/>' +
        '<ellipse cx="32" cy="38" rx="11" ry="4.5" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/>' +
        '<ellipse cx="32" cy="48" rx="6.5" ry="3.2" fill="#0ea5e9" stroke="#0284c7" stroke-width="1.8"/>' +
        '<path d="M22 14 C36 22 20 34 36 46" fill="none" stroke="#fff" stroke-width="2.4"/>' +
        '<path d="M50 22 L56 16 M12 30 L8 26" stroke="#fde047" stroke-width="2.2"/>'
      ),
      skill2: svg(
        '<path d="M6 26 H20 M4 35 H18 M8 44 H20" stroke="#f97316" stroke-width="3.2"/>' +
        '<path d="M22 16 H28 L34 36 H52" fill="none" stroke="#f8fafc" stroke-width="4.5"/>' +
        '<circle cx="30" cy="42" r="12" fill="#0284c7" stroke="' + O + '" stroke-width="2.6"/>' +
        '<circle cx="30" cy="42" r="6" fill="#bae6fd" stroke="' + O + '" stroke-width="2"/>' +
        '<circle cx="51" cy="46" r="6" fill="#475569" stroke="' + O + '" stroke-width="2.2"/>' +
        '<polygon points="48,14 51,20 57,19 53,24 55,29 49,26 45,29 46,24 42,19 48,20" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      ),
      skill3: svg(
        '<path d="M12 14 L52 50" stroke="#ec4899" stroke-width="7"/>' +
        '<path d="M52 14 L12 50" stroke="#a855f7" stroke-width="7"/>' +
        '<path d="M12 14 L52 50 M52 14 L12 50" stroke="#fdf2f8" stroke-width="2.2"/>' +
        '<path d="M24 26 L32 16 L40 26 L37 38 L32 42 L27 38 Z" fill="#881337" stroke="#f43f5e" stroke-width="2.4"/>' +
        '<circle cx="29" cy="29" r="2.2" fill="#fde047"/><circle cx="35" cy="29" r="2.2" fill="#fde047"/>'
      ),
      skill4: svg(
        '<circle cx="32" cy="32" r="24" fill="#38bdf8" opacity=".28"/>' +
        '<path d="M32 8 L48 16 L44 38 L32 54 L20 38 L16 16 Z" fill="#0284c7" stroke="#fde047" stroke-width="3"/>' +
        '<path d="M32 14 L42 20 L39 36 L32 47 L25 36 L22 20 Z" fill="#38bdf8" stroke="' + O + '" stroke-width="2"/>' +
        '<polygon points="32,19 38,30 32,40 26,30" fill="#fef08a" stroke="' + O + '" stroke-width="1.8"/>' +
        '<text x="32" y="56" text-anchor="middle" fill="#fde047" font-size="11" font-weight="900" font-family="Consolas,monospace">0/10</text>'
      )
    },
    redfan: {
      punch: svg(
        '<path d="M12 40 L34 26 L41 34 L20 48 Z" fill="#f8fafc" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M33 24 L50 14 C55 12 58 17 55 22 L40 34 Z" fill="#ef4444" stroke="' + O + '" stroke-width="2.5"/>' +
        '<path d="M40 32 L46 35 M46 28 L52 31" stroke="#fff" stroke-width="2"/>' +
        '<polygon points="18,16 21,22 28,21 23,26 25,32 19,28 14,32 16,26 11,21 17,22" fill="#fde047" stroke="' + O + '" stroke-width="1.6"/>'
      ),
      skill1: svg(
        '<line x1="54" y1="8" x2="54" y2="56" stroke="#f8fafc" stroke-width="6"/>' +
        '<line x1="54" y1="8" x2="54" y2="56" stroke="' + O + '" stroke-width="1.6"/>' +
        '<path d="M12 18 L48 28 L16 44" fill="none" stroke="#fde047" stroke-width="3.2" stroke-dasharray="4 3"/>' +
        '<circle cx="24" cy="40" r="13" fill="#f8fafc" stroke="' + O + '" stroke-width="2.6"/>' +
        '<polygon points="24,33 29,37 27,43 21,43 19,37" fill="#111827"/>' +
        '<polygon points="50,24 53,29 58,28 54,32 56,37 51,34 47,37 48,32 44,28 49,29" fill="#fde047"/>'
      ),
      skill2: svg(
        '<ellipse cx="32" cy="46" rx="24" ry="10" fill="#78350f" stroke="' + O + '" stroke-width="2.5"/>' +
        '<ellipse cx="32" cy="46" rx="16" ry="6" fill="#0f172a"/>' +
        '<circle cx="32" cy="34" r="11" fill="#fde6c4" stroke="' + O + '" stroke-width="2.5"/>' +
        '<circle cx="28" cy="33" r="1.8" fill="' + O + '"/><circle cx="36" cy="33" r="1.8" fill="' + O + '"/>' +
        '<circle cx="48" cy="18" r="9" fill="#16a34a" stroke="' + O + '" stroke-width="2.2"/>' +
        '<path d="M48 13 V23 M43 18 H53" stroke="#fff" stroke-width="2.8"/>'
      ),
      skill3: svg(
        '<rect x="16" y="10" width="32" height="44" rx="5" transform="rotate(-10 32 32)" fill="#ef4444" stroke="' + O + '" stroke-width="2.8"/>' +
        '<rect x="21" y="15" width="22" height="34" rx="2" transform="rotate(-10 32 32)" fill="none" stroke="#fecaca" stroke-width="1.8"/>' +
        '<text x="32" y="37" text-anchor="middle" transform="rotate(-10 32 32)" fill="#fff" font-size="11" font-weight="900" font-family="Consolas,monospace">+35%</text>' +
        '<path d="M48 12 L56 8 M50 20 L58 20 M14 14 L8 10" stroke="#fde047" stroke-width="2.6"/>'
      ),
      skill4: svg(
        '<path d="M10 50 V18 H54 V50" fill="none" stroke="#f8fafc" stroke-width="5.5"/>' +
        '<path d="M18 18 V50 M32 18 V50 M46 18 V50 M10 30 H54 M10 40 H54" stroke="#e2e8f0" stroke-width="1.6" opacity=".6"/>' +
        '<circle cx="32" cy="34" r="12" fill="#f97316" stroke="' + O + '" stroke-width="2"/>' +
        '<circle cx="32" cy="34" r="8.5" fill="#f8fafc" stroke="' + O + '" stroke-width="2"/>' +
        '<circle cx="32" cy="34" r="3.2" fill="#111827"/>' +
        '<text x="32" y="14" text-anchor="middle" fill="#fde047" font-size="11" font-weight="900" font-family="Consolas,monospace">90+7</text>'
      )
    },
    bluebird: {
      punch: svg(
        '<line x1="20" y1="54" x2="36" y2="28" stroke="#78350f" stroke-width="5.5" stroke-linecap="round"/>' +
        '<rect x="18" y="8" width="36" height="26" rx="4" transform="rotate(14 36 21)" fill="#f87171" stroke="' + O + '" stroke-width="2.6"/>' +
        '<text x="36" y="25" text-anchor="middle" transform="rotate(14 36 21)" fill="' + O + '" font-size="11" font-weight="900" font-family="Consolas,monospace">NGU</text>' +
        '<polygon points="14,34 17,40 23,39 19,44 21,50 15,47 10,50 12,44 8,39 14,40" fill="#fde047" stroke="' + O + '" stroke-width="1.5"/>'
      ),
      skill1: svg(
        '<path d="M32 6 L52 15 V32 C52 46 42 54 32 58 C22 54 12 46 12 32 V15 Z" fill="#0891b2" stroke="#fde047" stroke-width="3"/>' +
        '<path d="M32 13 L45 19 V31 C45 41 38 47 32 50 C26 47 19 41 19 31 V19 Z" fill="#22d3ee" stroke="' + O + '" stroke-width="2"/>' +
        '<rect x="23" y="23" width="18" height="14" rx="2" fill="#f87171" stroke="' + O + '" stroke-width="1.8"/>' +
        '<text x="32" y="34" text-anchor="middle" fill="#fff" font-size="9" font-weight="900" font-family="Consolas,monospace">SHD</text>'
      ),
      skill2: svg(
        '<circle cx="32" cy="32" r="22" fill="#a855f7" opacity=".28"/>' +
        '<path d="M12 32 A20 14 0 1 1 52 32" fill="none" stroke="#22d3ee" stroke-width="3.2" stroke-dasharray="5 3"/>' +
        '<path d="M52 32 A20 14 0 1 1 12 32" fill="none" stroke="#c084fc" stroke-width="3.2" stroke-dasharray="5 3"/>' +
        '<ellipse cx="32" cy="36" rx="18" ry="6" fill="#1e293b" stroke="' + O + '" stroke-width="2.4"/>' +
        '<path d="M21 35 L23 21 Q32 17 41 21 L43 35 Z" fill="#334155" stroke="' + O + '" stroke-width="2.4"/>' +
        '<rect x="22" y="29" width="20" height="4" fill="#fde047"/>'
      ),
      skill3: svg(
        '<rect x="8" y="34" width="48" height="18" rx="4" fill="#22c55e" stroke="' + O + '" stroke-width="2.6"/>' +
        '<polygon points="15,34 20,18 25,34" fill="#4ade80" stroke="' + O + '" stroke-width="2"/>' +
        '<polygon points="27,34 32,14 37,34" fill="#4ade80" stroke="' + O + '" stroke-width="2"/>' +
        '<polygon points="39,34 44,18 49,34" fill="#4ade80" stroke="' + O + '" stroke-width="2"/>' +
        '<circle cx="48" cy="14" r="6" fill="#f43f5e" stroke="' + O + '" stroke-width="1.8"/>'
      ),
      skill4: svg(
        '<rect x="6" y="14" width="28" height="22" rx="3" transform="rotate(-14 20 25)" fill="#fb7185" stroke="' + O + '" stroke-width="2.2"/>' +
        '<rect x="30" y="10" width="28" height="22" rx="3" transform="rotate(14 44 21)" fill="#f87171" stroke="' + O + '" stroke-width="2.2"/>' +
        '<rect x="14" y="28" width="36" height="26" rx="4" fill="#ef4444" stroke="#fde047" stroke-width="2.6"/>' +
        '<text x="32" y="45" text-anchor="middle" fill="#fff" font-size="12" font-weight="900" font-family="Consolas,monospace">NGU!</text>'
      )
    }
  };

  root.MemePK.SkillIcons = {
    get: function (charId, skillKey) {
      const c = CHARS[charId];
      if (c && c[skillKey]) return c[skillKey];
      return UTILITY[skillKey] || UTILITY.dodge;
    },
    getUtility: function (utilKey) {
      return UTILITY[utilKey] || UTILITY.dodge;
    },
    CHARS: CHARS,
    UTILITY: UTILITY
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.MemePK.SkillIcons;
  }
})(typeof window !== 'undefined' ? window : globalThis);
