# Security review required before production

This is a starter, not a completed security certification.

Required work:
- Implement and test Telerivet webhook secret/project validation and provider callback handling.
- Implement authenticated provider callback signatures and server-to-server status queries.
- Add customer authentication / OTP or other approved identity verification.
- Mask payout destinations in admin views and never expose them publicly.
- Add API rate limiting and abuse controls.
- Add CSRF/origin protections where applicable.
- Add robust admin role permissions and audited mutations.
- Add transaction limits, velocity checks and manual review rules.
- Ensure all ledger journals balance per currency before commit.
- Add a server-side transaction creation flow bound to authenticated identity or verified phone ownership.
- Review the AES-256-GCM payout-destination encryption implementation, add key rotation and a retention policy.
- Add alerting, backups, incident response and restore drills.
- Have the architecture independently reviewed by a security professional.
