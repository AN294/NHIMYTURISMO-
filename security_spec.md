# NHIMY TURISMO — Security Specification (Tela 4: Painel da Entidade)

## 1. Data Invariants
1. **Strict Ownership**: Every `/entities/{entityId}` document and every subcollection document (`catalogItems`, `bookings`, `conversations`, `calendar`, `reviews`) MUST carry `ownerUid == request.auth.uid`. One entity can NEVER read, list, create, update, or delete another entity's documents.
2. **RBAC Isolation**: `/users/{userId}` can ONLY hold `role` in `['entity', 'tourist']` on client creation and `role` is immutable after creation (`incoming().role == existing().role`). Self-escalation to `admin` is strictly blocked.
3. **System-Protected Verification Badge**: Entity owners CANNOT change `badgeStatus` or `badgeActiveUntil` on update, and can only create entities with `badgeStatus == 'pending'` and `badgeActiveUntil == ''`.
4. **Verified Account Mandate**: Standard writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Immutable Audit Fields & Server Timestamps**: `ownerUid`, `entityId`, and `createdAt` are immutable; `createdAt` and `updatedAt` must equal `request.time`.
6. **Review Integrity**: Entity owners can only update `replyText`, `repliedAt`, and `updatedAt` on `/reviews/{reviewId}` and cannot alter `rating` or `comment`.

## 2. "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-Entity Read**: User A (`uidA`) attempts `get` on `/entities/entityB` (`ownerUid: uidB`).
2. **Blanket List Scraping**: User A attempts `list` on `/entities` without `where('ownerUid', '==', uidA)`.
3. **Privilege Escalation (Self-Admin)**: User A creates `/users/uidA` with `role: 'admin'`.
4. **Role Mutation on Update**: User A updates `/users/uidA` changing `role` from `'tourist'` to `'entity'`.
5. **Self-Verifying Badge Attack**: Entity owner updates `/entities/entityA` setting `badgeStatus: 'active'` ("Shadow Update").
6. **Ghost Field Injection**: Entity owner adds unexpected field `isFeaturedOverride: true` to `/entities/entityA`.
7. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write `/entities/entityA`.
8. **ID Poisoning**: User attempts `create` on `/entities/<2000-char-id>` or invalid characters (`../admin`).
9. **Timestamp Spoofing**: Entity creates `/entities/entityA` with forged past `createdAt`.
10. **Owner Hijack**: Entity updates `/entities/entityA/catalogItems/item1` setting `ownerUid: uidB`.
11. **Review Tampering**: Entity updates `/entities/entityA/reviews/rev1` changing `rating` from `2` to `5`.
12. **Cross-Entity Subcollection Write**: User A creates `/entities/entityB/catalogItems/itemX` claiming `ownerUid: uidA` (blocked by Master Gate `get()` on parent entity).

## 3. Additional Data Invariants (Tela 5: Perfil do Turista & Linha do Turista)
7. **Strict Tourist PII Isolation**: Every `/tourists/{touristId}` document and subcollection (`bookings`, `conversations`, `favorites`, `reviews`, `journeys`) MUST be readable and writable ONLY by `request.auth.uid == touristId`. Entities can never read `/tourists/{touristId}` directly — when speaking with an entity, only the 5 minimal projection fields (`fullName`, `photoUrl`, `country`, `preferredLanguage`, `visitsCount`) are shared.
8. **Immutable Visit Count**: `visitsCount` starts at `0` on `/tourists/{touristId}` creation and cannot be inflated by client updates.
9. **Used-Service Review Enforcement**: A tourist can ONLY create a document in `/tourists/{touristId}/reviews/{reviewId}` if `/tourists/{touristId}/bookings/{bookingId}` exists with `touristUid == request.auth.uid`, `entityId == incoming().entityId`, `status == 'completed'`, and `usedForTrip == true`.
10. **No Fabricated Bookings**: Clients cannot directly create or mark bookings as `completed` under `/tourists/{touristId}/bookings/{bookingId}`.

