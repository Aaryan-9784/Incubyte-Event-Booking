import { jsPDF } from 'jspdf';
import { BookingItem } from '../types/booking';
import { formatCategoryLabel, formatDateTime } from './format';

interface ReceiptAttendee {
  name?: string;
  email?: string;
}

function formatInrPlain(amount: string | number): string {
  const num = typeof amount === 'number' ? amount : Number(amount);
  return `INR ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function downloadBookingReceiptPdf(booking: BookingItem, attendee?: ReceiptAttendee): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  // Maroon brand header banner
  doc.setFillColor(112, 28, 53); // #701C35
  doc.rect(0, 0, pageWidth, 118, 'F');

  doc.setTextColor(248, 237, 241); // #F8EDF1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('INCUBYTE EVENT BOOKING', margin, 42);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('Payment & Booking Receipt', margin, 74);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Issued: ${formatDateTime(booking.bookedAt)}`, margin, 96);

  // Status pill on header right
  const statusText = booking.status === 'CONFIRMED' ? 'CONFIRMED' : 'CANCELLED';
  doc.setFillColor(248, 237, 241);
  doc.roundedRect(pageWidth - margin - 92, 54, 92, 26, 6, 6, 'F');
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(statusText, pageWidth - margin - 46, 71, { align: 'center' });

  let y = 152;

  // Receipt & Attendee summary box
  doc.setFillColor(252, 250, 251); // #FCFAFB
  doc.setDrawColor(234, 226, 229); // #EAE2E5
  doc.roundedRect(margin, y, contentWidth, 86, 10, 10, 'FD');

  doc.setTextColor(118, 106, 112); // #766A70
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('RECEIPT REFERENCE', margin + 18, y + 24);
  doc.text('ATTENDEE', margin + contentWidth / 2 + 10, y + 24);

  doc.setTextColor(36, 26, 30); // #241A1E
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(booking.bookingId, margin + 18, y + 44, { maxWidth: contentWidth / 2 - 24 });
  doc.text(attendee?.name ?? 'Registered Attendee', margin + contentWidth / 2 + 10, y + 44);
  if (attendee?.email) {
    doc.setTextColor(118, 106, 112);
    doc.setFontSize(9.5);
    doc.text(attendee.email, margin + contentWidth / 2 + 10, y + 62);
  }

  y += 114;

  // Event Details Section
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('EVENT DETAILS', margin, y);
  y += 14;

  doc.setDrawColor(234, 226, 229);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, contentWidth, 116, 10, 10, 'FD');

  doc.setTextColor(36, 26, 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(booking.event.name, margin + 18, y + 30, { maxWidth: contentWidth - 36 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(118, 106, 112);
  doc.text(`Category: ${formatCategoryLabel(booking.event.category)}`, margin + 18, y + 54);
  doc.text(`Venue: ${booking.event.venue}`, margin + 18, y + 74);
  doc.text(`Event Date: ${formatDateTime(booking.event.eventDateTime)}`, margin + 18, y + 94);

  y += 146;

  // Payment Breakdown Section
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PAYMENT SUMMARY', margin, y);
  y += 14;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(234, 226, 229);
  doc.roundedRect(margin, y, contentWidth, 146, 10, 10, 'FD');

  const rowXLeft = margin + 18;
  const rowXRight = pageWidth - margin - 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(118, 106, 112);
  doc.text('Payment Method', rowXLeft, y + 28);
  doc.setTextColor(36, 26, 30);
  const paymentMethod =
    booking.paymentProvider === 'RAZORPAY' && booking.razorpayPaymentId
      ? `Razorpay (${booking.razorpayPaymentId})`
      : 'Standard Reservation';
  doc.text(paymentMethod, rowXRight, y + 28, { align: 'right' });

  doc.setTextColor(118, 106, 112);
  doc.text('Ticket Price (each)', rowXLeft, y + 54);
  doc.setTextColor(36, 26, 30);
  doc.text(formatInrPlain(booking.ticketPriceAtBooking), rowXRight, y + 54, { align: 'right' });

  doc.setTextColor(118, 106, 112);
  doc.text('Quantity', rowXLeft, y + 80);
  doc.setTextColor(36, 26, 30);
  doc.text(
    `${String(booking.tickets)} ${booking.tickets === 1 ? 'Ticket' : 'Tickets'}`,
    rowXRight,
    y + 80,
    { align: 'right' },
  );

  // Total Paid highlight bar
  doc.setFillColor(248, 237, 241); // #F8EDF1
  doc.roundedRect(margin + 12, y + 98, contentWidth - 24, 36, 8, 8, 'F');
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    booking.status === 'CONFIRMED' ? 'Total Paid' : 'Cancelled Amount',
    rowXLeft + 6,
    y + 120,
  );
  doc.text(formatInrPlain(booking.totalPrice), rowXRight - 6, y + 120, { align: 'right' });

  // Footer
  doc.setDrawColor(234, 226, 229);
  doc.line(margin, 760, pageWidth - margin, 760);
  doc.setTextColor(118, 106, 112);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    'Thank you for booking with Incubyte Event Booking. This is a computer-generated receipt.',
    pageWidth / 2,
    782,
    { align: 'center' },
  );

  const fileSlug = booking.event.eventCode || booking.bookingId.slice(0, 8);
  doc.save(`Receipt-${fileSlug}.pdf`);
}
