import PatchRequestForm from "@/components/patch-request-form";
import PatchRequestsTable from "@/components/patch-requests-table";
import ArtifactsViewer from "@/components/artifacts-viewer";
import { Container, Clock } from "lucide-react";

export default function Dashboard() {
  const currentTime = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).replace(',', '');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <Container className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-semibold text-gray-900">Base Image Patching Automation</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              <span>Last updated: {currentTime}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-6">
          {/* Left Side - Form (20%) */}
          <div className="w-1/5 min-w-80">
            <PatchRequestForm />
          </div>
          
          {/* Right Side - Table and Artifacts (80%) */}
          <div className="w-4/5">
            <PatchRequestsTable />
            <ArtifactsViewer />
          </div>
        </div>
      </div>
    </div>
  );
}
