import { RotateCcw, Search } from 'lucide-react';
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
    <Card className="p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Input
            label="Search event"
            placeholder="Search by event name..."
            value={filters.name ?? ''}
            onChange={(e) => {
              updateField('name', e.target.value);
            }}
            rightAdornment={<Search className="h-4 w-4 text-slate-400" aria-hidden="true" />}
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

        <div className="grid grid-cols-2 gap-2">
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

      <div className="mt-3 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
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

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(filters.availableOnly)}
            onChange={(e) => {
              updateField('availableOnly', e.target.checked);
            }}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Available seats only
        </label>

        <div className="flex justify-end">
          <Button variant="outline" size="md" className="w-full" onClick={onReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Filters
          </Button>
        </div>
      </div>
    </Card>
  );
}
