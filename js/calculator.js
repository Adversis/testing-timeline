/**
 * TimelineCalculator - Core algorithm for strategic testing window recommendations
 */
export class TimelineCalculator {
    constructor(events, remediationProfile) {
        this.events = events.sort((a, b) => new Date(a.date) - new Date(b.date));
        this.remediationProfile = remediationProfile;

        // Constants (in weeks)
        this.TESTING_DURATION = 2;
        this.REPORT_DELIVERY = 1;
        this.RETEST_DURATION = 1;
        this.PREP_BUFFER = 1;
    }

    /**
     * Get remediation duration based on team size and speed
     * @returns {number} Duration in weeks
     */
    getRemediationDuration() {
        const matrix = {
            small: { fast: 2, standard: 4, slow: 8 },
            medium: { fast: 1.5, standard: 3, slow: 6 },
            large: { fast: 1, standard: 2, slow: 4 }
        };

        const { teamSize, speed } = this.remediationProfile;
        return matrix[teamSize][speed];
    }

    /**
     * Calculate total buffer time needed before an event
     * @returns {number} Total weeks needed
     */
    calculateRequiredBuffer() {
        return (
            this.TESTING_DURATION +
            this.REPORT_DELIVERY +
            this.getRemediationDuration() +
            this.RETEST_DURATION +
            this.PREP_BUFFER
        );
    }

    /**
     * Add weeks to a date
     * @param {Date} date
     * @param {number} weeks
     * @returns {Date}
     */
    addWeeks(date, weeks) {
        const result = new Date(date);
        result.setDate(result.getDate() + weeks * 7);
        return result;
    }

    /**
     * Subtract weeks from a date
     * @param {Date} date
     * @param {number} weeks
     * @returns {Date}
     */
    subtractWeeks(date, weeks) {
        return this.addWeeks(date, -weeks);
    }

    /**
     * Calculate weeks between two dates
     * @param {Date} date1
     * @param {Date} date2
     * @returns {number}
     */
    weeksBetween(date1, date2) {
        const diffTime = date2 - date1;
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        return diffDays / 7;
    }

    /**
     * Format date as readable string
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
     * Generate testing window for an event
     * @param {Object} event
     * @returns {Object}
     */
    generateWindowForEvent(event) {
        const eventDate = new Date(event.date);
        const totalBuffer = this.calculateRequiredBuffer();
        const remediationDuration = this.getRemediationDuration();

        // Calculate backwards from event
        const testStartDate = this.subtractWeeks(eventDate, totalBuffer);
        const testEndDate = this.addWeeks(testStartDate, this.TESTING_DURATION);
        const reportDate = this.addWeeks(testEndDate, this.REPORT_DELIVERY);
        const remediationEndDate = this.addWeeks(reportDate, remediationDuration);
        const retestEndDate = this.addWeeks(remediationEndDate, this.RETEST_DURATION);

        return {
            testStartDate,
            testEndDate,
            reportDate,
            remediationEndDate,
            retestEndDate,
            readyDate: retestEndDate,
            forEvent: event
        };
    }

