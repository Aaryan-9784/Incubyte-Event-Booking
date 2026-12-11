import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import { EventCoverImage } from '../../components/events/EventCoverImage';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import {
  useCreateEventMutation,
  useEventDetailQuery,
  useUpdateEventMutation,
} from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { EventFormValues, eventFormSchema } from '../../schemas/event.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { EVENT_CATEGORIES, UpdateEventPayload } from '../../types/event';
import { formatCategoryLabel, formatCurrency, toDatetimeLocalValue } from '../../utils/format';

const categoryOptions = EVENT_CATEGORIES.map((category) => ({
  value: category,
  label: formatCategoryLabel(category),
}));

export function AdminEventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: existingEvent, isLoading, isError, error } = useEventDetailQuery(id);
  const createMutation = useCreateEventMutation();
  const updateMutation = useUpdateEventMutation(id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      description: '',
      venue: '',
      category: 'CONFERENCE',
      eventDateTime: '',
      ticketPrice: '499.00',
      totalSeats: 100,
    },
  });

  const previewCategory = watch('category');
  const previewName = watch('name') || 'Untitled Event';
  const previewCode = watch('eventCode') || 'EVENT-CODE';
  const previewVenue = watch('venue') || 'Venue TBA';
  const previewPrice = watch('ticketPrice') || '0.00';

  useEffect(() => {
    if (existingEvent) {
      reset({
        eventCode: existingEvent.eventCode,
        name: existingEvent.name,
        description: existingEvent.description,
        venue: existingEvent.venue,
        category: existingEvent.category,
        eventDateTime: toDatetimeLocalValue(existingEvent.eventDateTime),
        ticketPrice: existingEvent.ticketPrice,
        totalSeats: existingEvent.totalSeats,
      });
    }
  }, [existingEvent, reset]);

  if (isEditing && isLoading) {
    return (
      <AdminShell>
        <LoadingState message="Loading event for editing..." />
      </AdminShell>
    );
  }

  if (isEditing && (isError || !existingEvent)) {
    return (
      <AdminShell>
        <ErrorState
          title="Unable to load event"
          message={getApiErrorMessage(error, 'Could not retrieve event details.')}
        />
      </AdminShell>
    );
  }

  const onSubmit = async (values: EventFormValues) => {
    setServerError(null);

    try {
      if (isEditing && existingEvent) {
        const initialDateValue = toDatetimeLocalValue(existingEvent.eventDateTime);
        const dateChanged =
          Boolean(dirtyFields.eventDateTime) || values.eventDateTime !== initialDateValue;
        const { eventDateTime, ...restFields } = values;
        const updatePayload: UpdateEventPayload = dateChanged
          ? { ...restFields, eventDateTime: new Date(eventDateTime).toISOString() }
          : restFields;

        await updateMutation.mutateAsync(updatePayload);
        showToast({ variant: 'success', title: 'Event updated successfully' });
      } else {
        await createMutation.mutateAsync({
          ...values,
          eventDateTime: new Date(values.eventDateTime).toISOString(),
        });
        showToast({ variant: 'success', title: 'Event created successfully' });
      }
      void navigate('/admin/events');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to save event.'));
    }
  };

  return (
    <AdminShell>
      <div className="animate-fade-up space-y-6">
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#766A70] transition-colors hover:text-[#701C35]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Manage Events
        </Link>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Card className="p-6 sm:p-8 xl:col-span-8">
            <p className="text-xs font-bold tracking-[0.16em] text-[#701C35] uppercase">
              {isEditing ? 'Update Listing' : 'Publish Experience'}
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold text-[#241A1E]">
              {isEditing ? 'Edit Event' : 'Create New Event'}
            </h1>
            <p className="mt-1 text-sm text-[#766A70]">
              {isEditing
                ? 'Update event details while preserving existing confirmed bookings.'
                : 'Publish a new upcoming event with initial ticket capacity.'}
            </p>

            {serverError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {serverError}
              </div>
            )}

            <form
              onSubmit={(e) => void handleSubmit(onSubmit)(e)}
              noValidate
              className="mt-6 space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Event Code"
                  placeholder="CONF-2027-001"
                  error={errors.eventCode?.message}
                  {...register('eventCode')}
                />
                <Select
                  label="Category"
                  options={categoryOptions}
                  error={errors.category?.message}
                  {...register('category')}
                />
              </div>

              <Input
                label="Event Name"
                placeholder="Software Craftsmanship Summit"
                error={errors.name?.message}
                {...register('name')}
              />

              <div>
                <label
                  htmlFor="description"
                  className="mb-1.5 block text-sm font-semibold text-[#241A1E]"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Describe the event agenda, speakers, and highlights..."
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#241A1E] placeholder-[#766A70]/70 shadow-2xs transition-colors focus:border-[#701C35] focus:outline-none focus:ring-2 focus:ring-[#701C35]/15 ${
                    errors.description ? 'border-rose-500' : 'border-[#EAE2E5]'
                  }`}
                  {...register('description')}
                />
                {errors.description && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Venue"
                  placeholder="Bengaluru Convention Centre"
                  error={errors.venue?.message}
                  {...register('venue')}
                />
                <Input
                  label="Date & Time"
                  type="datetime-local"
                  error={errors.eventDateTime?.message}
                  {...register('eventDateTime')}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Ticket Price (INR)"
                  type="text"
                  placeholder="499.00"
                  error={errors.ticketPrice?.message}
                  {...register('ticketPrice')}
                />
                <Input
                  label="Total Seats"
                  type="number"
                  min={1}
                  step={1}
                  error={errors.totalSeats?.message}
                  {...register('totalSeats')}
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#EAE2E5] pt-5">
                <Link to="/admin/events">
                  <Button variant="outline">Cancel</Button>
                </Link>
                <Button
                  type="submit"
                  isLoading={isSubmitting || createMutation.isPending || updateMutation.isPending}
                >
                  {isEditing ? 'Save Changes' : 'Create Event'}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="h-fit overflow-hidden xl:col-span-4">
            <div className="aspect-video w-full overflow-hidden">
              <EventCoverImage
                category={previewCategory}
                name={previewName}
                eventCode={previewCode}
                className="h-full w-full"
              />
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="primary">{formatCategoryLabel(previewCategory)}</Badge>
                <span className="font-mono text-xs text-[#766A70]">{previewCode}</span>
              </div>
              <h2 className="font-display line-clamp-2 text-lg font-bold text-[#241A1E]">
                {previewName}
              </h2>
              <div className="space-y-1.5 text-xs text-[#766A70]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#701C35]" aria-hidden="true" />
                  {previewVenue}
                </p>
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#701C35]" aria-hidden="true" />
                  {formatCurrency(previewPrice)} per ticket
                </p>
              </div>
              <div className="rounded-xl border border-[#EAE2E5] bg-[#FCFAFB] p-3 text-xs text-[#766A70]">
                <p className="flex items-center gap-1.5 font-semibold text-[#701C35]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Capacity Safeguard Active
                </p>
                <p className="mt-1">
                  Edits preserve confirmed bookings and enforce row-locked seat validation on save.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
