import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="animate-fade-up mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8EDF1] text-[#701C35]">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="font-display mt-5 text-2xl font-extrabold text-[#241A1E]">Page Not Found</h1>
      <p className="mt-2 text-sm text-[#766A70]">
        The page you requested does not exist or may have been moved.
      </p>
      <Link to="/events" className="mt-6">
        <Button variant="primary">Browse Upcoming Events</Button>
      </Link>
    </div>
  );
}
