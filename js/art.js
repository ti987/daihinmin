// Everything drawn: card faces, card back, and the players' portraits, as SVG strings.
(function (root) {
  const E = root.Engine;
  const RED = '#c22f2b', INK = '#1d2238', GOLD = '#d9a441', SKIN = '#f6dcc0';

  // Suit shapes in a 20x20 box centred on 0,0.
  const SUIT = {
    spade: 'M0-10C3-5 9-2 9 3.2 9 7.4 4 8.4 1.4 5.2 1.5 7.6 2.4 9 4 10H-4C-2.4 9-1.5 7.6-1.4 5.2-4 8.4-9 7.4-9 3.2-9-2-3-5 0-10Z',
    heart: 'M0 9.5C-3 5.5-9.5 1.5-9.5-4-9.5-9.6-2.4-10.4 0-5 2.4-10.4 9.5-9.6 9.5-4 9.5 1.5 3 5.5 0 9.5Z',
    diamond: 'M0-10.5C2-6 5-2.8 8 0 5 2.8 2 6 0 10.5-2 6-5 2.8-8 0-5-2.8-2-6 0-10.5Z',
    club: 'M0-10A4.7 4.7 0 0 1 3.9-2.7 4.7 4.7 0 1 1 1.4 4.6C1.5 7.4 2.4 9 4 10H-4C-2.4 9-1.5 7.4-1.4 4.6A4.7 4.7 0 1 1-3.9-2.7 4.7 4.7 0 0 1 0-10Z',
  };
  const pip = (s, x, y, k, flip) => `<path d="${SUIT[s]}" transform="translate(${x} ${y}) scale(${k}${flip ? ` -${k}` : ''})"/>`;
  const svg = (body, box = '0 0 100 140') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

  // Column x, row y for number cards.
  const L = 34, C = 50, R = 66;
  const PIPS = {
    2: [[C, 30], [C, 110]], 3: [[C, 30], [C, 70], [C, 110]],
    4: [[L, 30], [R, 30], [L, 110], [R, 110]],
    5: [[L, 30], [R, 30], [C, 70], [L, 110], [R, 110]],
    6: [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
    7: [[L, 30], [R, 30], [C, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
    8: [[L, 30], [R, 30], [C, 50], [L, 70], [R, 70], [C, 90], [L, 110], [R, 110]],
    9: [[L, 28], [R, 28], [L, 56], [R, 56], [C, 70], [L, 84], [R, 84], [L, 112], [R, 112]],
    10: [[L, 28], [R, 28], [C, 42], [L, 56], [R, 56], [L, 84], [R, 84], [C, 98], [L, 112], [R, 112]],
  };

  // Court figures: the upper half of a panel, x 0-56, y 0-54. The lower half is the same drawing turned round.
  const face = (brow = '') => `<path d="M19 21C19 12 37 12 37 21 37 31 33 36 28 36S19 31 19 21Z" fill="${SKIN}"/>
    <path d="M22 23.5h4M30 23.5h4" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><path d="M28 24v4l-1.4.5" stroke="#b98a68" stroke-width=".9" fill="none"/>
    <path d="M26.3 31.5q1.7 1 3.4 0" stroke="${RED}" stroke-width="1.5" stroke-linecap="round" fill="none"/>${brow}`;
  const COURT = {
    // Samurai: topknot, armour, sword.
    J: (a, b) => `<path d="M2 54C3 41 14 37 28 37S53 41 54 54Z" fill="${a}"/>
      <path d="M2 54C3 46 7 42 13 40L17 54ZM54 54C53 46 49 42 43 40L39 54Z" fill="${b}"/><path d="M5 47l10-2M4 51l12-2M51 47l-10-2M52 51l-12-2" stroke="${GOLD}" stroke-width="1.2"/>
      <path d="M22 37L28 48 34 37 31 34H25Z" fill="#fff"/><path d="M22 37L28 48 34 37" fill="none" stroke="${GOLD}" stroke-width="1.4"/>
      ${face(`<path d="M21 20.5l5 1M35 20.5l-5 1" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`)}
      <path d="M17.5 24C15 10 22 8.500 28 8.500S41 10 38.500 24C37 20 37 16 34 14.500 30 13 26 13 22 14.500 19 16 19 20 17.500 24Z" fill="${INK}"/>
      <path d="M25 9C24 4 26 2 31 2.500 35 3 34 7 31 9Z" fill="${INK}"/><path d="M25 8.500h6" stroke="${RED}" stroke-width="1.800"/>
      <path d="M44 54L51 10" stroke="${INK}" stroke-width="3.200"/><path d="M45 50l1-6M46.500 40l1-6M48 30l1-6" stroke="${GOLD}" stroke-width="3.200" stroke-dasharray="1.500 1.500"/><ellipse cx="46" cy="42" rx="5" ry="1.800" fill="${GOLD}" transform="rotate(9 46 42)"/>`,
    // Princess: long hair, layered robes, fan.
    Q: (a, b) => `<path d="M12 54C10 30 11 8 28 8S46 30 44 54Z" fill="${INK}"/><path d="M4 54C6 43 16 38 28 38S50 43 52 54Z" fill="${a}"/>
      <path d="M17 40L28 54 39 40 35 36H21Z" fill="${b}"/><path d="M19.500 38.500L28 50 36.500 38.500 34 35.500H22Z" fill="${GOLD}"/><path d="M22 37L28 46 34 37 32 34H24Z" fill="#fff"/>
      ${face(`<path d="M21.500 18.500q2-1 3.500 0M31 18.500q2-1 3.500 0" stroke="${INK}" stroke-width="1.500" stroke-linecap="round" fill="none"/>`)}
      <path d="M18 27C16 14 22 9 28 9S40 14 38 27C37 21 34 16 28 13.500 22 16 19 21 18 27Z" fill="${INK}"/>
      <path d="M20 8L28 3 36 8 34 11H22Z" fill="${GOLD}"/><circle cx="28" cy="7" r="1.700" fill="${RED}"/><path d="M20 8v7M36 8v7" stroke="${GOLD}" stroke-width="1"/>
      <g transform="translate(47 53) rotate(-24)"><path d="M0 0L-13-12A17 17 0 0 1 10-14Z" fill="${RED}"/><path d="M0 0L-7-15M0 0L-1-17M0 0L5-16" stroke="${GOLD}" stroke-width="1"/><circle cx="-2" cy="-11" r="3" fill="${GOLD}"/></g>`,
    // Shogun: crested helmet, beard.
    K: (a, b) => `<path d="M0 54C2 41 14 37 28 37S54 41 56 54Z" fill="${a}"/><path d="M0 54C1 45 6 41 14 39L19 54ZM56 54C55 45 50 41 42 39L37 54Z" fill="${INK}"/>
      <path d="M3 46l12-3M2 50l14-3M53 46l-12-3M54 50l-14-3" stroke="${GOLD}" stroke-width="1.400"/><path d="M20 38h16l-3 16H23Z" fill="${b}"/><circle cx="28" cy="47" r="3.600" fill="${GOLD}"/>
      <path d="M13 20L8 35 18 33 19 20ZM43 20L48 35 38 33 37 20Z" fill="${b}"/><path d="M11.500 26l7-1M9.500 31l8.500-1M44.500 26l-7-1M46.500 31l-8.500-1" stroke="${GOLD}" stroke-width="1"/>
      ${face(`<path d="M21 20l5 2M35 20l-5 2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`)}
      <path d="M22 30C24 28 32 28 34 30 35 35 31 41 28 42 25 41 21 35 22 30Z" fill="${INK}"/><path d="M26 32h4" stroke="${RED}" stroke-width="1.500"/>
      <path d="M12 20C13 9 20 6 28 6S43 9 44 20L38 17H18Z" fill="${INK}"/><path d="M12 20C20 15.500 36 15.500 44 20" stroke="${GOLD}" stroke-width="2" fill="none"/>
      <path d="M28 15C19 14 13 8 13 0 17 7 22 9.500 28 9.500S39 7 43 0C43 8 37 14 28 15Z" fill="${GOLD}"/><circle cx="28" cy="11.500" r="2.600" fill="${RED}"/>`,
  };
  const ROBES = { spade: ['#2b4a8b', '#8fb3d9'], heart: ['#c22f2b', '#f0a48f'], diamond: ['#d2662a', '#f3cf7a'], club: ['#2f6f62', '#a9d2b4'] };

  const oni = `<g transform="translate(50 74)">
    <path d="M-21-14C-31-22-31-36-24-44-22-33-15-27-8-25ZM21-14C31-22 31-36 24-44 22-33 15-27 8-25Z" fill="${GOLD}"/>
    <path d="M-27-9C-27-32 27-32 27-9 27 14 15 34 0 34S-27 14-27-9Z" fill="${RED}"/><path d="M0-26C16-26 27-24 27-9 27 14 15 34 0 34Z" fill="#9c2022"/>
    <path d="M-22-12C-15-19-8-14-3-7M22-12C15-19 8-14 3-7" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-19-3C-14-9-7-6-5 0-10 3-16 2-19-3ZM19-3C14-9 7-6 5 0 10 3 16 2 19-3Z" fill="#ffe9a8"/><circle cx="-10" cy="-2" r="2.300" fill="${INK}"/><circle cx="10" cy="-2" r="2.300" fill="${INK}"/>
    <path d="M-6 9C-5 3 5 3 6 9 3 12-3 12-6 9Z" fill="#7d1719"/><path d="M-17 15C-8 12 8 12 17 15 14 27-14 27-17 15Z" fill="${INK}"/>
    <path d="M-14 15l2.500 8 3-8.700ZM14 15l-2.500 8-3-8.700ZM-7 23.600l2-5 2 5.300ZM7 23.600l-2-5-2 5.300Z" fill="#fff"/></g>`;

  function cardFace(id) {
    const paper = `<rect width="100" height="140" rx="8" fill="#fbf6ea"/><rect x="2.500" y="2.500" width="95" height="135" rx="6" fill="none" stroke="#d8c9a4" stroke-width=".8"/>`;
    if (id === E.JOKER) {
      const word = `<text x="14" y="17" font-size="13" text-anchor="middle">${[...'JOKER'].map((c, i) => `<tspan x="12" y="${18 + i * 12}">${c}</tspan>`).join('')}</text>`;
      return svg(`${paper}<circle cx="50" cy="70" r="36" fill="#f3d9a0"/><g class="ix" fill="${RED}">${word}<g transform="rotate(180 50 70)">${word}</g></g>${oni}`);
    }
    const s = E.SUITS[E.suit(id)], label = E.RANKS[E.rank(id)], col = s === 'heart' || s === 'diamond' ? RED : INK;
    const corner = `<text x="13" y="23" font-size="${label === '10' ? 20 : 24}" text-anchor="middle"${label === '10' ? ' letter-spacing="-2"' : ''}>${label}</text>${pip(s, 13, 35, 0.75)}`;
    let mid;
    if (COURT[label]) {
      const half = `<svg x="22" y="16" width="56" height="54" viewBox="0 0 56 54">${COURT[label](...ROBES[s])}</svg>`;
      mid = `<rect x="22" y="16" width="56" height="108" fill="#f3e4bf"/>${half}<g transform="rotate(180 50 70)">${half}</g>
        <path d="M22 70H78" stroke="${GOLD}" stroke-width="2"/><rect x="22" y="16" width="56" height="108" fill="none" stroke="${GOLD}" stroke-width="1.400"/>`;
    } else if (label === 'A') {
      mid = `<circle cx="50" cy="70" r="29" fill="none" stroke="${GOLD}" stroke-width="1.200"/><circle cx="50" cy="70" r="26" fill="none" stroke="${GOLD}" stroke-width=".6"/>${pip(s, 50, 70, 1.9)}`;
    } else mid = PIPS[label].map(([x, y]) => pip(s, x, y, 0.95, y > 70)).join('');
    return svg(`${paper}<g fill="${col}">${mid}<g class="ix">${corner}<g transform="rotate(180 50 70)">${corner}</g></g></g>`);
  }

  // Card back: seigaiha waves round a crest.
  const wave = (x, y) => [9, 6, 3].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#8f2024' : '#a5282b'}" stroke="#e3b65b" stroke-width=".7"/>`).join('');
  let waves = '';
  for (let r = 0; r < 28; r++) for (let q = 0; q < 6; q++) waves += wave(10 + q * 18 - (r % 2) * 9, 14 + r * 4.7);
  const cardBack = () => `<svg viewBox="0 0 100 140" aria-hidden="true"><use href="#card-back"/></svg>`;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="cb"><rect x="7" y="7" width="86" height="126" rx="4"/></clipPath>
    <g id="card-back"><rect width="100" height="140" rx="8" fill="#fbf6ea"/><g clip-path="url(#cb)"><rect width="100" height="140" fill="#8f2024"/>${waves}</g>
    <circle cx="50" cy="70" r="19" fill="#8f2024" stroke="#e3b65b" stroke-width="2"/><g fill="#e3b65b">${[0, 72, 144, 216, 288].map(a => `<circle cx="50" cy="60.500" r="5.600" transform="rotate(${a} 50 70)"/>`).join('')}</g><circle cx="50" cy="70" r="3.800" fill="#8f2024" stroke="#e3b65b"/></g></defs></svg>`;

  // Portraits, 120x120.
  const eyes = (y = 58, dx = 12) => `<g fill="${INK}"><ellipse cx="${60 - dx}" cy="${y}" rx="3.600" ry="4.600"/><ellipse cx="${60 + dx}" cy="${y}" rx="3.600" ry="4.600"/></g><g fill="#fff"><circle cx="${61.300 - dx}" cy="${y - 1.700}" r="1.300"/><circle cx="${61.300 + dx}" cy="${y - 1.700}" r="1.300"/></g>`;
  const nose = (y = 67) => `<path d="M56 ${y}h8q-1 4-4 4t-4-4Z" fill="${INK}"/><path d="M60 ${y + 4}v2q-3 4-7 2M60 ${y + 6}q3 4 7 2" stroke="${INK}" stroke-width="1.700" fill="none" stroke-linecap="round"/>`;
  const ears = (o, i) => `<path d="M31 50L29 17Q42 21 53 34ZM89 50L91 17Q78 21 67 34Z" fill="${o}"/><path d="M36 42L34 24Q41 27 47 34ZM84 42L86 24Q79 27 73 34Z" fill="${i}"/>`;
  const HEAD = 'M27 57C27 38 42 30 60 30S93 38 93 57C93 74 77 83 60 83S27 74 27 57Z';
  const KIND = {
    shiba: ['#2f5fa8', '#dfe9f5', `${ears('#d98b45', '#f6dcc0')}<path d="${HEAD}" fill="#e39a52"/><path d="M27 60C38 58 46 62 50 58 54 52 66 52 70 58 74 62 82 58 93 60 92 75 77 83 60 83S28 75 27 60Z" fill="#fdf3e3"/><ellipse cx="48" cy="46" rx="4" ry="2.600" fill="#fdf3e3"/><ellipse cx="72" cy="46" rx="4" ry="2.600" fill="#fdf3e3"/>${eyes(57)}${nose(65)}<ellipse cx="37" cy="68" rx="5" ry="3" fill="#f2a58c"/><ellipse cx="83" cy="68" rx="5" ry="3" fill="#f2a58c"/>`],
    fox: ['#b9312f', '#f7e3c0', `${ears('#fffaf0', '#d9453d')}<path d="M27 54C27 38 42 30 60 30S93 38 93 54C93 68 70 85 60 85S27 68 27 54Z" fill="#fffaf0"/><path d="M60 30v14M52 32q2 8 0 12M68 32q-2 8 0 12" stroke="#d9453d" stroke-width="3" stroke-linecap="round"/><path d="M39 57q8-8 15 2M81 57q-8-8-15 2" stroke="${INK}" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M36 53q9-9 17-3M84 53q-9-9-17-3" stroke="#d9453d" stroke-width="2" fill="none"/>${nose(70)}<path d="M33 65l9 2M34 71l9-1M87 65l-9 2M86 71l-9-1" stroke="#d9453d" stroke-width="1.700"/>`],
    tanuki: ['#4b7a5a', '#f0dfae', `<circle cx="35" cy="35" r="11" fill="#5c4030"/><circle cx="85" cy="35" r="11" fill="#5c4030"/><circle cx="35" cy="36" r="6" fill="#c69c74"/><circle cx="85" cy="36" r="6" fill="#c69c74"/><path d="${HEAD}" fill="#a87a50"/><path d="M29 60C33 47 48 47 55 58 52 70 36 73 29 60ZM91 60C87 47 72 47 65 58 68 70 84 73 91 60Z" fill="#4a3226"/><ellipse cx="60" cy="72" rx="14" ry="10" fill="#f1dcb9"/><g transform="translate(0 0)"><circle cx="46" cy="58" r="6" fill="#fff"/><circle cx="74" cy="58" r="6" fill="#fff"/></g>${eyes(58, 14)}${nose(66)}<path d="M60 31C48 27 46 17 54 11 64 13 70 22 60 31Z" fill="#6da34d"/><path d="M60 31Q58 21 55 14" stroke="#3f6f32" stroke-width="1.700" fill="none"/>`],
    cat: ['#7a4a8c', '#f3d9ea', `${ears('#fffaf3', '#f2a9a0')}<path d="${HEAD}" fill="#fffaf3"/><path d="M27 57C27 41 38 33 52 31 56 42 45 50 28 52Z" fill="#e39a52"/><path d="M93 54C92 41 82 33 71 31 66 40 76 50 93 54Z" fill="#3a3540"/><g fill="#8fc46a"><ellipse cx="47" cy="58" rx="7" ry="6.500"/><ellipse cx="73" cy="58" rx="7" ry="6.500"/></g><g fill="${INK}"><ellipse cx="47" cy="58" rx="2.300" ry="5.500"/><ellipse cx="73" cy="58" rx="2.300" ry="5.500"/></g><path d="M56.500 67h7q-1 3.500-3.500 3.500T56.500 67Z" fill="#e5736d"/><path d="M60 70q-3 6-8 3M60 70q3 6 8 3" stroke="${INK}" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M36 67l-14-3M36 71l-14 2M84 67l14-3M84 71l14 2" stroke="#a59a92" stroke-width="1.400"/>`],
    frog: ['#d18a2c', '#fff0cd', `<circle cx="41" cy="35" r="14" fill="#7db75a"/><circle cx="79" cy="35" r="14" fill="#7db75a"/><path d="M24 60C24 42 40 34 60 34S96 42 96 60C96 76 78 84 60 84S24 76 24 60Z" fill="#8cc466"/><path d="M28 67C40 77 80 77 92 67 88 79 75 84 60 84S32 79 28 67Z" fill="#eef3c4"/><circle cx="41" cy="34" r="9" fill="#fff"/><circle cx="79" cy="34" r="9" fill="#fff"/><ellipse cx="42" cy="35" rx="4.500" ry="5.500" fill="${INK}"/><ellipse cx="78" cy="35" rx="4.500" ry="5.500" fill="${INK}"/><circle cx="43.500" cy="33" r="1.600" fill="#fff"/><circle cx="79.500" cy="33" r="1.600" fill="#fff"/><path d="M34 64Q60 78 86 64" stroke="#3c6b32" stroke-width="2.600" fill="none" stroke-linecap="round"/><circle cx="56" cy="55" r="1.400" fill="#3c6b32"/><circle cx="64" cy="55" r="1.400" fill="#3c6b32"/><ellipse cx="32" cy="60" rx="5" ry="3" fill="#f0a08a"/><ellipse cx="88" cy="60" rx="5" ry="3" fill="#f0a08a"/>`],
  };
  const HAT = {
    0: `<path d="M60 28C43 27 32 15 32-3 40 11 48 17 60 17S80 11 88-3C88 15 77 27 60 28Z" fill="${GOLD}" stroke="#8a5d14" stroke-width="1.500"/><circle cx="60" cy="22" r="5" fill="${RED}" stroke="#8a5d14"/>`,
    4: `<path d="M18 38Q42 26 56 6h8Q78 26 102 38 60 50 18 38Z" fill="#cfa863" stroke="#7a5a2a" stroke-width="1.500"/><path d="M56 6Q46 28 36 40M60 6V44M64 6Q74 28 84 40M32 30Q60 40 88 30M44 19Q60 25 76 19" stroke="#7a5a2a" stroke-width="1.200" fill="none"/>`,
  };
  function portrait(kind, title) {
    const [robe, trim, head] = KIND[kind];
    const poor = title === 4;
    return svg(`<path d="M12 122C12 96 34 82 60 82S108 96 108 122Z" fill="${poor ? '#8b7a63' : robe}"/><path d="M60 82C86 82 108 96 108 122H60Z" fill="#000" opacity=".12"/>
      ${poor ? '<path d="M24 104l12-3 3 12-12 3Z" fill="#b8a27f" stroke="#5d4e3c" stroke-dasharray="2 2"/>' : ''}${title === 0 ? `<path d="M20 108q8-14 18-17M100 108q-8-14-18-17" stroke="${GOLD}" stroke-width="4" fill="none"/>` : ''}
      <path d="M43 80L60 110 77 80Z" fill="${trim}"/><path d="M43 80L62 114M77 80L58 114" stroke="${title === 0 ? GOLD : '#fff'}" stroke-width="4" fill="none"/>${head}${HAT[title] || ''}`, '0 -6 120 126');
  }

  root.Art = { cardFace, cardBack, portrait, defs };
})(this);
