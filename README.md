<p align="center">
  <img src="./assets/banner.svg" alt="Abhivyakti Banner" width="100%" />
</p>

# Abhivyakti — Event Ticket Booking System

## Table of Contents

- [A Note of Gratitude](#before-we-begin--a-note-of-gratitude)
- [How I Built This Project](#how-i-built-this-project--my-decisions-and-ai-collaboration)
- [Project Overview](#project-overview)
- [Application Screenshots & UI Previews](#application-screenshots--ui-previews)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Running Tests](#running-tests)
- [My AI Usage](#my-ai-usage)
- [Testing & Test Reports](#testing--test-reports)
- [Live Demo](#live-demo)
- [GitHub Commit History](#github-commit-history)

---
## Project Links

- **GitHub Repository:** [Abhivyakti — Source Code](https://github.com/vismay1307/abhivyakti-incubyte)
- **Live Demo:** [Abhivyakti — Live Frontend Preview](https://abhivyakti-incubyte-t8j6.vercel.app/)

---
## Before We Begin — A Note of Gratitude

Before introducing my project, its features, or the commands to run it locally, I would like to express my gratitude to Incubyte.

I was familiar with Test-Driven Development (TDD), but I had never seriously practised it in my personal projects or during my internship, where I worked on CRM development.

This assessment changed my approach to software development. Writing tests before implementation helped me catch edge cases early, reduce unexpected errors, and spend more time refactoring and improving code quality rather than debugging.

A huge thanks to the AI era as well, which has enabled freshers like me to learn software craftsmanship, engineering best practices, and disciplined development at a much faster pace.

Thank you, Incubyte, for giving me an opportunity to rethink how I build software.

---

## How I Built This Project — My Decisions and AI Collaboration

**Before introducing the project, I want to briefly explain how I built it, the technical decisions I made, and how I guided AI throughout development. A detailed My AI Usage section, ChatGPT conversation history, and Codex sessions are provided later in this repository.**

Rather than asking AI to build the entire application at once, I focused on understanding the requirements, evaluating technical choices, and breaking development into smaller, manageable phases.

### Key Engineering Decisions

- **Technology Stack:** Chose Node.js, Express, React, TypeScript, and Tailwind CSS for full-stack development.

- **PostgreSQL over MongoDB:** Chose a relational database because users, events, and bookings require structured relationships, transactions, and data integrity.

- **Layered Architecture:** Separated controllers, services, repositories, routes, middleware, validators, schemas, and utilities for better maintainability and testability.

- **Modular Development:** Divided implementation into smaller phases to maintain clean code, simplify debugging, and follow TDD effectively.

- **TypeScript:** Used static typing across the frontend and backend to catch type-related errors during development.

- **Drizzle ORM over Prisma:** Preferred a lightweight, type-safe ORM with an SQL-like approach and explicit query control.

- **Zod:** Used schema-based validation for API requests, environment variables, and frontend forms.

- **bcrypt:** Used secure password hashing instead of storing plain-text passwords.

- **Nodemailer:** Implemented email-based OTP verification for registration, login, and password recovery.

- **Centralized Error Handling:** Introduced a reusable error class and middleware for consistent API error responses.

- **Database Schema Design:** Defined structured relationships and constraints between users, events, and bookings.

- **Reusable RBAC:** Centralized authentication and role-based authorization through reusable middleware.

- **PostgreSQL Row-Level Locking:** Used row locking and atomic transactions to prevent overbooking and maintain consistent seat availability.

- **Vitest over Jest:** Preferred Vitest for its TypeScript support and integration with the modern Vite ecosystem.

- **React + Vite over Next.js:** Chose a lightweight SPA architecture without introducing unnecessary framework complexity.

- **TanStack Query:** Used it for server-state management, API caching, and query invalidation.

- **Context API over Redux:** Preferred a simpler approach for managing authentication and theme state.

- **React Hook Form + Zod:** Used them for efficient form management and consistent validation.

- **Hashed OTP Storage:** Stored cryptographic hashes of OTPs instead of plain-text verification codes.

Throughout development, I used AI to evaluate approaches, identify edge cases, write tests, assist with implementation, and debug issues while actively participating in technical decisions and verification.

My goal was not just to build a working application, but to understand why it works and how to maintain and improve it.

---
## Project Overview

**Abhivyakti** is a full-stack Event Ticket Booking System developed as part of the Incubyte TDD Kata assessment.

The application allows customers to discover events, book tickets, manage their bookings, and cancel reservations. Administrators can manage events and control ticket inventory.

The project focuses on clean architecture, test-driven development, secure authentication, data integrity, and concurrency-safe booking operations.

## Application Screenshots & UI Previews

### Landing Page

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Landing Light](./assets/screenshots/01-landing-page-light.png) | ![Landing Dark](./assets/screenshots/02-landing-dark.png) |

### Authentication

#### Login

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Login Light](./assets/screenshots/03-login-light.png) | ![Login Dark](./assets/screenshots/04-login-dark.png) |

#### Registration

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Register Light](./assets/screenshots/06-register-light.png) | ![Register Dark](./assets/screenshots/05-register-dark.png) |

#### OTP Verification

![OTP Verification](./assets/screenshots/07-otp.png)

#### Forgot Password

![Forgot Password](./assets/screenshots/08-forgetpass.png)

### Customer Features

> Customer and admin sections include source-code-based UI previews with illustrative demo data.

#### Event Discovery

![Event Discovery](./assets/screenshots/09-event-discovery.png)

#### Event Listings

![Event Listings](./assets/screenshots/10-listed-events.png)

#### My Bookings

![My Bookings](./assets/screenshots/11-mybookings.png)

### Admin Management

#### Admin Dashboard

![Admin Dashboard](./assets/screenshots/12-admindashboard.png)

#### Manage Events

![Manage Events](./assets/screenshots/13-manageevents.png)

#### Create Event

![Create Event](./assets/screenshots/14-create-events.png)

---
## Features

### Customer Features

- User registration and login with email OTP verification.
- Password recovery through email OTP.
- Browse upcoming events.
- Search and filter events by name, venue, category, date, and price.
- Book multiple tickets with availability validation.
- View booking history and booking status.
- Cancel bookings before the event starts.
- Responsive interface with light and dark themes.

### Admin Features

- Dedicated admin dashboard.
- Create, update, and delete events.
- Manage ticket inventory and add available seats.
- Role-based access control.
- Unique event code validation.

### Technical Features

- JWT-based authentication.
- Password hashing and secure OTP storage.
- Atomic booking and cancellation transactions.
- Concurrent booking and overbooking prevention.
- Integer overflow prevention in seat management.
- Centralized error handling and input validation.
- Automated unit and integration testing.
- Continuous integration using GitHub Actions.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React | User interface |
| Vite | Development and build tooling |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling and responsive design |
| TanStack Query | Server-state management and caching |
| Context API | Authentication and theme management |
| React Router | Client-side routing |
| Axios | HTTP communication |
| React Hook Form | Form management |
| Zod | Schema validation |
| Lucide React | Icons |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| TypeScript | Type safety |
| PostgreSQL | Relational database |
| Drizzle ORM | Database queries and migrations |
| Zod | Request and environment validation |
| JWT | Token-based authentication |
| bcrypt | Password hashing |
| Nodemailer | Email OTP delivery |

### Testing & Development Tools

| Technology | Purpose |
|---|---|
| Vitest | Unit and integration testing |
| Supertest | Backend API testing |
| React Testing Library | Frontend component testing |
| MSW | API mocking for frontend tests |
| V8 Coverage | Test coverage reporting |
| ESLint | Static code analysis |
| Git & GitHub | Version control |
| GitHub Actions | Continuous integration |

---

## System Architecture

Abhivyakti follows a layered backend architecture and a modular frontend architecture, with a clear separation of responsibilities.

```text
┌─────────────────────────────────────┐
│          React Frontend             │
│   Pages · Components · Hooks        │
│   Context API · TanStack Query      │
└──────────────────┬──────────────────┘
                   │
              REST API / JWT
                   │
┌──────────────────▼──────────────────┐
│           Express Backend           │
│                                     │
│              Routes                 │
│                 ↓                   │
│     Middleware & Validation         │
│                 ↓                   │
│            Controllers              │
│                 ↓                   │
│              Services               │
│                 ↓                   │
│            Repositories             │
│                 ↓                   │
│            Drizzle ORM              │
└──────────────────┬──────────────────┘
                   │
┌──────────────────▼──────────────────┐
│             PostgreSQL              │
│     Users · Events · Bookings       │
│      OTP & Password Reset Data      │
└─────────────────────────────────────┘
```

### Backend Architecture

| Layer | Responsibility |
|---|---|
| Routes | API endpoint definitions |
| Middleware | Authentication, authorization, and error handling |
| Validators | Request data validation |
| Controllers | HTTP request and response handling |
| Services | Business logic and transaction coordination |
| Repositories | Database operations |
| Database | Schemas, migrations, and connections |
| Utilities | Reusable helper functions |

### Frontend Architecture

| Layer | Responsibility |
|---|---|
| Pages | Application screens |
| Components | Reusable UI elements |
| Hooks | Reusable application logic |
| API | Backend communication |
| Context | Authentication and theme state |
| Providers | Application-level providers |
| Routes | Navigation and access protection |
| Types & Schemas | Type definitions and validation |

---

## Project Structure

```text
abhivyakti-incubyte/
├── .github/
│   └── workflows/
│       ├── backend-ci.yml
│       └── frontend-ci.yml
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── db/
│   │   │   ├── schema/
│   │   │   └── seeds/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── setup.ts
│   ├── drizzle/
│   ├── drizzle.config.ts
│   ├── vitest.config.ts
│   ├── tsconfig.json
│   ├── .env.example
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── config/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── providers/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── public/
│   ├── vite.config.ts
│   ├── .env.example
│   └── package.json
│
├── assets/
├── screenshots/
├── test-reports/
├── prompts/
├── .gitignore
└── README.md
```

The project structure separates application logic, database operations, UI components, and tests to improve readability, maintainability, and testability.

---
## Getting Started

Follow the steps below to set up and run Abhivyakti locally.

### 1. Prerequisites

Make sure the following tools are installed:

- Node.js v22 or later (v22 recommended)
- npm
- PostgreSQL (v16 recommended)
- Git
- Gmail account with an App Password for OTP delivery

### 2. Clone the Repository

```bash
git clone https://github.com/vismay1307/abhivyakti-incubyte.git
cd abhivyakti-incubyte
```

### 3. Database Setup

Create two PostgreSQL databases using pgAdmin or the PostgreSQL CLI:

```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

- `event_booking` — Development database.
- `event_booking_test` — Isolated database for automated testing.

---

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
npm ci
```

### 2. Configure Environment Variables

Create a `.env` file inside the `backend/` directory using `.env.example` as a reference.

```env
NODE_ENV=development
PORT=5000

DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_booking
TEST_DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/event_booking_test

JWT_SECRET=YOUR_JWT_SECRET
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YOUR_ADMIN_PASSWORD

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=YOUR_GMAIL_ADDRESS
SMTP_PASS=YOUR_GMAIL_APP_PASSWORD
SMTP_FROM="Abhivyakti <YOUR_GMAIL_ADDRESS>"

OTP_SECRET=YOUR_OTP_SECRET
```

Generate secure random secrets using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run the command separately for `JWT_SECRET` and `OTP_SECRET`.

**Note:** Enable two-step verification on your Google account and generate an App Password for SMTP authentication. Never commit actual credentials or `.env` files.

### 3. Run Database Migrations

```bash
npm run db:migrate
```

This applies the existing migrations and creates the required database tables.

### 4. Seed the Admin Account

```bash
npm run db:seed:admin
```

The admin account is created using the credentials configured in the `.env` file.

### 5. Start the Backend

```bash
npm run dev
```

Backend URL: http://localhost:5000

Health check: http://localhost:5000/health

### Additional Backend Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled backend |
| `npm run typecheck` | Check TypeScript errors |
| `npm run db:generate` | Generate database migrations |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run db:seed:admin` | Seed admin account |

---

## Frontend Setup

Open a separate terminal from the project root.

### 1. Install Dependencies

```bash
cd client
npm ci
```

### 2. Configure Environment Variables

Create a `.env` file inside the `client/` directory.

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Start the Frontend

```bash
npm run dev
```

Frontend URL: http://localhost:5173

Ensure the backend and PostgreSQL database are running before accessing the application.

### Additional Frontend Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript errors |

---

## Running Tests

The project uses Vitest for frontend and backend testing, Supertest for backend API testing, and React Testing Library with MSW for frontend testing.

### Backend Test Database Setup

Before running backend tests, apply migrations to the dedicated test database.

**Windows (PowerShell):**

```powershell
cd backend

$env:NODE_ENV = "test"
npm run db:migrate
Remove-Item Env:NODE_ENV
```

**Linux / macOS:**

```bash
cd backend

NODE_ENV=test npm run db:migrate
```

**Important:** Always use a separate test database. Automated integration tests may modify or delete test data.

### Backend Testing Commands

Run the following commands inside the `backend/` directory.

| Command | Description |
|---|---|
| `npm test` | Run all backend tests |
| `npm run test:unit` | Run unit tests |
| `npm run test:integration` | Run integration tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Generate coverage report |

### Frontend Testing Commands

Run the following commands inside the `client/` directory.

| Command | Description |
|---|---|
| `npm test` | Run all frontend tests |
| `npm run test:unit` | Run unit tests |
| `npm run test:integration` | Run integration tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Generate coverage report |

### Coverage Reports

Run the coverage command in both directories:

```bash
npm run test:coverage
```

Generated HTML coverage reports can be accessed at:

- Backend: `backend/coverage/index.html`
- Frontend: `client/coverage/index.html`

---

## My AI Usage

Throughout this assessment, I used **ChatGPT and OpenAI Codex** as development and learning assistants.

### ChatGPT

- Helped me research the Test-Driven Development (TDD) approach and understand testing libraries in the JavaScript ecosystem.
- Assisted in identifying business rules, edge cases, and potential implementation issues.
- Helped me write unit and integration test cases.
- Assisted in generating boilerplate code and understanding implementation logic.
- Helped me debug errors and explore alternative solutions.
- Guided me in understanding CI/CD concepts and implementing GitHub Actions for continuous integration.

### OpenAI Codex

- Assisted in refactoring code to improve readability, maintainability, and code quality.
- Helped implement Nodemailer-based email OTP authentication.
- Assisted in writing test cases for OTP verification, authentication, and password recovery.
- Helped resolve implementation issues and test failures.

### Reflection on AI Usage

AI significantly accelerated my learning and development process. It helped me understand engineering practices, identify overlooked edge cases, and spend more time improving code quality.

Rather than blindly accepting AI-generated solutions, I actively participated in technical decisions, reviewed implementations, and verified functionality through automated and manual testing.

AI was not just a code generation tool for me, but also a learning and problem-solving companion throughout this assessment.

**As mentioned in the assessment guidelines, I will be submitting my ChatGPT conversation links as well as Codex session histories in the `prompts/` folder at the root of this repository.**

---
## Testing & Test Reports

The project follows the **Red-Green-Refactor** TDD approach, with unit and integration tests across both the frontend and backend.

Backend integration tests use a separate PostgreSQL test database, while frontend tests use React Testing Library and MSW.

### Test Results

| Metric | Backend | Frontend | Total |
|---|---:|---:|---:|
| Test Files Passed | 46 | 63 | 109 |
| Tests Passed | 723 | 663 | 1,386 |
| Tests Failed | 0 | 0 | 0 |
| Pass Rate | 100% | 100% | 100% |
| Execution Time | 27.14s | 95.75s | — |

### Code Coverage

| Metric | Backend | Frontend |
|---|---:|---:|
| Statements | 91.60% | 91.25% |
| Branches | 82.92% | 90.41% |
| Functions | 95.26% | 92.69% |
| Lines | 93.09% | 93.46% |

### Test Execution Reports

- [Backend Test Results](./test-reports/backend-test-results.txt)
- [Frontend Test Results](./test-reports/frontend-test-results.txt)

### HTML Coverage Reports

- [Backend Coverage Report](./test-reports/backend-coverage/index.html)
- [Frontend Coverage Report](./test-reports/frontend-coverage/index.html)

The complete HTML coverage reports are included in the `test-reports/` directory and provide detailed, file-level coverage information.

To view the interactive reports, clone the repository and open the respective `index.html` files in a browser.

**Windows (PowerShell):**

```powershell
Start-Process .\test-reports\backend-coverage\index.html
Start-Process .\test-reports\frontend-coverage\index.html
```

**Linux:**

```bash
xdg-open test-reports/backend-coverage/index.html
xdg-open test-reports/frontend-coverage/index.html
```

**macOS:**

```bash
open test-reports/backend-coverage/index.html
open test-reports/frontend-coverage/index.html
```

Run these commands from the project root.

**All 1,386 tests passed successfully with zero failures.**

---

## Live Demo

**Demo link:** https://abhivyakti-incubyte-t8j6.vercel.app/


## GitHub Commit History

[View GitHub Commit History](https://github.com/vismay1307/abhivyakti-incubyte/commits/main/)
