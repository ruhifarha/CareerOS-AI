# CareerOS Firestore Security Specification (11-Collection Architecture)

## 1. Master Data Invariants
1. **Student Ownership Root (`Students`)**: Every student document at `/Students/{studentId}` is strictly owned by `request.auth.uid == studentId` and must carry `uid == request.auth.uid`. Private fields (`email`, `name`, `selectedCareer`) are never readable or listable by other users.
2. **Dependent Collection Master Gate**: Every document in `StudentProfiles`, `CareerAssessments`, `CareerRecommendations`, `CareerRoadmaps`, `Skills`, `LearningPlans`, `Projects`, `Opportunities`, `Applications`, and `ChatHistory` must have `uid == request.auth.uid` AND an existing parent `/Students/$(incoming().uid)` document at creation time (`hasParentStudent`).
3. **Query Enforcer (No Client Delegation)**: Every `allow list` rule across all 11 collections explicitly enforces `isSignedIn() && resource.data.uid == request.auth.uid` so cross-user list queries or unfiltered collection scans fail at the rules layer.
4. **Action-Based Updates & Immutability**: Updates wrap `isValid[Entity](incoming())`, lock `uid` and `createdAt` as immutable, require `updatedAt == request.time`, and restrict mutations via `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
5. **Bounded Payloads & Safe URLs**: All strings and arrays enforce explicit `.size()` upper bounds, chat messages are immutable (`allow update: if false`), opportunity/application URLs enforce `^https?://.+`, and application status transitions validate against the strict enum (`Planned`, `Applied`, `Interviewing`, `Offer`, `Rejected`).

## 2. Adversarial "Dirty Dozen" Payloads
1. **Cross-User Student Read**: `studentB` attempts `get /Students/studentA` -> `PERMISSION_DENIED`.
2. **Unauthenticated Collection Scan**: `null` attempts `list /StudentProfiles` -> `PERMISSION_DENIED`.
3. **Cross-User List Query Bypass**: `studentB` attempts `list /CareerAssessments` without `uid == studentB` -> `PERMISSION_DENIED`.
4. **UID Spoofing on Profile Create**: `studentB` attempts `create /StudentProfiles/studentB` with `{ uid: 'studentA' }` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `studentA` attempts `create /Students/studentA` with `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
6. **Immutable Field Tampering**: `studentA` attempts `update /Applications/app1` modifying `uid` or `createdAt` -> `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: `studentA` attempts `create /ChatHistory/msg1` with a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Orphaned Dependent Record**: Unregistered `studentNew` (no `/Students/studentNew` doc) attempts `create /CareerRoadmaps/studentNew` -> `PERMISSION_DENIED`.
9. **Unsafe URL Scheme Injection**: `studentA` attempts `create /Opportunities/opp1` with `applicationUrl: 'javascript:alert(1)'` -> `PERMISSION_DENIED`.
10. **Invalid Application Status Injection**: `studentA` attempts `create /Applications/app1` with `status: 'HiredByAdmin'` -> `PERMISSION_DENIED`.
11. **Chat History Tampering**: `studentA` attempts `update /ChatHistory/msg1` to rewrite past assistant responses -> `PERMISSION_DENIED`.
12. **Oversized Resource Poisoning**: `studentA` attempts `create /StudentProfiles/bad$id!` or `careerGoals` > 1000 chars -> `PERMISSION_DENIED`.
