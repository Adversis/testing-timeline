/**
 * Exporter - Handles PDF and ICS export functionality
 */
export class Exporter {
    /**
     * Format date for display
     * @param {Date} date
     * @returns {string}
     */
    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    /**
     * Export timeline to PDF
     * @param {Object} recommendationsData
     * @param {Array} events
     * @param {HTMLCanvasElement} chartCanvas
     */
    async exportToPDF(recommendationsData, events, chartCanvas) {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            let yPos = 20;
            const pageWidth = doc.internal.pageSize.getWidth();
            const margin = 20;
            const contentWidth = pageWidth - (margin * 2);

            // Title
            doc.setFontSize(20);
            doc.setFont(undefined, 'bold');
            doc.text('Strategic Testing Timeline Planner', margin, yPos);
            yPos += 10;

            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            doc.text(`Generated on ${this.formatDate(new Date())}`, margin, yPos);
            yPos += 15;

            // Add chart image
            if (chartCanvas) {
                const chartImage = chartCanvas.toDataURL('image/png');
                const imgWidth = contentWidth;
                const imgHeight = (chartCanvas.height * imgWidth) / chartCanvas.width;

                doc.addImage(chartImage, 'PNG', margin, yPos, imgWidth, imgHeight);
                yPos += imgHeight + 15;
            }

            // Check if we need a new page
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }

            // Recommendations
            doc.setFontSize(16);
            doc.setFont(undefined, 'bold');
            doc.text('Recommended Testing Windows', margin, yPos);
            yPos += 10;

            recommendationsData.recommendations.forEach((rec, index) => {
                // Check if we need a new page
                if (yPos > 240) {
                    doc.addPage();
                    yPos = 20;
                }

                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                const valueLabel = rec.strategicValue.toUpperCase();
                doc.text(`Window ${index + 1}: ${valueLabel} Strategic Value`, margin, yPos);
                yPos += 8;

                doc.setFontSize(10);
                doc.setFont(undefined, 'normal');

                // Testing window
                doc.text(`Testing Period: ${this.formatDate(rec.testWindow.start)} - ${this.formatDate(rec.testWindow.end)}`, margin, yPos);
                yPos += 6;

                // Reasons
                if (rec.reasons.length > 0) {
                    doc.text('Why this timing works:', margin, yPos);
                    yPos += 5;

                    rec.reasons.forEach(reason => {
                        const lines = doc.splitTextToSize(`• ${reason}`, contentWidth);
                        lines.forEach(line => {
                            if (yPos > 280) {
                                doc.addPage();
                                yPos = 20;
                            }
                            doc.text(line, margin + 3, yPos);
                            yPos += 5;
                        });
                    });
                }

                yPos += 3;

                // Timeline breakdown
                doc.setFont(undefined, 'bold');
                doc.text('Timeline Breakdown:', margin, yPos);
                yPos += 6;

                doc.setFont(undefined, 'normal');
                const timeline = rec.timeline;
                doc.text(`Testing: ${timeline.testing.label}`, margin + 3, yPos);
                yPos += 5;
                doc.text(`Report Delivered: ${timeline.reportDelivery.label}`, margin + 3, yPos);
                yPos += 5;
                doc.text(`Remediation: ${timeline.remediation.label}`, margin + 3, yPos);
                yPos += 5;
                doc.text(`Retest: ${timeline.retest.label}`, margin + 3, yPos);
                yPos += 5;
                doc.text(`Ready by: ${timeline.ready.label}`, margin + 3, yPos);
                yPos += 8;

                // Board message if applicable
                if (rec.boardMessage) {
                    doc.setFont(undefined, 'italic');
                    const messageLines = doc.splitTextToSize(rec.boardMessage, contentWidth - 10);
                    messageLines.forEach(line => {
                        if (yPos > 280) {
                            doc.addPage();
                            yPos = 20;
                        }
                        doc.text(line, margin + 5, yPos);
                        yPos += 5;
                    });
                    yPos += 3;
                }

                yPos += 5;
            });

