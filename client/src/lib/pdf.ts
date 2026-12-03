import { jsPDF } from 'jspdf';
import type { Booking } from '../types';
import { BERTH_LABEL, inrPlain, prettyDate, time12 } from './format';

/**
 * Renders the booking as a printable PDF ticket.
 * The document is watermarked DEMO because RailSeva issues no real tickets.
 */
export function downloadTicketPdf(booking: Booking): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 0;

  // Header band
  doc.setFillColor(11, 27, 61);
  doc.rect(0, 0, pageWidth, 92, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('RailSeva', margin, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(255, 160, 80);
  doc.text('Your Journey Begins Here', margin, 60);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text('ELECTRONIC RESERVATION SLIP (DEMO)', pageWidth - margin, 42, { align: 'right' });
  doc.text(`PNR ${booking.pnr}`, pageWidth - margin, 58, { align: 'right' });

  y = 124;

  // Journey block
  doc.setTextColor(11, 27, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`${booking.trainNumber}  ${booking.trainName}`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 100, 120);
  doc.text(`${booking.trainType} · ${booking.classCode} (${booking.className}) · ${booking.quota} quota`, margin, y + 16);

  y += 44;
  doc.setDrawColor(220, 226, 236);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  const colLeft = margin;
  const colRight = pageWidth / 2 + 10;

  const field = (label: string, value: string, x: number, yy: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(130, 140, 158);
    doc.text(label.toUpperCase(), x, yy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 27, 61);
    doc.text(value, x, yy + 14);
  };

  field('From', `${booking.fromName} (${booking.fromCode})`, colLeft, y);
  field('To', `${booking.toName} (${booking.toCode})`, colRight, y);
  y += 38;
  field('Journey date', prettyDate(booking.journeyDate), colLeft, y);
  field('Boarding point', booking.boardingPoint || booking.fromName, colRight, y);
  y += 38;
  field('Departure', time12(booking.departure), colLeft, y);
  field('Arrival', time12(booking.arrival), colRight, y);
  y += 38;
  field('Booked on', prettyDate(booking.createdAt.slice(0, 10)), colLeft, y);
  field('Status', booking.status, colRight, y);

  y += 46;
  doc.setDrawColor(220, 226, 236);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  // Passengers table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(130, 140, 158);
  const cols = [margin, margin + 26, margin + 210, margin + 250, margin + 320, margin + 400];
  ['#', 'Passenger', 'Age', 'Gender', 'Coach/Berth', 'Status'].forEach((h, i) => doc.text(h.toUpperCase(), cols[i]!, y));
  y += 16;

  booking.passengers.forEach((p, i) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(11, 27, 61);
    doc.text(String(i + 1), cols[0]!, y);
    doc.text(p.name.slice(0, 30), cols[1]!, y);
    doc.text(String(p.age), cols[2]!, y);
    doc.text(p.gender.charAt(0), cols[3]!, y);
    doc.text(
      p.coach && p.berth ? `${p.coach}/${p.berth}${p.berthType ? ` (${BERTH_LABEL[p.berthPreference] ?? p.berthType})` : ''}` : '—',
      cols[4]!,
      y,
    );
    doc.text(String(p.status), cols[5]!, y);
    y += 18;
  });

  y += 10;
  doc.setDrawColor(220, 226, 236);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  // Fare summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(130, 140, 158);
  doc.text('FARE SUMMARY', margin, y);
  y += 16;
  const fareRows: Array<[string, number]> = [
    ['Base fare', booking.fare.baseFare],
    ['Reservation charge', booking.fare.reservationFee],
    ['Superfast surcharge', booking.fare.superfastFee],
    ['GST', booking.fare.gst],
    ['Convenience fee', booking.fare.convenienceFee],
  ];
  fareRows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 100, 120);
    doc.text(label, margin, y);
    doc.setTextColor(11, 27, 61);
    doc.text(inrPlain(value), pageWidth / 2 - 20, y, { align: 'right' });
    y += 15;
  });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Total paid', margin, y + 4);
  doc.text(inrPlain(booking.fare.totalFare), pageWidth / 2 - 20, y + 4, { align: 'right' });

  // Contact + disclaimer
  const footerY = 700;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(130, 140, 158);
  doc.text('CONTACT', margin, footerY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(11, 27, 61);
  doc.text(`${booking.contactName} · ${booking.contactPhone}`, margin, footerY + 14);
  doc.text(booking.contactEmail, margin, footerY + 28);

  doc.setDrawColor(240, 200, 140);
  doc.setFillColor(255, 247, 237);
  doc.roundedRect(margin, footerY + 44, pageWidth - margin * 2, 62, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(180, 83, 9);
  doc.text('DEMO TICKET — NOT VALID FOR TRAVEL', margin + 12, footerY + 62);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 90, 50);
  doc.text(
    doc.splitTextToSize(
      'RailSeva is an independent demonstration project and is not affiliated with IRCTC or Indian Railways. No real reservation has been made, no PNR has been allotted by a railway system, and no payment has been captured. Carry a valid photo ID when travelling on a genuine ticket.',
      pageWidth - margin * 2 - 24,
    ),
    margin + 12,
    footerY + 76,
  );

  // Watermark
  doc.setTextColor(235, 238, 245);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(72);
  doc.text('DEMO', pageWidth / 2, 470, { align: 'center', angle: 32 });

  doc.save(`RailSeva-ticket-${booking.pnr}.pdf`);
}
