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

/**
 * Draws the exact Incubyte Event Booking vector emblem (white-on-maroon theme)
 * scaled from the 64x64 BrandLogo SVG coordinate space.
 */
function drawBrandEmblem(doc: jsPDF, x: number, y: number, size: number): void {
  const s = size / 64;

  // White/soft-blush rounded container
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x + 2 * s, y + 2 * s, 60 * s, 60 * s, 14 * s, 14 * s, 'F');

  // Subtle inner frame
  doc.setDrawColor(234, 226, 229);
  doc.setLineWidth(0.8);
  doc.roundedRect(x + 4.5 * s, y + 4.5 * s, 55 * s, 55 * s, 12 * s, 12 * s, 'S');

  // Top binding tabs
  doc.setFillColor(112, 28, 53); // #701C35
  doc.roundedRect(x + 19 * s, y + 15.5 * s, 5 * s, 6 * s, 2 * s, 2 * s, 'F');
  doc.roundedRect(x + 40 * s, y + 15.5 * s, 5 * s, 6 * s, 2 * s, 2 * s, 'F');

  // Ticket silhouette body
  doc.setFillColor(112, 28, 53);
  doc.roundedRect(x + 12 * s, y + 22 * s, 40 * s, 23 * s, 3.5 * s, 3.5 * s, 'F');

  // Side ticket notches
  doc.setFillColor(255, 255, 255);
  doc.circle(x + 12 * s, y + 33.15 * s, 3.3 * s, 'F');
  doc.circle(x + 52 * s, y + 33.15 * s, 3.3 * s, 'F');

  // Experience diamond spark (white)
  const cx = x + 25 * s;
  const cy = y + 33.15 * s;
  const d = 4.9 * s;
  doc.setFillColor(255, 255, 255);
  doc.triangle(cx, cy - d, cx + d, cy, cx, cy + d, 'F');
  doc.triangle(cx, cy - d, cx - d, cy, cx, cy + d, 'F');

  // Stub perforation dots & slot (white)
  doc.circle(x + 39 * s, y + 25.5 * s, 1.4 * s, 'F');
  doc.roundedRect(x + 37.8 * s, y + 29.8 * s, 2.4 * s, 6.7 * s, 1.2 * s, 1.2 * s, 'F');
  doc.circle(x + 39 * s, y + 40.8 * s, 1.4 * s, 'F');
}

