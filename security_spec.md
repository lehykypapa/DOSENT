# Security Specification: 우리가 만드는 박물관 (AR 유물 도슨트)

## 1. Data Invariants
1. **Museum Ownership**: A museum document (`/museums/{museumId}`) must always have `ownerId == request.auth.uid`, valid `id == museumId`, and verified auth (`request.auth.token.email_verified == true`) upon creation. `ownerId` and `createdAt` are immutable after creation.
2. **Exhibit Integrity**: Every exhibit (`/museums/{museumId}/exhibits/{exhibitId}`) must reference an existing parent museum, have `museumId == museumId`, `ownerId == parent.ownerId`, and can only be created/updated/deleted by the museum owner.
3. **Published Visibility**: Only museums with `isPublished == true` (and their exhibits with `isPublished == true`) can be read by non-owners. Drafts (`isPublished == false`) are strictly private to `ownerId`.
4. **Guestbook Integrity**: Visitor notes (`/museums/{museumId}/guestbook/{noteId}`) can only be posted on published museums by verified authenticated users with `authorId == request.auth.uid`, immutable `createdAt == request.time`, and bounded message sizes.
5. **No Oversized Payloads / ID Poisoning**: Every ID matches `^[a-zA-Z0-9_\\-]+$` with max length 128; every string and audio base64 string has strict `.size()` bounds.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Museum Create**: `{ id: "m1", ownerId: "anon", ... }` without auth -> DENIED.
2. **Identity Spoofing on Create**: User A tries creating `/museums/m1` with `ownerId: "userB"` -> DENIED.
3. **Unverified Email Create**: Auth user with `email_verified: false` creates `/museums/m1` -> DENIED.
4. **ID Poisoning**: Document ID with 200 chars or `/../` -> DENIED by `isValidId()`.
5. **Shadow Field Injection on Museum**: Create `/museums/m1` with extra field `isFeatured: true` -> DENIED by `keys().hasOnly(...)`.
6. **Temporal Forgery**: Create `/museums/m1` with past `createdAt` (`!= request.time`) -> DENIED.
7. **Immutable Owner Tampering**: Update `/museums/m1` changing `ownerId` or `createdAt` -> DENIED.
8. **Cross-Tenant Exhibit Write**: User B tries creating `/museums/m1/exhibits/e1` where `m1.ownerId == userA` -> DENIED.
9. **Oversized Audio Base64 Bomb**: Exhibit `recordedAudioBase64` exceeding 350,000 chars -> DENIED.
10. **Draft Snooping**: User B tries reading `/museums/m1` or listing exhibits when `isPublished == false` -> DENIED.
11. **Guestbook on Unpublished Museum**: User B posts guestbook note to draft museum -> DENIED.
12. **Guestbook Author Spoofing / Immutability Bypass**: User B posts note with `authorId: "userA"` or edits another user's note -> DENIED.
