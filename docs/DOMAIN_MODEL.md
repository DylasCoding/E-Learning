# Data ownership and lifecycle

```mermaid
erDiagram
 School ||--o{ User : affiliation
 User ||--o{ Session : rotates
 User ||--o{ Challenge : verifies
 User ||--o{ Class : teaches
 Class ||--o{ Enrollment : admits
 User ||--o{ Enrollment : requests
 Class ||--o{ Announcement : posts
 Announcement ||--o{ Comment : collects
 Class ||--o{ Chapter : orders
 Chapter ||--o{ Lesson : publishes
 Lesson ||--o{ Progress : tracks
 Lesson ||--o{ Note : private
 Class ||--o{ Assignment : sets
 Assignment ||--o{ Target : restricts
 Assignment ||--o{ Submission : receives
 Submission ||--o{ Grade : revises
 Assignment ||--o{ Attempt : snapshots
 Class ||--o{ Meeting : schedules
 Meeting ||--o{ Attendance : records
 Meeting ||--o{ Leave : decides
 Class ||--o{ Conversation : scopes
 Conversation ||--o{ Participant : cursor
 Conversation ||--o{ Message : persists
 Lesson ||--o{ Question : discusses
 Question ||--o{ Answer : receives
 Answer ||--o{ Vote : counts
 User ||--o{ Notification : reads
 User ||--o{ Device : registers
 User ||--o{ Event : organizes
 User ||--o{ Attachment : uploads
```

|Resource|Student|Lecturer|
|---|---|---|
|Account|Own verified account only|Same, provisioned outside public signup|
|Class|Request by code, leave, active members read|Owner edits, approves, archives|
|Content|Published and targeted only, own notes and progress|Owner writes, previews drafts|
|Assessment|Own submissions, released results|Owner targets roster, grades and releases|
|Attendance|Own marks and requests|Owner bulk marks roster and decides|
|Community|Current members, participants for chat|Same plus class moderation|
|Reports|Own published metrics|Owner aggregate and export|

Archived classes remain readable without academic writes. Unique class/student enrollment preserves history after leave. Only approved schools may be linked. Manual names are requests, never an authority. Account closure retains academic history pending owner retention review.

```mermaid
flowchart LR
  join --> pending --> active --> left --> pending
  pending --> rejected --> pending
  draft --> scheduled --> published
  draft --> published
  published --> open --> due
  open --> submitted --> gradedDraft --> released
  submitted --> returned --> resubmitted
  started --> answered --> finalized
  started --> expired --> finalized
  requested --> approved --> excused
  requested --> cancelled
  requested --> denied
```

One class per lesson or assignment. Empty target set means all active students. Server checks time, explicit late and resubmission policy. Preserve attempts. Snapshot quiz keys, grade exact sets and trimmed case-folded short text. Limit attempts and release results separately from keys. Approved leave marks excused unless already present/late. One attendance mark per meeting/student. Per-user votes, read cursors, notifications. Disabled group chat prevents sends. Private offline files expire and are cleared on logout. Reports use published grades. Flag mean below 5/10 or at least two absences. First completion earns a learning badge. Missing metrics stay empty.
