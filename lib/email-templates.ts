// Editable email templates (brief p.4: "All email and document templates must be editable by the
// VEKAT Manager without a developer").
//
// Each of the client's emails — A (application received), B (more information needed), C (welcome),
// D (not approved) — has a subject and a body the office can change in Settings. The defaults below
// are the wording the site already sends, taken from the client's Email Set.
//
// The body is plain text, so nobody has to write HTML:
//   * a blank line starts a new paragraph; line breaks inside a paragraph are kept
//   * a paragraph whose lines all start with "- " is a bulleted list; "1. ", "2. " a numbered one
//   * a line starting "## " is a heading
//   * **two stars** around words makes them bold
//   * {{FirstName}}, {{MemberNo}} and so on are filled in for each person
//   * a paragraph that is only {{DETAILS}}, {{BUTTON}} and the like is a ready-made block
//     (the membership details table, a link button) that the office can move or remove.

import "server-only";

import { getSetting, setSetting } from "@/lib/app-settings";

export const TEMPLATE_KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S"] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export const isTemplateKey = (v: unknown): v is TemplateKey => typeof v === "string" && (TEMPLATE_KEYS as readonly string[]).includes(v);

export type Template = { subject: string; body: string };

type Field = { name: string; description: string; sample: string };

export type TemplateInfo = {
  key: TemplateKey;
  name: string;
  when: string;
  placeholders: Field[];
  blocks: Field[];
  /** At least one of these must appear, or the email would not do its job. */
  mustInclude: string[];
};

const MOTTO = "HOMEBRIDGE!!! Connecting People! Building Trust! Creating Wealth!";

