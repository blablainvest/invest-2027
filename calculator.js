(function (root) {
  'use strict';
  const annualRates = Object.freeze({ bonds: 0.18, stocks: 0.25, cash: 0.15, gold: 0.20 });
  // Effective annual rates, reinvestment, end-of-month contributions, no initial capital.
  // Contributions retain the selected proportions; existing assets are not rebalanced.
  function computeCapital({ monthlyContribution, years, allocation }) {
    if (!Number.isFinite(monthlyContribution) || monthlyContribution < 0 || !Number.isInteger(years) || years < 0 || years > 80) {
      throw new RangeError('Invalid contribution or investment term');
    }
    const keys = Object.keys(annualRates);
    const weights = keys.map((key) => allocation[key]);
    if (weights.some((weight) => !Number.isFinite(weight) || weight < 0 || weight > 100) || Math.abs(weights.reduce((a, b) => a + b, 0) - 100) > 1e-8) {
      throw new RangeError('Allocation must total 100 percent');
    }
    const months = years * 12;
    const byAsset = {};
    keys.forEach((key) => {
      const monthlyRate = Math.expm1(Math.log1p(annualRates[key]) / 12);
      const annuityFactor = months === 0 ? 0 : Math.expm1(months * Math.log1p(monthlyRate)) / monthlyRate;
      byAsset[key] = monthlyContribution * allocation[key] / 100 * annuityFactor;
    });
    const total = Object.values(byAsset).reduce((sum, value) => sum + value, 0);
    const contributed = monthlyContribution * months;
    return { total, contributed, gain: total - contributed, byAsset };
  }
  const api = Object.freeze({ annualRates, computeCapital });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.InvestProjection = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
