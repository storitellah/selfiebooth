// Templates: ready-made combinations of layout, look, paper, frame, stickers
// and lettering. Picking one only changes the style. Captions and stamp text
// are never filled in for you; a template suggests a few ideas to tap.

export const TEMPLATE_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'wedding', label: 'Weddings' },
  { id: 'party', label: 'Parties' },
  { id: 'corporate', label: 'Corporate & brand' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'classic', label: 'Classic booth' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'family', label: 'Kids & family' },
  { id: 'minimal', label: 'Minimal' },
];

const T = (id, group, name, style, ideas = []) => ({
  id,
  group,
  name,
  ideas,
  style: {
    format: 'classic',
    look: 'natural',
    backdrop: 'black',
    frame: null,
    stickers: [],
    tilt: false,
    postage: false,
    stampShape: 'portrait',
    captionFont: 'serif',
    ...style,
  },
});

export const TEMPLATES = [
  // ── Weddings ──────────────────────────────────────────────
  T('wedding-classic', 'wedding', 'Classic Wedding', { look: 'ss-portrait', backdrop: 'white', frame: 'hairline', captionFont: 'script' }, ['Mr & Mrs', 'Happily ever after', 'Just married']),
  T('wedding-gold', 'wedding', 'Gold Reception', { format: 'grid', look: 'golden', backdrop: 'black', frame: 'gold', captionFont: 'display' }, ['Forever starts today', 'The reception']),
  T('wedding-garden', 'wedding', 'Garden Wedding', { format: 'trio', look: 'ss-morning', backdrop: 'mint', frame: 'arch', captionFont: 'script' }, ['Garden party', 'In bloom']),
  T('wedding-film', 'wedding', 'Wedding on Film', { format: 'film', look: 'ss-fadedglow', backdrop: 'black', captionFont: 'mono' }, ['Our wedding day', 'Reel one']),
  T('wedding-deco', 'wedding', 'Gatsby Wedding', { format: 'portrait', look: 'silver', backdrop: 'black', frame: 'deco', captionFont: 'display' }, ['A night to remember', 'Cheers to us']),
  T('wedding-cameo', 'wedding', 'Cameo Portrait', { format: 'portrait', look: 'ss-glamour', backdrop: 'vintage', frame: 'cameo', captionFont: 'script' }, ['With love', 'Always & forever']),
  T('wedding-ink', 'wedding', 'Ink & Ivory', { look: 'ss-bwcontrast', backdrop: 'white', frame: 'double', captionFont: 'modern' }, ['Save the date', 'Two hearts']),
  T('wedding-blush', 'wedding', 'Blush Vows', { format: 'six', look: 'rose', backdrop: 'blush', frame: 'rounded', captionFont: 'script' }, ['I do', 'Love wins']),
  T('engagement', 'wedding', 'She Said Yes', { format: 'grid', look: 'ss-pop', backdrop: 'blush', stickers: ['ring', 'heart', 'sparkles'], captionFont: 'display' }, ['She said yes!', 'Engaged']),
  T('anniversary', 'wedding', 'Anniversary', { format: 'square', look: 'golden', backdrop: 'cherry', frame: 'instant', captionFont: 'script' }, ['Ten years of us', 'Still you']),
  T('rehearsal', 'wedding', 'Rehearsal Dinner', { format: 'duo', look: 'window', backdrop: 'navy', frame: 'hairline', captionFont: 'serif' }, ['The night before', 'Almost there']),
  T('hen-party', 'wedding', 'Bachelorette', { look: 'neon', backdrop: 'cherry', frame: 'neon', stickers: ['xoxo', 'cheers', 'sparkles'], tilt: true, captionFont: 'display' }, ['Last fling before the ring', 'Bride squad']),

  // ── Parties ───────────────────────────────────────────────
  T('birthday-bash', 'party', 'Birthday Bash', { look: 'flash', backdrop: 'butter', frame: 'confetti', stickers: ['balloon', 'partyhat', 'cake', 'bday'], tilt: true, captionFont: 'sans' }, ['Happy birthday!', 'Another trip around the sun', 'Make a wish']),
  T('milestone', 'party', 'Milestone Birthday', { format: 'grid', look: 'golden', backdrop: 'navy', frame: 'gold', stickers: ['sparkles'], captionFont: 'display' }, ['Forty & fabulous', 'Thirty, flirty, thriving', 'Fifty years young']),
  T('new-year', 'party', "New Year's Eve", { look: 'neon', backdrop: 'black', frame: 'deco', stickers: ['sparkles', 'cheers'], captionFont: 'display' }, ['Hello, 2027', 'Midnight crew', 'Cheers to new chapters']),
  T('disco', 'party', 'Disco Night', { format: 'six', look: 'ss-push', backdrop: 'lilac', frame: 'neon', stickers: ['music', 'star'], tilt: true, captionFont: 'display' }, ['Disco inferno', 'Boogie nights']),
  T('cocktail', 'party', 'Cocktail Hour', { format: 'duo', look: 'ss-glamour', backdrop: 'forest', frame: 'gold', captionFont: 'script' }, ['Cheers, darling', 'Shaken, not stirred']),
  T('graduation', 'party', 'Graduation Day', { format: 'grid', look: 'chrome', backdrop: 'navy', stickers: ['grad', 'star'], captionFont: 'display' }, ['Class of 2026', 'We did it!', 'Diploma in hand']),
  T('baby-shower', 'party', 'Baby Shower', { format: 'trio', look: 'pastel', backdrop: 'sky', frame: 'rounded', stickers: ['cloud', 'heart'], captionFont: 'script' }, ['Oh baby!', 'Little one on the way']),
  T('retirement', 'party', 'Retirement Party', { format: 'grid', look: 'sunlit', backdrop: 'vintage', frame: 'mat', captionFont: 'serif' }, ['Happily retired', 'The next chapter']),
  T('housewarming', 'party', 'Housewarming', { format: 'trio', look: 'ss-bright', backdrop: 'kraft', frame: 'hairline', captionFont: 'modern' }, ['Home sweet home', 'New keys']),
  T('reunion', 'party', 'Reunion', { format: 'six', look: 'polaroid', backdrop: 'vintage', frame: 'instant', captionFont: 'hand' }, ['Back together', 'Class reunion']),
  T('karaoke', 'party', 'Karaoke Night', { format: 'film', look: 'neon', backdrop: 'black', frame: 'viewfinder', stickers: ['music'], captionFont: 'mono' }, ['Mic drop', 'Encore!']),
  T('pool-party', 'party', 'Pool Party', { look: 'ss-pop', backdrop: 'sky', stickers: ['sun'], tilt: true, captionFont: 'sans' }, ['Make a splash', 'Summer daze']),
  T('festival', 'party', 'Festival', { format: 'wide', look: 'seventies', backdrop: 'kraft', frame: 'film', captionFont: 'display' }, ['Weekend pass', 'Main stage']),
  T('gala', 'party', 'Black-Tie Gala', { format: 'portrait', look: 'ss-noir', backdrop: 'black', frame: 'double', captionFont: 'modern' }, ['An evening of', 'Gala 2026']),
  T('prom', 'party', 'Prom Night', { format: 'grid', look: 'ss-glamour', backdrop: 'navy', frame: 'neon', stickers: ['crown', 'sparkles'], captionFont: 'script' }, ['Prom 2026', 'Royalty']),
  T('sports', 'party', 'Game Day', { format: 'wide', look: 'ss-accentuate', backdrop: 'forest', frame: 'border', captionFont: 'display' }, ['Game day', 'Go team!']),

  // ── Corporate & brand ─────────────────────────────────────
  T('brand-clean', 'corporate', 'Brand Clean', { look: 'natural', backdrop: 'white', frame: 'hairline', captionFont: 'modern' }, ['Your brand here', '#yourhashtag']),
  T('conference', 'corporate', 'Conference', { format: 'trio', look: 'ss-accentuate', backdrop: 'navy', captionFont: 'modern' }, ['Event name 2026', '#hashtag']),
  T('launch', 'corporate', 'Product Launch', { format: 'grid', look: 'chrome', backdrop: 'black', frame: 'viewfinder', captionFont: 'display' }, ['Launch night', 'Now live']),
  T('headshot', 'corporate', 'Quick Headshot', { format: 'portrait', look: 'ss-portrait', backdrop: 'white', captionFont: 'modern' }, ['Name · Title']),
  T('headshot-bw', 'corporate', 'Headshot Mono', { format: 'portrait', look: 'ss-bwcontrast', backdrop: 'white', captionFont: 'modern' }, ['Name · Title']),
  T('team-day', 'corporate', 'Team Day', { format: 'six', look: 'flash', backdrop: 'sky', frame: 'rounded', captionFont: 'sans' }, ['Dream team', 'Offsite 2026']),
  T('trade-show', 'corporate', 'Trade Show', { format: 'square', look: 'ss-pop', backdrop: 'white', frame: 'border', captionFont: 'modern' }, ['Visit us at booth 42', '#expo2026']),
  T('holiday-party', 'corporate', 'Office Holiday Party', { format: 'grid', look: 'golden', backdrop: 'forest', frame: 'gold', stickers: ['snowflake'], captionFont: 'display' }, ['Happy holidays', 'Season’s greetings']),
  T('awards', 'corporate', 'Awards Night', { format: 'portrait', look: 'ss-glamour', backdrop: 'black', frame: 'deco', captionFont: 'display' }, ['And the winner is…', 'Awards 2026']),
  T('agency', 'corporate', 'Agency Mono', { format: 'wide', look: 'ss-structure', backdrop: 'black', frame: 'hairline', captionFont: 'mono' }, ['Studio day', 'Made here']),
  T('cafe', 'corporate', 'Café Opening', { format: 'duo', look: 'ss-fineart', backdrop: 'kraft', frame: 'mat', captionFont: 'serif' }, ['Grand opening', 'First pour']),
  T('fashion', 'corporate', 'Fashion Week', { format: 'portrait', look: 'ss-drama', backdrop: 'black', frame: 'cinema', captionFont: 'modern' }, ['Front row', 'SS27']),

  // ── Editorial (Snapseed-style) ────────────────────────────
  T('ed-portrait', 'editorial', 'Soft Portrait', { format: 'portrait', look: 'ss-portrait', backdrop: 'white', frame: 'mat', captionFont: 'serif' }, ['Portrait series']),
  T('ed-pop', 'editorial', 'Pop Editorial', { look: 'ss-pop', backdrop: 'butter', frame: 'border', captionFont: 'modern' }, ['Issue 01']),
  T('ed-drama', 'editorial', 'Drama', { format: 'grid', look: 'ss-drama', backdrop: 'black', captionFont: 'display' }, ['After dark']),
  T('ed-hdr', 'editorial', 'HDR Scape', { format: 'wide', look: 'ss-hdr', backdrop: 'navy', captionFont: 'modern' }, ['Out there']),
  T('ed-tonal', 'editorial', 'Tonal Contrast', { format: 'trio', look: 'ss-tonal', backdrop: 'white', frame: 'hairline', captionFont: 'mono' }, ['Contact sheet']),
  T('ed-fineart', 'editorial', 'Fine Art', { format: 'portrait', look: 'ss-fineart', backdrop: 'vintage', frame: 'mat', captionFont: 'serif' }, ['Untitled, 2026']),
  T('ed-silhouette', 'editorial', 'Silhouette', { format: 'duo', look: 'ss-silhouette', backdrop: 'black', captionFont: 'modern' }, ['Shadows']),
  T('ed-retrolux', 'editorial', 'Retrolux', { look: 'ss-retrolux', backdrop: 'kraft', frame: 'film', captionFont: 'mono' }, ['Found film']),
  T('ed-grainy', 'editorial', 'Grainy Film', { format: 'film', look: 'ss-grainy', backdrop: 'black', captionFont: 'mono' }, ['Roll 36']),
  T('ed-lensblur', 'editorial', 'Lens Blur', { format: 'square', look: 'ss-lensblur', backdrop: 'white', frame: 'instant', captionFont: 'sans' }, ['In focus']),
  T('ed-glamour', 'editorial', 'Glamour Glow', { format: 'portrait', look: 'ss-glamour', backdrop: 'blush', frame: 'rounded', captionFont: 'script' }, ['Golden girl']),
  T('ed-grunge', 'editorial', 'Grunge', { format: 'six', look: 'ss-grunge', backdrop: 'black', frame: 'border', captionFont: 'mono' }, ['Garage band']),
  T('ed-morning', 'editorial', 'Morning Light', { format: 'trio', look: 'ss-morning', backdrop: 'sky', frame: 'hairline', captionFont: 'serif' }, ['Slow mornings']),
  T('ed-noir', 'editorial', 'Noir Wash', { format: 'grid', look: 'ss-noir', backdrop: 'black', frame: 'cinema', captionFont: 'display' }, ['The long goodbye']),
  T('ed-structure', 'editorial', 'Structure', { format: 'wide', look: 'ss-structure', backdrop: 'white', frame: 'double', captionFont: 'modern' }, ['Texture study']),
  T('ed-vintage', 'editorial', 'Vintage Print', { format: 'square', look: 'ss-vintage', backdrop: 'vintage', frame: 'scallop', captionFont: 'serif' }, ['Summer of ’76']),

  // ── Classic booth ─────────────────────────────────────────
  T('photo-booth-1960', 'classic', '1960s Booth', { look: 'classic', backdrop: 'black', captionFont: 'mono' }, ['Photomatic', 'Four for a quarter']),
  T('arcade', 'classic', 'Arcade Booth', { look: 'flash', backdrop: 'black', frame: 'hairline', captionFont: 'display' }, ['Insert coin', 'Strike a pose']),
  T('sepia', 'classic', 'Sepia Parlour', { look: 'sepia', backdrop: 'vintage', captionFont: 'serif' }, ['Est. 1925', 'Sepia days']),
  T('post-office', 'classic', 'Old Post Office', { look: 'polaroid', backdrop: 'kraft', postage: true, stampShape: 'portrait', captionFont: 'mono' }, ['Greetings from…', 'Wish you were here']),
  T('airmail', 'classic', 'Airmail', { format: 'grid', look: 'sunlit', backdrop: 'white', postage: true, stampShape: 'square', captionFont: 'mono' }, ['Par avion', 'Sealed with love']),
  T('silver-screen', 'classic', 'Silver Screen', { format: 'film', look: 'silver', backdrop: 'black', captionFont: 'display' }, ['Now showing', 'Starring us']),
  T('seventies', 'classic', '70s Sunshine', { look: 'seventies', backdrop: 'butter', frame: 'rounded', captionFont: 'display' }, ['Far out', 'Groovy']),
  T('nineties', 'classic', '90s Disposable', { format: 'grid', look: 'flash', backdrop: 'white', frame: 'datestamp', captionFont: 'mono' }, ['Point & shoot', 'Throwback']),
  T('tintype', 'classic', 'Tintype Portrait', { format: 'portrait', look: 'tintype', backdrop: 'black', frame: 'cameo', captionFont: 'serif' }, ['Est. 1862', 'Wet plate']),
  T('film-noir', 'classic', 'Film Noir', { look: 'noir', backdrop: 'black', captionFont: 'display' }, ['The usual suspects', 'Midnight']),
  T('instant', 'classic', 'Instant Camera', { format: 'square', look: 'polaroid', backdrop: 'white', captionFont: 'hand' }, ['Shake it', 'Instant classic']),
  T('drive-in', 'classic', 'Drive-In', { format: 'wide', look: 'ss-retrolux', backdrop: 'cherry', frame: 'cinema', captionFont: 'display' }, ['Double feature', 'Tonight only']),
  T('contact', 'classic', 'Contact Sheet', { format: 'six', look: 'ss-bwcontrast', backdrop: 'black', frame: 'film', captionFont: 'mono' }, ['Contact sheet', 'Frame 12A']),
  T('lomo', 'classic', 'Lomo', { format: 'trio', look: 'lomo', backdrop: 'black', captionFont: 'mono' }, ['Don’t think, shoot']),

  // ── Seasonal ──────────────────────────────────────────────
  T('valentine', 'seasonal', "Valentine's", { look: 'rose', backdrop: 'cherry', frame: 'heart', stickers: ['love'], captionFont: 'script' }, ['Be mine', 'XOXO']),
  T('galentine', 'seasonal', "Galentine's", { format: 'grid', look: 'pastel', backdrop: 'blush', stickers: ['heart', 'bff', 'sparkles'], tilt: true, captionFont: 'hand' }, ['Gal pals', 'Brunch club']),
  T('spring', 'seasonal', 'Spring Bloom', { format: 'grid', look: 'ss-morning', backdrop: 'mint', frame: 'scallop', stickers: ['flower', 'butterfly'], captionFont: 'script' }, ['Hello spring', 'In bloom']),
  T('easter', 'seasonal', 'Easter Brunch', { format: 'trio', look: 'pastel', backdrop: 'lilac', frame: 'rounded', captionFont: 'serif' }, ['Easter 2026', 'Hoppy Easter']),
  T('summer', 'seasonal', 'Summer Days', { look: 'golden', backdrop: 'sky', stickers: ['sun', 'icecream'], tilt: true, captionFont: 'sans' }, ['Summer lovin’', 'Sun’s out']),
  T('autumn', 'seasonal', 'Autumn Light', { format: 'trio', look: 'ss-vintage', backdrop: 'kraft', frame: 'mat', captionFont: 'serif' }, ['Sweater weather', 'Golden leaves']),
  T('halloween', 'seasonal', 'Halloween', { look: 'noir', backdrop: 'black', frame: 'cinema', stickers: ['ghost', 'pumpkin', 'boo'], captionFont: 'display' }, ['Trick or treat', 'Boo!']),
  T('spooky', 'seasonal', 'Spooky Film', { format: 'film', look: 'ss-grunge', backdrop: 'black', stickers: ['ghost'], captionFont: 'mono' }, ['Night of the living', 'Scream queens']),
  T('thanksgiving', 'seasonal', 'Thanksgiving', { format: 'grid', look: 'golden', backdrop: 'vintage', frame: 'mat', captionFont: 'serif' }, ['Grateful', 'Friendsgiving']),
  T('festive', 'seasonal', 'Festive Cheer', { look: 'golden', backdrop: 'forest', frame: 'gold', stickers: ['tree', 'hohoho'], captionFont: 'display' }, ['Merry & bright', 'Ho ho ho']),
  T('winter', 'seasonal', 'Winter White', { format: 'trio', look: 'porcelain', backdrop: 'white', frame: 'double', stickers: ['snowflake'], captionFont: 'serif' }, ['Let it snow', 'Winter wonderland']),
  T('lights', 'seasonal', 'Festival of Lights', { look: 'softglow', backdrop: 'navy', frame: 'gold', stickers: ['sparkles', 'star'], captionFont: 'display' }, ['Happy Diwali', 'Let it glow']),
  T('lunar', 'seasonal', 'Lunar New Year', { format: 'grid', look: 'ss-pop', backdrop: 'cherry', frame: 'gold', captionFont: 'display' }, ['Happy New Year', 'Good fortune']),
  T('eid', 'seasonal', 'Eid Celebration', { format: 'portrait', look: 'softglow', backdrop: 'forest', frame: 'arch', stickers: ['moon', 'star'], captionFont: 'script' }, ['Eid Mubarak', 'Blessings']),

  // ── Kids & family ─────────────────────────────────────────
  T('kids-party', 'family', 'Kids Party', { look: 'flash', backdrop: 'butter', stickers: ['balloon', 'partyhat', 'star', 'hooray'], tilt: true, captionFont: 'sans' }, ['Party animal', 'Best day ever']),
  T('royals', 'family', 'Little Royals', { format: 'trio', look: 'pastel', backdrop: 'lilac', frame: 'scallop', stickers: ['crown', 'sparkles', 'bow'], captionFont: 'script' }, ['Princess party', 'Your majesty']),
  T('sweets', 'family', 'Sweet Treats', { look: 'pastel', backdrop: 'blush', stickers: ['icecream', 'lollipop', 'strawberry', 'cherry'], tilt: true, captionFont: 'hand' }, ['Sweet as can be', 'Sugar rush']),
  T('sisters', 'family', 'Sisters', { look: 'softglow', backdrop: 'blush', stickers: ['sisters', 'heart', 'butterfly'], tilt: true, captionFont: 'hand' }, ['Sisters forever', 'Partners in crime']),
  T('rainbow', 'family', 'Rainbow Day', { format: 'grid', look: 'ss-pop', backdrop: 'sky', stickers: ['rainbow', 'cloud', 'cutie'], captionFont: 'sans' }, ['Over the rainbow', 'Hello sunshine']),
  T('first-day', 'family', 'First Day', { format: 'portrait', look: 'ss-bright', backdrop: 'butter', frame: 'instant', stickers: ['star'], captionFont: 'hand' }, ['First day of school', 'Grade one']),
  T('sleepover', 'family', 'Sleepover', { look: 'softglow', backdrop: 'navy', stickers: ['moon', 'star', 'cloud'], tilt: true, captionFont: 'hand' }, ['Pillow fort', 'Midnight snacks']),
  T('family-album', 'family', 'Family Album', { format: 'grid', look: 'sunlit', backdrop: 'vintage', frame: 'mat', captionFont: 'serif' }, ['The family', 'Sunday best']),
  T('besties', 'family', 'Besties', { look: 'lomo', backdrop: 'lilac', stickers: ['bff', 'heart', 'star'], tilt: true, captionFont: 'hand' }, ['Besties', 'Ride or die']),
  T('pets', 'family', 'Pet Pals', { format: 'trio', look: 'ss-pop', backdrop: 'butter', frame: 'rounded', stickers: ['heart'], captionFont: 'sans' }, ['Who’s a good dog?', 'Purrfect']),
  T('grandparents', 'family', 'Grandparents Day', { format: 'square', look: 'ss-fadedglow', backdrop: 'vintage', frame: 'instant', captionFont: 'script' }, ['Love you, Grandma', 'Three generations']),
  T('newborn', 'family', 'Newborn', { format: 'portrait', look: 'ss-smooth', backdrop: 'white', frame: 'rounded', captionFont: 'script' }, ['Hello world', 'Welcome, little one']),

  // ── Minimal ───────────────────────────────────────────────
  T('min-white', 'minimal', 'Pure White', { look: 'natural', backdrop: 'white', captionFont: 'modern' }, ['Est. 2026']),
  T('min-black', 'minimal', 'Pure Black', { look: 'natural', backdrop: 'black', captionFont: 'modern' }, ['After hours']),
  T('min-mono', 'minimal', 'Monochrome', { look: 'classic', backdrop: 'white', frame: 'hairline', captionFont: 'modern' }, ['Black & white']),
  T('min-high', 'minimal', 'High Key', { format: 'trio', look: 'highkey', backdrop: 'white', captionFont: 'modern' }, ['Lightness']),
  T('min-kraft', 'minimal', 'Kraft', { format: 'duo', look: 'matte', backdrop: 'kraft', captionFont: 'mono' }, ['Handmade']),
  T('min-navy', 'minimal', 'Navy Serif', { format: 'grid', look: 'window', backdrop: 'navy', captionFont: 'serif' }, ['Evening']),
  T('min-square', 'minimal', 'Square', { format: 'square', look: 'ss-fineart', backdrop: 'white', captionFont: 'modern' }, ['No. 1']),
  T('min-wide', 'minimal', 'Wide', { format: 'wide', look: 'natural', backdrop: 'white', frame: 'hairline', captionFont: 'modern' }, ['Panorama']),
  T('min-film', 'minimal', 'Film Frame', { format: 'film', look: 'matte', backdrop: 'black', captionFont: 'mono' }, ['Frame 01']),
  T('min-forest', 'minimal', 'Forest', { format: 'portrait', look: 'matte', backdrop: 'forest', captionFont: 'serif' }, ['Into the woods']),
  T('min-lilac', 'minimal', 'Lilac', { format: 'six', look: 'ss-morning', backdrop: 'lilac', frame: 'rounded', captionFont: 'sans' }, ['Soft focus']),
  T('min-sky', 'minimal', 'Sky', { format: 'trio', look: 'cloud', backdrop: 'sky', captionFont: 'serif' }, ['Blue skies']),
];

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}

/** The style keys a template controls. */
export const STYLE_KEYS = ['format', 'look', 'backdrop', 'frame', 'stickers', 'tilt', 'postage', 'stampShape', 'captionFont'];