export const TEMPLATE_INFO: Record<TemplateKey, TemplateInfo> = {
  A: {
    key: "A",
    name: "A. Application received",
    when: "Sent to an applicant as soon as their application is stored.",
    placeholders: [
      { name: "FirstName", description: "Applicant's first name", sample: "Adaeze" },
      { name: "ApplicationRef", description: "Application reference", sample: "HBA-2610-0042" },
      { name: "Fee", description: "Joining fee shown on the form", sample: "₦10,000" },
      { name: "PaymentReference", description: "Payment reference the applicant gave (may be empty)", sample: "FBN2610290012" },
      {
        name: "FeeNote",
        description: "Sentence about the fee they said they paid (empty if they gave none)",
        sample: "You told us you paid the joining fee of ₦10,000, with the reference FBN2610290012. We will confirm it against our account. There is nothing further for you to do.",
      },
    ],
    blocks: [{ name: "REFERENCE_BOX", description: "The application reference in a highlighted box", sample: "" }],
    mustInclude: ["{{ApplicationRef}}", "{{REFERENCE_BOX}}"],
  },
  B: {
    key: "B",
    name: "B. More information needed",
    when: "Sent when an officer clicks Ask for info.",
    placeholders: [
      { name: "FirstName", description: "Applicant's first name", sample: "Adaeze" },
      { name: "ApplicationRef", description: "Application reference", sample: "HBA-2610-0042" },
      { name: "Needed", description: "What the officer asked for, as they typed it", sample: "A clearer copy of your NIN slip." },
      { name: "ReplyBy", description: "Reply-by date (14 days after the request)", sample: "13 November 2026" },
      { name: "AccountLink", description: "Web address of the applicant's account page", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [
      { name: "NEEDED_BOX", description: "What the officer asked for, in a highlighted box", sample: "" },
      { name: "BUTTON", description: "A “Respond in your account” button", sample: "" },
    ],
    mustInclude: ["{{Needed}}", "{{NEEDED_BOX}}"],
  },
  C: {
    key: "C",
    name: "C. Welcome — membership confirmed",
    when: "Sent with the welcome pack once a member is approved and their fee confirmed.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "FullName", description: "Member's full name", sample: "Adaeze Okafor" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Category", description: "Membership category", sample: "Home" },
      { name: "Chapter", description: "Zone or chapter", sample: "Edo" },
      { name: "DateAdmitted", description: "Date approved", sample: "2 November 2026" },
      { name: "ReceiptNo", description: "Joining fee receipt number", sample: "VKT-RCP-26-00031" },
      { name: "Minimum", description: "Minimum monthly contribution for their currency", sample: "₦5,000" },
      { name: "ReturnBy", description: "Date the signed forms are due (14 days after admission)", sample: "16 November 2026" },
      { name: "PortalStep", description: "How to sign in to the member portal", sample: "Sign in to the member portal with the email and password you registered with." },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
      { name: "Manager", description: "The appointed manager's name", sample: "VEKAT Group Ltd" },
    ],
    blocks: [
      { name: "DETAILS", description: "Table of the membership details", sample: "" },
      { name: "BUTTON", description: "An “Open the member portal” button", sample: "" },
    ],
    mustInclude: ["{{MemberNo}}", "{{DETAILS}}"],
  },
  D: {
    key: "D",
    name: "D. Application not approved",
    when: "Sent when an officer clicks Refuse.",
    placeholders: [
      { name: "FirstName", description: "Applicant's first name", sample: "Adaeze" },
      { name: "ApplicationRef", description: "Application reference", sample: "HBA-2610-0042" },
      { name: "Reason", description: "The officer's reason, as they typed it", sample: "We could not confirm a residence route under bye-law 5.2." },
    ],
    blocks: [],
    mustInclude: [],
  },
  E: {
    key: "E",
    name: "E. Forms reminder",
    when: "Sent 7 and 14 days after the welcome pack if the declaration or nominee form is still not signed (when reminders are switched on), or by an officer by hand.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "MissingForms", description: "The form(s) not yet signed", sample: "Member Declaration Form and Nominee Form" },
      { name: "ReturnBy", description: "Date the forms are due (14 days after admission)", sample: "16 November 2026" },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “Sign your forms” button", sample: "" }],
    mustInclude: ["{{MissingForms}}"],
  },
  F: {
    key: "F",
    name: "F. Missed contribution (overdue, day 8)",
    when: "Sent automatically on day 8 of the month to a member who has not paid the minimum monthly contribution (when payment reminders are switched on), or by an officer from Contributions → Missed payments.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month that is short", sample: "October 2026" },
      { name: "Minimum", description: "The minimum monthly contribution for this member", sample: "₦5,000" },
      {
        name: "PaidNote",
        description: "Sentence about what was received that month (empty if nothing)",
        sample: "So far we have received ₦2,000 for that month.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  G: {
    key: "G",
    name: "G. Contribution due (day 1)",
    when: "Sent automatically on the 1st of each month to every member who has not yet paid that month's minimum (when payment reminders are switched on).",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month the contribution is for", sample: "November 2026" },
      { name: "Minimum", description: "The minimum monthly contribution for this member", sample: "₦5,000" },
      { name: "DueBy", description: "The last day to pay on time (the 7th)", sample: "7 November 2026" },
      {
        name: "PaidNote",
        description: "Sentence about what was received that month (empty if nothing)",
        sample: "So far we have received ₦2,000 for that month.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  H: {
    key: "H",
    name: "H. Contribution reminder (day 5)",
    when: "Sent automatically on the 5th of the month if the minimum for the month has still not been received.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month the contribution is for", sample: "November 2026" },
      { name: "Minimum", description: "The minimum monthly contribution for this member", sample: "₦5,000" },
      { name: "DueBy", description: "The last day to pay on time (the 7th)", sample: "7 November 2026" },
      {
        name: "PaidNote",
        description: "Sentence about what was received that month (empty if nothing)",
        sample: "So far we have received ₦2,000 for that month.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  I: {
    key: "I",
    name: "I. Last day to pay (day 7)",
    when: "Sent automatically on the 7th of the month if the minimum for the month has still not been received.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month the contribution is for", sample: "November 2026" },
      { name: "Minimum", description: "The minimum monthly contribution for this member", sample: "₦5,000" },
      { name: "DueBy", description: "The last day to pay on time (the 7th)", sample: "7 November 2026" },
      {
        name: "PaidNote",
        description: "Sentence about what was received that month (empty if nothing)",
        sample: "So far we have received ₦2,000 for that month.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  J: {
    key: "J",
    name: "J. Second overdue notice (day 15)",
    when: "Sent automatically on the 15th of the month if the contribution is still not paid. The office's daily list also asks for a call to the member.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month the contribution is for", sample: "November 2026" },
      { name: "Minimum", description: "The minimum monthly contribution for this member", sample: "₦5,000" },
      { name: "DueBy", description: "The last day to pay on time (the 7th)", sample: "7 November 2026" },
      {
        name: "PaidNote",
        description: "Sentence about what was received that month (empty if nothing)",
        sample: "So far we have received ₦2,000 for that month.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  K: {
    key: "K",
    name: "K. Months in a row unpaid",
    when: "Sent automatically on day 8 when a member reaches 2, 3 or 6 months in a row without the minimum contribution.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "MonthsBehind", description: "How many months in a row are unpaid", sample: "3" },
      { name: "ShortMonths", description: "The unpaid months", sample: "September 2026, October 2026 and November 2026" },
      {
        name: "Consequence",
        description: "What happens next at this stage (2, 3 or 6 months)",
        sample: "Under the proposed contribution rules, voting rights and eligibility for loans or new projects may be suspended until the arrears are cleared.",
      },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{MonthsBehind}}"],
  },
  L: {
    key: "L",
    name: "L. Proof of payment not accepted",
    when: "Sent when the Treasurer rejects a proof of payment a member uploaded.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Amount", description: "The amount on the proof", sample: "₦5,000" },
      { name: "Month", description: "The month it was for", sample: "November 2026" },
      { name: "Reason", description: "The Treasurer's reason, as they typed it", sample: "We could not find this payment on our bank statement." },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Reason}}"],
  },
  M: {
    key: "M",
    name: "M. Monthly statement",
    when: "Sent automatically on the 10th of each month with the statement PDF for the month before (when monthly statements are switched on).",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Month", description: "The month the statement covers", sample: "October 2026" },
      { name: "MonthTotal", description: "What was received that month", sample: "₦5,000" },
      { name: "TotalToDate", description: "Everything contributed so far", sample: "₦25,000" },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Month}}"],
  },
  N: {
    key: "N",
    name: "N. Annual statement",
    when: "Sent when the office clicks Send annual statements, with the statement PDF for the year (before the AGM).",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Year", description: "The year the statement covers", sample: "2026" },
      { name: "YearTotal", description: "What was received in the year", sample: "₦60,000" },
      { name: "TotalToDate", description: "Everything contributed so far", sample: "₦60,000" },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "A “See your contributions” button", sample: "" }],
    mustInclude: ["{{Year}}"],
  },
  O: {
    key: "O",
    name: "O. Payment holiday approved",
    when: "Sent when the Treasurer approves a member's payment holiday.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Months", description: "The months of the holiday", sample: "December 2026 to January 2027" },
      { name: "Note", description: "The Treasurer's note (may be empty)", sample: "" },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "An “Open your account” button", sample: "" }],
    mustInclude: ["{{Months}}"],
  },
  P: {
    key: "P",
    name: "P. Payment holiday declined",
    when: "Sent when the Treasurer declines a member's payment holiday.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Months", description: "The months asked for", sample: "December 2026 to January 2027" },
      { name: "Note", description: "The Treasurer's reason", sample: "Please speak to your zonal coordinator first." },
      { name: "PortalLink", description: "Web address of the member portal", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [{ name: "BUTTON", description: "An “Open your account” button", sample: "" }],
    mustInclude: ["{{Note}}"],
  },
  Q: {
    key: "Q",
    name: "Q. Notice to members (wrapper)",
    when: "Wraps every notice sent from Member register → Send a notice. {{Message}} is what the officer writes.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Subject", description: "The subject the officer wrote", sample: "AGM date confirmed" },
      { name: "Message", description: "The message the officer wrote", sample: "Our first AGM will be held on 5 December 2026." },
    ],
    blocks: [],
    mustInclude: ["{{Message}}"],
  },
  R: {
    key: "R",
    name: "R. Vote open",
    when: "Sent automatically to every member with an email address the moment an officer clicks Open on a vote in Meetings and votes.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "Motion", description: "The motion being voted on", sample: "Approve the 2027 operating budget" },
      { name: "PortalLink", description: "Web address of the member account", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [
      { name: "MOTION_DETAILS", description: "The details the officer wrote for the motion (left out if there are none)", sample: "" },
      { name: "BUTTON", description: "A “Vote in your account” button", sample: "" },
    ],
    mustInclude: ["{{Motion}}"],
  },
  S: {
    key: "S",
    name: "S. AGM notice",
    when: "Sent automatically to every member with an email address when an officer sets (or moves) the AGM date in Meetings and votes. Bye-law 16.3 needs at least 21 days' notice.",
    placeholders: [
      { name: "FirstName", description: "Member's first name", sample: "Adaeze" },
      { name: "MemberNo", description: "Membership number", sample: "HBC-EDO-26-00014" },
      { name: "MeetingDate", description: "Date and time of the meeting", sample: "Saturday 5 December 2026, 11:00" },
      { name: "Place", description: "Where the meeting is held", sample: "Benin City and online (link to follow)" },
      { name: "PortalLink", description: "Web address of the member account", sample: "https://www.homebridgecooperative.org/app" },
    ],
    blocks: [
      { name: "AGENDA", description: "The agenda the officer wrote, as a numbered list", sample: "" },
      { name: "BUTTON", description: "A “See the meeting and reply” button", sample: "" },
    ],
    mustInclude: ["{{MeetingDate}}"],
  },
};

