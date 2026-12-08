// Test accounts (the staging tester, "@example.com" style addresses) never get the site's emails: the
// morning brief (src/lib/brief/run.ts) and the signal alerts (src/lib/signals/alerts.ts) both leave
// them out with this one rule.
export const TEST_EMAIL = /@(nextresearch\.test|example\.(com|org|net)|test\.com)$/i;

/** True for an address that only a test account uses. */
export const isTestEmail = (email: string) => TEST_EMAIL.test(email.trim());
