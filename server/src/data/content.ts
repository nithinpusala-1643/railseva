export interface Faq {
  id: string;
  category: 'Booking' | 'Payments' | 'Cancellation' | 'PNR & Status' | 'Account';
  question: string;
  answer: string;
}

export const FAQS: Faq[] = [
  {
    id: 'faq-1',
    category: 'Booking',
    question: 'Is RailSeva an official IRCTC or Indian Railways website?',
    answer:
      'No. RailSeva is an independent demonstration project built to explore how a modern railway reservation experience could look and feel. It is not affiliated with IRCTC or Indian Railways, and nothing you book here is a real ticket.',
  },
  {
    id: 'faq-2',
    category: 'Booking',
    question: 'How far in advance can I book a ticket?',
    answer:
      'The booking window in RailSeva is 120 days from today, mirroring the advance reservation period. The date picker disables dates outside that window.',
  },
  {
    id: 'faq-3',
    category: 'Booking',
    question: 'How many passengers can I book in one transaction?',
    answer:
      'Up to six passengers per booking. Berth preferences (lower, middle, upper, side lower, side upper) are recorded as preferences and cannot be guaranteed.',
  },
  {
    id: 'faq-4',
    category: 'Payments',
    question: 'Is my payment real?',
    answer:
      'No money moves in demo mode. The default payment provider is a simulation that always returns a deterministic result so you can walk through success and failure paths. If you configure Razorpay test keys, the flow uses their test mode and only test cards should be used.',
  },
  {
    id: 'faq-5',
    category: 'Payments',
    question: 'Does RailSeva store card details?',
    answer:
      'Never. Card numbers, CVV and UPI PINs are never collected by RailSeva. The browser talks to the payment provider directly and RailSeva only stores an order reference, the amount and the provider payment id.',
  },
  {
    id: 'faq-6',
    category: 'Payments',
    question: 'What is the convenience fee and GST on my fare?',
    answer:
      'The fare breakdown shows base fare, reservation charge, superfast surcharge, GST (5% on AC classes) and a flat convenience fee of ₹20 for sleeper and ₹40 for AC classes. Every line is itemised before you pay.',
  },
  {
    id: 'faq-7',
    category: 'Cancellation',
    question: 'How are refunds calculated?',
    answer:
      'More than 48 hours before departure: 90% of the fare is refunded. 12 to 48 hours: 75%. 4 to 12 hours: 50%. Under 4 hours: no refund. The convenience fee is never refunded. The exact amount is shown before you confirm a cancellation.',
  },
  {
    id: 'faq-8',
    category: 'PNR & Status',
    question: 'Why does any 10-digit number return a PNR status?',
    answer:
      'Because the PNR page runs on a deterministic demo generator: it builds a plausible, stable result for any valid 10-digit input so the page can be explored. Bookings you create inside RailSeva return their own stored PNR.',
  },
  {
    id: 'faq-9',
    category: 'PNR & Status',
    question: 'How accurate is live train running status?',
    answer:
      'In demo mode the position is derived from the timetable and the current clock, with a stable simulated delay. Real live tracking requires an authorised railway data provider — the integration point is documented and ready.',
  },
  {
    id: 'faq-10',
    category: 'Account',
    question: 'How do I reset my password?',
    answer:
      'Use "Forgot password" on the sign-in page. In development the reset link is returned in the API response and printed to the API console; in production it is emailed using the configured provider.',
  },
];

export interface Policy {
  slug: 'privacy' | 'terms' | 'refund' | 'cancellation';
  title: string;
  updated: string;
  summary: string;
  sections: Array<{ heading: string; body: string[] }>;
}

export const POLICIES: Policy[] = [
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    updated: '2026-01-01',
    summary:
      'RailSeva collects the minimum needed to demonstrate a booking workflow. Everything lives on your own machine in demo mode.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Account details you provide: name, email address, mobile number and a password stored only as a bcrypt hash.',
          'Booking details: journey, passengers, contact information and fare breakdown.',
          'Technical data: audit log entries recording which account performed which action, with an IP address.',
        ],
      },
      {
        heading: 'What we never collect',
        body: [
          'Card numbers, CVV codes, UPI PINs or net-banking passwords. Payment instruments are handled by the payment provider, not by RailSeva.',
          'Any government identity document. In a production build, ID verification would be handled by an authorised railway provider.',
        ],
      },
      {
        heading: 'Where data is stored',
        body: [
          'In demo mode, everything is held in memory inside the API process and disappears when the server restarts.',
          'With DATABASE_URL configured, data is stored in your own PostgreSQL instance. No third-party analytics or trackers are included.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          'You can edit your profile, delete saved passengers and request deletion of your account at any time. In a production deployment you would also be able to export your data.',
        ],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    updated: '2026-01-01',
    summary:
      'RailSeva is a demonstration platform. It is not a ticketing agent and issues no travel authority.',
    sections: [
      {
        heading: 'Nature of the service',
        body: [
          'RailSeva is an independent software demonstration. It is not affiliated with, endorsed by or connected to IRCTC, Indian Railways or any railway operator.',
          'Tickets, PNRs, coach and berth allocations, live running status and availability figures shown here are generated for demonstration and are not valid for travel.',
        ],
      },
      {
        heading: 'Acceptable use',
        body: [
          'Do not use this platform to misrepresent a demo ticket as a real ticket, or to attempt to access accounts, data or endpoints you are not authorised to use.',
          'Automated scraping of the API beyond normal browsing is not permitted.',
        ],
      },
      {
        heading: 'Liability',
        body: [
          'The software is provided as is, without warranty of any kind. The authors are not liable for any loss arising from reliance on demo data.',
        ],
      },
    ],
  },
  {
    slug: 'refund',
    title: 'Refund Policy',
    updated: '2026-01-01',
    summary: 'Refunds are simulated and follow a transparent, time-based slab shown before you confirm.',
    sections: [
      {
        heading: 'Refund slabs',
        body: [
          'More than 48 hours before departure: 90% of the fare is refunded; a clerkage charge applies.',
          'Between 12 and 48 hours: 75% of the fare is refunded.',
          'Between 4 and 12 hours: 50% of the fare is refunded.',
          'Less than 4 hours before departure: no refund.',
        ],
      },
      {
        heading: 'What is not refunded',
        body: [
          'The convenience fee is never refunded, because it covers the platform transaction rather than the journey.',
          'Waitlisted tickets cancelled before chart preparation are refunded in full, minus the convenience fee.',
        ],
      },
      {
        heading: 'Timelines',
        body: [
          'In demo mode refunds are recorded instantly against the original payment reference. A real deployment would credit the source instrument in 3–7 working days, depending on the provider.',
        ],
      },
    ],
  },
  {
    slug: 'cancellation',
    title: 'Cancellation Policy',
    updated: '2026-01-01',
    summary: 'Cancel from My Bookings. The refund amount is calculated before you confirm.',
    sections: [
      {
        heading: 'How to cancel',
        body: [
          'Open My Bookings, choose the journey and select Cancel ticket. RailSeva shows the applicable refund slab, then asks you to confirm.',
        ],
      },
      {
        heading: 'Chart preparation',
        body: [
          'Once the chart is prepared (roughly four hours before departure) online cancellation is closed. Demo bookings never have a prepared chart, so cancellation stays available.',
        ],
      },
      {
        heading: 'Partial cancellation',
        body: [
          'This demo cancels an entire PNR. Partial cancellation of individual passengers is a planned extension and would require re-issuing the ticket.',
        ],
      },
    ],
  },
];
