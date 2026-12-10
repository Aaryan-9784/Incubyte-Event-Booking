import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PaginationMeta } from '../../types/api';
import { Button } from './Button';

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ pagination, onPageChange }: PaginationProps) {
  if (pagination.totalItems === 0 || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row"
    >
      <p className="text-sm text-slate-600">
        Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
        <span className="font-semibold text-slate-900">{pagination.totalPages}</span> (
        {pagination.totalItems} total)
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!pagination.hasPreviousPage}
          onClick={() => {
            onPageChange(pagination.page - 1);
          }}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!pagination.hasNextPage}
          onClick={() => {
            onPageChange(pagination.page + 1);
          }}
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
