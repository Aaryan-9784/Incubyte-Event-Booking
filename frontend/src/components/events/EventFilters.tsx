import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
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
  { value: 'eventDateTime:asc', label: 'Event Date (Soonest)' },
  { value: 'eventDateTime:desc', label: 'Event Date (Latest)' },
  { value: 'ticketPrice:asc', label: 'Price (Low to High)' },
  { value: 'ticketPrice:desc', label: 'Price (High to Low)' },
  { value: 'name:asc', label: 'Event Name (A–Z)' },
  { value: 'name:desc', label: 'Event Name (Z–A)' },
];

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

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

  const advancedActiveCount = [
    filters.venue?.trim(),
    filters.minPrice,
    filters.maxPrice,
    filters.fromDate,
    filters.toDate,
    filters.availableOnly ? '1' : '',
  ].filter(Boolean).length;

  const hasAnyFilter = Boolean(filters.name?.trim() || filters.category || advancedActiveCount > 0);

  return (
    <Card className="p-4 sm:p-5">
      {/* Primary Sleek Toolbar */}
      <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <Input
            label="Search event"
            placeholder="Search events by name..."
            value={filters.name ?? ''}
            onChange={(e) => {
              updateField('name', e.target.value);
            }}
            rightAdornment={<Search className="h-4 w-4 text-[#766A70]" aria-hidden="true" />}
          />
        </div>

        <div className="md:col-span-3">
          <Select
            label="Category"
            placeholder="All categories"
            options={categoryOptions}
            value={filters.category ?? ''}
            onChange={(e) => {
              updateField('category', e.target.value as EventCategory | '');
            }}
          />
        </div>

        <div className="md:col-span-3">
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
        </div>

        <div className="flex gap-2 md:col-span-2">
          <Button
            variant="outline"
            size="md"
            className="flex-1 whitespace-nowrap"
            aria-expanded={showAdvanced}
            onClick={() => {
              setShowAdvanced((prev) => !prev);
            }}
          >
            <SlidersHorizontal className="h-4 w-4 text-[#701C35]" aria-hidden="true" />
            Filters{advancedActiveCount > 0 ? ` (${String(advancedActiveCount)})` : ''}
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>

          {hasAnyFilter && (
            <Button
              variant="ghost"
              size="md"
              aria-label="Reset all filters"
              onClick={onReset}
              className="px-2.5 text-[#701C35]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Collapsible Secondary Advanced Filters */}
      {showAdvanced && (
        <div className="animate-scale-in mt-4 grid grid-cols-1 items-end gap-3 border-t border-[#EAE2E5] pt-4 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            label="Venue"
            placeholder="City or venue..."
            value={filters.venue ?? ''}
            onChange={(e) => {
              updateField('venue', e.target.value);
            }}
          />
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

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] px-3 py-2.5 text-xs font-semibold text-[#241A1E] transition-colors hover:border-[#922D4D]/40 hover:bg-[#F8EDF1]/50">
            <input
              type="checkbox"
              checked={Boolean(filters.availableOnly)}
              onChange={(e) => {
                updateField('availableOnly', e.target.checked);
              }}
              className="h-4 w-4 rounded border-[#EAE2E5] accent-[#701C35] focus:ring-[#701C35]"
            />
            Open seats only
          </label>
        </div>
      )}
    </Card>
  );
}