    /**
     * Score a testing window based on strategic value
     * @param {Object} window
     * @param {Array} allEvents
     * @returns {Object}
     */
    scoreWindow(window, allEvents) {
        let score = 0;
        const servedEvents = [];
        const reasons = [];

        allEvents.forEach(event => {
            const eventDate = new Date(event.date);
            const weeksBefore = this.weeksBetween(window.readyDate, eventDate);

            // Event can be served if completion is 1-16 weeks before it
            if (weeksBefore >= 1 && weeksBefore <= 16) {
                let eventScore = 0;
                let eventReason = '';

                switch (event.type) {
                    case 'audit':
                        eventScore = 15;
                        if (weeksBefore >= 8) {
                            eventScore += 5;
                            eventReason = `Excellent timing for ${event.auditType || 'audit'} (${Math.round(weeksBefore)} weeks buffer for thorough remediation)`;
                        } else {
                            eventReason = `Positions for ${event.auditType || 'audit'} (${Math.round(weeksBefore)} weeks before)`;
                        }
                        break;

                    case 'board':
                        eventScore = 10;
                        if (weeksBefore >= 2 && weeksBefore <= 4) {
                            eventScore += 5;
                            eventReason = `Perfect showcase timing for board meeting (${Math.round(weeksBefore)} weeks before)`;
                        } else {
                            eventReason = `Positions for board meeting (${Math.round(weeksBefore)} weeks before)`;
                        }
                        break;

                    case 'launch':
                        eventScore = 8;
                        if (weeksBefore >= 4) {
                            eventScore += 3;
                            eventReason = `Pre-launch security validation (${Math.round(weeksBefore)} weeks before launch)`;
                        } else {
                            eventReason = `Near product launch (${Math.round(weeksBefore)} weeks before)`;
                        }
                        break;

                    case 'other':
                        eventScore = 3;
                        eventReason = `Aligns with ${event.description || 'important date'} (${Math.round(weeksBefore)} weeks before)`;
                        break;
                }

                if (eventScore > 0) {
                    score += eventScore;
                    servedEvents.push(event);
                    reasons.push(eventReason);
                }
            }
        });

        // Bonus for serving multiple events
        if (servedEvents.length > 1) {
            score += 10;
            reasons.push(`Efficiently positions for ${servedEvents.length} strategic events`);
        }

        // Determine strategic value tier
        let strategicValue = 'low';
        if (score >= 20) strategicValue = 'high';
        else if (score >= 10) strategicValue = 'medium';

        return {
            score,
            strategicValue,
            servedEvents,
            reasons
        };
    }

    /**
     * Check for timing conflicts
     * @param {Object} window
     * @param {Array} allEvents
     * @returns {Array}
     */
    detectConflicts(window, allEvents) {
        const conflicts = [];
        const minBuffer = this.calculateRequiredBuffer();

        allEvents.forEach(event => {
            const eventDate = new Date(event.date);
            const weeksBefore = this.weeksBetween(window.readyDate, eventDate);

            // Check if testing occurs too close to event
            if (weeksBefore > 0 && weeksBefore < 1) {
                conflicts.push({
                    type: 'insufficient_buffer',
                    event,
                    message: `Only ${Math.round(weeksBefore * 7)} days before ${event.type} - insufficient time for remediation if critical findings emerge`
                });
            }

            // Check if testing overlaps with event dates
            const testingDuring = this.weeksBetween(window.testStartDate, eventDate);
            if (Math.abs(testingDuring) < 2) {
                conflicts.push({
                    type: 'overlap',
                    event,
                    message: `Testing overlaps with ${event.type} period - may create resource conflicts`
                });
            }
        });

        return conflicts;
    }

