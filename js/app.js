/**
 * Main Application Controller
 */
import { TimelineCalculator } from './calculator.js';
import { TimelineVisualizer } from './visualizer.js';
import { StorageManager } from './storage.js';
import { URLStateManager } from './url-state.js';
import { Exporter } from './exporter.js';

class App {
    constructor() {
        // Initialize modules
        this.visualizer = new TimelineVisualizer('timelineChart');
        this.storage = new StorageManager();
        this.urlState = new URLStateManager();
        this.exporter = new Exporter();

        // App state
        this.events = [];
        this.remediationProfile = {
            teamSize: 'small',
            speed: 'standard'
        };
        this.currentRecommendations = null;

        // Initialize UI
        this.initializeEventListeners();
        this.loadStateOnStartup();
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        // Add event buttons
        document.querySelectorAll('.btn-add').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.target.dataset.type;
                this.addEventItem(type);
            });
        });

        // Remediation profile
        document.querySelectorAll('input[name="teamSize"]').forEach(input => {
            input.addEventListener('change', (e) => {
                this.remediationProfile.teamSize = e.target.value;
                this.saveState();
            });
        });

        document.querySelectorAll('input[name="speed"]').forEach(input => {
            input.addEventListener('change', (e) => {
                this.remediationProfile.speed = e.target.value;
                this.saveState();
            });
        });

        // Show timeline button
        document.getElementById('showTimeline').addEventListener('click', () => {
            this.generateTimeline();
        });

        // Edit dates button
        document.getElementById('editDates').addEventListener('click', () => {
            this.showSection('inputSection');
        });

        // Export buttons
        document.getElementById('exportPDF').addEventListener('click', () => {
            this.exportPDF();
        });

        document.getElementById('shareLink').addEventListener('click', () => {
            this.generateShareLink();
        });

        document.getElementById('copyLink').addEventListener('click', () => {
            this.copyShareLink();
        });
    }

    /**
     * Show a specific section, hide others
     */
    showSection(sectionId) {
        document.getElementById('inputSection').classList.add('hidden');
        document.getElementById('timelineSection').classList.add('hidden');
        document.getElementById(sectionId).classList.remove('hidden');
    }

    /**
     * Add an event item to the form
     */
    addEventItem(type) {
        const templateId = `${type === 'board' ? 'boardMeeting' : type === 'audit' ? 'audit' : type === 'launch' ? 'launch' : 'other'}Template`;
        const template = document.getElementById(templateId);
        const clone = template.content.cloneNode(true);

        // Add remove button listener
        const removeBtn = clone.querySelector('.btn-remove');
        removeBtn.addEventListener('click', (e) => {
            e.target.closest('.event-item').remove();
            this.saveState();
        });

        // Add change listeners to inputs
        const inputs = clone.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                this.saveState();
            });
        });

        // Append to appropriate list
        const containerId = type === 'board' ? 'boardMeetings' : type === 'audit' ? 'audits' : type === 'launch' ? 'launches' : 'otherDates';
        document.getElementById(containerId).appendChild(clone);
    }

    /**
     * Collect all events from the form
     */
    collectEvents() {
        const events = [];

        // Board meetings
        document.querySelectorAll('#boardMeetings .event-item').forEach(item => {
            const date = item.querySelector('.event-date').value;
            const name = item.querySelector('.event-name').value;
            if (date) {
                events.push({
                    id: Math.random().toString(36).substr(2, 9),
                    type: 'board',
                    date: date,
                    name: name || ''
                });
            }
        });

        // Audits
        document.querySelectorAll('#audits .event-item').forEach(item => {
            const date = item.querySelector('.event-date').value;
            const auditType = item.querySelector('.event-audittype').value;
            if (date) {
                events.push({
                    id: Math.random().toString(36).substr(2, 9),
                    type: 'audit',
                    date: date,
                    auditType: auditType
                });
            }
        });

        // Launches
        document.querySelectorAll('#launches .event-item').forEach(item => {
            const date = item.querySelector('.event-date').value;
            const description = item.querySelector('.event-description').value;
            if (date) {
                events.push({
                    id: Math.random().toString(36).substr(2, 9),
                    type: 'launch',
                    date: date,
                    description: description || ''
                });
            }
        });

        // Other dates
        document.querySelectorAll('#otherDates .event-item').forEach(item => {
            const date = item.querySelector('.event-date').value;
            const description = item.querySelector('.event-description').value;
            if (date) {
                events.push({
                    id: Math.random().toString(36).substr(2, 9),
                    type: 'other',
                    date: date,
                    description: description || ''
                });
            }
        });

        return events;
    }

    /**
     * Generate timeline and show results
     */
    generateTimeline() {
        // Collect current events
        this.events = this.collectEvents();

        if (this.events.length === 0) {
            alert('Please add at least one key event to generate your timeline.');
            return;
        }

        // Calculate recommendations
        const calculator = new TimelineCalculator(this.events, this.remediationProfile);
        this.currentRecommendations = calculator.generateRecommendations();

        // Render visualization
        this.visualizer.render(this.events, this.currentRecommendations);

        // Render recommendation cards
        this.renderRecommendations();

        // Save state and show timeline section
        this.saveState();
        this.showSection('timelineSection');
    }

    /**
     * Render recommendation cards
     */
    renderRecommendations() {
        const container = document.getElementById('recommendations');
        container.innerHTML = '';

        const { recommendations, conflictPeriods, strategicValueInsight } = this.currentRecommendations;

        // Show strategic value insight banner if no high-value options
        if (strategicValueInsight) {
            const insightBanner = document.createElement('div');
            insightBanner.className = 'strategic-value-insight';
            insightBanner.innerHTML = `
                <div class="insight-icon">💡</div>
                <div class="insight-content">
                    <strong>Why strategic value is lower:</strong> ${strategicValueInsight.message}
                    ${strategicValueInsight.suggestions.length > 0 ? `
                        <div class="insight-suggestions">
                            ${strategicValueInsight.suggestions.map(s => `<div>• ${s}</div>`).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
            container.appendChild(insightBanner);
        }

        // Render each recommendation
        recommendations.forEach((rec, index) => {
            const card = document.createElement('div');
            card.className = `recommendation-card ${rec.strategicValue}-value`;

            // Format testing window dates compactly
            const testStart = new Date(rec.testWindow.start);
            const testEnd = new Date(rec.testWindow.end);
            const testStartShort = testStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const testEndFull = testEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            // Build covered events list
            const eventIcons = { board: '📊', audit: '🔒', launch: '🚀', other: '📌' };
            const coveredEvents = rec.servedEvents.map(event => {
                const icon = eventIcons[event.type] || '📅';
                const name = event.name || event.auditType || event.description || this.getEventTypeName(event.type);
                return `${icon} ${name}`;
            }).join(' · ');

            // Calculate total duration in weeks (including vendor engagement)
            const totalWeeks = Math.round(
                (new Date(rec.timeline.ready.date) - new Date(rec.timeline.vendorSelection.start)) / (7 * 24 * 60 * 60 * 1000)
            );

            // Format vendor engagement start date
            const engagementStart = new Date(rec.timeline.vendorSelection.start);
            const engagementStartShort = engagementStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            let html = `
                <div class="recommendation-badge ${rec.strategicValue === 'high' ? 'high' : rec.strategicValue === 'medium' ? 'medium' : 'low'}">
                    ${rec.strategicValue.toUpperCase()} STRATEGIC VALUE
                </div>
                <h3>Window ${index + 1}: Testing ${testStartShort} - ${testEndFull}</h3>
                <div class="vendor-engagement-alert">
                    🎯 <strong>Start vendor engagement by ${engagementStartShort}</strong>
                </div>
                <div class="covered-events">
                    <strong>Covers:</strong> ${coveredEvents}
                </div>
                <div class="timeline-summary">
                    ⏱️ Complete in ${totalWeeks} weeks → Ready ${this.formatDate(rec.timeline.ready.date)}
                </div>
            `;

            // Show only top 2 most strategic reasons
            if (rec.reasons.length > 0) {
                const topReasons = rec.reasons.slice(0, 2);
                html += '<div class="key-benefits">';
                topReasons.forEach(reason => {
                    html += `<div class="benefit-item">✓ ${reason}</div>`;
                });
                html += '</div>';
            }

            // Board message if applicable
            if (rec.boardMessage) {
                html += `<div class="board-message">
                    <strong>What you can tell the board:</strong><br>
                    ${rec.boardMessage}
                </div>`;
            }

            card.innerHTML = html;
            container.appendChild(card);
        });

        // Render conflict warnings in a more subtle format
        if (conflictPeriods.length > 0) {
            const conflictsSection = document.createElement('div');
            conflictsSection.style.gridColumn = '1 / -1';
            conflictsSection.style.marginTop = '1rem';

            const topConflicts = conflictPeriods.slice(0, 2);
            topConflicts.forEach(conflict => {
                const warning = document.createElement('div');
                warning.className = 'conflict-warning';
                warning.innerHTML = `
                    <h3>${conflict.reason}</h3>
                    <p>${conflict.detail}</p>
                `;
                conflictsSection.appendChild(warning);
            });

            container.appendChild(conflictsSection);
        }
    }

    /**
     * Format date for display
     */
    formatDate(date) {
        if (typeof date === 'string') {
            date = new Date(date);
        }
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    /**
     * Get display name for event type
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
     * Export to PDF
     */
    async exportPDF() {
        if (!this.currentRecommendations) return;

        const canvas = document.getElementById('timelineChart');
        const success = await this.exporter.exportToPDF(
            this.currentRecommendations,
            this.events,
            canvas
        );

        if (success) {
            alert('PDF downloaded successfully!');
        } else {
            alert('Failed to export PDF. Please try again.');
        }
    }

    /**
     * Generate shareable link
     */
    generateShareLink() {
        const state = {
            events: this.events,
            remediationProfile: this.remediationProfile
        };

        const url = this.urlState.getShareableURL(state);
        if (url) {
            const input = document.getElementById('shareLinkInput');
            input.value = url;
            document.getElementById('shareLinkDisplay').classList.remove('hidden');
        }
    }

    /**
     * Copy share link to clipboard
     */
    async copyShareLink() {
        const input = document.getElementById('shareLinkInput');
        try {
            await navigator.clipboard.writeText(input.value);
            const btn = document.getElementById('copyLink');
            const originalText = btn.textContent;
            btn.textContent = 'Copied!';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        } catch (error) {
            // Fallback for older browsers
            input.select();
            document.execCommand('copy');
            alert('Link copied to clipboard!');
        }
    }

    /**
     * Save current state to localStorage
     */
    saveState() {
        const state = {
            events: this.collectEvents(),
            remediationProfile: this.remediationProfile
        };
        this.storage.save(state);
    }

    /**
     * Load state on startup (from URL or localStorage)
     */
    loadStateOnStartup() {
        // First check URL hash for shared state
        const urlState = this.urlState.readURL();
        if (urlState) {
            this.restoreState(urlState);
            this.generateTimeline();
            return;
        }

        // Otherwise check localStorage
        const savedState = this.storage.load();
        if (savedState) {
            this.restoreState(savedState);
        }
    }

    /**
     * Restore state from saved data
     */
    restoreState(state) {
        // Restore remediation profile
        if (state.remediationProfile) {
            this.remediationProfile = state.remediationProfile;

            // Update radio buttons
            document.querySelector(`input[name="teamSize"][value="${state.remediationProfile.teamSize}"]`).checked = true;
            document.querySelector(`input[name="speed"][value="${state.remediationProfile.speed}"]`).checked = true;
        }

        // Restore events
        if (state.events && state.events.length > 0) {
            state.events.forEach(event => {
                this.addEventItem(event.type);

                // Find the last added item and populate it
                const containerId = event.type === 'board' ? 'boardMeetings' : event.type === 'audit' ? 'audits' : event.type === 'launch' ? 'launches' : 'otherDates';
                const items = document.querySelectorAll(`#${containerId} .event-item`);
                const lastItem = items[items.length - 1];

                lastItem.querySelector('.event-date').value = event.date;

                if (event.name) {
                    lastItem.querySelector('.event-name').value = event.name;
                }
                if (event.auditType) {
                    lastItem.querySelector('.event-audittype').value = event.auditType;
                }
                if (event.description) {
                    lastItem.querySelector('.event-description').value = event.description;
                }
            });

            this.showSection('inputSection');
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new App();
});
