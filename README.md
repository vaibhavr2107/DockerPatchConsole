# Base Image Patching Automation Dashboard

A comprehensive Docker base image patching dashboard with GitLab CI/CD integration, featuring advanced table management, real-time pipeline tracking, and admin controls.

## Features

- 🚀 **Automated Pipeline Triggering** - Submit patch requests and trigger GitLab CI/CD pipelines
- 📊 **Real-time Status Tracking** - Monitor pipeline progress with automatic status updates
- 🎯 **Configurable Table View** - Toggle column visibility and horizontal scrolling support
- 🔧 **Admin Controls** - Edit, delete, and manage patch requests with secure authentication
- 📱 **Responsive Layout** - Optimized side-by-side layout with form sidebar and main content area
- 🗂️ **Artifact Management** - Automatic artifact download, extraction, and base image version detection

## Quick Start

```bash
# Start the development server
./start.sh

# Or manually
npm install
npm run dev
```

The application will be available at `http://localhost:5000`

### Docker Deployment

```bash
# Build and run with Docker Compose (HTTP)
docker-compose up -d

# Or build and run with HTTPS (requires TLS certificates)
./scripts/generate-certs.sh  # Generate self-signed certs for development
docker-compose -f docker-compose.https.yml up -d

# Access the application
# HTTP: http://localhost:5000
# HTTPS: https://localhost:8443
```

## Technology Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Express.js + TypeScript with layered architecture
- **Database**: File-based JSON storage (PostgreSQL ready)
- **CI/CD**: GitLab API integration for pipeline automation
- **Development**: Vite with hot module replacement

## Architecture Highlights

- **Layered Backend**: Router → Controller → Service → Utils pattern
- **Configurable UI**: Toggle any table column visibility except Actions
- **Admin Security**: Secure operations with admin code authentication (9876)
- **Side-by-Side Layout**: Form sidebar (20%) with main content area (80%)
- **Real-time Updates**: Automatic pipeline status monitoring and artifact processing

## Getting Started

### Prerequisites
- Node.js 18+ 
- GitLab account with project access
- GitLab Personal Access Token with API permissions

### Installation

1. Clone or download the project
2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Copy the sample environment file
cp .env-sample .env

# Edit .env with your GitLab credentials:
# - GITLAB_TOKEN: Your GitLab Personal Access Token
# - GITLAB_PROJECT_ID: Your GitLab Project ID (numeric)
# - GITLAB_GROUP and GITLAB_PROJECT: Your group/project names
```

4. Start the development server:
```bash
./start.sh
# or manually: npm run dev
```

The application will be available at `http://localhost:5000`

## Usage

### Creating a Patch Request

1. Use the sidebar form to enter:
   - Service Name
   - OpenShift Username and Password
   - Dockerfile Path
   - BOB Number (build identifier)

2. Submit to automatically trigger GitLab pipeline

### Managing the Dashboard

- **Column Configuration**: Use Settings dropdown to show/hide any column
- **Horizontal Scrolling**: Actions stay fixed on right while content scrolls
- **Real-time Updates**: Status automatically refreshes and fetches artifacts
- **Admin Actions**: Edit/delete requests with 3-dot menu (requires admin code: 9876)
- **Bulk Operations**: Trigger all pipelines simultaneously

### Artifacts

The system automatically:
- Fetches artifacts when pipelines complete
- Extracts base image versions from `variables_output.json`
- Stores artifact metadata for future reference

## API Endpoints

### Patch Requests
- `POST /api/gitlab/docker-patch` - Create new patch request
- `GET /api/gitlab/docker-patch` - Get all patch requests
- `GET /api/gitlab/docker-patch/:id/status` - Get specific request status
- `POST /api/gitlab/docker-patch/:id/retrigger` - Retrigger pipeline
- `POST /api/gitlab/docker-patch/trigger-all` - Trigger all pipelines

### Artifacts
- `GET /api/gitlab/artifacts` - Get all artifacts
- `GET /api/gitlab/artifacts/:pipelineId` - Get artifacts for specific pipeline
- `POST /api/gitlab/docker-patch/:id/fetch-artifacts` - Manual artifact fetch

## Configuration

The application uses centralized configuration in `server/config.ts`:

