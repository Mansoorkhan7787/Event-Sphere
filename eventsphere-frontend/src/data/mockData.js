export const events = [
  { id: 'global-tech-2027', title: 'Global Tech Nexus 2027', category: 'Technology', status: 'published', date: '18–20 Mar 2027', isoDate: '2027-03-18', time: '09:00–18:00', city: 'Karachi', venue: 'Expo Centre Karachi', description: 'A three-day showcase of applied AI, cloud infrastructure, robotics, and the people building what comes next.', attendees: 4200, exhibitors: 146, availability: 'Registration open', image: '/images/eventsphere-hero.png' },
  { id: 'sustainable-build', title: 'Sustainable Build Asia', category: 'Architecture', status: 'published', date: '07–09 Apr 2027', isoDate: '2027-04-07', time: '10:00–17:00', city: 'Lahore', venue: 'Lahore International Expo', description: 'Materials, systems, and partnerships shaping resilient cities across the region.', attendees: 2800, exhibitors: 92, availability: 'Registration open', image: '/images/eventsphere-hero.png' },
  { id: 'healthfront', title: 'HealthFront Innovation Forum', category: 'Healthcare', status: 'published', date: '22–23 May 2027', isoDate: '2027-05-22', time: '09:30–17:30', city: 'Islamabad', venue: 'Pak-China Friendship Centre', description: 'Clinical innovation, digital health, diagnostics, and medical manufacturing in one focused forum.', attendees: 1900, exhibitors: 68, availability: 'Limited places', image: '/images/eventsphere-hero.png' },
  { id: 'future-mobility', title: 'Future Mobility Exchange', category: 'Mobility', status: 'draft', date: '12–14 Jun 2027', isoDate: '2027-06-12', time: '10:00–18:00', city: 'Karachi', venue: 'Maritime Convention Hall', description: 'EV platforms, transit systems, logistics technology, and the new movement economy.', attendees: 0, exhibitors: 54, availability: 'Coming soon', image: '/images/eventsphere-hero.png' },
  { id: 'food-and-hospitality', title: 'Food & Hospitality Pakistan', category: 'Hospitality', status: 'published', date: '05–07 Aug 2027', isoDate: '2027-08-05', time: '11:00–20:00', city: 'Lahore', venue: 'Royal Palm Halls', description: 'A curated industry marketplace for hospitality operators, producers, and culinary technology.', attendees: 3600, exhibitors: 121, availability: 'Registration open', image: '/images/eventsphere-hero.png' },
  { id: 'creative-commerce', title: 'Creative Commerce Week', category: 'Business', status: 'completed', date: '16–18 Oct 2026', isoDate: '2026-10-16', time: '10:00–18:00', city: 'Islamabad', venue: 'Jinnah Convention Centre', description: 'Brand, retail, media, and product leaders exploring the next era of customer experience.', attendees: 2460, exhibitors: 84, availability: 'Event completed', image: '/images/eventsphere-hero.png' },
]

export const exhibitors = [
  { id: 'nexora', name: 'Nexora Systems', industry: 'Enterprise Technology', booth: 'A-14', event: 'Global Tech Nexus 2027', description: 'Secure operational intelligence for complex, fast-moving organizations.', products: ['Signal Cloud', 'Command Mesh'], initials: 'NX' },
  { id: 'arc-materials', name: 'Arc Materials Lab', industry: 'Sustainable Materials', booth: 'B-08', event: 'Sustainable Build Asia', description: 'Low-carbon composite materials engineered for durable public spaces.', products: ['TerraPanel', 'ReForm'], initials: 'AM' },
  { id: 'pulse-diagnostics', name: 'Pulse Diagnostics', industry: 'Digital Health', booth: 'C-21', event: 'HealthFront Innovation Forum', description: 'Accessible diagnostic systems for distributed clinical teams.', products: ['Pulse One', 'FieldScan'], initials: 'PD' },
  { id: 'orbit-mobility', name: 'Orbit Mobility Works', industry: 'Electric Mobility', booth: 'D-04', event: 'Future Mobility Exchange', description: 'Modular charging and fleet optimization for urban transport operators.', products: ['Orbit Grid', 'FleetLens'], initials: 'OM' },
]

export const sessions = [
  { id: 's1', time: '09:30', end: '10:20', title: 'Opening keynote: infrastructure for intelligent industry', type: 'Keynote', location: 'Main Stage', speaker: 'Dr. Amina Qureshi', capacity: 600, registered: 482 },
  { id: 's2', time: '10:45', end: '11:35', title: 'Designing trustworthy human–AI operations', type: 'Panel Discussion', location: 'Forum Hall', speaker: 'Hassan Malik + panel', capacity: 240, registered: 188 },
  { id: 's3', time: '12:00', end: '13:30', title: 'From prototype to resilient product', type: 'Workshop', location: 'Studio 2', speaker: 'Meher Siddiqui', capacity: 80, registered: 76 },
  { id: 's4', time: '14:15', end: '15:00', title: 'The new geography of digital trade', type: 'Seminar', location: 'Forum Hall', speaker: 'Omar Farooq', capacity: 240, registered: 142 },
]

