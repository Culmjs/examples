# Regimen Lab & Compounding Advisor

Interactive Compounding Workbench · keep: true + fetch: "self"

# Clinical Regimen Lab

Assemble an AM/PM protocol across our 12 active formulations. Conflicts, pH sequencing, and pregnancy safety are computed live from /assets/regimen-matrix.json and exposed via WebMCP island acts.

Live Formulation Matrix · 12 Active Profiles

## Protocol Workbench

### Regimen Composer & Assay

FALLBACK READY · AWAITING HYDRATION

Profile: Combination Skin · Retinoid Tolerance 3/5 · Gestational Filter Off

Interactive selector hydrates here using kept DOM nodes (#w-rlcontrols, #w-rllist, #w-rlreport) and fetches /assets/regimen-matrix.json.

ACTIVE PROTOCOL SLOTS (AM / PM)

No formulations staged yet. Select a bottle above or invoke add_formulation via WebMCP.

CLINICAL COMPATIBILITY & pH SEQUENCE

Compatibility summary, conflict alerts, and batch compounding total appear here once hydrated.

Dispensing Safety Controls · Dynamic WebMCP Registration

## Safety Dossiers, Popover & Patch Modal

Hidden safety tools live inside a closed disclosure, a native popover, and a modal dialog—registered dynamically via MutationObserver and toggle events without resizing the viewport.

01 · CLOSED \<DETAILS>

Pharmacist Sensitivity Protocol

When stacking acids above 10% or retinaldehyde 0.08%, activate the sensitivity buffer flag to enforce 48-hour recovery spacing.

02 · NATIVE POPOVER

### pH Buffer & Wait-Time Chart

Open the clinical pH quick-reference popover to reveal its unit switcher and close action.

03 · MODAL \<DIALOG>

### Patch-Test Consent Modal

Launch the modal laboratory patch-test guide to inspect and verify dynamic dialog tool registration.
