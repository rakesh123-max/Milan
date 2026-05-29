# THAARO DATABASE DESIGN (PostgreSQL + Supabase)

# CORE PRINCIPLES

The database architecture for Thaaro must support:

* matchmaking logic
* profile discovery
* mutual likes/matches
* real-time messaging
* profile verification
* moderation/admin workflows
* scalable filtering
* future premium features
* trust and privacy

The schema should remain normalized, scalable, and production-ready.

---

# TABLE: users

Purpose:
Stores public and private user profile information.

Columns:

* id (uuid, primary key)
* auth_id (uuid, unique, references auth.users)
* full_name
* gender
* preferred_gender
* age
* date_of_birth
* phone_number (private)
* email (private)
* city
* native_place
* gothra
* community
* father_name
* education
* occupation
* height
* bio
* relationship_intention
* lifestyle_preferences
* interests (jsonb array)
* profile_image
* additional_images (jsonb array)
* verification_status

  * pending
  * approved
  * rejected
* profile_completed
* is_blocked
* created_at
* updated_at

Important:
Phone number and email must NEVER be publicly exposed.

---

# TABLE: user_preferences

Purpose:
Stores matchmaking preferences.

Columns:

* id
* user_id
* preferred_age_min
* preferred_age_max
* preferred_city
* preferred_community
* preferred_relationship_intention
* preferred_distance
* show_only_verified_profiles
* created_at

---

# TABLE: verification_documents

Purpose:
Stores verification upload references.

Columns:

* id
* user_id
* document_type
* document_image_url
* selfie_image_url
* admin_notes
* rejection_reason
* status

  * pending
  * approved
  * rejected
* reviewed_by
* reviewed_at
* created_at

Important:
Verification bucket must remain PRIVATE.

---

# TABLE: swipes

Purpose:
Tracks swipe actions.

Columns:

* id
* swiper_user_id
* swiped_user_id
* action

  * like
  * dislike
  * super_like
* created_at

Logic:
If two users mutually like each other:
→ create match automatically.

---

# TABLE: matches

Purpose:
Stores successful matches.

Columns:

* id
* user_one_id
* user_two_id
* matched_at
* is_active
* last_message_at

Important:
Only matched users can chat.

---

# TABLE: chats

Purpose:
Stores chat rooms.

Columns:

* id
* match_id
* created_at
* last_message
* last_message_at

---

# TABLE: messages

Purpose:
Stores chat messages.

Columns:

* id
* chat_id
* sender_id
* message_type

  * text
  * image
  * voice
* message_content
* is_read
* created_at

Realtime:
Use Supabase Realtime subscriptions.

---

# TABLE: blocked_users

Purpose:
Stores blocked user relationships.

Columns:

* id
* blocker_user_id
* blocked_user_id
* created_at

Logic:
Blocked users must never appear in:

* feed
* chats
* matches

---

# TABLE: reports

Purpose:
Stores abuse reports.

Columns:

* id
* reporter_user_id
* reported_user_id
* reason
* additional_notes
* created_at
* status

---

# TABLE: notifications

Purpose:
Stores in-app notifications.

Columns:

* id
* user_id
* type
* title
* body
* is_read
* created_at

Examples:

* match_found
* verification_approved
* verification_rejected
* new_message

---

# TABLE: admin_actions

Purpose:
Audit logging for moderation.

Columns:

* id
* admin_id
* action_type
* target_user_id
* notes
* created_at

---

# MATCHMAKING LOGIC

Feed priority:

1. same city
2. nearby cities
3. same community preference
4. age compatibility
5. verified profiles first
6. active users first

Do NOT show:

* blocked users
* already swiped users
* rejected profiles
* incomplete profiles
* same gender unless allowed

---

# CHAT SYSTEM

Only matched users can:

* open chat
* send messages
* receive messages

Realtime subscriptions should:

* listen for new messages
* update unread counts
* update typing indicators later

---

# STORAGE BUCKETS

Create buckets:

1. profile-images
2. verification-documents
3. chat-media

verification-documents bucket must be private.

---

# SECURITY

Use Row Level Security (RLS).

Never expose:

* phone numbers
* emails
* verification docs

Protect all sensitive queries.

---

# FUTURE SCALABILITY

The schema must support:

* premium subscriptions
* AI compatibility scoring
* voice/video calling
* profile boosts
* family-managed profiles
* push notifications
* advanced recommendation engine

without major redesign later.
