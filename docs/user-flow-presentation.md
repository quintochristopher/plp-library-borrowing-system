# PLBS Librarian and Administrator User Flow Presentation

Use one physical book to connect the librarian’s daily work with the administrator’s oversight. At each step, say which account is open, what you are doing, and what changes in the system.

## Opening script

> I’ll show two staff accounts in PLBS. The librarian handles requests, pickup, returns, and physical inventory. The administrator reviews library activity and manages accounts. I’ll follow a single book through circulation, then show its activity in the administrator’s reports.

**Starting point.** Prepare a pending request before the presentation. Start the live demo with the Librarian account.

## Prepare before presenting

- Open active Librarian and Administrator sessions in separate browser profiles or private sessions. Identify the account out loud when you switch.
- Use a demo title with a pending request and an available physical copy. Write down the title, requester’s demo name, and accession number so you can locate the same record at every step.
- Rehearse with a separate request so the live example still starts in the pending queue. If you plan to show **Data change requests**, prepare a sample pending change.
- Prepare screenshots of one pending request, one approved request, one active loan, and one completed return. Keep an example PDF report ready in case the live demo stalls. Use demo data in all screenshots.

## Live demo

The suggested timing is about eight minutes. If time is short, show the librarian’s request-to-return workflow and one admin report.

| Time | Role and screen | What to do and say | What the audience should see |
| --- | --- | --- | --- |
| 0:00–0:45 | Librarian → Dashboard | Introduce the two accounts and name the demo title. Use one dashboard count as a starting point, then open **Borrowing Requests**. | The dashboard points staff to work they can act on. |
| 0:45–2:00 | Librarian → Borrowing Requests | Find the pending request, choose **Approve**, and confirm. Say, “Approval reserves a copy for pickup. The loan begins when staff hand it over.” | The request becomes **Approved** and the selected copy becomes **Reserved**. |
| 2:00–3:00 | Librarian → Circulation → Ready for Release | Open the approved request, verify the accession number, and confirm release. Point out the due date on the active loan. | The request is **Released** and the copy is **Borrowed**. |
| 3:00–4:15 | Librarian → Circulation → Record Returns | Find the active loan, select **Good** as the condition, and submit. Say, “Recording the return closes the loan and makes this copy available again.” | The loan leaves the active return queue. |
| 4:15–5:00 | Librarian → Physical copy inventory | Look up the same title and point out the accession number and available status. | The copy’s current inventory status reflects the return. |
| 5:00–6:00 | Administrator → Dashboard → Accounts | Announce the account switch. Briefly show the admin dashboard, then open **Accounts → Data change requests**. If a sample request is available, show how the administrator reviews the proposed change before deciding. | The administrator can review account changes through a dedicated queue. |
| 6:00–7:30 | Administrator → Borrowing Reports | Apply a date range that includes the demo. Find the book’s release and return activity, then choose **Generate Report → Preview PDF**. Say, “These are release and return counts for the selected period. The outstanding and overdue counts describe current loans.” | The matching title shows the recorded activity, and the PDF uses the applied filters. |
| 7:30–8:00 | Administrator → Inventory Reports or closing | If time permits, show the same title’s current copy totals in Inventory Reports. Then recap what each staff account did. | The audience sees how circulation activity connects to administrative reporting. |

## Short script for each step

Say each line while the matching screen is visible. Pause briefly after approval, release, and return so the audience can see the status change.

### Librarian account

1. **Dashboard.** “I’m signed in as the librarian. I’ll open Borrowing Requests to see what needs review.”
2. **Borrowing Requests.** “This request is pending. When I approve it, the system reserves a copy for pickup.”
3. **Ready for Release.** “I’ll check the accession number to make sure I’m handing out the right copy. When I confirm release, the system records the loan and its due date.”
4. **Record Returns.** “I’ve found the active loan. I’ll mark the copy as returned in good condition so it can be borrowed again.”
5. **Physical copy inventory.** “Here’s the same copy in inventory. Its status is Available again.”

### Switch to the Administrator account

> “That completes the librarian’s workflow. We approved the request, released the copy, and recorded its return. Now I’ll switch to the administrator account to show how that same activity appears in the reports.”

### Administrator account

1. **Dashboard.** “I’m switching to the administrator account. From here, I can open account management and library reports.”
2. **Data change requests.** “This queue shows requests to update account details. I can review the proposed changes before deciding whether to approve them.”
3. **Borrowing Reports.** “I’ll select the date range for our demo. Here are the release and return counts for the same book.”
4. **PDF preview.** “I’ll choose Generate Report, then Preview PDF. The PDF includes all rows that match the filters I applied.”
5. **Inventory Reports, if time allows.** “I’ll look up the same title in Inventory Reports to show how many physical copies it has and their current statuses.”

## Keep the three records clear

The **request** tracks what the borrower asked for. The **physical copy** is the specific item identified by its accession number. The **loan** is created when staff release that copy.

| Step | Request | Physical copy | Loan |
| --- | --- | --- | --- |
| Before staff review | Pending | Available | None |
| Approve | Approved | Reserved | None |
| Release | Released | Borrowed | Active, with a due date |
| Return in good condition | Released | Available again | Returned |

If someone asks why a request still says **Released** after a return, point to the loan or history record. That is where PLBS records the return and its condition.

## Optional screens

- **Inventory Reports.** Search for the same title and show its current copy breakdown. Use this to explain the difference between borrowing activity during a period and the current state of physical copies.
- **Digital Analytics.** Use this only if the panel asks about digital resources. Explain that views and downloads are tracked separately from physical checkout and return.
- **Exception handling.** If asked about damaged or lost books, explain that staff record the condition during return and PLBS updates the copy’s status. Keep the live example on the Good path so the audience sees the complete cycle.

## If the live demo stalls

1. Say which result you expected and name the last successful step.
2. Check the account role, active filters, and exact title or accession number once. For a missing approval, confirm that you are viewing the pending queue. For a missing report entry, check the date range.
3. If the issue persists, switch to the matching screenshot and continue the same story. Use the prepared PDF if the preview is slow.

## Closing script

> The librarian processed the request, handed out the copy, and recorded its return. The administrator reviewed the account-change queue and opened a report showing the circulation activity. The same loan and inventory records connect what both accounts see.

For details behind the demo, see [Frontend Architecture](frontend-architecture.md#worked-example-request-approve-release-and-return-a-book) and the [System Design Document](plbs-system-design-document.md).