## 4. Additional Data Invariants (Tela 6: Painel Administrativo NHIMY)
11. **3-Tier Admin RBAC & Instant Revocation**: Only verified accounts in `/admins/{uid}` with `isBlocked == false` (or the verified runtime owner `anselmonhimy9@gmail.com`) hold admin authority. Setting `isBlocked: true` revokes access immediately.
12. **No Self-Escalation**: Users CANNOT create or elevate `/admins/{uid}` on their own unless they are `anselmonhimy9@gmail.com` (verified) OR hold an unrevoked `/adminInvites/{email}` issued by an active Level 1 Owner, matching the exact invited level (`2` or `3`).
13. **Level 3 Badge Protection**: Level 3 Operational staff CANNOT directly modify `badgeStatus`, `badgeActiveUntil`, or `isActive` on `/entities/{entityId}`. Level 3 can only submit `badgeProposal`, `badgeProposalReason`, and `badgeProposedByUid` plus verification stage/notes; only Level 1 or Level 2 can approve or revoke badges and deactivate entities.
14. **Level 1 Confidential Isolation**: Listing `/admins`, listing `/adminInvites`, and reading/listing `/adminAuditLogs` are strictly restricted to Level 1 (`level == 1`). Level 2 and Level 3 are blocked from confidential team management and the full activity stream.
15. **Immutable Audit Trail**: `/adminAuditLogs/{logId}` entries require `actorUid == request.auth.uid`, `createdAt == request.time`, and cannot be updated or deleted by any user.
16. **Moderation Governance**: Only active admins can create/read `/moderationReports/{reportId}`, and only Level 1 or Level 2 can finalize `status` (`resolved` or `dismissed`).

## 5. Additional Data Invariants (Fase 8: Sistema GPS Completo & Alertas SOS)
17. **GPS Confirmation Governance**: Entity owners may propose coordinates via `painel` (Forma B) setting `gpsConfirmedByAdmin: false`, but ONLY active NHIMY Admins (Level 1/2) may confirm coordinates (`gpsConfirmedByAdmin: true`).
18. **Zero-PII Public Map Sync**: Public maps read `/publicEntities/{entityId}` containing strictly listing metadata (`hasValidGps == true`), never exposing `ownerUid`, internal audit notes, or payout details.
19. **SOS Alert Privacy & Target Scoping**: Tourist SOS dispatches in `/sosAlerts/{alertId}` require verified sign-in (`senderUid == request.auth.uid`, initial `status == 'open'`), and can ONLY be read or acknowledged by NHIMY active admins, the targeted entity owner (`targetEntityOwnerUid == request.auth.uid`), or the tourist who sent it (`senderUid == request.auth.uid`). Fixed national emergency numbers are never published without explicit user confirmation.

## 6. Additional Data Invariants (Fase 9: Chat Direto, Tradução Automática & Tempo Real de Resposta)
20. **Complete Tourist Profile Gate**: Tourists CANNOT create a `/conversations/{conversationId}` thread or send any message until `/tourists/{uid}` exists with all 4 required profile attributes: `fullName` (>= 2 chars), non-empty `photoUrl` (>= 5 chars), `country` (>= 2 chars), and `preferredLanguage` in `['pt', 'en', 'fr']`.
21. **Strictly 5 Tourist Privacy Fields**: `/conversations/{conversationId}` exposes ONLY `touristName`, `touristPhotoUrl`, `touristCountry`, `touristLanguage`, and `touristVisitsCount` to the entity. Private tourist email, bookings, favorites, and audit data are never written into `/conversations` or readable by entities.
22. **Participant Isolation**: Conversations and messages in `/conversations/{conversationId}/messages/{messageId}` are strictly isolated to `touristUid == request.auth.uid`, `entityOwnerUid == request.auth.uid` (or active NHIMY admins strictly for unclaimed/official support threads `'nhimy_team_support'` / `'unclaimed_admin_created'`).
23. **Attachment & Translation Integrity**: Message attachments are capped (`attachmentDataUrl <= 380000` chars) and strictly restricted on both backend rules (`^data:(image/(jpeg|png|webp)|application/pdf);base64,[A-Za-z0-9+/=]+$`) and frontend rendering (`sanitizeAttachmentDataUrl`). Recipients can only update `seenByRecipient` and `seenAtMs` (or retry failed `translations`/`translationStatus`) and cannot forge `senderUid` or `originalText`.
24. **Authentic Response-Time Aggregates**: Only the entity owner (or Level 1/2 Admin) can update `responseCount`, `totalResponseMs`, and `avgResponseMinutes` (`>= 0`) based on actual reply deltas.