            // Key Events section
            if (yPos > 220) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFontSize(16);
            doc.setFont(undefined, 'bold');
            doc.text('Your Key Events', margin, yPos);
            yPos += 10;

            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');

            events.forEach(event => {
                if (yPos > 280) {
                    doc.addPage();
                    yPos = 20;
                }

                let eventLabel = `${event.type.toUpperCase()}: ${this.formatDate(event.date)}`;
                if (event.name) eventLabel += ` - ${event.name}`;
                if (event.auditType) eventLabel += ` (${event.auditType})`;
                if (event.description) eventLabel += ` - ${event.description}`;

                doc.text(eventLabel, margin, yPos);
                yPos += 6;
            });

            // Save PDF
            doc.save('strategic-testing-timeline.pdf');
            return true;
        } catch (error) {
            console.error('Failed to export PDF:', error);
            return false;
        }
    }

    /**
     * Export testing windows and events to ICS calendar file
     * @param {Object} recommendationsData
     * @param {Array} events
     */
    exportToICS(recommendationsData, events) {
        try {
            let icsContent = [
                'BEGIN:VCALENDAR',
                'VERSION:2.0',
                'PRODID:-//Strategic Testing Timeline Planner//EN',
                'CALSCALE:GREGORIAN',
                'METHOD:PUBLISH'
            ];

            // Helper function to format date for ICS
            const formatICSDate = (date) => {
                const d = new Date(date);
                return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
            };

            // Helper to create UID
            const createUID = () => {
                return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}@strategic-testing-timeline.com`;
            };

            // Add recommended testing windows
            recommendationsData.recommendations.forEach((rec, index) => {
                const startDate = formatICSDate(rec.testWindow.start);
                const endDate = formatICSDate(rec.testWindow.end);
                const summary = `Security Testing Window ${index + 1} (${rec.strategicValue.toUpperCase()} Value)`;
                const description = rec.reasons.join('\\n');

                icsContent.push(
                    'BEGIN:VEVENT',
                    `UID:${createUID()}`,
                    `DTSTAMP:${formatICSDate(new Date())}`,
                    `DTSTART:${startDate}`,
                    `DTEND:${endDate}`,
                    `SUMMARY:${summary}`,
                    `DESCRIPTION:${description}`,
                    'STATUS:TENTATIVE',
                    'END:VEVENT'
                );
            });

            // Add key events
            events.forEach(event => {
                const eventDate = formatICSDate(event.date);
                let summary = '';
                let description = '';

                switch (event.type) {
                    case 'board':
                        summary = `Board Meeting${event.name ? ': ' + event.name : ''}`;
                        description = 'Strategic board meeting';
                        break;
                    case 'audit':
                        summary = `${event.auditType || 'Compliance'} Audit`;
                        description = 'Compliance audit event';
                        break;
                    case 'launch':
                        summary = `Product Launch${event.description ? ': ' + event.description : ''}`;
                        description = event.description || 'Product launch event';
                        break;
                    case 'other':
                        summary = event.description || 'Important Date';
                        description = 'Important strategic date';
                        break;
                }

                icsContent.push(
                    'BEGIN:VEVENT',
                    `UID:${createUID()}`,
                    `DTSTAMP:${formatICSDate(new Date())}`,
                    `DTSTART;VALUE=DATE:${eventDate.split('T')[0].replace(/[-:]/g, '')}`,
                    `SUMMARY:${summary}`,
                    `DESCRIPTION:${description}`,
                    'STATUS:CONFIRMED',
                    'END:VEVENT'
                );
            });

            icsContent.push('END:VCALENDAR');

            // Create and download file
            const icsString = icsContent.join('\r\n');
            const blob = new Blob([icsString], { type: 'text/calendar;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'strategic-testing-timeline.ics';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            return true;
        } catch (error) {
            console.error('Failed to export ICS:', error);
            return false;
        }
    }
}