    /**
     * Find optimal testing windows that avoid conflicts
     * @returns {Array}
     */
    findOptimalWindows() {
        if (this.events.length === 0) {
            return [];
        }

        const allWindows = [];

        // Generate windows for each event
        this.events.forEach(event => {
            const window = this.generateWindowForEvent(event);
            const scoring = this.scoreWindow(window, this.events);
            const conflicts = this.detectConflicts(window, this.events);

            allWindows.push({
                ...window,
                ...scoring,
                conflicts
            });
        });

        // Also generate some general windows (quarterly checks)
        const today = new Date();
        const oneYearOut = this.addWeeks(today, 52);

        for (let i = 0; i < 4; i++) {
            const quarterStart = this.addWeeks(today, i * 13);
            if (quarterStart < oneYearOut) {
                const testStartDate = quarterStart;
                const testEndDate = this.addWeeks(testStartDate, this.TESTING_DURATION);
                const reportDate = this.addWeeks(testEndDate, this.REPORT_DELIVERY);
                const remediationEndDate = this.addWeeks(reportDate, this.getRemediationDuration());
                const retestEndDate = this.addWeeks(remediationEndDate, this.RETEST_DURATION);

                const window = {
                    testStartDate,
                    testEndDate,
                    reportDate,
                    remediationEndDate,
                    retestEndDate,
                    readyDate: retestEndDate,
                    forEvent: null
                };

                const scoring = this.scoreWindow(window, this.events);
                const conflicts = this.detectConflicts(window, this.events);

                allWindows.push({
                    ...window,
                    ...scoring,
                    conflicts
                });
            }
        }

        // Filter out windows where vendor engagement would need to start in the past
        // Vendor engagement needs 8 weeks before testing starts
        const VENDOR_LEAD_TIME = 8;
        const validWindows = allWindows.filter(window => {
            const vendorEngagementStart = this.subtractWeeks(window.testStartDate, VENDOR_LEAD_TIME);
            return vendorEngagementStart >= today;
        });

        // If no valid windows (all events are too soon), generate future alternatives
        const windowsToUse = validWindows.length > 0 ? validWindows : (() => {
            const futureWindows = [];
            // Generate 3 windows starting 8 weeks from now
            for (let i = 0; i < 3; i++) {
                const testStartDate = this.addWeeks(today, VENDOR_LEAD_TIME + (i * 8));
                const testEndDate = this.addWeeks(testStartDate, this.TESTING_DURATION);
                const reportDate = this.addWeeks(testEndDate, this.REPORT_DELIVERY);
                const remediationEndDate = this.addWeeks(reportDate, this.getRemediationDuration());
                const retestEndDate = this.addWeeks(remediationEndDate, this.RETEST_DURATION);

                const window = {
                    testStartDate,
                    testEndDate,
                    reportDate,
                    remediationEndDate,
                    retestEndDate,
                    readyDate: retestEndDate,
                    forEvent: null
                };

                const scoring = this.scoreWindow(window, this.events);
                const conflicts = this.detectConflicts(window, this.events);

                futureWindows.push({
                    ...window,
                    ...scoring,
                    conflicts
                });
            }
            return futureWindows;
        })();

        // Remove duplicates (windows within 1 week of each other)
        const uniqueWindows = [];
        windowsToUse.forEach(window => {
            const isDuplicate = uniqueWindows.some(existing => {
                const weeksDiff = Math.abs(this.weeksBetween(window.testStartDate, existing.testStartDate));
                return weeksDiff < 1;
            });

            if (!isDuplicate) {
                uniqueWindows.push(window);
            }
        });

        // Sort by score (highest first)
        uniqueWindows.sort((a, b) => b.score - a.score);

        // Return top 3 windows
        return uniqueWindows.slice(0, 3);
    }

