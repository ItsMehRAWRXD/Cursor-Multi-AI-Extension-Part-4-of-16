const AWS = require('aws-sdk');

class CostExplorer {
    constructor() {
        this.ce = new AWS.CostExplorer({ region: 'us-east-1' });
    }

    async getCostAndUsage(startDate, endDate, granularity = 'DAILY') {
        const params = {
            TimePeriod: { Start: startDate, End: endDate },
            Granularity: granularity,
            Metrics: ['UnblendedCost', 'UsageQuantity'],
            GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }]
        };

        try {
            const result = await this.ce.getCostAndUsage(params).promise();
            return { success: true, data: result.ResultsByTime };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async getForecast(startDate, endDate) {
        const params = {
            TimePeriod: { Start: startDate, End: endDate },
            Metric: 'UNBLENDED_COST',
            Granularity: 'MONTHLY'
        };

        try {
            const result = await this.ce.getCostForecast(params).promise();
            return { success: true, forecast: result.Total };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async getCurrentMonthCost() {
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        const endDate = now.toISOString().split('T')[0];
        return this.getCostAndUsage(startDate, endDate, 'MONTHLY');
    }
}

module.exports = CostExplorer;
