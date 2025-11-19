# IP-Restricted Testing Platform

## Overview

This is a web-based quiz/testing platform with IP-based access control and an administrative dashboard. The system allows users to take timed multiple-choice tests with automatic submission and provides administrators with tools to manage IP whitelists and review test results. Built with a React frontend and Express backend, the application features session-based authentication, in-memory storage (with PostgreSQL schema defined for future migration), and a Material Design + Carbon Design inspired UI.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**UI Component System**: Radix UI primitives wrapped with custom shadcn/ui components following the "New York" style variant. The design system combines Material Design principles for the testing interface (focused on clarity and accessibility) with Carbon Design patterns for the admin dashboard (optimized for data-dense enterprise views).

**State Management**: 
- React Query (@tanstack/react-query) for server state management with aggressive cache invalidation disabled (staleTime: Infinity)
- Local React state for UI-specific state (quiz progress, timers, selected answers)

**Routing**: Wouter for lightweight client-side routing

**Form Handling**: React Hook Form with Zod validation via @hookform/resolvers

**Styling**: Tailwind CSS with custom design tokens defined in CSS variables, supporting both light and dark modes through HSL color system

### Backend Architecture

**Runtime**: Node.js with Express.js framework

**Session Management**: express-session with connect-pg-simple for PostgreSQL-backed session storage (configured but using in-memory fallback currently)

**Data Access Pattern**: Repository pattern via IStorage interface with MemStorage in-memory implementation. Schema defined using Drizzle ORM for future PostgreSQL migration.

**API Design**: RESTful endpoints under `/api` prefix with:
- `/api/check-access` - IP verification
- `/api/admin/*` - Protected admin routes (authentication, whitelist management, test results)
- `/api/submit-test` - Test submission endpoint

**Security Mechanisms**:
- Session-based authentication for admin panel with CSRF token validation
- Rate limiting on admin authentication (5 attempts per 15 minutes per IP)
- IP-based access control for quiz functionality
- Password hashing (schema supports it, implementation in MemStorage uses plain comparison)

### Data Storage

**Current Implementation**: In-memory storage via MemStorage class with Map-based data structures for:
- Users (keyed by ID)
- IP whitelist (keyed by IP address)
- Test results (keyed by IP address)

**Planned Migration**: PostgreSQL database using Drizzle ORM with schema defined in `shared/schema.ts`:
- `users` table with UUID primary keys
- Type-safe schema with Zod validation via drizzle-zod

**Database Provider**: Neon serverless PostgreSQL (@neondatabase/serverless) configured in drizzle.config.ts

### Quiz System Architecture

**Question Management**: 
- Questions stored in TypeScript objects with structure: id, question text, options array, correctAnswer index, points value, optional image support
- Questions randomized at quiz start (15 questions selected from pool of 110)
- Answer options shuffled per question while maintaining correctness tracking

**Timing System**:
- Per-question countdown timer (15 seconds default based on code, though design doc mentions 20 seconds)
- Tab visibility detection to automatically fail test if user switches tabs
- Time tracking per question and total test duration

**Scoring Logic**:
- Variable point values per question (1-point and 2-point questions)
- Immediate scoring with result persistence by IP address
- One test per IP address (results cached to prevent retakes)

### External Dependencies

**UI Framework**: 
- Radix UI suite (@radix-ui/*) for accessible component primitives
- Embla Carousel for carousel functionality
- Lucide React for icons
- class-variance-authority and clsx for conditional styling

**Build Tools**:
- Vite for frontend bundling with React plugin
- esbuild for backend bundling
- tsx for TypeScript execution in development

**Development Tools**:
- Replit-specific plugins (@replit/vite-plugin-runtime-error-modal, @replit/vite-plugin-cartographer, @replit/vite-plugin-dev-banner)

**Database & ORM**:
- Drizzle ORM (drizzle-orm) with PostgreSQL dialect
- Neon serverless driver (@neondatabase/serverless)
- drizzle-kit for migrations

**Utilities**:
- date-fns for date manipulation
- nanoid for ID generation
- Zod for runtime type validation

**Fonts**: Google Fonts CDN loading Inter, Architects Daughter, DM Sans, Fira Code, and Geist Mono font families