export const DEFAULT_TEMPLATES: Record<TemplateKey, Template> = {
  A: {
    subject: "HomeBridge application received ({{ApplicationRef}})",
    body: `Hello {{FirstName}},

Thank you for applying to join **HomeBridge Cooperative**. We have your application.

{{REFERENCE_BOX}}

Please keep it and quote it in any message to us about your application. Your permanent membership number is issued when your application is approved.

{{FeeNote}}

A membership officer reviews your application. We decide within 30 days, and aim for 2 working days.

HomeBridge Cooperative`,
  },
  B: {
    subject: "HomeBridge application {{ApplicationRef}}: information needed",
    body: `Dear {{FirstName}},

Thank you for your application. To complete our checks, we need the following:

{{NEEDED_BOX}}

Please sign in to your HomeBridge account and send it from there, or reply to this email, by **{{ReplyBy}}**, quoting **{{ApplicationRef}}**.

{{BUTTON}}

Please do not send ID documents by WhatsApp.

Kind regards,
HomeBridge Membership Team`,
  },
  C: {
    subject: "Welcome to HomeBridge Cooperative – Your Membership is Confirmed ({{MemberNo}})",
    body: `## Your membership is confirmed

Dear {{FirstName}},

On behalf of the Governing Board, I am delighted to welcome you as a member of HomeBridge Cooperative. Your application has been reviewed and approved, and you are now part of a member-owned cooperative bringing together Nigerians and Africans at home and in the diaspora to build shared wealth and develop our communities.

{{DETAILS}}

Please keep your membership number safe. It is your permanent reference with HomeBridge; quote it on every payment, form and enquiry.

## What your membership means
HomeBridge is owned by its members and run on the principle of one member, one vote. The cooperative is managed day to day by {{Manager}}, our appointed manager, under the oversight of the Governing Board and the Supervisory Committee.

## Your next steps
1. Read the attached Member Handbook.
2. Sign and return the attached Member Declaration and Nominee Forms by **{{ReturnBy}}**.
3. Set up your monthly contribution of at least **{{Minimum}}**, held as shares in your name, using the attached Contribution and Payment Guide.
4. {{PortalStep}}
5. Join the members' WhatsApp group for news and meeting updates: https://chat.whatsapp.com/BcBSx4iq9hdAgbBB3t3dI3

{{BUTTON}}

Always use **{{MemberNo}}** as your payment reference. HomeBridge will never ask you to pay into a personal account. If anyone does, do not pay, and contact us immediately.

## Upcoming: first AGM and official launch
Our first Annual General Meeting and official launch take place in the first week of December 2026. Formal notice with the date, venue and joining link will follow. As a member, you are entitled to attend, speak and vote.

Welcome to the HomeBridge family. Together, we are building a bridge between home and abroad.

Yours sincerely,
**Dr Victor Evbuomwan**
Chairman and Initiator, HomeBridge Cooperative, on behalf of the Governing Board

HomeBridge Cooperative · Managed by {{Manager}}
4 Eregbowa Street, off Trinity Road, Ugbor Quarters, Benin City, Edo State`,
  },
  D: {
    subject: "Your HomeBridge application ({{ApplicationRef}})",
    body: `Dear {{FirstName}},

Thank you for your interest in HomeBridge Cooperative. After reviewing your application, we are unable to approve your membership at this time. {{Reason}}

As stated when you applied, the joining (registration) fee is non-refundable.

If you have questions about this decision, please reply quoting **{{ApplicationRef}}**.

Kind regards,
HomeBridge Membership Team`,
  },
  E: {
    subject: "Reminder: please return your HomeBridge forms ({{MemberNo}})",
    body: `Dear {{FirstName}},

We have not yet received your signed **{{MissingForms}}**. Please complete and return it by **{{ReturnBy}}** so your membership record is complete.

You can sign online in your HomeBridge account in a few minutes — no printing needed. Copies were also attached to your welcome email.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  F: {
    subject: "Your HomeBridge contribution for {{Month}} ({{MemberNo}})",
    body: `Dear {{FirstName}},

Our records show we have not yet received your minimum monthly contribution of **{{Minimum}}** for **{{Month}}**. {{PaidNote}}

If you have already paid, thank you, and please reply with the date and bank reference so we can match it. Otherwise, please pay into the cooperative's account, quoting your membership number **{{MemberNo}}** as the reference. The account details are in the Contribution and Payment Guide in your welcome pack.

You can see every contribution we have recorded for you in your account.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  G: {
    subject: "Your HomeBridge contribution for {{Month}} is due ({{MemberNo}})",
    body: `Dear {{FirstName}},

Your monthly contribution of at least **{{Minimum}}** for **{{Month}}** is now due. Please pay by **{{DueBy}}**.

Pay into the cooperative's account, quoting your membership number **{{MemberNo}}** as the reference. The account details are in the Contribution and Payment Guide in your welcome pack. {{PaidNote}}

{{BUTTON}}

HomeBridge will never ask you to pay into a personal account.

Thank you,
HomeBridge Membership Team`,
  },
  H: {
    subject: "Reminder: your HomeBridge contribution for {{Month}} ({{MemberNo}})",
    body: `Dear {{FirstName}},

A friendly reminder that we have not yet received your contribution of at least **{{Minimum}}** for **{{Month}}**. {{PaidNote}}

Please pay by **{{DueBy}}**, quoting your membership number **{{MemberNo}}** as the reference. If you have already paid, thank you: it may not have reached our account yet.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  I: {
    subject: "Today is the last day to pay your {{Month}} contribution ({{MemberNo}})",
    body: `Dear {{FirstName}},

Today, **{{DueBy}}**, is the last day to pay your contribution of at least **{{Minimum}}** for **{{Month}}** on time. {{PaidNote}}

Please pay today, quoting your membership number **{{MemberNo}}** as the reference.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  J: {
    subject: "Second notice: your {{Month}} contribution is overdue ({{MemberNo}})",
    body: `Dear {{FirstName}},

This is a second notice. Your contribution of at least **{{Minimum}}** for **{{Month}}** is still overdue. {{PaidNote}}

Please pay as soon as you can, quoting your membership number **{{MemberNo}}** as the reference. If something is making it hard to pay, please reply and tell us. Your zonal coordinator may also call you to help.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  K: {
    subject: "Important: {{MonthsBehind}} months of HomeBridge contributions unpaid ({{MemberNo}})",
    body: `Dear {{FirstName}},

Our records show that your minimum monthly contribution has not been received for **{{MonthsBehind}} months in a row**: {{ShortMonths}}.

{{Consequence}}

Please pay what is due, quoting your membership number **{{MemberNo}}** as the reference, or reply to explain your situation. You can see every contribution we have recorded for you in your account.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  L: {
    subject: "Your proof of payment for {{Month}} ({{MemberNo}})",
    body: `Dear {{FirstName}},

Thank you for sending proof of your payment of **{{Amount}}** for **{{Month}}**. We were not able to accept it:

{{Reason}}

Please check the details and send it again from your account, or reply to this email if you think we have made a mistake.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  M: {
    subject: "Your HomeBridge statement for {{Month}} ({{MemberNo}})",
    body: `Dear {{FirstName}},

Your statement for **{{Month}}** is attached.

- Received in {{Month}}: **{{MonthTotal}}**
- Total contributed to date: **{{TotalToDate}}**

You can download a statement for any period from your account at any time.

{{BUTTON}}

Thank you for being part of HomeBridge,
HomeBridge Membership Team`,
  },
  N: {
    subject: "Your HomeBridge annual statement for {{Year}} ({{MemberNo}})",
    body: `Dear {{FirstName}},

Your annual statement for **{{Year}}** is attached, ahead of the Annual General Meeting.

- Received in {{Year}}: **{{YearTotal}}**
- Total contributed to date: **{{TotalToDate}}**

Please check it, and reply if anything looks wrong.

{{BUTTON}}

Thank you for being part of HomeBridge,
HomeBridge Membership Team`,
  },
  O: {
    subject: "Your HomeBridge payment holiday is approved ({{MemberNo}})",
    body: `Dear {{FirstName}},

Your payment holiday for **{{Months}}** has been approved. You do not need to pay your monthly contribution for those months, and you will not receive reminders for them. {{Note}}

Your contributions start again the month after the holiday ends.

{{BUTTON}}

Kind regards,
HomeBridge Membership Team`,
  },
  P: {
    subject: "Your HomeBridge payment holiday request ({{MemberNo}})",
    body: `Dear {{FirstName}},

We are not able to approve your payment holiday for **{{Months}}** at this time.

{{Note}}

If your situation changes, or you would like to talk about it, please reply to this email.

{{BUTTON}}

Kind regards,
HomeBridge Membership Team`,
  },
  Q: {
    subject: "{{Subject}}",
    body: `Dear {{FirstName}},

{{Message}}

HomeBridge Cooperative
Membership number: {{MemberNo}}`,
  },
  R: {
    subject: "HomeBridge vote now open: {{Motion}}",
    body: `Dear {{FirstName}},

A vote is now open to all HomeBridge members on this motion:

**{{Motion}}**

{{MOTION_DETAILS}}

Please sign in to your account to vote For, Against or Abstain. Each member has one vote, and it cannot be changed once cast. If you cannot vote yourself, you can give your proxy to another member on the same page.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
  S: {
    subject: "Notice of the HomeBridge Annual General Meeting: {{MeetingDate}}",
    body: `Dear {{FirstName}},

This is formal notice of the **HomeBridge Cooperative Annual General Meeting**.

- **Date:** {{MeetingDate}}
- **Place:** {{Place}}

## Agenda

{{AGENDA}}

Every member may attend and vote. Please let us know in your account whether you will come. If you cannot attend, you can give your proxy to another member, and votes on motions can also be cast online in your account once they open.

{{BUTTON}}

Thank you,
HomeBridge Membership Team`,
  },
};

// ---------- Stored templates ----------

const settingKey = (key: TemplateKey) => `email_template_${key}`;

/** The template in use: the office's saved version, or the default. Never throws. */
export async function getTemplate(key: TemplateKey): Promise<Template & { isDefault: boolean }> {
  try {
    const saved = await getSetting<Template | null>(settingKey(key), null);
    if (saved && typeof saved.subject === "string" && typeof saved.body === "string") return { ...saved, isDefault: false };
  } catch {
    // A database problem must never stop an email going: fall back to the default wording.
  }
  return { ...DEFAULT_TEMPLATES[key], isDefault: true };
}

export const SUBJECT_MAX = 200;
export const BODY_MAX = 20_000;

/** What would stop a template being saved, or null if it is fine. */
export function templateProblem(key: TemplateKey, t: Template): string | null {
  if (!t.subject.trim()) return "The subject cannot be empty.";
  if (!t.body.trim()) return "The message cannot be empty.";
  if (t.subject.length > SUBJECT_MAX) return `The subject is longer than ${SUBJECT_MAX} characters.`;
  if (t.body.length > BODY_MAX) return "The message is too long.";
  const need = TEMPLATE_INFO[key].mustInclude;
  if (need.length && !need.some((n) => t.subject.includes(n) || t.body.includes(n))) {
    return `The email must include ${need.join(" or ")}, or it would not do its job.`;
  }
  const known = new Set([...TEMPLATE_INFO[key].placeholders.map((p) => p.name), ...TEMPLATE_INFO[key].blocks.map((b) => b.name)]);
  const unknown = [...`${t.subject}\n${t.body}`.matchAll(/\{\{\s*([A-Za-z_]+)\s*\}\}/g)].map((m) => m[1]).filter((n) => !known.has(n));
  if (unknown.length) return `Unknown placeholder: {{${unknown[0]}}}. Use one from the list.`;
  return null;
}

export async function saveTemplate(key: TemplateKey, t: Template, actor: string) {
  await setSetting(settingKey(key), { subject: t.subject.trim(), body: t.body.replace(/\r\n/g, "\n").trim() }, actor, `Email template ${TEMPLATE_INFO[key].name} updated`);
}

export async function resetTemplate(key: TemplateKey, actor: string) {
  await setSetting(settingKey(key), null, actor, `Email template ${TEMPLATE_INFO[key].name} reset to the default wording`);
}

// ---------- Rendering ----------

export type Block = { html: string; text: string };

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Escapes the office's text, then applies **bold** and fills placeholders with escaped values. */
function inlineHtml(text: string, vars: Record<string, string>): string {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\{\{\s*([A-Za-z]+)\s*\}\}/g, (_, n: string) => esc(vars[n] ?? ""));
}

function inlineText(text: string, vars: Record<string, string>): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\{\{\s*([A-Za-z]+)\s*\}\}/g, (_, n: string) => vars[n] ?? "");
}

const P = "margin:0 0 16px;font-size:15px;line-height:1.6";

function renderBlock(lines: string[], vars: Record<string, string>, html: string[], text: string[]) {
  if (!lines.length) return;
  if (lines[0].startsWith("## ")) {
    const title = lines[0].slice(3).trim();
    html.push(`<h2 style="margin:4px 0 8px;font-size:17px;color:#17452F">${inlineHtml(title, vars)}</h2>`);
    text.push(inlineText(title, vars).toUpperCase());
    renderBlock(lines.slice(1), vars, html, text);
    return;
  }
  if (lines.every((l) => /^-\s+/.test(l))) {
    const items = lines.map((l) => l.replace(/^-\s+/, ""));
    html.push(`<ul style="margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.7">${items.map((i) => `<li>${inlineHtml(i, vars)}</li>`).join("")}</ul>`);
    text.push(items.map((i) => `- ${inlineText(i, vars)}`).join("\n"));
    return;
  }
  if (lines.every((l) => /^\d+\.\s+/.test(l))) {
    const items = lines.map((l) => l.replace(/^\d+\.\s+/, ""));
    html.push(`<ol style="margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.7">${items.map((i) => `<li>${inlineHtml(i, vars)}</li>`).join("")}</ol>`);
    text.push(items.map((i, n) => `${n + 1}. ${inlineText(i, vars)}`).join("\n"));
    return;
  }
  const plain = lines.map((l) => inlineText(l, vars));
  if (!plain.join("").trim()) return; // a paragraph that was only an empty placeholder
  html.push(`<p style="${P}">${lines.map((l) => inlineHtml(l, vars)).join("<br>")}</p>`);
  text.push(plain.join("\n"));
}

/** Turns a template into the subject, plain-text and HTML versions of one email. */
export function renderEmail(t: Template, vars: Record<string, string>, blocks: Record<string, Block | undefined> = {}) {
  const html: string[] = [];
  const text: string[] = [];
  for (const para of t.body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = para.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
    if (!lines.length) continue;
    const only = lines.length === 1 ? lines[0].trim().match(/^\{\{\s*([A-Z_]+)\s*\}\}$/) : null;
    if (only) {
      const b = blocks[only[1]];
      if (b) {
        html.push(b.html);
        text.push(b.text);
      }
      continue;
    }
    renderBlock(lines, vars, html, text);
  }

  return {
    subject: inlineText(t.subject, vars).replace(/\s+/g, " ").trim(),
    text: [MOTTO, "", ...text.flatMap((t) => [t, ""])].join("\n").trim(),
    html: `<!doctype html>
<html><body style="margin:0;padding:24px 12px;background:#F3F1EA;font-family:ui-sans-serif,system-ui,'Segoe UI',Arial,sans-serif;color:#1A1D1A">
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:0 auto;background:#FFFDF7;border-radius:14px;border:1px solid #E2DED2">
    <tr><td style="padding:28px">
      <p style="margin:0 0 18px;font-size:12px;font-weight:700;letter-spacing:.06em;color:#C9A227">${esc(MOTTO)}</p>
      ${html.join("\n      ")}
    </td></tr>
  </table>
</body></html>`,
  };
}

/** Renders the template the office has saved (or the default) for one email. */
export async function renderTemplate(key: TemplateKey, vars: Record<string, string>, blocks: Record<string, Block | undefined> = {}) {
  return renderEmail(await getTemplate(key), vars, blocks);
}

// ---------- Ready-made blocks ----------

export function highlightBox(label: string, value: string): Block {
  return {
    html: `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 16px;background:#F3F1EA;border-radius:8px"><tr><td style="padding:16px;text-align:center"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6B6A61">${esc(label)}</div><div style="font-size:22px;font-weight:700;letter-spacing:.04em;margin-top:4px">${esc(value)}</div></td></tr></table>`,
    text: `${label}: ${value}`,
  };
}

/** One agenda item per line, shown as a numbered list. */
export function agendaBlock(value: string): Block {
  const items = value
    .split("\n")
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean);
  return {
    html: `<ol style="margin:0 0 18px;padding-left:22px;font-size:15px;line-height:1.7">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>`,
    text: items.map((i, n) => `${n + 1}. ${i}`).join("\n"),
  };
}

