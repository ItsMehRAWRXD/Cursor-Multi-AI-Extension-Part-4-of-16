class TelemetryManager {
    constructor() {
        this.metrics = [];
        this.errors = [];
        this.flushInterval = 60000;
        this.startFlushTimer();
    }

    trackEvent(name, properties = {}) {
        this.metrics.push({
            type: 'event',
            name,
            properties,
            timestamp: Date.now()
        });
    }

    trackError(error, context = {}) {
        this.errors.push({
            message: error.message,
            stack: error.stack,
            context,
            timestamp: Date.now()
        });
        this.sendErrors();
    }

    trackPerformance(name, duration) {
        this.metrics.push({
            type: 'performance',
            name,
            duration,
            timestamp: Date.now()
        });
    }

    async flush() {
        if (this.metrics.length === 0) return;
        
        try {
            await fetch('/api/telemetry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ metrics: this.metrics })
            });
            this.metrics = [];
        } catch (error) {
            console.error('[Telemetry] Flush failed:', error);
        }
    }

    async sendErrors() {
        if (this.errors.length === 0) return;
        
        try {
            await fetch('/api/errors', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ errors: this.errors })
            });
            this.errors = [];
        } catch (error) {
            console.error('[Telemetry] Error send failed:', error);
        }
    }

    startFlushTimer() {
        setInterval(() => this.flush(), this.flushInterval);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TelemetryManager;
}
