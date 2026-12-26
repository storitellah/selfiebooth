// Templates: ready-made combinations of layout, look, paper, frame, stickers
// and lettering. Picking one only changes the style. Captions and stamp text
// are never filled in for you; a template suggests a few ideas to tap.

export const TEMPLATE_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'celebrate', label: 'Celebrate' },
  { id: 'love', label: 'Love' },
  { id: 'kids', label: 'Kids' },
  { id: 'seasons', label: 'Seasons' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'studio', label: 'Studio & brand' },
  { id: 'everyday', label: 'Everyday' },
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
  // ── Celebrate ─────────────────────────────────────────────
  T('birthday-bash', 'celebrate', 'Birthday Bash', { look: 'flash', backdrop: 'butter', stickers: ['balloon', 'partyhat', 'cake', 'bday'], tilt: true, captionFont: 'sans' }, ['Happy birthday!', 'Another trip around the sun', 'Make a wish']),
  T('milestone', 'celebrate', 'Milestone Birthday', { format: 'grid', look: 'golden', backdrop: 'navy', stickers: ['sparkles', 'crown'], captionFont: 'display' }, ['Forty & fabulous', 'Thirty, flirty, thriving', 'Fifty years young']),
  T('graduation', 'celebrate', 'Graduation Day', { format: 'grid', look: 'chrome', backdrop: 'navy', stickers: ['grad', 'star', 'sparkles'], captionFont: 'display' }, ['Class of 2026', 'We did it!', 'Diploma in hand']),
  T('new-year', 'celebrate', "New Year's Eve", { look: 'neon', backdrop: 'black', stickers: ['sparkles', 'cheers', 'star'], tilt: true, captionFont: 'display' }, ['Hello, 2027', 'Midnight crew', 'Cheers to new chapters']),
  T('baby-shower', 'celebrate', 'Baby Shower', { format: 'trio', look: 'pastel', backdrop: 'sky', stickers: ['cloud', 'star', 'heart'], frame: 'sketch-5', captionFont: 'hand' }, ['Oh baby!', 'Little one on the way', 'Welcome to the world']),
  T('retirement', 'celebrate', 'Retirement Party', { format: 'grid', look: 'window', backdrop: 'vintage', stickers: ['cheers', 'sun'], captionFont: 'serif' }, ['Happily retired', 'Off to new adventures', 'Thank you for everything']),
  T('housewarming', 'celebrate', 'Housewarming', { format: 'trio', look: 'sunlit', backdrop: 'kraft', stickers: ['flower', 'heart'], frame: 'sketch-2', captionFont: 'hand' }, ['Home sweet home', 'New keys, new memories']),
  T('reunion', 'celebrate', 'Reunion', { format: 'six', look: 'seventies', backdrop: 'vintage', stickers: ['squad', 'star'], captionFont: 'mono' }, ['Back together', 'The gang is all here']),

  // ── Love ──────────────────────────────────────────────────
  T('wedding-classic', 'love', 'Classic Wedding', { look: 'silver', backdrop: 'white', stickers: [], captionFont: 'serif' }, ['Mr & Mrs', 'Happily ever after', 'Just married']),
  T('wedding-garden', 'love', 'Garden Wedding', { format: 'trio', look: 'softglow', backdrop: 'mint', stickers: ['flower', 'butterfly'], frame: 'sketch-3', captionFont: 'hand' }, ['Forever starts today', 'Love in bloom']),
  T('wedding-postal', 'love', 'Wedding Post', { look: 'polaroid', backdrop: 'vintage', postage: true, stampShape: 'portrait', captionFont: 'serif' }, ['Sealed with love', 'Delivered with love']),
  T('engagement', 'love', 'She Said Yes', { format: 'grid', look: 'rose', backdrop: 'blush', stickers: ['ring', 'sparkles', 'heart'], captionFont: 'display' }, ['She said yes!', 'Engaged!', 'Put a ring on it']),
  T('anniversary', 'love', 'Anniversary', { format: 'portrait', look: 'golden', backdrop: 'cherry', stickers: ['heart'], captionFont: 'serif' }, ['Ten years of us', 'Still my favourite']),
  T('valentine', 'love', "Valentine's", { look: 'rose', backdrop: 'cherry', stickers: ['heart', 'love', 'xoxo'], tilt: true, captionFont: 'hand' }, ['Be mine', 'Love you more', 'XOXO']),
  T('galentine', 'love', "Galentine's", { look: 'pastel', backdrop: 'blush', stickers: ['bff', 'heart', 'sparkles', 'cherry'], tilt: true, captionFont: 'sans' }, ['Gals being pals', 'Besties forever']),
  T('just-married', 'love', 'Just Married', { format: 'film', look: 'chrome', backdrop: 'black', stickers: ['married', 'heart'], captionFont: 'display' }, ['Just married', 'The newlyweds']),

  // ── Kids ──────────────────────────────────────────────────
  T('kids-party', 'kids', 'Kids Party', { look: 'flash', backdrop: 'sky', stickers: ['balloon', 'lollipop', 'star', 'hooray'], tilt: true, captionFont: 'sans' }, ['Party time!', 'Best day ever']),
  T('princess', 'kids', 'Little Royals', { format: 'trio', look: 'softglow', backdrop: 'lilac', stickers: ['crown', 'sparkles', 'butterfly', 'bow'], frame: 'sketch-5', captionFont: 'hand' }, ['Royal highness', 'Princess party']),
  T('sweet-treats', 'kids', 'Sweet Treats', { look: 'pastel', backdrop: 'blush', stickers: ['icecream', 'strawberry', 'lollipop', 'cherry'], captionFont: 'sans' }, ['Sweet as can be', 'Sugar rush']),
  T('sisters', 'kids', 'Sisters', { look: 'sunlit', backdrop: 'butter', stickers: ['sisters', 'heart', 'rainbow', 'cutie'], tilt: true, captionFont: 'hand' }, ['Sisters forever', 'Partners in crime']),
  T('rainbow', 'kids', 'Rainbow Day', { format: 'grid', look: 'lomo', backdrop: 'white', stickers: ['rainbow', 'cloud', 'sun', 'wow'], frame: 'sketch-1', captionFont: 'sans' }, ['Over the rainbow', 'Colour me happy']),
  T('back-to-school', 'kids', 'First Day', { format: 'portrait', look: 'natural', backdrop: 'kraft', stickers: ['star', 'camera'], frame: 'sketch-4', captionFont: 'mono' }, ['First day of school', 'Grade one!']),
  T('sleepover', 'kids', 'Sleepover', { look: 'cool', backdrop: 'navy', stickers: ['moon', 'star', 'cloud', 'bff'], tilt: true, captionFont: 'hand' }, ['Sleepover squad', 'Up past bedtime']),

  // ── Seasons ───────────────────────────────────────────────
  T('holiday', 'seasons', 'Holiday Cheer', { look: 'golden', backdrop: 'forest', stickers: ['tree', 'snowflake', 'gift', 'hohoho'], tilt: true, captionFont: 'serif' }, ['Merry & bright', 'Happy holidays', 'Season\u2019s greetings']),
  T('winter', 'seasons', 'Winter White', { format: 'trio', look: 'porcelain', backdrop: 'white', stickers: ['snowflake'], captionFont: 'serif' }, ['Let it snow', 'Winter wonderland']),
  T('halloween', 'seasons', 'Halloween', { look: 'noir', backdrop: 'black', stickers: ['ghost', 'pumpkin', 'boo', 'moon'], tilt: true, captionFont: 'display' }, ['Boo crew', 'Trick or treat']),
  T('spooky-film', 'seasons', 'Spooky Film', { format: 'film', look: 'tintype', backdrop: 'black', stickers: ['ghost'], captionFont: 'mono' }, ['Night of the living selfie']),
  T('spring', 'seasons', 'Spring Bloom', { format: 'grid', look: 'softglow', backdrop: 'mint', stickers: ['flower', 'butterfly', 'sun'], frame: 'sketch-3', captionFont: 'hand' }, ['Hello spring', 'In full bloom']),
  T('summer', 'seasons', 'Summer Days', { look: 'seventies', backdrop: 'butter', stickers: ['sun', 'icecream', 'cherry'], tilt: true, captionFont: 'sans' }, ['Endless summer', 'Sun\u2019s out']),
  T('autumn', 'seasons', 'Autumn Light', { format: 'trio', look: 'sunlit', backdrop: 'kraft', stickers: ['pumpkin'], captionFont: 'serif' }, ['Golden days', 'Sweater weather']),
  T('festival', 'seasons', 'Festival of Lights', { look: 'golden', backdrop: 'navy', stickers: ['sparkles', 'star', 'moon'], captionFont: 'display' }, ['Festival of lights', 'Shine bright']),

  // ── Vintage ───────────────────────────────────────────────
  T('photo-booth-1960', 'vintage', 'Arcade Booth', { look: 'classic', backdrop: 'black', captionFont: 'mono' }, ['Four for a dollar', 'Booth no. 7']),
  T('sepia-parlour', 'vintage', 'Sepia Parlour', { look: 'sepia', backdrop: 'vintage', captionFont: 'serif' }, ['Est. today', 'A portrait of us']),
  T('post-office', 'vintage', 'Old Post Office', { look: 'polaroid', backdrop: 'vintage', postage: true, stampShape: 'square', captionFont: 'mono' }, ['Greetings from here', 'Par avion']),
  T('airmail', 'vintage', 'Airmail', { format: 'grid', look: 'chrome', backdrop: 'sky', postage: true, stampShape: 'portrait', tilt: true, captionFont: 'mono' }, ['Air mail', 'Wish you were here']),
  T('silver-screen', 'vintage', 'Silver Screen', { format: 'film', look: 'silver', backdrop: 'black', captionFont: 'display' }, ['Now showing', 'Starring us']),
  T('seventies', 'vintage', '70s Sunshine', { look: 'seventies', backdrop: 'kraft', tilt: true, stickers: ['sun', 'flower'], captionFont: 'sans' }, ['Peace, love & photos', 'Far out']),
  T('nineties', 'vintage', '90s Disposable', { format: 'grid', look: 'flash', backdrop: 'white', tilt: true, stickers: ['wow', 'sparkles'], captionFont: 'mono' }, ['Totally rad', 'Be kind, rewind']),
  T('tintype', 'vintage', 'Tintype Portrait', { format: 'portrait', look: 'tintype', backdrop: 'black', captionFont: 'serif' }, ['The family, 2026', 'A likeness']),
  T('noir', 'vintage', 'Film Noir', { look: 'noir', backdrop: 'black', captionFont: 'display' }, ['The usual suspects', 'Case closed']),

  // ── Studio & brand ────────────────────────────────────────
  T('minimal-white', 'studio', 'Minimal White', { look: 'natural', backdrop: 'white', captionFont: 'mono' }, ['Your brand here']),
  T('gallery', 'studio', 'Gallery Card', { format: 'portrait', look: 'window', backdrop: 'white', captionFont: 'serif' }, ['Opening night', 'Portrait series']),
  T('launch', 'studio', 'Launch Party', { format: 'grid', look: 'chrome', backdrop: 'black', stickers: ['sparkles'], captionFont: 'display' }, ['Launch night', 'Now live']),
  T('conference', 'studio', 'Conference Booth', { format: 'trio', look: 'natural', backdrop: 'navy', captionFont: 'mono' }, ['Event name 2026', '#hashtag']),
  T('team-day', 'studio', 'Team Day', { format: 'six', look: 'flash', backdrop: 'sky', stickers: ['squad', 'star'], captionFont: 'sans' }, ['Dream team', 'Offsite 2026']),
  T('headshot', 'studio', 'Quick Headshot', { format: 'portrait', look: 'highkey', backdrop: 'white', captionFont: 'mono' }, ['Name · Title']),

  // ── Everyday ──────────────────────────────────────────────
  T('sketchbook', 'everyday', 'Sketchbook', { look: 'paperwhite', backdrop: 'white', frame: 'sketch-2', captionFont: 'hand' }, ['Doodle day', 'Drawn together']),
  T('besties', 'everyday', 'Besties', { look: 'lomo', backdrop: 'lilac', stickers: ['bff', 'heart', 'star'], tilt: true, captionFont: 'hand' }, ['Besties', 'Ride or die']),
  T('family', 'everyday', 'Family Album', { format: 'grid', look: 'sunlit', backdrop: 'vintage', stickers: ['family', 'heart'], captionFont: 'serif' }, ['The family', 'Sunday best']),
  T('pets', 'everyday', 'Pet Pals', { format: 'trio', look: 'natural', backdrop: 'butter', stickers: ['heart', 'star'], frame: 'sketch-1', captionFont: 'sans' }, ['Who\u2019s a good dog?', 'Purrfect']),
  T('date-night', 'everyday', 'Date Night', { look: 'neon', backdrop: 'cherry', stickers: ['heart', 'music'], tilt: true, captionFont: 'display' }, ['Date night', 'Us']),
  T('music-night', 'everyday', 'Gig Night', { format: 'film', look: 'grit', backdrop: 'black', stickers: ['music'], captionFont: 'mono' }, ['Live tonight', 'Front row']),
  T('cloud-nine', 'everyday', 'Cloud Nine', { format: 'trio', look: 'cloud', backdrop: 'sky', stickers: ['cloud', 'rainbow'], captionFont: 'hand' }, ['On cloud nine', 'Dreamy']),
  T('forest-walk', 'everyday', 'Forest Walk', { format: 'portrait', look: 'matte', backdrop: 'forest', captionFont: 'serif' }, ['Into the woods', 'Fresh air']),
];

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}

/** The style keys a template controls (used to tell if a project still matches it). */
export const STYLE_KEYS = ['format', 'look', 'backdrop', 'frame', 'stickers', 'tilt', 'postage', 'stampShape', 'captionFont'];
