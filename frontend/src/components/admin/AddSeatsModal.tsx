import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAddSeatsMutation } from '../../hooks/useEvents';
import { useToast } from '../../hooks/useToast';
import { AddSeatsFormValues, addSeatsSchema } from '../../schemas/event.schema';
import { getApiErrorMessage } from '../../services/api/apiClient';
import { EventItem } from '../../types/event';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
}

export function AddSeatsModal({ event, onClose }: AddSeatsModalProps) {
  const addSeatsMutation = useAddSeatsMutation();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: 25 },
  });

  const handleClose = () => {
    setServerError(null);
    reset({ seats: 25 });
    onClose();
  };

  const onSubmit = async (values: AddSeatsFormValues) => {
    if (!event) return;
    setServerError(null);
    try {
      const updated = await addSeatsMutation.mutateAsync({
        eventId: event.id,
        seats: values.seats,
      });
      showToast({
        variant: 'success',
        title: 'Seats added',
        description: `${updated.name} now has ${String(updated.availableSeats)} available seats (${String(updated.totalSeats)} total).`,
      });
      handleClose();
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Failed to add seats.'));
    }
  };

  return (
    <Modal isOpen={event !== null} onClose={handleClose} title="Add Additional Seats">
      {event && (
        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <p className="font-semibold text-slate-900">{event.name}</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Current capacity: {event.availableSeats} available / {event.totalSeats} total
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {serverError}
            </div>
          )}

          <Input
            label="Additional seats to add"
            type="number"
            min={1}
            step={1}
            error={errors.seats?.message}
            {...register('seats')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting || addSeatsMutation.isPending}>
              Add Seats
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
