# Base Image Patching Automation

## Overview

This is a full-stack web application for managing base image patching operations through GitLab CI/CD pipelines. The system allows users to submit patch requests with service credentials and Docker configuration, then tracks the status of automated patching processes. Built with React/TypeScript frontend, Express.js backend, and integrates with GitLab API for pipeline automation and artifact management.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

### Backend Restructuring (August 20, 2025)
- **Layered Architecture Implementation**: Restructured backend from monolithic routes.ts to proper layered architecture
  - **Router Layer** (`routes/`): Express routes delegation to controllers
  - **Controller Layer** (`controllers/`): Request/response handling and HTTP formatting  
  - **Service Layer** (`services/`): Business logic implementation
  - **Utils Layer** (`utils/`): GitLab API and artifact processing utilities
  - **Config Layer** (`config/`): Environment variables and constants management

### Bug Fixes and Enhancements
- **Artifact Processing**: Fixed ES module import error (require is not defined) in artifact extraction
- **Automatic Cleanup**: Added zip file deletion after successful artifact extraction
- **UI Bug Fix**: Fixed retrigger button state - now tracks individual request loading instead of global state
- **Admin Features**: Added edit/delete functionality with admin code authentication (code: "9876")
- **UI Layout Update**: Implemented side-by-side layout with form (20% width) on left and table/artifacts (80% width) on right
- **3-Dot Menu**: Organized edit, GitLab, artifacts, and delete actions in dropdown menu for cleaner UI
- **Branding Update**: Changed placeholders from GitLab to OpenShift (username/password fields)
- **Artifact Viewer Fix**: Fixed JSON string parsing issue so artifact data displays correctly
- **GitLab URL Fix**: Updated links to use actual project name (vaibhavrblog2-group/vaibhavrblog2-project)
- **Table Enhancement**: Added username and dockerfile path columns with fixed action column on right
- **Horizontal Scrolling**: Implemented sticky action column with scrollable content area
- **Configurable Columns**: Added column visibility toggle system with Settings dropdown menu

## System Architecture

### Frontend Architecture
- **React with TypeScript**: Single-page application using functional components and hooks
- **UI Framework**: Radix UI components with Tailwind CSS styling via shadcn/ui design system
- **State Management**: TanStack React Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod schema validation for type-safe form handling

### Backend Architecture
- **Express.js Server**: RESTful API with TypeScript support
- **Development Setup**: Vite integration for hot module replacement in development
- **Data Storage**: File-based storage system (JSON files) with interface for future database migration
- **Validation**: Zod schemas shared between frontend and backend for consistent data validation

### Database Design
- **Current**: File-based storage using JSON for patch request and artifact persistence
- **Schema**: Drizzle ORM configured for PostgreSQL migration path with patch requests and pipeline artifacts tables
- **Data Model**: 
  - Patch requests contain service name, credentials, Docker configuration, status tracking, GitLab pipeline references, and base image version
  - Pipeline artifacts contain pipeline ID, artifact data (JSON), and fetch timestamp with unique ID as primary key
- **Artifact Processing**: Automatic zip download to `data/artifacts/:pipelineId/` directory structure with extraction and base image version detection

### API Structure
- **RESTful Endpoints**: 
  - POST `/api/gitlab/docker-patch` - Create new patch request and trigger pipeline
  - GET `/api/gitlab/docker-patch` - Retrieve all patch requests with base image versions
  - GET `/api/gitlab/docker-patch/:id/status` - Check individual request status and auto-fetch artifacts when completed
  - POST `/api/gitlab/docker-patch/:id/retrigger` - Retrigger pipeline for specific request
  - POST `/api/gitlab/docker-patch/trigger-all` - Trigger pipelines for all requests
  - POST `/api/gitlab/docker-patch/:id/fetch-artifacts` - Download, extract zip artifacts, and extract base image version
  - GET `/api/gitlab/artifacts` - Retrieve all stored artifacts
  - GET `/api/gitlab/artifacts/:pipelineId` - Get artifacts for specific pipeline
- **Error Handling**: Centralized error middleware with structured JSON responses
- **Request Logging**: Automatic API request/response logging with performance metrics

### Authentication & Security
- **Credential Handling**: Base64 encoding for service credentials
- **Environment Variables**: GitLab API tokens and configuration stored securely
- **Input Validation**: Comprehensive Zod schema validation on all inputs

## External Dependencies

### GitLab Integration
- **GitLab API**: Automated pipeline triggering and status monitoring
- **Pipeline Variables**: Service credentials and configuration passed as environment variables (with fallback for permission issues)
- **Status Tracking**: Real-time pipeline status updates through GitLab API polling with automatic artifact fetching
- **Artifact Management**: Automatic zip download, extraction, and base image version detection from `variables_output.json`
- **Bulk Operations**: Support for triggering all pipelines simultaneously
- **Configuration**: Centralized config management in `server/config.ts` for all GitLab and application settings

### Database Services
- **Neon Database**: PostgreSQL hosting service for production deployment
- **Connection Pool**: @neondatabase/serverless for optimized database connections
- **Migration System**: Drizzle Kit for database schema management

### UI Libraries
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first styling framework with custom design tokens
- **Lucide React**: Consistent icon system throughout the application
- **Date-fns**: Date formatting and manipulation utilities

### Development Tools
- **Vite**: Fast build tool with hot module replacement
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Production bundle optimization
- **Replit Integration**: Development environment plugins and error handling