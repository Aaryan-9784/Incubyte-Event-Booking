import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  EVENT_CATEGORIES,
  EventCategory,
  EventSearchFilters,
  EventSortField,
  SortOrder,
} from '../../types/event';
import { formatCategoryLabel } from '../../utils/format';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onReset: () => void;
}

const categoryOptions = EVENT_CATEGORIES.map((category) => ({
  value: category,
  label: formatCategoryLabel(category),
}));

const sortOptions = [
  { value: 'eventDateTime:asc', label: 'Event Date (Soonest first)' },
  { value: 'eventDateTime:desc', label: 'Event Date (Latest first)' },
  { value: 'ticketPrice:asc', label: 'Ticket Price (Low to High)' },
  { value: 'ticketPrice:desc', label: 'Ticket Price (High to Low)' },
  { value: 'name:asc', label: 'Event Name (A–Z)' },
  { value: 'name:desc', label: 'Event Name (Z–A)' },
];

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  const updateField = <K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K],
  ) => {
    onChange({
      ...filters,
      [key]: value,
      page: 1,
    });
  };

  const currentSortValue = `${filters.sortBy ?? 'eventDateTime'}:${filters.order ?? 'asc'}`;

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#EAE2E5] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#241A1E]">
          <SlidersHorizontal className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
          Search &amp; Filter Events
        </div>
        <span className="text-xs text-[#766A70]">Live database filtering</span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Input
            label="Search event"
            placeholder="Search by event name..."
            value={filters.name ?? ''}
            onChange={(e) => {
              updateField('name', e.target.value);
            }}
            rightAdornment={<Search className="h-4 w-4 text-[#766A70]" aria-hidden="true" />}
          />
        </div>

        <Input
          label="Venue"
          placeholder="City or venue..."
          value={filters.venue ?? ''}
          onChange={(e) => {
            updateField('venue', e.target.value);
          }}
        />

        <Select
          label="Category"
          placeholder="All categories"
          options={categoryOptions}
          value={filters.category ?? ''}
          onChange={(e) => {
            updateField('category', e.target.value as EventCategory | '');
          }}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <Input
            label="Min price (₹)"
            type="number"
            min="0"
            placeholder="0"
            value={filters.minPrice ?? ''}
            onChange={(e) => {
              updateField('minPrice', e.target.value);
            }}
          />
          <Input
            label="Max price (₹)"
            type="number"
            min="0"
            placeholder="5000"
            value={filters.maxPrice ?? ''}
            onChange={(e) => {
              updateField('maxPrice', e.target.value);
            }}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 items-end gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="From date"
          type="date"
          value={filters.fromDate ?? ''}
          onChange={(e) => {
            updateField('fromDate', e.target.value);
          }}
        />
        <Input
          label="To date"
          type="date"
          value={filters.toDate ?? ''}
          onChange={(e) => {
            updateField('toDate', e.target.value);
          }}
        />

        <Select
          label="Sort by"
          options={sortOptions}
          value={currentSortValue}
          onChange={(e) => {
            const [sortBy, order] = e.target.value.split(':') as [EventSortField, SortOrder];
            onChange({
              ...filters,
              sortBy,
              order,
              page: 1,
            });
          }}
        />

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3.5 py-2.5 text-sm font-medium text-[#241A1E] transition-colors hover:border-[#922D4D]/40 hover:bg-[#F8EDF1]/50">
          <input
            type="checkbox"
            checked={Boolean(filters.availableOnly)}
            onChange={(e) => {
              updateField('availableOnly', e.target.checked);
            }}
            className="h-4 w-4 rounded border-[#EAE2E5] accent-[#701C35] focus:ring-[#701C35]"
          />
          Available seats only
        </label>

        <div className="flex justify-end">
          <Button variant="outline" size="md" className="w-full" onClick={onReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear Filters
          </Button>
        </div>
      </div>
    </Card>
  );
}
