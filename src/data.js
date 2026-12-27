export const demoContent = {
  notices: [
    {
      id: "notice-water",
      category: "Community update",
      date: "28 Dec 2026",
      title: "A little heads-up about the water supply",
      summary: "A sample notice for scheduled tank cleaning. Please check the final timing with the management committee.",
      label: "Demo notice",
    },
    {
      id: "notice-parking",
      category: "Residents",
      date: "22 Dec 2026",
      title: "Keeping our shared driveway clear",
      summary: "A friendly reminder to use only your allotted parking space and keep the entrance lane open.",
      label: "Demo notice",
    },
    {
      id: "notice-hours",
      category: "Facilities",
      date: "16 Dec 2026",
      title: "Clubhouse hours for the festive week",
      summary: "Sample operating hours for the clubhouse. Please confirm with the facilities team before visiting.",
      label: "Demo notice",
    },
  ],
  events: [
    { id: "event-garden", day: "31", month: "DEC", year: "2026", title: "Evening in the garden", type: "Community", time: "6:30 PM onwards", location: "Central garden", label: "Sample event" },
    { id: "event-yoga", day: "04", month: "JAN", year: "2027", title: "A slower Sunday morning", type: "Wellness", time: "7:00 AM", location: "Clubhouse lawn", label: "Sample event" },
    { id: "event-potluck", day: "10", month: "JAN", year: "2027", title: "The neighbourhood table", type: "Community", time: "7:00 PM", location: "Clubhouse", label: "Sample event" },
  ],
  amenities: [
    { icon: "fitness", name: "Fitness studio", detail: "Move at your own pace, close to home.", photo: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85" },
    { icon: "pool", name: "Swimming pool", detail: "A refreshing pause in the everyday.", photo: "https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=900&q=85" },
    { icon: "garden", name: "Garden & greens", detail: "A little more room to breathe.", photo: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=85" },
    { icon: "club", name: "Clubhouse", detail: "For gatherings, milestones and slow afternoons.", photo: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85" },
    { icon: "parking", name: "Resident parking", detail: "Convenient parking within the community.", photo: "https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=900&q=85" },
    { icon: "play", name: "Play spaces", detail: "Room for little adventures every day.", photo: "https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&w=900&q=85" },
  ],
  committee: [
    { name: "Committee member", role: "President", initials: "P", note: "Sample profile · update with approved details" },
    { name: "Committee member", role: "Secretary", initials: "S", note: "Sample profile · update with approved details" },
    { name: "Committee member", role: "Treasurer", initials: "T", note: "Sample profile · update with approved details" },
  ],
  contacts: [
    { icon: "shield", title: "Community security", subtitle: "For gate and visitor assistance", phone: "+91 90000 00001" },
    { icon: "wrench", title: "Maintenance desk", subtitle: "For shared facilities and repairs", phone: "+91 90000 00002" },
    { icon: "heart", title: "Emergency assistance", subtitle: "For urgent community support", phone: "+91 90000 00003" },
  ],
  downloads: [
    { title: "Community living guide", description: "A sample welcome and shared-spaces guide.", file: "/downloads/community-living-guide.txt", type: "TXT · 2 KB" },
    { title: "Move-in checklist", description: "A practical sample checklist for a smooth move.", file: "/downloads/move-in-checklist.txt", type: "TXT · 1 KB" },
    { title: "Facility request form", description: "A printable sample request form for shared facilities.", file: "/downloads/facility-request-form.txt", type: "TXT · 1 KB" },
  ],
};

export const gallery = [
  { src: "/entrance_view_solacia.jpg", alt: "Entrance and row houses at Solacia", caption: "The neighbourhood, from the entrance", className: "gallery-large" },
  { src: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85", alt: "Green landscape at golden hour", caption: "A little more outdoors", className: "gallery-tall" },
  { src: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=900&q=85", alt: "Warmly lit home in a green setting", caption: "Room to feel at home", className: "" },
  { src: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=85", alt: "Friends enjoying time together outdoors", caption: "Good things happen together", className: "" },
  { src: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=85", alt: "Sunlight among a canopy of trees", caption: "An everyday kind of escape", className: "gallery-wide" },
];
