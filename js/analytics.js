/**
 * TREP DAWOUD - Analytics and Tracking System
 * Track user behavior, events, and performance metrics
 */

class AnalyticsManager {
    constructor(options = {}) {
        this.events = [];
        this.sessionId = this.generateSessionId();
        this.userId = options.userId || null;
        this.appName = options.appName || 'TREP DAWOUD';
        this.appVersion = options.appVersion || '1.0.0';
        this.maxEvents = options.maxEvents || 100;
        this.autoSync = options.autoSync !== false;
        this.syncInterval = options.syncInterval || 300000; // 5 minutes
        this.endpoint = options.endpoint || '/api/analytics';
        
        this.init();
    }

    /**
     * Initialize analytics
     */
    init() {
        this.trackPageView();
        this.trackPerformance();
        
        if (this.autoSync) {
            this.startAutoSync();
        }

        // Track visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.trackEvent('session_pause');
            } else {
                this.trackEvent('session_resume');
            }
        });

        // Track errors
        window.addEventListener('error', (event) => {
            this.trackError(event.error, event.message);
        });

        // Track unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.trackError(event.reason, 'Unhandled Promise Rejection');
        });
    }

    /**
     * Generate unique session ID
     */
    generateSessionId() {
        return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Track page view
     */
    trackPageView(title = null, path = null) {
        this.trackEvent('page_view', {
            title: title || document.title,
            path: path || window.location.pathname,
            referrer: document.referrer,
            timestamp: Date.now()
        });
    }

    /**
     * Track custom event
     */
    trackEvent(eventName, eventData = {}) {
        const event = {
            name: eventName,
            timestamp: Date.now(),
            data: eventData,
            sessionId: this.sessionId,
            userId: this.userId,
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        this.events.push(event);

        // Keep only max events
        if (this.events.length > this.maxEvents) {
            this.events.shift();
        }

        // Save to localStorage
        this.saveEvents();
    }

    /**
     * Track user interaction
     */
    trackInteraction(elementType, elementId, action = 'click') {
        this.trackEvent('interaction', {
            elementType,
            elementId,
            action,
            timestamp: Date.now()
        });
    }

    /**
     * Track form submission
     */
    trackFormSubmission(formId, formData = {}) {
        this.trackEvent('form_submit', {
            formId,
            timestamp: Date.now(),
            fieldsCount: Object.keys(formData).length
        });
    }

    /**
     * Track search
     */
    trackSearch(query, resultsCount = 0) {
        this.trackEvent('search', {
            query,
            resultsCount,
            timestamp: Date.now()
        });
    }

    /**
     * Track purchase/booking
     */
    trackConversion(type, amount, currency = 'MAD') {
        this.trackEvent('conversion', {
            type,
            amount,
            currency,
            timestamp: Date.now()
        });
    }

    /**
     * Track error
     */
    trackError(error, message = 'Unknown error', context = {}) {
        this.trackEvent('error', {
            error: error?.toString() || String(error),
            message,
            stack: error?.stack || '',
            context,
            timestamp: Date.now(),
            url: window.location.href
        });
    }

    /**
     * Track performance metrics
     */
    trackPerformance() {
        if ('performance' in window && 'PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    this.trackEvent('performance', {
                        type: entry.entryType,
                        name: entry.name,
                        duration: entry.duration,
                        timestamp: Date.now()
                    });
                }
            });

            try {
                observer.observe({ entryTypes: ['navigation', 'resource', 'paint'] });
            } catch (e) {
                console.warn('Performance observer not supported');
            }
        }

        // Page load time
        window.addEventListener('load', () => {
            const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
            this.trackEvent('page_load', {
                loadTime,
                timestamp: Date.now()
            });
        });
    }

    /**
     * Track user engagement
     */
    trackEngagement(engagementTime = null) {
        this.trackEvent('engagement', {
            engagementTime,
            timestamp: Date.now()
        });
    }

    /**
     * Save events to localStorage
     */
    saveEvents() {
        try {
            localStorage.setItem('analytics_events', JSON.stringify(this.events));
        } catch (e) {
            console.warn('Failed to save analytics events:', e);
        }
    }

    /**
     * Load events from localStorage
     */
    loadEvents() {
        try {
            const stored = localStorage.getItem('analytics_events');
            if (stored) {
                this.events = JSON.parse(stored);
            }
        } catch (e) {
            console.warn('Failed to load analytics events:', e);
        }
    }

    /**
     * Get events
     */
    getEvents(filter = null) {
        if (!filter) return this.events;

        return this.events.filter(event => {
            if (filter.eventName && event.name !== filter.eventName) return false;
            if (filter.userId && event.userId !== filter.userId) return false;
            if (filter.sessionId && event.sessionId !== filter.sessionId) return false;
            if (filter.timeRange) {
                const [start, end] = filter.timeRange;
                if (event.timestamp < start || event.timestamp > end) return false;
            }
            return true;
        });
    }

    /**
     * Get event count
     */
    getEventCount() {
        return this.events.length;
    }

    /**
     * Get session duration
     */
    getSessionDuration() {
        if (this.events.length === 0) return 0;
        const first = this.events[0].timestamp;
        const last = this.events[this.events.length - 1].timestamp;
        return last - first;
    }

    /**
     * Start auto sync
     */
    startAutoSync() {
        setInterval(() => {
            this.sync();
        }, this.syncInterval);
    }

    /**
     * Sync events to server
     */
    async sync() {
        if (this.events.length === 0) return;

        try {
            const response = await fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sessionId: this.sessionId,
                    userId: this.userId,
                    appName: this.appName,
                    appVersion: this.appVersion,
                    events: this.events
                })
            });

            if (response.ok) {
                this.events = [];
                this.saveEvents();
                return true;
            }
        } catch (error) {
            console.error('Analytics sync failed:', error);
        }

        return false;
    }

    /**
     * Clear events
     */
    clearEvents() {
        this.events = [];
        localStorage.removeItem('analytics_events');
    }

    /**
     * Get analytics summary
     */
    getSummary() {
        const eventTypes = {};
        this.events.forEach(event => {
            eventTypes[event.name] = (eventTypes[event.name] || 0) + 1;
        });

        return {
            sessionId: this.sessionId,
            userId: this.userId,
            totalEvents: this.events.length,
            sessionDuration: this.getSessionDuration(),
            eventTypes,
            firstEvent: this.events[0]?.timestamp || null,
            lastEvent: this.events[this.events.length - 1]?.timestamp || null
        };
    }

    /**
     * Set user ID
     */
    setUserId(userId) {
        this.userId = userId;
    }
}

