# Generated task review view (draft)

Change: `chg-a0fcb07e-35d1-446a-927d-184b1f0b24c1` · Revision 1

> Derived from tasks.json; status/approval not implied.

## T001 — Deliver validated tenant-safe idempotent intake

Implement normalized and idempotent support ingress, with regression tests.

- Requirements: REQ-INTAKE-001, REQ-INTAKE-002
- Dependencies: None
- Risk: high
- Write scope: tickets.py, test_tickets.py
- Checks: unit

Acceptance:
- S-001: Retry returns original ID/subject without duplicate. (automated)
- S-002: Tenants and channels remain independent. (automated)
- S-003: Normalize valid channel and event ID. (automated)
- S-004: Reject invalid inputs without state mutation. (automated)