export const booths = [
  { id: 'b1', number: 'A-01', x: 45, y: 38, width: 92, height: 62, status: 'allocated', exhibitor: 'Nexora Systems', category: 'Premium' },
  { id: 'b2', number: 'A-02', x: 154, y: 38, width: 74, height: 62, status: 'available', exhibitor: null, category: 'Standard' },
  { id: 'b3', number: 'A-03', x: 245, y: 38, width: 92, height: 62, status: 'reserved', exhibitor: 'Orbit Mobility Works', category: 'Premium' },
  { id: 'b4', number: 'B-04', x: 45, y: 132, width: 74, height: 72, status: 'available', exhibitor: null, category: 'Standard' },
  { id: 'b5', number: 'B-05', x: 136, y: 132, width: 74, height: 72, status: 'unavailable', exhibitor: null, category: 'Utility' },
  { id: 'b6', number: 'B-06', x: 227, y: 132, width: 110, height: 72, status: 'available', exhibitor: null, category: 'Corner' },
  { id: 'b7', number: 'C-07', x: 45, y: 238, width: 110, height: 64, status: 'reserved', exhibitor: 'Arc Materials Lab', category: 'Corner' },
  { id: 'b8', number: 'C-08', x: 172, y: 238, width: 74, height: 64, status: 'available', exhibitor: null, category: 'Standard' },
  { id: 'b9', number: 'C-09', x: 263, y: 238, width: 74, height: 64, status: 'allocated', exhibitor: 'Pulse Diagnostics', category: 'Standard' },
]

export const notificationsSeed = [
  { id: 'n1', title: 'Application approved', body: 'Your Global Tech Nexus application is approved.', type: 'application', time: '12 min ago', read: false },
  { id: 'n2', title: 'Schedule updated', body: 'The Trustworthy AI panel moved to Forum Hall.', type: 'schedule', time: '2 hours ago', read: false },
  { id: 'n3', title: 'New inquiry', body: 'Sara Khan asked about Signal Cloud.', type: 'message', time: 'Yesterday', read: true },
]

export const conversationsSeed = [
  { id: 'c1', name: 'Nexora Systems', role: 'Exhibitor', initials: 'NX', unread: 2, messages: [
    { id: 'm1', mine: false, text: 'Could we confirm the loading access window for Hall A?', time: '10:21' },
    { id: 'm2', mine: true, text: 'Yes — access is available from 07:00 on setup day. I’ll share the gate note here.', time: '10:24' },
  ] },
  { id: 'c2', name: 'Amina Qureshi', role: 'Speaker', initials: 'AQ', unread: 0, messages: [{ id: 'm3', mine: false, text: 'The revised keynote deck is ready for review.', time: 'Yesterday' }] },
  { id: 'c3', name: 'Arc Materials Lab', role: 'Exhibitor', initials: 'AM', unread: 0, messages: [{ id: 'm4', mine: true, text: 'Your booth allocation is now visible in the portal.', time: 'Mon' }] },
]

export const analyticsSeries = [
  { day: 'Mon', registrations: 180, engagement: 42 }, { day: 'Tue', registrations: 260, engagement: 48 },
  { day: 'Wed', registrations: 310, engagement: 56 }, { day: 'Thu', registrations: 420, engagement: 61 },
  { day: 'Fri', registrations: 515, engagement: 68 }, { day: 'Sat', registrations: 630, engagement: 74 },
  { day: 'Sun', registrations: 720, engagement: 78 },
]

export const resourceRows = {
  applications: [
    { id: 'APP-1042', primary: 'Nexora Systems', secondary: 'Global Tech Nexus 2027', meta: 'Submitted 02 Dec 2026', status: 'pending' },
    { id: 'APP-1038', primary: 'Arc Materials Lab', secondary: 'Sustainable Build Asia', meta: 'Submitted 29 Nov 2026', status: 'approved' },
    { id: 'APP-1021', primary: 'Orbit Mobility Works', secondary: 'Future Mobility Exchange', meta: 'Submitted 22 Nov 2026', status: 'rejected' },
  ],
  attendees: [
    { id: 'REG-8821', primary: 'Sara Khan', secondary: 'Global Tech Nexus 2027', meta: 'sara@example.test', status: 'confirmed' },
    { id: 'REG-8814', primary: 'Ali Raza', secondary: 'HealthFront Innovation Forum', meta: 'ali@example.test', status: 'confirmed' },
    { id: 'REG-8801', primary: 'Maya Ahmed', secondary: 'Sustainable Build Asia', meta: 'maya@example.test', status: 'cancelled' },
  ],
  products: [
    { id: 'PRD-21', primary: 'Signal Cloud', secondary: 'Software platform', meta: 'Booth A-14', status: 'published' },
    { id: 'PRD-18', primary: 'Command Mesh', secondary: 'Operations toolkit', meta: 'Booth A-14', status: 'draft' },
  ],
  staff: [
    { id: 'STF-09', primary: 'Hamza Ali', secondary: 'Product Director', meta: 'Booth A-14', status: 'active' },
    { id: 'STF-11', primary: 'Noor Fatima', secondary: 'Solutions Engineer', meta: 'Booth A-14', status: 'active' },
  ],
  registrations: [
    { id: 'ES-27-00882', primary: 'Global Tech Nexus 2027', secondary: '18–20 Mar 2027', meta: 'Expo Centre Karachi', status: 'confirmed' },
    { id: 'ES-27-00741', primary: 'HealthFront Innovation Forum', secondary: '22–23 May 2027', meta: 'Pak-China Friendship Centre', status: 'confirmed' },
  ],
}