/**
 * Heat Map Tracker - Track mouse movements and clicks
 */
class HeatMapTracker {
    constructor() {
        this.clicks = [];
        this.movements = [];
        this.sampleRate = 0.1; // 10% of movements
        this.init();
    }

    /**
     * Initialize heat map tracking
     */
    init() {
        document.addEventListener('click', (e) => this.trackClick(e));
        document.addEventListener('mousemove', (e) => this.trackMovement(e));
    }

    /**
     * Track click
     */
    trackClick(event) {
        const { clientX, clientY, target } = event;
        this.clicks.push({
            x: clientX,
            y: clientY,
            element: target?.tagName || 'unknown',
            elementId: target?.id || '',
            elementClass: target?.className || '',
            timestamp: Date.now()
        });
    }

    /**
     * Track mouse movement
     */
    trackMovement(event) {
        if (Math.random() > this.sampleRate) return;

        const { clientX, clientY } = event;
        this.movements.push({
            x: clientX,
            y: clientY,
            timestamp: Date.now()
        });
    }

    /**
     * Get clicks
     */
    getClicks() {
        return this.clicks;
    }

    /**
     * Get movements
     */
    getMovements() {
        return this.movements;
    }

    /**
     * Get heat map data
     */
    getHeatMapData() {
        return {
            clicks: this.clicks,
            movements: this.movements,
            clickCount: this.clicks.length,
            movementCount: this.movements.length
        };
    }

    /**
     * Clear data
     */
    clear() {
        this.clicks = [];
        this.movements = [];
    }
}

/**
 * User Behavior Analyzer
 */
class BehaviorAnalyzer {
    constructor(analyticsManager) {
        this.analytics = analyticsManager;
    }

    /**
     * Get user engagement score
     */
    getEngagementScore() {
        const events = this.analytics.getEvents();
        const uniquePages = new Set(events.map(e => e.data.path)).size;
        const interactions = events.filter(e => e.name === 'interaction').length;
        const duration = this.analytics.getSessionDuration() / 1000; // seconds

        const score = (uniquePages * 20) + (interactions * 10) + (duration / 60) * 5;
        return Math.min(score, 100); // Cap at 100
    }

    /**
     * Get user behavior patterns
     */
    getBehaviorPatterns() {
        const events = this.analytics.getEvents();
        const patterns = {
            mostVisitedPages: {},
            mostUsedFeatures: {},
            averageSessionDuration: 0,
            totalSessions: 1,
            errorRate: 0
        };

        events.forEach(event => {
            if (event.name === 'page_view') {
                patterns.mostVisitedPages[event.data.path] = 
                    (patterns.mostVisitedPages[event.data.path] || 0) + 1;
            } else if (event.name === 'interaction') {
                patterns.mostUsedFeatures[event.data.action] = 
                    (patterns.mostUsedFeatures[event.data.action] || 0) + 1;
            }
        });

        const errorCount = events.filter(e => e.name === 'error').length;
        patterns.errorRate = (errorCount / events.length) * 100;

        return patterns;
    }

    /**
     * Predict user intent
     */
    predictUserIntent() {
        const patterns = this.getBehaviorPatterns();
        const intent = {
            likelyGoal: 'unknown',
            confidence: 0
        };

        const pageVisits = Object.entries(patterns.mostVisitedPages)
            .sort(([,a], [,b]) => b - a);

        if (pageVisits.length > 0) {
            const topPage = pageVisits[0][0];
            if (topPage.includes('mountains')) {
                intent.likelyGoal = 'explore_mountains';
                intent.confidence = 0.8;
            } else if (topPage.includes('courses')) {
                intent.likelyGoal = 'learn_courses';
                intent.confidence = 0.8;
            } else if (topPage.includes('services')) {
                intent.likelyGoal = 'book_service';
                intent.confidence = 0.7;
            }
        }

        return intent;
    }

    /**
     * Get recommendations
     */
    getRecommendations() {
        const intent = this.predictUserIntent();
        const recommendations = [];

        if (intent.likelyGoal === 'explore_mountains') {
            recommendations.push('Check out our advanced mountain guides');
            recommendations.push('Join our community of mountain enthusiasts');
        } else if (intent.likelyGoal === 'learn_courses') {
            recommendations.push('Enroll in beginner courses');
            recommendations.push('Get certified with our expert trainers');
        } else if (intent.likelyGoal === 'book_service') {
            recommendations.push('Browse our premium services');
            recommendations.push('Book guided tours today');
        }

        return recommendations;
    }
}

// Export classes
window.AnalyticsManager = AnalyticsManager;
window.HeatMapTracker = HeatMapTracker;
window.BehaviorAnalyzer = BehaviorAnalyzer;

// Initialize global analytics
window.appAnalytics = new AnalyticsManager({
    appName: 'TREP DAWOUD',
    appVersion: '1.0.0'
});
