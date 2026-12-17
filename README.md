# LifeLink: A Blood Donation & Management System

LifeLink is a web-based platform designed to connect blood donors with patients and hospitals during medical emergencies and routine care. It replaces slow, informal appeals with a structured donor registry, an urgency-prioritized blood request board, and formal donation pledges.

## Key Features

- **Donor Registration & Profile Management:** Register with blood group, location, and contact details to receive a unique Donor ID for viewing and updating your profile and donation history.
- **Smart Donor Search:** Filter the donor pool by blood group, city/area, and current eligibility status.
- **90-Day Eligibility Tracking:** Automatically computes donor eligibility on the fly based on the date of their last donation (ensuring a 90-day interval).
- **Blood Request Board:** Post requests with required blood group, quantity, hospital details, and urgency levels (`critical`, `urgent`, `normal`), sorted by priority directly at the database level.
- **Validated Request Lifecycle & Pledges:** Requests follow strict status transitions (`pending`, `in progress`, `fulfilled`, `cancelled`). Pledging to a request automatically sets it to `in progress`, and cancelling the sole pledge reverts it to `pending`.
- **ABO & Rh Compatibility Checker:** Built-in, client-side reference matrix to check compatible donor and recipient blood groups without requiring server requests.

## Tech Stack

- **Backend:** Python, Flask (REST API), Flask-SQLAlchemy ORM
- **Database:** SQLite
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (framework-free)
- **Tools:** Visual Studio Code, Postman (API testing), Git & GitHub

## Database Schema

The application uses three relational tables mapped via SQLAlchemy ORM:

- `donors` — Stores donor identity (`donor_id`), blood group, contact info, availability, and `last_donation_date`.
- `blood_requests` — Stores request details (`request_id`), required blood group, quantity, hospital, location, urgency, and lifecycle status.
- `donation_pledges` — Links `donor_id` and `request_id` via foreign keys to track commitments and pledge status.

## Application Pages

1. **Home Page** — Overview and quick navigation to core features.
2. **Register as Donor** — Form to join the donor registry.
3. **Find Donors** — Searchable directory filtered by blood group, location, and eligibility.
4. **Request Blood** — Form to post emergency requests and a priority-sorted list of active requests.
5. **Compatibility** — Interactive ABO/Rh donor-recipient compatibility matrix.
6. **My Profile** — Donor dashboard accessed via unique Donor ID to manage details, view pledges, and record new donations.

## Future Enhancements

- Encrypted, password-based user authentication
- Migration to a cloud-based RDBMS (MySQL / PostgreSQL)
- Real-time notifications and in-app chat between donors and recipients

## Author

Developed by **Umar Khan**, a BS Computer Science graduate.
