/**
 * TimelineVisualizer - Renders Gantt-style timeline using Chart.js
 */
export class TimelineVisualizer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.chart = null;
    }

    /**
     * Format date for display
     * @param {Date|string} date
     * @returns {string}
     */
    formatDate(date) {
        const d = date instanceof Date ? date : new Date(date);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    /**
     * Get color based on strategic value
     */
    getColor(value) {
        const colors = { high: '#10b981', medium: '#f59e0b', low: '#ef4444' };
        return colors[value] || '#10b981';
    }

    /**
     * Get proper display name for event type
     */
    getEventTypeName(type) {
        const typeNames = {
            board: 'Board Meeting',
            audit: 'Compliance Audit',
            launch: 'Product Launch',
            other: 'Key Date'
        };
        return typeNames[type] || type;
    }

    /**
     * Render Gantt-style timeline
     */
    render(events, recommendationsData) {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }

        const { recommendations } = recommendationsData;

        // Create labels and datasets for Gantt chart
        // Show one row per RECOMMENDATION (testing window) since each can serve multiple events
        const labels = [];
        const vendorSelectionData = [];
        const contractingData = [];
        const schedulingData = [];
        const testingData = [];
        const reportData = [];
        const remediationData = [];
        const retestData = [];
        const eventMarkers = [];

        recommendations.forEach((rec, i) => {
            // Build label showing which events this window serves
            const eventNames = rec.servedEvents.map(event => {
                const emoji = { board: '📊', audit: '🔒', launch: '🚀', other: '📌' }[event.type] || '📅';
                const name = event.name || event.auditType || event.description || this.getEventTypeName(event.type);
                return `${emoji} ${name}`;
            }).join(' + ');

            labels.push(`Window ${i + 1}: ${eventNames}`);

            if (rec.timeline) {
                // Vendor engagement phases
                const selectionStart = new Date(rec.timeline.vendorSelection.start).getTime();
                const selectionEnd = new Date(rec.timeline.vendorSelection.end).getTime();
                const contractEnd = new Date(rec.timeline.contracting.end).getTime();
                const schedulingEnd = new Date(rec.timeline.scheduling.end).getTime();

                // Testing and delivery phases
                const testStart = new Date(rec.timeline.testing.start).getTime();
                const testEnd = new Date(rec.timeline.testing.end).getTime();
                const reportEnd = new Date(rec.timeline.reportDelivery.date).getTime();
                const remEnd = new Date(rec.timeline.remediation.end).getTime();
                const retestEnd = new Date(rec.timeline.ready.date).getTime();

                // Vendor selection phase
                vendorSelectionData.push({
                    x: [selectionStart, selectionEnd],
                    y: i,
                    label: '2.5w'
                });

                // Contracting phase
                contractingData.push({
                    x: [selectionEnd, contractEnd],
                    y: i,
                    label: '3w'
                });

                // Scheduling phase
                schedulingData.push({
                    x: [contractEnd, schedulingEnd],
                    y: i,
                    label: '2.5w'
                });

                // Testing phase
                testingData.push({
                    x: [testStart, testEnd],
                    y: i,
                    label: '2w'
                });

                // Report phase
                reportData.push({
                    x: [testEnd, reportEnd],
                    y: i,
                    label: '1w'
                });

                // Remediation phase
                const remDays = Math.round((remEnd - reportEnd) / (1000 * 60 * 60 * 24));
                const remWeeks = Math.round(remDays / 7);
                remediationData.push({
                    x: [reportEnd, remEnd],
                    y: i,
                    label: `${remWeeks}w`
                });

                // Retest phase
                retestData.push({
                    x: [remEnd, retestEnd],
                    y: i,
                    label: '1w'
                });

                // Add event date markers for all events served by this window
                rec.servedEvents.forEach(event => {
                    eventMarkers.push({
                        x: new Date(event.date).getTime(),
                        y: i,
                        eventId: event.id,
                        served: true
                    });
                });
            }
        });

        // Also add all events that aren't served by any recommendation
        const servedEventIds = new Set();
        recommendations.forEach(rec => {
            rec.servedEvents.forEach(event => servedEventIds.add(event.id));
        });

        events.forEach(event => {
            if (!servedEventIds.has(event.id)) {
                // Add unserved events to the first row (or middle if multiple rows exist)
                const rowIndex = Math.floor(recommendations.length / 2);
                eventMarkers.push({
                    x: new Date(event.date).getTime(),
                    y: rowIndex,
                    eventId: event.id,
                    served: false
                });
            }
        });

        // Calculate dynamic timeline range based on actual data
        const today = new Date();

        // Find the earliest date (either today or earliest vendor engagement start)
        let minDate = today.getTime();
        recommendations.forEach(rec => {
            if (rec.timeline && rec.timeline.vendorSelection) {
                const engagementStart = new Date(rec.timeline.vendorSelection.start).getTime();
                minDate = Math.min(minDate, engagementStart);
            }
        });

        // Find the latest date (latest event date or latest ready date)
        let maxDate = today.getTime();

        // Check all event dates
        events.forEach(event => {
            const eventDate = new Date(event.date).getTime();
            maxDate = Math.max(maxDate, eventDate);
        });

        // Check all recommendation ready dates
        recommendations.forEach(rec => {
            if (rec.timeline && rec.timeline.ready) {
                const readyDate = new Date(rec.timeline.ready.date).getTime();
                maxDate = Math.max(maxDate, readyDate);
            }
        });

        // Add buffer: 2 weeks before min, 3 weeks after max
        const minBuffer = new Date(minDate);
        minBuffer.setDate(minBuffer.getDate() - 14);

        const maxBuffer = new Date(maxDate);
        maxBuffer.setDate(maxBuffer.getDate() + 21);

        // Calculate timeline duration in months for display
        const monthsDiff = Math.round((maxBuffer - minBuffer) / (1000 * 60 * 60 * 24 * 30));

        // Split event markers into served and unserved for different styling
        const servedMarkers = eventMarkers.filter(m => m.served);
        const unservedMarkers = eventMarkers.filter(m => !m.served);

        // Custom plugin for alternating row backgrounds
        const alternatingRowsPlugin = {
            id: 'alternatingRows',
            beforeDraw: (chart) => {
                const ctx = chart.ctx;
                const chartArea = chart.chartArea;
                const yScale = chart.scales.y;

                if (!yScale || !chartArea) return;

                // Draw alternating backgrounds for each row
                yScale.ticks.forEach((tick, index) => {
                    if (index % 2 === 0) {
                        const yTop = yScale.getPixelForTick(index) - yScale.height / yScale.ticks.length / 2;
                        const yBottom = yScale.getPixelForTick(index) + yScale.height / yScale.ticks.length / 2;

                        ctx.save();
                        ctx.fillStyle = '#f8fafc';
                        ctx.fillRect(chartArea.left, yTop, chartArea.right - chartArea.left, yBottom - yTop);
                        ctx.restore();
                    }
                });
            }
        };

        const ctx = this.canvas.getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'bar',
            plugins: [alternatingRowsPlugin],
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Vendor Selection',
                        data: vendorSelectionData,
                        backgroundColor: '#94a3b8',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Contracting',
                        data: contractingData,
                        backgroundColor: '#7c8a9d',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Scheduling',
                        data: schedulingData,
                        backgroundColor: '#64748b',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Testing (2w)',
                        data: testingData,
                        backgroundColor: '#10b981',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Report (1w)',
                        data: reportData,
                        backgroundColor: '#10b981B3',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Remediation',
                        data: remediationData,
                        backgroundColor: '#10b98180',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Retest (1w)',
                        data: retestData,
                        backgroundColor: '#10b9814D',
                        barThickness: 16,
                        borderSkipped: false
                    },
                    {
                        label: 'Target Event',
                        data: servedMarkers,
                        type: 'scatter',
                        pointStyle: 'rectRot',
                        pointRadius: 8,
                        pointBackgroundColor: '#ef4444',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'Other Event',
                        data: unservedMarkers,
                        type: 'scatter',
                        pointStyle: 'circle',
                        pointRadius: 6,
                        pointBackgroundColor: '#94a3b8',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    }
                ]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: true,
                aspectRatio: recommendations.length <= 2 ? 2.5 : recommendations.length === 3 ? 2 : 1.8,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'month',
                            displayFormats: { month: 'MMM yyyy' }
                        },
                        min: minBuffer.getTime(),
                        max: maxBuffer.getTime(),
                        title: {
                            display: true,
                            text: `Timeline (${monthsDiff} Month${monthsDiff !== 1 ? 's' : ''})`,
                            font: { size: 13, weight: '600' }
                        }
                    },
                    y: {
                        grid: {
                            display: true,
                            color: '#cbd5e1',
                            lineWidth: 2,
                            drawTicks: false
                        },
                        ticks: {
                            font: { size: 11, weight: '600' },
                            color: '#1e293b',
                            autoSkip: false,
                            padding: 10
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Recommended Testing Windows',
                        font: { size: 15, weight: 'bold' },
                        padding: { top: 10, bottom: 15 }
                    },
                    legend: {
                        display: true,
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            padding: 10,
                            font: { size: 10 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                if (Array.isArray(context.raw.x)) {
                                    const start = new Date(context.raw.x[0]);
                                    const end = new Date(context.raw.x[1]);
                                    const label = context.raw.label || '';
                                    return [
                                        `${context.dataset.label}`,
                                        `${this.formatDate(start)} → ${this.formatDate(end)}`,
                                        `Duration: ${label}`
                                    ];
                                }
                                // Event marker
                                const date = new Date(context.raw.x);
                                const eventId = context.raw.eventId;
                                const event = events.find(e => e.id === eventId);
                                if (event) {
                                    const emoji = { board: '📊', audit: '🔒', launch: '🚀', other: '📌' }[event.type] || '📅';
                                    const name = event.name || event.auditType || event.description || this.getEventTypeName(event.type);
                                    return [
                                        `${emoji} ${name}`,
                                        `Date: ${this.formatDate(date)}`,
                                        context.raw.served ? '(Target for this window)' : '(Not targeted by recommendations)'
                                    ];
                                }
                                return `Event Date: ${this.formatDate(date)}`;
                            }
                        }
                    }
                }
            }
        });
    }

    clear() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
    }
}
