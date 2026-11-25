/* UNDERWORLD — jeu d'icônes vectorielles (trait 1.6, grille 24) et correspondances avec le contenu du jeu */
(function (UW) {
  const I = (UW.Icons = {});

  I.P = {
    // navigation
    jobs: '<path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3H3zM3 12v7a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-7M10 12v2h4v-2"/>',
    dashboard: '<path d="M4 13h6V4H4zM14 20h6V11h-6zM14 8h6V4h-6zM4 20h6v-3H4z"/>',
    city: '<path d="M3 21h18M5 21V9l5-3v15M10 21V4l6 3v14M16 21v-9l4 2v7M7.5 12h.01M7.5 15h.01M13 9h.01M13 12h.01M13 15h.01"/>',
    business: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12.5h18M11 12v2h2v-2"/>',
    estate: '<path d="M3 10.5 12 4l9 6.5M5 9v11h14V9M10 20v-5h4v5"/>',
    finance: '<path d="M3 20h18M4 16l5-5 4 3 7-8M15 6h5v5"/>',
    character: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c.6-3.8 3.4-6 7-6s6.4 2.2 7 6"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v4M12 11l-5.5 5.5M12 11l5.5 5.5"/>',
    rivals: '<path d="m4 4 9.5 9.5M4 4h3l9 9M4 4v3l9 9M20 4l-9.5 9.5M20 4h-3l-3 3M20 4v3l-3 3M7 17l-3 3M17 17l3 3M14.5 14.5l2.5 2.5M9.5 14.5 7 17"/>',
    influence: '<path d="M3 21h18M4 10h16M12 3l8 5H4zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
    missions: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
    upgrades: '<path d="M12 3v18M5 10l7-7 7 7M5 17h14"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    achievements: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4.5a2.5 2.5 0 0 0 2.6 3.5M17 6h2.5a2.5 2.5 0 0 1-2.6 3.5"/>',
    ranking: '<path d="M8 21V11H3v10M15.5 21V3h-7v18M21 21V7h-5.5v14M2 21h20"/>',
    prestige: '<path d="M6 3h12l3 5-9 13L3 8zM3 8h18M9.5 3 8 8l4 13M14.5 3 16 8l-4 13"/>',
    journal: '<path d="M5 4a1 1 0 0 1 1-1h12v18H6a1 1 0 0 1-1-1zM9 7h6M9 11h6M9 15h3"/>',
    system: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 3v5h8V3M7 21v-7h10v7"/>',
    // interface
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    next: '<path d="M5 5v14l9-7zM18 5v14"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="2.5"/><path d="M3 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7M3 11v4c0 1.4 2.7 2.5 6 2.5 1 0 2-.1 2.8-.3"/><ellipse cx="17" cy="15" rx="4.5" ry="2"/><path d="M12.5 15v3c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-3"/>',
    trendUp: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    trendDown: '<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"/>',
    crown: '<path d="M3 18h18M4 18 3 7l5 4 4-7 4 7 5-4-1 11"/>',
    flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.4-5.4 3.6-8.9 1.9 1.2 2.8 3 2.9 4.5 1-.9 1.6-2.2 1.7-3.7 2.4 1.9 4.8 4.8 4.8 8.1 0 3.5-2.6 6.1-6.5 6.1z"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    alert: '<path d="M12 3.5 2.5 20h19zM12 10v4.5M12 17.5h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.3"/><path d="M2.5 20c.5-3.4 3-5.3 6.5-5.3s6 1.9 6.5 5.3M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c2 .6 3.3 2.4 3.6 5.2"/>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2.8 2.8 0 0 0-4 0l-.9.9a1.4 1.4 0 0 1-2-2L10.5 7a5 5 0 0 1 6-.6l.5.3c.5.3 1 .4 1.6.3L21 6.5M21 3.5v11h-2M3 3.5v11h2l6.5 6.5a1.4 1.4 0 0 0 2-2M3 4.5h8"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z"/>',
    shield: '<path d="M12 21.5s8-3.5 8-10V5l-8-3-8 3v6.5c0 6.5 8 10 8 10z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    map: '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20"/>',
    key: '<circle cx="7.5" cy="15.5" r="4"/><path d="m10.5 12.5 9-9M16 7l3 3M14 9l2 2"/>',
    gavel: '<path d="m14 13-7.5 7.5a2 2 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 21H12"/>',
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',
    skull: '<path d="M12 3a8 8 0 0 0-5 14.2V20h10v-2.8A8 8 0 0 0 12 3z"/><circle cx="9" cy="11.5" r="1.6"/><circle cx="15" cy="11.5" r="1.6"/><path d="M10 20v-2M14 20v-2"/>',
    newspaper: '<path d="M4 4h13v15a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 8h3v11a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h4"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2.5 2-2.5-2-2.5 2L6 19l-1 2zM8.5 8h7M8.5 12h7M8.5 16h4"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 21v-1a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1zM12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4M2 12h2M20 12h2"/>',
    sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7zM19 16c.3 1.8 1 2.6 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.2 2.5-1 2.8-2.8z"/>',
    medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 5 3h4l3 6M15.5 10.5 19 3h-4l-3 6M12 12.5l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z"/>',
    mask: '<path d="M3 6c3 1.5 6 1.5 9 0 3 1.5 6 1.5 9 0v5c0 5-4 9-9 9s-9-4-9-9z"/><path d="M7 11.5c1-.8 2.3-.8 3 0M14 11.5c.8-.8 2-.8 3 0M9.5 16c1.6 1 3.4 1 5 0"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    train: '<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M8.5 13.5h.01M15.5 13.5h.01M8 20l-2 2M16 20l2 2M8 16l-1 4M16 16l1 4"/>',
    factory: '<path d="M2 21h20M3 21V11l5 3V11l5 3V11l5 3V4h3v17"/>',
    virus: '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/>',
    clover: '<path d="M12 12c-4 0-6-2-6-4a2.5 2.5 0 0 1 5-1c0-2 1-3 2.5-3S16 5 13 12zM12 12c4 0 6 2 6 4a2.5 2.5 0 0 1-5 1M12 12c0 4-2 6-4 6a2.5 2.5 0 0 1-1-5M12 12c0-4 2-6 4-6a2.5 2.5 0 0 1 1 5M12 12l3 9"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.8"/>',
    mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    pen: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    fist: '<path d="M7 11V7a1.5 1.5 0 0 1 3 0v3M10 10V5.5a1.5 1.5 0 0 1 3 0V10M13 10V6.5a1.5 1.5 0 0 1 3 0V11M16 9a1.5 1.5 0 0 1 3 0v4.5a7.5 7.5 0 0 1-7.5 7.5h-.3A6 6 0 0 1 6 18l-1.6-3.2a1.6 1.6 0 0 1 2.8-1.5L8 15"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    thermo: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
    door: '<path d="M4 21h16M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M14 12h.01"/>',
    // entreprises
    cart: '<path d="M4 6h15l-2 8H7zM4 6 3 3H1.5M7 14l-.8 3H18"/><circle cx="8" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    truck: '<path d="M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
    washer: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="13.5" r="4.5"/><path d="M4 7h16M7.5 4.8h.01M10 4.8h.01"/>',
    spade: '<path d="M12 3s-7 5.2-7 9.5a3.5 3.5 0 0 0 6 2.4L10 20h4l-1-5.1a3.5 3.5 0 0 0 6-2.4C19 8.2 12 3 12 3z"/>',
    cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 2.5v2.5M10.5 2.5v2.5M14 2.5v2.5M3 22h15"/>',
    basket: '<path d="M3 10h18l-1.8 9.2a1 1 0 0 1-1 .8H5.8a1 1 0 0 1-1-.8zM7.5 10l3-6M16.5 10l-3-6M9 14v3M12 14v3M15 14v3"/>',
    cocktail: '<path d="M4 4h16l-8 9zM12 13v7.5M8 21h8M15.5 4l2.5-2"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 10l-3.5-1L16 5.5 15 2l-1.3 1.3a4 4 0 0 0 1 3zM14.7 6.3 3.6 17.4a2 2 0 0 0 2.9 2.9L17.7 9.3"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
    pkg: '<path d="m12 2.5 8.5 4.5v10L12 21.5 3.5 17V7zM3.5 7 12 11.5 20.5 7M12 11.5v10M7.8 4.8l8.5 4.5"/>',
    cloche: '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V6.5M10.5 6.5h3M2 20h20"/>',
    folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2.5h9a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M8 13h8"/>',
    disco: '<circle cx="12" cy="13" r="7"/><path d="M12 2v4M5 13h14M12 6c-2.5 2-3.5 4.3-3.5 7s1 5 3.5 7M12 6c2.5 2 3.5 4.3 3.5 7s-1 5-3.5 7M6.5 9h11M6.5 17h11"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
    bed: '<path d="M2 18V6M2 14h20v4M22 14v-3a3 3 0 0 0-3-3h-8v6M6.5 11.5a1.8 1.8 0 1 0 0-.01"/>',
    hospital: '<path d="M4 21V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v16M2 21h20M12 7.5v6M9 10.5h6M10 21v-4h4v4"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="2.6"/>',
    bank: '<path d="M3 21h18M3 10h18M12 3 3 8v2h18V8zM5.5 10v8M9.5 10v8M14.5 10v8M18.5 10v8M3.5 18h17"/>',
    // immobilier
    store: '<path d="M3 9l1.5-5h15L21 9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 11.5V21h14v-9.5M9.5 21v-5h5v5"/>',
    home: '<path d="M3 11 12 4l9 7M5 9.5V21h14V9.5M9.5 21v-6h5v6"/>',
    warehouse: '<path d="M2 21V9l10-6 10 6v12M6 21v-8h12v8M6 16h12M6 19h12"/>',
    buildings: '<path d="M3 21h18M4 21V8l6-3v16M10 21V3h10v18M13 7h4M13 10.5h4M13 14h4M6.5 11h1M6.5 14.5h1"/>',
    villa: '<path d="M2 21h20M3 21v-9l6-4 6 4v9M15 21v-6h6v6M6.5 14h5M6.5 17.5h5M17 9.5h.01"/>',
    tower: '<path d="M8 21V6l4-4 4 4v15M5 21h14M10.5 8h3M10.5 11.5h3M10.5 15h3M12 2V0"/>',
    skyscraper: '<path d="M6 21V9l6-6 6 6v12M3 21h18M9.5 10.5h5M9.5 14h5M9.5 17.5h5"/>',
    // rôles
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    calc: '<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><path d="M8 6.5h8v3H8zM8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>',
    scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0zM12 3l-1.5 2h3z"/>',
    badge: '<path d="M12 2.5l2 2.5 3.2-.5.5 3.2 2.8 1.6-1.4 2.9 1.4 2.9-2.8 1.6-.5 3.2-3.2-.5-2 2.5-2-2.5-3.2.5-.5-3.2-2.8-1.6 1.4-2.9L3.5 9.3l2.8-1.6.5-3.2 3.2.5z"/><path d="m9 12 2 2 4-4"/>',
    podium: '<path d="M4 21h16M8 21V10h8v11M12 10V6M9 4a3 3 0 0 1 6 0"/>',
    chef: '<path d="M6 13.5a4 4 0 1 1 2.3-7.3A4 4 0 0 1 15.7 6.2 4 4 0 1 1 18 13.5V20H6zM6 17h12"/>',
    terminal: '<rect x="2.5" y="4" width="19" height="16" rx="1.5"/><path d="m6.5 9 3 3-3 3M12 15h5"/>',
    idcard: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4.5M14 13.5h3"/>',
    // petits boulots
    bike: '<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 9h6l3.5 8M9 9 12 17l3-8M8 6h3"/>',
    shirt: '<path d="m8 3-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
    shades: '<path d="M2 9h20M4 9l1 5a3 3 0 0 0 6 0l.5-3h1l.5 3a3 3 0 0 0 6 0l1-5"/>',
    backpack: '<path d="M5 10a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM9 5V3.5h6V5M8.5 21v-6h7v6M8.5 13h7"/>',
    car: '<path d="M3 16v-4l2-5a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 7l2 5v4M3 12h18M3 16h18v2H3z"/><circle cx="7" cy="16" r="1.5"/><circle cx="17" cy="16" r="1.5"/>',
    dynamite: '<path d="M7 11h10v10H7zM10 11v10M14 11v10M12 11V8a3 3 0 0 1 3-3M16.5 3.5l1 1M18.5 2.5l-.5 1.5M19.5 5h-1.5"/>',
    feather: '<path d="M20 4c-8 0-13 5-13 13v4M7 17h7M10 13h7M13 9h6"/>',
  };

  I.svg = (name, cls = '') =>
    `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I.P[name] || I.P.info}</svg>`;

  I.BIZ = { stand: 'cart', foodtruck: 'truck', laverie: 'washer', tripot: 'spade', cafe: 'cup', superette: 'basket', bar: 'cocktail', garage: 'wrench', gym: 'dumbbell',
    contrebande: 'pkg', restaurant: 'cloche', ecran: 'folder', club: 'disco', transport: 'truck', tech: 'cpu', hotel: 'bed', clinique: 'hospital', casino: 'dice', banque: 'bank' };
  I.PROP = { chambre: 'bed', studio: 'door', t3: 'buildings', local: 'store', maison: 'home', entrepot: 'warehouse', immeuble: 'buildings', villa: 'villa', penthouse: 'skyscraper', tour: 'tower' };
  I.ROLE = { gerant: 'briefcase', comptable: 'calc', avocat: 'scale', garde: 'shield', informateur: 'eye', banquier: 'bank', politicien: 'podium', flic: 'badge', chef: 'chef', hacker: 'terminal', recruteur: 'idcard' };
  I.SKILL = { negociation: 'handshake', gestion: 'stats', charisme: 'sparkle', finance: 'trendUp', immobilier: 'key', rue: 'mask', leadership: 'medal', influence: 'influence' };
  I.HUSTLE = { livraison: 'bike', fripes: 'shirt', videur: 'shades', coursier: 'backpack', voitures: 'car', consulting: 'briefcase', casse: 'dynamite', conference: 'mic' };
  I.UPG = { u_food: 'cloche', u_hustle: 'key', u_train: 'feather', u_retail: 'basket', u_services: 'sparkle', u_costs: 'trendDown', u_shady: 'mask', u_stealth: 'eye', u_hr: 'users',
    u_estate: 'estate', u_night: 'cocktail', u_bank: 'bank', u_pr: 'newspaper', u_security: 'shield', u_logistics: 'truck', u_tech: 'cpu', u_tourism: 'bed', u_finance: 'finance' };
  I.INF = { lobby: 'influence', press: 'newspaper', bribe: 'cash', clean: 'folder', campaign: 'podium', urban: 'city' };
  I.CAT = { food: 'cloche', retail: 'basket', services: 'sparkle', nightlife: 'cocktail', logistics: 'truck', tech: 'cpu', tourism: 'bed', finance: 'bank', shady: 'mask' };
  // événements : icône + teinte d'illustration
  I.EVENT = {
    hygiene: ['receipt', '#389BFF'], raid: ['siren', '#F05D68'], fire: ['flame', '#E8792F'], strike: ['fist', '#D6A84F'], tourism: ['camera', '#389BFF'], crash: ['trendDown', '#F05D68'],
    inherit: ['receipt', '#D6A84F'], investor: ['briefcase', '#D6A84F'], scandal: ['newspaper', '#8154D8'], loanask: ['handshake', '#389BFF'], storm: ['wind', '#5d7fa8'], festival: ['music', '#8154D8'],
    metro: ['train', '#36C98F'], factory: ['factory', '#8993A5'], rates: ['coins', '#F05D68'], audit: ['receipt', '#389BFF'], robbery: ['alert', '#F05D68'], celebrity: ['star', '#D6A84F'],
    review: ['pen', '#D6A84F'], smuggle: ['pkg', '#8154D8'], racket: ['fist', '#F05D68'], tenant_damage: ['home', '#E8792F'], unpaid: ['mail', '#8993A5'], lottery: ['clover', '#36C98F'],
    journalist: ['mic', '#8154D8'], goodpress: ['newspaper', '#36C98F'], cyber: ['terminal', '#389BFF'], grant: ['influence', '#36C98F'], newface: ['users', '#389BFF'], bargain: ['gavel', '#D6A84F'],
    epidemic: ['virus', '#36C98F'],
  };
  // succès : icône selon le thème de l'identifiant
  I.ach = (id) => {
    if (/hustle/.test(id)) return 'bolt';
    if (/biz|cats|shady|casino|bank/.test(id)) return 'business';
    if (/prop|tower|home|penthouse/.test(id)) return 'estate';
    if (/nw/.test(id)) return 'coins';
    if (/lvl|skill|year/.test(id)) return 'medal';
    if (/npc|loyal/.test(id)) return 'users';
    if (/rep|inf/.test(id)) return 'crown';
    if (/heat/.test(id)) return 'siren';
    if (/sabotage|kill|top|dom/.test(id)) return 'sword';
    if (/side/.test(id)) return 'missions';
    if (/stock|loan|debt/.test(id)) return 'finance';
    if (/upg/.test(id)) return 'upgrades';
    if (/ngp/.test(id)) return 'prestige';
    return 'achievements';
  };
})(window.UW);