export function downloadBookingReceiptPdf(booking: BookingItem, attendee?: ReceiptAttendee): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89
  const frameMargin = 20;
  const innerMargin = 44;
  const contentWidth = pageWidth - innerMargin * 2;

  // Full-page clean white background + outer maroon border frame + inner hairline
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setDrawColor(112, 28, 53); // #701C35
  doc.setLineWidth(2);
  doc.roundedRect(
    frameMargin,
    frameMargin,
    pageWidth - frameMargin * 2,
    pageHeight - frameMargin * 2,
    12,
    12,
    'S',
  );

  doc.setDrawColor(234, 226, 229); // #EAE2E5
  doc.setLineWidth(0.75);
  doc.roundedRect(
    frameMargin + 5,
    frameMargin + 5,
    pageWidth - (frameMargin + 5) * 2,
    pageHeight - (frameMargin + 5) * 2,
    9,
    9,
    'S',
  );

  // Top Maroon Header Banner inside the page frame
  const headerTop = frameMargin + 5;
  const headerHeight = 114;
  doc.setFillColor(112, 28, 53); // #701C35
  doc.roundedRect(
    frameMargin + 5,
    headerTop,
    pageWidth - (frameMargin + 5) * 2,
    headerHeight,
    9,
    9,
    'F',
  );
  // Square off bottom corners of header banner
  doc.rect(
    frameMargin + 5,
    headerTop + headerHeight - 14,
    pageWidth - (frameMargin + 5) * 2,
    14,
    'F',
  );

  // True Project Logo Emblem + Wordmark
  drawBrandEmblem(doc, innerMargin, headerTop + 20, 44);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('INCUBYTE', innerMargin + 56, headerTop + 38);

  doc.setTextColor(248, 237, 241); // #F8EDF1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('EVENT BOOKING', innerMargin + 56, headerTop + 52);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Official Payment Receipt', innerMargin, headerTop + 92);

  // Right side of header: Status badge + Issued timestamp
  const isConfirmed = booking.status === 'CONFIRMED';
  const statusText = isConfirmed ? 'CONFIRMED' : 'CANCELLED';
  doc.setFillColor(248, 237, 241);
  doc.roundedRect(pageWidth - innerMargin - 96, headerTop + 22, 96, 26, 13, 13, 'F');
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(statusText, pageWidth - innerMargin - 48, headerTop + 38.5, { align: 'center' });

  doc.setTextColor(248, 237, 241);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Issued: ${formatDateTime(booking.bookedAt)}`, pageWidth - innerMargin, headerTop + 92, {
    align: 'right',
  });

  let y = headerTop + headerHeight + 26;

  // Section 1: Receipt & Attendee Grid
  doc.setFillColor(252, 250, 251); // #FCFAFB
  doc.setDrawColor(234, 226, 229); // #EAE2E5
  doc.setLineWidth(1);
  doc.roundedRect(innerMargin, y, contentWidth, 94, 10, 10, 'FD');

  const colMid = innerMargin + contentWidth / 2 + 8;

  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('RECEIPT NUMBER', innerMargin + 18, y + 22);
  doc.text('ATTENDEE DETAILS', colMid, y + 22);

  doc.setTextColor(36, 26, 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`#${booking.bookingId.slice(0, 8).toUpperCase()}`, innerMargin + 18, y + 42);
  doc.text(attendee?.name ?? 'Registered Attendee', colMid, y + 42);

  doc.setTextColor(118, 106, 112);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`ID: ${booking.bookingId}`, innerMargin + 18, y + 60, {
    maxWidth: contentWidth / 2 - 26,
  });
  if (attendee?.email) {
    doc.setFontSize(9.5);
    doc.text(attendee.email, colMid, y + 60);
  }

  y += 116;

  // Section 2: Event Details Card
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('EVENT PASS & VENUE DETAILS', innerMargin, y);
  y += 12;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(234, 226, 229);
  doc.roundedRect(innerMargin, y, contentWidth, 134, 10, 10, 'FD');

  // Category pill inside Event card
  const catLabel = formatCategoryLabel(booking.event.category).toUpperCase();
  doc.setFillColor(248, 237, 241);
  doc.roundedRect(innerMargin + 18, y + 16, 86, 20, 6, 6, 'F');
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(catLabel, innerMargin + 61, y + 29, { align: 'center' });

  if (booking.event.eventCode) {
    doc.setTextColor(118, 106, 112);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Event Code: ${booking.event.eventCode}`, pageWidth - innerMargin - 18, y + 29, {
      align: 'right',
    });
  }

  doc.setTextColor(36, 26, 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text(booking.event.name, innerMargin + 18, y + 58, { maxWidth: contentWidth - 36 });

  doc.setDrawColor(234, 226, 229);
  doc.line(innerMargin + 18, y + 72, pageWidth - innerMargin - 18, y + 72);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(118, 106, 112);
  doc.text('VENUE', innerMargin + 18, y + 92);
  doc.text('DATE & TIME', colMid, y + 92);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(36, 26, 30);
  doc.text(booking.event.venue, innerMargin + 18, y + 110, { maxWidth: contentWidth / 2 - 26 });
  doc.text(formatDateTime(booking.event.eventDateTime), colMid, y + 110);

  y += 158;

  // Section 3: Itemized Payment Breakdown
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PAYMENT SUMMARY', innerMargin, y);
  y += 12;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(234, 226, 229);
  doc.roundedRect(innerMargin, y, contentWidth, 178, 10, 10, 'FD');

  // Table header strip
  doc.setFillColor(252, 250, 251);
  doc.rect(innerMargin + 1, y + 1, contentWidth - 2, 28, 'F');
  doc.line(innerMargin, y + 29, pageWidth - innerMargin, y + 29);

  const rowXLeft = innerMargin + 18;
  const rowXRight = pageWidth - innerMargin - 18;

  doc.setTextColor(118, 106, 112);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('DESCRIPTION', rowXLeft, y + 18);
  doc.text('DETAILS', rowXRight, y + 18, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(118, 106, 112);
  doc.text('Payment Method', rowXLeft, y + 52);
  doc.setTextColor(36, 26, 30);
  const paymentMethod =
    booking.paymentProvider === 'RAZORPAY' && booking.razorpayPaymentId
      ? `Razorpay (${booking.razorpayPaymentId})`
      : 'Standard Reservation';
  doc.text(paymentMethod, rowXRight, y + 52, { align: 'right' });

  doc.setTextColor(118, 106, 112);
  doc.text('Ticket Price (per seat)', rowXLeft, y + 78);
  doc.setTextColor(36, 26, 30);
  doc.text(formatInrPlain(booking.ticketPriceAtBooking), rowXRight, y + 78, { align: 'right' });

  doc.setTextColor(118, 106, 112);
  doc.text('Quantity Reserved', rowXLeft, y + 104);
  doc.setTextColor(36, 26, 30);
  doc.text(
    `${String(booking.tickets)} ${booking.tickets === 1 ? 'Ticket' : 'Tickets'}`,
    rowXRight,
    y + 104,
    { align: 'right' },
  );

  // Total Paid highlight bar
  doc.setFillColor(248, 237, 241); // #F8EDF1
  doc.roundedRect(innerMargin + 14, y + 124, contentWidth - 28, 40, 8, 8, 'F');
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(isConfirmed ? 'Total Amount Paid' : 'Cancelled Amount', rowXLeft + 4, y + 148);
  doc.setFontSize(13);
  doc.text(formatInrPlain(booking.totalPrice), rowXRight - 4, y + 148, { align: 'right' });

  y += 202;

  // Section 4: Important Information & Entry Guidelines (fills page cleanly)
  doc.setFillColor(252, 250, 251);
  doc.setDrawColor(234, 226, 229);
  doc.roundedRect(innerMargin, y, contentWidth, 84, 10, 10, 'FD');

  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('IMPORTANT INFORMATION', innerMargin + 18, y + 22);

  doc.setTextColor(118, 106, 112);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    '• Please present this digital or printed receipt at the venue check-in desk for entry.',
    innerMargin + 18,
    y + 42,
  );
  doc.text(
    '• Eligible confirmed bookings can be cancelled anytime before the event start time via My Bookings.',
    innerMargin + 18,
    y + 58,
  );
  doc.text(
    '• For assistance, visit incubyte-event-booking.vercel.app or contact event support.',
    innerMargin + 18,
    y + 74,
  );

  // Bottom Branded Footer inside border frame
  const footerY = pageHeight - frameMargin - 30;
  doc.setDrawColor(234, 226, 229);
  doc.line(innerMargin, footerY - 12, pageWidth - innerMargin, footerY - 12);
  doc.setTextColor(112, 28, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('INCUBYTE EVENT BOOKING', innerMargin, footerY + 4);

  doc.setTextColor(118, 106, 112);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'Computer-generated official receipt • No signature required',
    pageWidth - innerMargin,
    footerY + 4,
    {
      align: 'right',
    },
  );

  const eventSlug = booking.event.name
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const bookedDate = new Date(booking.bookedAt);
  const datePart = Number.isNaN(bookedDate.getTime())
    ? 'receipt'
    : `${String(bookedDate.getFullYear())}${String(bookedDate.getMonth() + 1).padStart(2, '0')}${String(bookedDate.getDate()).padStart(2, '0')}`;
  const shortRef = booking.bookingId.slice(0, 8).toUpperCase();
  const fileName = `Incubyte-Receipt-${eventSlug || 'Event'}-${datePart}-${shortRef}.pdf`;
  doc.save(fileName);
}