    /**
     * Generate detailed recommendations
     * @returns {Object}
     */
    generateRecommendations() {
        const windows = this.findOptimalWindows();
        const remediationDuration = this.getRemediationDuration();

        // Build detailed recommendations
        const recommendations = windows.map(window => {
            // Calculate vendor engagement phases (8 weeks total before testing)
            const VENDOR_LEAD_TIME = 8; // weeks
            const engagementStart = this.subtractWeeks(window.testStartDate, VENDOR_LEAD_TIME);
            const selectionEnd = this.addWeeks(engagementStart, 2.5);
            const contractEnd = this.addWeeks(selectionEnd, 3);
            const schedulingEnd = this.addWeeks(contractEnd, 2.5);

            const timeline = {
                vendorSelection: {
                    start: engagementStart,
                    end: selectionEnd,
                    label: `${this.formatDate(engagementStart)} - ${this.formatDate(selectionEnd)}`
                },
                contracting: {
                    start: selectionEnd,
                    end: contractEnd,
                    label: `${this.formatDate(selectionEnd)} - ${this.formatDate(contractEnd)}`
                },
                scheduling: {
                    start: contractEnd,
                    end: schedulingEnd,
                    label: `${this.formatDate(contractEnd)} - ${this.formatDate(schedulingEnd)}`
                },
                testing: {
                    start: window.testStartDate,
                    end: window.testEndDate,
                    label: `${this.formatDate(window.testStartDate)} - ${this.formatDate(window.testEndDate)}`
                },
                reportDelivery: {
                    date: window.reportDate,
                    label: this.formatDate(window.reportDate)
                },
                remediation: {
                    start: window.reportDate,
                    end: window.remediationEndDate,
                    duration: remediationDuration,
                    label: `${Math.round(remediationDuration)} weeks (based on ${this.remediationProfile.teamSize} team, ${this.remediationProfile.speed} speed)`
                },
                retest: {
                    start: window.remediationEndDate,
                    end: window.retestEndDate,
                    label: `${this.formatDate(window.remediationEndDate)} - ${this.formatDate(window.retestEndDate)}`
                },
                ready: {
                    date: window.readyDate,
                    label: this.formatDate(window.readyDate)
                }
            };

            // Generate board message if applicable
            let boardMessage = null;
            if (window.servedEvents.some(e => e.type === 'board')) {
                const boardEvent = window.servedEvents.find(e => e.type === 'board');
                boardMessage = `"We proactively commissioned an independent security assessment in ${window.testStartDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}, remediated all critical and high findings by ${window.readyDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, and validated fixes through retesting. This demonstrates our proactive risk management approach."`;
            }

            return {
                id: Math.random().toString(36).substr(2, 9),
                strategicValue: window.strategicValue,
                score: window.score,
                testWindow: {
                    start: window.testStartDate,
                    end: window.testEndDate
                },
                timeline,
                reasons: window.reasons,
                servedEvents: window.servedEvents,
                conflicts: window.conflicts,
                boardMessage
            };
        });

        // Find periods to avoid
        const conflictPeriods = [];
        this.events.forEach(event => {
            const eventDate = new Date(event.date);
            const minWeeksNeeded = this.calculateRequiredBuffer();
            const avoidStart = this.subtractWeeks(eventDate, minWeeksNeeded - 1);
            const avoidEnd = eventDate;

            conflictPeriods.push({
                start: avoidStart,
                end: avoidEnd,
                reason: `Only ${Math.round(minWeeksNeeded)} weeks before ${event.type}`,
                detail: `If you test starting ${this.formatDate(avoidStart)}, there may be insufficient time for remediation if critical findings emerge before the ${event.type} on ${this.formatDate(eventDate)}.`,
                affectedEvents: [event]
            });
        });

        // Analyze why strategic value might be low
        const strategicValueInsight = this.analyzeStrategicValue(recommendations);

        return {
            recommendations,
            conflictPeriods,
            remediationProfile: this.remediationProfile,
            totalBuffer: this.calculateRequiredBuffer(),
            strategicValueInsight
        };
    }

    /**
     * Analyze why strategic value might be low and provide insights
     * @param {Array} recommendations
     * @returns {Object|null}
     */
    analyzeStrategicValue(recommendations) {
        // If there's at least one high-value recommendation, no insight needed
        const hasHighValue = recommendations.some(rec => rec.strategicValue === 'high');
        if (hasHighValue) {
            return null;
        }

        const insights = [];
        const suggestions = [];

        // Check if very few events
        if (this.events.length <= 2) {
            insights.push('Limited events entered');
            suggestions.push('Add more board meetings, audits, or product launches to improve strategic positioning');
        }

        // Check if events are very far in the future
        const today = new Date();
        const allEventsFarFuture = this.events.every(event => {
            const weeksUntil = this.weeksBetween(today, new Date(event.date));
            return weeksUntil > 30; // More than 30 weeks away
        });

        if (allEventsFarFuture) {
            insights.push('Events are far in the future');
            suggestions.push('Strategic value will improve as event dates get closer');
        }

        // Check if events are very close together
        if (this.events.length >= 2) {
            const eventDates = this.events.map(e => new Date(e.date)).sort((a, b) => a - b);
            let hasCloseEvents = false;

            for (let i = 0; i < eventDates.length - 1; i++) {
                const weeksBetween = this.weeksBetween(eventDates[i], eventDates[i + 1]);
                if (weeksBetween < 8) {
                    hasCloseEvents = true;
                    break;
                }
            }

            if (hasCloseEvents) {
                insights.push('Some events are very close together');
                suggestions.push('Consider spacing events further apart, or adding earlier events for better positioning');
            }
        }

        // Check if all events are the same type
        const eventTypes = new Set(this.events.map(e => e.type));
        if (eventTypes.size === 1 && this.events.length > 1) {
            insights.push('All events are the same type');
            suggestions.push('Add different event types (e.g., board meetings, audits, or launches) for better coverage');
        }

        // If we found issues, return the insight
        if (insights.length > 0) {
            return {
                message: insights.join('. ') + '.',
                suggestions
            };
        }

        return null;
    }
}