```typescript
export default {
  port: process.env.PORT || 5000,
  host: process.env.HOST || '0.0.0.0',
  gitlab: {
    url: process.env.GITLAB_URL || 'https://gitlab.com',
    token: process.env.GITLAB_TOKEN,
    projectId: process.env.GITLAB_PROJECT_ID,
  },
  storage: {
    dataFile: './patch-requests.json',
    artifactsFile: './pipeline-artifacts.json',
    artifactsDir: './data/artifacts',
  },
}
```

## Data Storage

Currently uses file-based JSON storage with migration path to PostgreSQL:

### Patch Requests (`patch-requests.json`)
```json
{
  "id": "uuid",
  "serviceName": "string",
  "username": "string", 
  "password": "string (base64)",
  "dockerfilePath": "string",
  "bobNumber": "string",
  "status": "in_progress|completed|failed",
  "gitlabPipelineId": "string",
  "baseImageVersion": "string",
  "timestamp": "ISO date"
}
```

### Pipeline Artifacts (`pipeline-artifacts.json`)
```json
{
  "id": "uuid",
  "pipelineId": "string",
  "artifactData": "JSON string",
  "fetchedAt": "ISO date"
}
```

## GitLab Integration

### Pipeline Variables
The system passes these variables to GitLab pipelines:
- `SERVICE_NAME`
- `USERNAME` 
- `PASSWORD` (base64 encoded)
- `DOCKERFILE_PATH`
- `BOB_NUMBER`
- `PATCH_REQUEST_ID`

### Permissions
- Basic pipeline creation requires **Developer** access
- Setting pipeline variables requires **Maintainer** access
- Falls back to basic pipeline creation if permissions insufficient

## Development

### File Structure
```
├── client/src/           # React frontend
│   ├── components/       # UI components
│   ├── pages/           # Page components
│   ├── lib/             # Utilities
│   └── hooks/           # Custom hooks
├── server/              # Express backend
│   ├── routes.ts        # API endpoints
│   ├── storage.ts       # Data storage interface
│   ├── config.ts        # Configuration
│   └── artifactProcessor.ts # Artifact handling
├── shared/              # Shared types and schemas
└── data/               # Storage files and artifacts
```

### Adding Features

1. Update schemas in `shared/schema.ts`
2. Modify storage interface in `server/storage.ts`
3. Add API routes in `server/routes.ts`
4. Create/update React components
5. Update this README

## Deployment

### Replit Deployment
The application is optimized for Replit:
1. All dependencies are managed automatically
2. Uses port 5000 (HTTP) by default
3. File-based storage works out of the box
4. Environment variables configured in Replit Secrets

### Docker Deployment
```bash
# HTTP deployment (development)
docker-compose up -d

# HTTPS deployment (production)
# 1. Generate or obtain TLS certificates
./scripts/generate-certs.sh  # For development (self-signed)
# OR place your CA-signed certificates in ./certs/

# 2. Configure environment variables
cp .env-sample .env
# Edit .env with your GitLab credentials and TLS paths

# 3. Start with HTTPS
docker-compose -f docker-compose.https.yml up -d
```

### Manual Deployment
For other platforms:
- Ensure Node.js 18+ is available
- Set appropriate environment variables (see .env-sample)
- Configure file system permissions for storage
- For HTTPS: provide TLS certificate and key files

### TLS/HTTPS Configuration
The application automatically detects TLS configuration:
- Set `TLS_CRT_PATH` and `TLS_KEY_PATH` environment variables
- Application will start HTTPS server on port 8443
- Falls back to HTTP on port 5000 if TLS files are missing

## Troubleshooting

### Common Issues

**Pipeline creation fails**
- Check GitLab token permissions
- Verify project ID is correct
- Ensure token has API scope

**Artifacts not downloading**
- Check if pipeline completed successfully
- Verify artifacts exist in GitLab job
- Check storage directory permissions

**Base image version not detected**
- Ensure `variables_output.json` exists in artifacts
- Check JSON format in artifact file
- Verify `base_image_version` field is present

### Logs

Monitor the console for detailed logging:
- GitLab API requests and responses
- Artifact download and extraction progress
- Pipeline status updates
- Error details with stack traces

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.