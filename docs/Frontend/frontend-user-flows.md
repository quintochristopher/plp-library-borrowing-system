# PLBS Frontend User Flows

Use the same physical title across the borrower, librarian, and administrator accounts to see how a request becomes a loan, a return, and finally a report entry. Start with active accounts and a title with an available copy.

## Borrower

| Start | What to do | Expected result |
| --- | --- | --- |
| **Dashboard → Catalog** | Search for a title and open its details. Choose **Request physical copy** and confirm. | The request appears as **Pending** in **My Requests**. |
| **My Requests** | Check the request after staff review. If it is approved, check the pickup deadline. After staff release the copy, open **Borrowing history** to check the loan and due date. | Approval reserves a copy. Release starts the loan. After staff record the return, the history shows the completed loan. |
| **Catalog → Digital title** | Choose **Request digital access**. Check **My Requests → Digital Requests** for the decision. Once approved, return to the title and select **View PDF**. | The borrower can read the PDF during the viewing period granted by staff. |
| **Notification bell** | Check request updates, due dates, physical returns, and digital access alerts. Select **Full notifications** for older activity or **Clear notifications** to tidy the compact view. | The expanded pane shows recent activity for the last 30 days, including cleared items. Active due and expiry reminders stay visible when clearing the compact view. |

## Librarian

| Start | What to do | Expected result |
| --- | --- | --- |
| **Borrowing Requests** | Find the pending physical request by borrower or title. Select **Approve** and confirm. | The request becomes **Approved**, the copy is reserved, and the request appears in **Ready for Release**. |
| **Circulation → Ready for Release** | Confirm the accession number and release the copy when the borrower picks it up. | The request becomes **Released**. The loan records a due date and the copy becomes **Borrowed**. |
| **Circulation → Record Returns** | Find the active loan, select the book condition, and submit the return. | The loan leaves the active queue. A copy returned in **Good** condition becomes **Available** again. |
| **Inventory** | Search for the title or accession number and check the physical copy. | The current status reflects the recorded return. |
| **Digital Borrowing → Borrowing Requests** | Open a pending digital request. Choose an access duration before approving, or reject the request. | Approval starts temporary PDF viewing access. The borrower can check the result in **Digital Requests**. |

## Administrator

| Start | What to do | Expected result |
| --- | --- | --- |
| **Borrowing Reports** | Select dates that include the release and return. Find the same book in **Activity by title**. Select **Generate Report → Preview PDF** or **Download PDF**. | The report shows releases and returns for the selected dates. The PDF includes all matching rows. Current outstanding and overdue counts are shown separately from period totals. |
| **Inventory Reports** | Filter by title, category, or copy status. Open **Generate Report** to preview or download the result. | The report shows current physical copy counts for matching titles. Selecting a copy status finds titles with a copy in that status, and the totals still count all copies for those titles. |
| **Accounts → Data change requests** | Open a pending profile change, compare the current and proposed values, then approve it or reject it with a reason. | Approval applies the requested change. Rejection records the review decision. |
| **Manage Books** | Open an existing title to edit its catalog information or select the add-book action to create one. | The saved title details appear in the catalog according to its availability and archive state. |
| **Digital Borrowing → Usage Analytics** | Apply the analytics filters and select **Generate Report** when you need a PDF. | Staff can review digital resource activity and preview or download a report. This screen is also available to librarians. |

See [Frontend Architecture](frontend-architecture.md) for the pages, components, and data behind these flows. For a timed librarian and administrator demo, use the [three-to-five-minute presentation guide](../user-flow-presentation.md).
