# Security, Custody & Audit Controls — Vaultline

SOC 2 TYPE II · ISO 27001 · SWIFT CSP · BANKRUPTCY-REMOTE CUSTODY

# Cryptographic custody & independent audit.

Segregated client accounts, hardware-backed quorum signing, and verifiable daily reserve Merkle attestations audited continuously.

SETTLEMENT & CUSTODY TOPOLOGY

## Four-stage segregated clearing pipeline

CERTIFICATIONS & ATTESTATIONS

## Assurance matrix & audit identifiers

| Framework | Scope & Control Family | Assessor | Status | Valid Through |
| --- | --- | --- | --- | --- |
| SOC 2 Type II | Security, Availability, Processing Integrity, Confidentiality | Deloitte & Touche LLP | Unqualified | 2027-09-30 |
| ISO/IEC 27001:2022 | Information Security Management across UK, US, CH, SG | BSI Assurance UK | Certified | 2028-03-15 |
| SWIFT CSP 2026 | ISO 20022 Payment Messaging & HSM Signing Architecture | KPMG Advisory | Compliant | 2027-12-31 |
| ISAE 3402 Type II | Financial Reporting Controls for Institutional Custody | PwC Assurance | Verified | 2027-06-30 |

RESERVE MERKLE ROOT (SHA-256)

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
```

SOC 2 TYPE II CERTIFICATE ID

```
VLT-SOC2-2026-Q4-DTT-884192-VERIFIED
```

TECHNICAL CONTROL SPECIFICATIONS

## Governance & operational safeguards

01\. Dual-Control Hardware Security Module (FIPS 140-3 Level 3) Signing

Every outbound wire, FX settlement instruction, and maturity reallocation above policy limits is cryptographically signed inside dedicated FIPS 140-3 Level 3 HSM partitions. No single Vaultline operator or client administrator can authorize fund movement unilaterally.

02\. Bankruptcy-Remote Custodial Ring-Fencing & Direct CUSIP Ownership

Sovereign bills and cash reserves are titled directly to each institutional entity's segregated custodial account at clearing custodians (BNY Mellon, Clearstream, SIX SIS). Vaultline never rehypothecates, pledges, or commingles client balances.

03\. Real-Time OFAC, EU, HM Treasury & MAS Sanctions Screening

All counterparty accounts, IBAN/BIC beneficiaries, and ISO 20022 pacs.008 instructions undergo deterministic pre-trade screening against consolidated sanctions registries with immutable audit logging retained for seven years.

04\. Mutual-TLS ERP Connectivity & Read-Only Auditor Portals

Direct SAP S/4HANA, Oracle NetSuite, and Kyriba connectors authenticate over mTLS with IP allow-listing, while external auditors receive scoped, time-bounded read-only access to daily reconciliation ledgers.
