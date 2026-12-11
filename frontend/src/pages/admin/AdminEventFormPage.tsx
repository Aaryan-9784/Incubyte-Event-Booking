import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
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
import { formatCategoryLabel, toDatetimeLocalValue } from '../../utils/format';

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
    return <LoadingState message="Loading event for editing..." />;
  }

  if (isEditing && (isError || !existingEvent)) {
    return (
      <ErrorState
        title="Unable to load event"
        message={getApiErrorMessage(error, 'Could not retrieve event details.')}
      />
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
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Manage Events
      </Link>

      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {isEditing ? 'Edit Event' : 'Create New Event'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEditing
            ? 'Update event details while preserving existing confirmed bookings.'
            : 'Publish a new upcoming event with initial ticket capacity.'}
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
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
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe the event agenda, speakers, and highlights..."
              className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                errors.description ? 'border-red-500' : 'border-slate-300'
              }`}
              {...register('description')}
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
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

          <div className="flex justify-end gap-3 pt-4">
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
    </div>
  );
}