export function quoteBox(value: string): Block {
  return {
    html: `<p style="margin:0 0 16px;padding:12px 14px;background:#F3F1EA;border-radius:8px;font-size:15px;line-height:1.6">${esc(value)}</p>`,
    text: value,
  };
}

export function buttonBlock(label: string, url: string): Block {
  return {
    html: `<p style="margin:0 0 18px"><a href="${esc(url)}" style="display:inline-block;background:#17452F;color:#FFFDF7;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:999px">${esc(label)}</a></p>`,
    text: `${label}: ${url}`,
  };
}

export function detailsTable(rows: [string, string][]): Block {
  return {
    html: `<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:14px">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #ECE6D3;color:#5E6862">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #ECE6D3;font-weight:600;text-align:right">${esc(v)}</td></tr>`,
      )
      .join("")}</table>`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
  };
}

/** The sample values and blocks used by the preview in Settings. */
export function sampleFor(key: TemplateKey): { vars: Record<string, string>; blocks: Record<string, Block> } {
  const vars = Object.fromEntries(TEMPLATE_INFO[key].placeholders.map((p) => [p.name, p.sample]));
  const blocks: Record<string, Block> = {
    REFERENCE_BOX: highlightBox("Your application reference", vars.ApplicationRef ?? ""),
    NEEDED_BOX: quoteBox(vars.Needed ?? ""),
    AGENDA: agendaBlock("Welcome and apologies\nAdopt the bye-laws\nElect the Board\nApprove the 2027 budget\nAny other business"),
    MOTION_DETAILS: quoteBox("The budget sets out running costs and the first two projects for 2027. Full papers are in your account."),
    BUTTON: buttonBlock(
      key === "B"
        ? "Respond in your account"
        : key === "E"
          ? "Sign your forms"
          : ["F", "G", "H", "I", "J", "K", "L", "M", "N"].includes(key)
            ? "See your contributions"
            : key === "O" || key === "P"
              ? "Open your account"
              : key === "R"
                ? "Vote in your account"
                : key === "S"
                  ? "See the meeting and reply"
                  : "Open the member portal",
      vars.AccountLink ?? vars.PortalLink ?? "#",
    ),
    DETAILS: detailsTable([
      ["Member name", vars.FullName ?? ""],
      ["Membership number", vars.MemberNo ?? ""],
      ["Membership category", `${vars.Category ?? ""} member`],
      ["Zone / Chapter", vars.Chapter ?? ""],
      ["Date admitted", vars.DateAdmitted ?? ""],
      ["Joining fee receipt", vars.ReceiptNo ?? ""],
    ]),
  };
  return { vars, blocks };
}
