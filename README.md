# CareerTrack – Job Application Tracker

A responsive job application dashboard built with **HTML5, CSS3 and vanilla JavaScript**. No frameworks, no backend. Data is stored in your browser's LocalStorage.

## Run
Keep `index.html`, `style.css` and `script.js` in one folder and open `index.html` in a browser.

## Features
- Dashboard with animated stat counters, status chart, recent applications and recent activity
- Add, edit, view and delete applications (with validation and a delete confirmation)
- Change status inline (Applied, Interview, Selected, Rejected); all stats update instantly
- Search (company, role, location) combined with status, job type, date and sort controls
- Analytics calculated from real data: interview conversion, selection and rejection rates, status distribution, applications per month
- Activity history, toasts, dark/light theme (remembered), CSV export, reset with confirmation
- Demo data on first launch, removable with "Clear demo data"
- Sidebar on desktop, bottom navigation on mobile; table becomes cards on small screens
- Respects `prefers-reduced-motion`

## Notes
- Interview conversion = applications currently at Interview or Selected ÷ total.
- Clearing browser site data deletes your applications.