## 7. Additional Data Invariants (Fase 11: Métodos de Pagamento & Avaliações Verificadas)
25. **Zero Money Processing or Banking Credential Storage**: NHIMY never collects card numbers, CVVs, PINs, IBANs, or financial settlements. Entities store only descriptive payment methods (`['multicaixa_express', 'tpa', 'visa', 'mastercard', 'transferencia', 'local']`) and non-card instructions.
26. **Configured Payment Method Gate**: Creating `/bookings/{bookingId}` verifies via `get(/entities/{entityId})` that `incoming().selectedPaymentMethod` is actively included in that specific entity's `paymentMethods` list (at least 1 method required in entity settings) and starts strictly as `status == 'pending'`, `usedForTrip == false`.
27. **Strict Booking Lifecycle & Receipt Link State Machine**: Tourists cannot self-confirm or self-complete bookings (they can only create `pending`, attach `receiptReference`/`receiptUrl` strictly restricted to empty string or `https?://.+`, or cancel while `pending`). Only the target entity owner (or Level 1/2 Admin) can transition `pending -> confirmed | cancelled` and `confirmed -> completed | cancelled` (setting `usedForTrip: true` exclusively upon `completed`).
28. **Backend Completed-Booking Review Enforcement**: Creating `/reviews/{reviewId}` requires `reviewId == 'rev_' + bookingId`, verifies `/bookings/{bookingId}` exists with `touristUid == request.auth.uid`, `entityId == incoming().entityId`, `status == 'completed'`, and `usedForTrip == true`, validates all 4 criteria (`cleanliness`, `service`, `location`, `value` in 1..5), and checks `rating` matches the 4-criteria average within rounding tolerance.
29. **Immutable Review Scores on Entity Reply**: Entity owners can only update `replyText`, `repliedAt`, and `updatedAt` on `/reviews/{reviewId}` and can never alter `rating`, `criteriaRatings`, `comment`, or author metadata.

## 8. Additional Data Invariants (Categoria 6: Saúde & 5 Subcategorias)
30. **Strict Parity with Existing 5 Categories**: `'saude'` follows the exact same ownership, verification, seal (`badgeStatus`), GPS (`hasValidGps == true`, `gpsConfirmedByAdmin`), booking, and review rules as Hotels, Houses, Guides, Restaurants, and Transport/Experiences — no extra medical-license gate is introduced.
31. **Bounded Subcategory & Field Allowlists**: `healthSubcategory` is strictly restricted to `['hospital_clinica', 'farmacia', 'dentista', 'otica', 'ambulancia']`. All array fields (`healthSpecialties`, `healthOpticalServices`, `healthAmbulanceEquipment`, `healthCoverageZones`) are strictly bounded (`<= 20` or `<= 21` items) with element type/size checks, `healthAmbulanceVehicleType` is capped (`<= 120` chars), and `healthPricePerKmAoa >= 0`.
32. **Saúde Catalog Item Typing**: `EntityCatalogItem` adds `'health_service'` as a valid `itemType` with strict size/type checks on optional `healthEquipment`, `healthCoverageArea`, `healthEmergency24h`, `healthDeliveryAvailable`, and `healthPricePerKmAoa`.

## 9. Additional Data Invariants (Gestão Multi-Grupo de Parceiros Oficiais)
33. **NHIMY-Exclusive Partner Governance**: Only active NHIMY team members (`isActiveAdmin()`) can create, edit, reorder, toggle, or delete `/partnerGroups/{groupId}` and `/partners/{partnerId}`. Tourism entities and tourists have zero write access.
34. **Mandatory Partner Logo & Group Integrity**: Every `/partners/{partnerId}` write requires a valid non-empty `logoUrl` (`https://`, `http://`, or `data:image/...` >= 5 chars and <= 150KB) and an existing parent `/partnerGroups/{groupId}` document. Paused (`isActive == false`) or logo-less partners cannot be read publicly.

## 10. Additional Security Invariants (Prompt 12 Audit & Hardening)
35. **Serialized Verification Refresh & Admin Invite Guard**: `UnifiedLoginView` refreshes auth verification checks sequentially (Admin -> Entity -> Tourist) and `TouristAuthContext.refreshVerificationStatus()` checks `/adminInvites/{emailLower}` before ever auto-provisioning a `/users/{uid}` tourist record.
36. **Explicit SOS Medical Care Location Consent**: The "Pedir Cuidados" flow in `SosModal` blocks dispatch/queueing until the tourist explicitly checks the location-sharing consent box (`careLocationConsent`), while keeping the official public emergency warning always visible with zero fixed numbers.


