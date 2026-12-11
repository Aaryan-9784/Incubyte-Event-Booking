import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function AccessDeniedPage() {
  return (
    <div className="animate-fade-up mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8EDF1] text-[#701C35]">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="font-display mt-5 text-2xl font-extrabold text-[#241A1E]">Access Denied</h1>
      <p className="mt-2 text-sm text-[#766A70]">
        You do not have administrator permissions to view this page.
      </p>
      <Link to="/events" className="mt-6">
        <Button variant="primary">Back to Events</Button>
      </Link>
    </div>
  );
}
