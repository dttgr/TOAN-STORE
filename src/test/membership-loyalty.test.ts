import { describe, it, expect } from 'vitest';

/**
 * Unit Test Suite - Membership Loyalty Tiers & Points Engine
 */

interface TierRule {
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  minSpend: number;
  discountPercent: number;
  pointsMultiplier: number;
}

const TIER_RULES: TierRule[] = [
  { tier: 'bronze', minSpend: 0, discountPercent: 0, pointsMultiplier: 1.0 },
  { tier: 'silver', minSpend: 5000000, discountPercent: 2, pointsMultiplier: 1.2 },
  { tier: 'gold', minSpend: 15000000, discountPercent: 5, pointsMultiplier: 1.5 },
  { tier: 'platinum', minSpend: 30000000, discountPercent: 10, pointsMultiplier: 2.0 },
];

function calculateMembershipTier(totalLifetimeSpend: number): TierRule {
  if (totalLifetimeSpend >= 30000000) return TIER_RULES[3]; // Platinum
  if (totalLifetimeSpend >= 15000000) return TIER_RULES[2]; // Gold
  if (totalLifetimeSpend >= 5000000) return TIER_RULES[1]; // Silver
  return TIER_RULES[0]; // Bronze
}

function calculateEarnedPoints(spentAmount: number, pointsMultiplier: number): number {
  // 10,000 VND spent = 1 base point * multiplier
  const basePoints = Math.floor(spentAmount / 10000);
  return Math.floor(basePoints * pointsMultiplier);
}

describe('Membership Loyalty Tier Unit Tests', () => {
  it('should assign Bronze tier for lifetime spend under 5M', () => {
    const tier = calculateMembershipTier(2000000);
    expect(tier.tier).toBe('bronze');
    expect(tier.discountPercent).toBe(0);
    expect(tier.pointsMultiplier).toBe(1.0);
  });

  it('should assign Silver tier for lifetime spend >= 5M', () => {
    const tier = calculateMembershipTier(5000000);
    expect(tier.tier).toBe('silver');
    expect(tier.discountPercent).toBe(2);
    expect(tier.pointsMultiplier).toBe(1.2);
  });

  it('should assign Gold tier for lifetime spend >= 15M', () => {
    const tier = calculateMembershipTier(18000000);
    expect(tier.tier).toBe('gold');
    expect(tier.discountPercent).toBe(5);
    expect(tier.pointsMultiplier).toBe(1.5);
  });

  it('should assign Platinum tier for lifetime spend >= 30M', () => {
    const tier = calculateMembershipTier(50000000);
    expect(tier.tier).toBe('platinum');
    expect(tier.discountPercent).toBe(10);
    expect(tier.pointsMultiplier).toBe(2.0);
  });

  it('should calculate earned points correctly with Platinum multiplier (2.0x)', () => {
    const points = calculateEarnedPoints(1000000, 2.0);
    // 1M VND = 100 base points * 2.0 = 200 points
    expect(points).toBe(200);
  });
});
