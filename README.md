# Base Image Patching Automation

A full-stack web application for managing base image patching operations through GitLab CI/CD pipelines. The system allows users to submit patch requests with service credentials and Docker configuration, then tracks the status of automated patching processes.

## Features

- **Patch Request Management**: Submit and track Docker base image patching requests
- **GitLab Integration**: Automatic pipeline triggering and status monitoring
- **Artifact Processing**: Download and extract pipeline artifacts with base image version detection
- **Real-time Status Updates**: Live tracking of pipeline progress and completion
- **Bulk Operations**: Trigger multiple pipelines simultaneously
- **Comprehensive Dashboard**: View all patch requests, statuses, and artifacts in one place

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** with shadcn/ui components
- **TanStack React Query** for server state management
- **React Hook Form** with Zod validation
- **Wouter** for client-side routing

### Backend
- **Express.js** with TypeScript
- **File-based storage** (JSON) with PostgreSQL migration path
- **GitLab API integration** for pipeline management
- **Artifact processing** with automatic zip extraction

### Development
- **Vite** for fast development and building
- **ESBuild** for TypeScript compilation
- **Hot Module Replacement** for instant updates

## Getting Started

### Prerequisites
- Node.js 18+ 
- GitLab account with project access
- GitLab Personal Access Token with API permissions

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
# Create .env file with:
GITLAB_URL=https://gitlab.com
GITLAB_TOKEN=your_gitlab_token
GITLAB_PROJECT_ID=your_project_id
```

3. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5000`

## Usage

### Creating a Patch Request

1. Fill out the patch request form with:
   - Service Name
   - Username and Password (credentials)
   - Dockerfile Path
   - BOB Number (build identifier)

2. Submit the form to trigger a GitLab pipeline

### Monitoring Progress

- View all requests in the dashboard table
- Check real-time status updates
- Access GitLab pipeline links directly
- Download artifacts when available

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

The application is designed for Replit deployment:

1. All dependencies are managed automatically
2. Uses port 5000 (Replit standard)
3. File-based storage works out of the box
4. Environment variables configured in Replit Secrets

For other platforms:
- Ensure Node.js 18+ is available
- Set appropriate environment variables
- Configure file system permissions for storage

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