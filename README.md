# UDAAN Careers

### Connecting Talent with Opportunities

UDAAN Careers is a full-stack career and recruitment platform designed to connect job seekers with employers and career opportunities. It provides tools for discovering jobs, managing applications, maintaining professional profiles, and managing recruitment activities.

The platform also includes administrative controls for managing users, reviewing employer verification requests, and overseeing job postings.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Database and Migrations](#database-and-migrations)
- [Application Modules](#application-modules)
- [Security](#security)
- [Future Enhancements](#future-enhancements)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

UDAAN Careers aims to simplify the recruitment process through a centralized platform where:

- Job seekers can discover opportunities and manage their applications.
- Employers can manage company information and recruitment activities.
- Administrators can oversee platform operations and verify employer accounts.
- Government editors can manage relevant career and opportunity-related content.

The application follows a client-server architecture with a React frontend, Node.js backend, and PostgreSQL database.

## Key Features

### For Job Seekers

- User registration and authentication.
- Professional profile management.
- Job search and filtering.
- Detailed job descriptions.
- Job application management.
- Application status tracking.
- Saved jobs.
- Resume generation.
- Career and opportunity discovery.

### For Employers

- Employer registration and authentication.
- Company profile management.
- Company verification workflow.
- Job creation and management.
- Draft and published job postings.
- Applicant management.
- Recruitment dashboard.
- Scheduled job posting support.

### For Administrators

- Centralized administrative dashboard.
- View and manage registered users.
- Manage employer accounts.
- Review company verification requests.
- Approve or reject employer verification.
- Activate or deactivate user accounts.
- Monitor and manage job postings.
- View platform activity and audit logs.

### For Government Editors

- Manage career-related content.
- Publish relevant opportunities and information.
- Support the platform's career information ecosystem.

---

## User Roles

| Role | Responsibilities |
|---|---|
| Job Seeker | Search jobs, apply, manage profile and track applications |
| Employer | Manage company profile and recruitment activities |
| Admin | Manage users, verify companies and oversee platform operations |
| Government Editor | Manage career-related information and opportunities |

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Database Management | pgAdmin 4 |
| API Communication | REST APIs |
| Authentication | JWT-based authentication |
| Version Control | Git and GitHub |

---

## Project Architecture

```text
UDAANCareers/
│
├── backend/
│   ├── scripts/
│   ├── src/
│   │   ├── controllers/
│   │   ├── migration/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   └── server.js
│   ├── package.json
│   └── .gitignore
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── .gitignore
│
├── .gitignore
└── README.md
```

*The directory structure may evolve as the application grows.*

---

## Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Install the following software:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [pgAdmin 4](https://www.pgadmin.org/)
- [Git](https://git-scm.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/SatishTejaVemula/UDAANCareers.git
```

Navigate to the project:

```bash
cd UDAANCareers
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory and configure the environment variables required by the backend application.

Start the backend using the development script defined in `backend/package.json`:

```bash
npm run dev
```

If your package uses a different script, use the corresponding command from its `scripts` section.

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd UDAANCareers/frontend
```

Install dependencies:

```bash
npm install
```

Create the required frontend environment configuration file if your application uses one.

Start the development server:

```bash
npm run dev
```

The Vite development server will display the local frontend URL in the terminal.

---

## Environment Configuration

The application uses environment variables to store configuration and sensitive information.

Create the required `.env` files locally.

Typical configuration categories include:

**Backend**
- Server port
- PostgreSQL connection settings
- JWT authentication secret
- Frontend/CORS origin
- Email service credentials, if configured

**Frontend**
- Backend API base URL
- Other environment-specific frontend settings

Refer to the actual application configuration and source code for the exact variable names and required values.

**Important:** Never commit real `.env` files, database passwords, API keys, or authentication secrets to GitHub. Use `.env.example` files containing placeholder values when documenting configuration.

---

## Database and Migrations

UDAAN Careers uses PostgreSQL as its relational database.

Database management can be performed using pgAdmin 4.

The backend includes a migration directory and a migration runner.

Before starting the application:

1. Create the PostgreSQL database.
2. Configure the database connection in the backend environment.
3. Review the migration files.
4. Execute migrations using the project's configured migration process.
5. Verify that the required tables and constraints have been created.

Do not manually modify production database structures without updating the migration history.

---

## Application Modules

| Module | Description |
|---|---|
| Authentication | Registration, login and session management |
| User Management | User profiles and account management |
| Job Management | Job creation, publishing and management |
| Applications | Job applications and tracking |
| Company Management | Employer profiles and verification |
| Administration | Platform monitoring and administrative controls |
| Career Opportunities | Career-related information and opportunities |
| Resume Generator | Resume creation functionality |

---

## Security

Security is an important part of the application.

The platform uses:

- JWT-based authentication.
- Role-based access control.
- Protected API endpoints.
- Server-side request validation.
- Environment-based secret management.
- Employer verification workflows.

Administrative operations should be restricted to authorized administrators, and sensitive credentials should never be exposed in the frontend or committed to version control.

---

## Future Enhancements

Potential improvements include:

- Advanced job recommendation system.
- AI-powered resume analysis.
- Intelligent job matching.
- Email and notification automation.
- Advanced recruitment analytics.
- Improved scheduled publishing and management.
- Enhanced employer verification workflows.

---

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature/your-feature-name
```

3. Commit your changes.

```bash
git commit -m "Add: your feature description"
```

4. Push your branch.

```bash
git push origin feature/your-feature-name
```

5. Open a Pull Request.

---

## License

This project is currently maintained as a development project.

A formal open-source license can be added when the project is ready for public distribution.

---

<p align="center">

**UDAAN Careers**

*Building connections. Creating opportunities. Empowering careers.*

</p>