# Database Design

## Overview

The Simple Chat backend uses MongoDB and Mongoose. MongoDB stores documents in collections, while Mongoose schemas describe validation rules and relationships.

The database currently contains four main collections:

1. `users`
2. `conversations`
3. `messages`
4. `messagereceipts`

MongoDB also creates an internal `_id` field for every document. Mongoose uses these `_id` values with `ObjectId` references to connect documents.

## Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ CONVERSATIONS : creates
    USERS }o--o{ CONVERSATIONS : participates
    CONVERSATIONS ||--o{ MESSAGES : contains
    USERS ||--o{ MESSAGES : sends
    CONVERSATIONS ||--o{ MESSAGE_RECEIPTS : has
    USERS ||--o{ MESSAGE_RECEIPTS : owns
    MESSAGES ||--o{ MESSAGE_RECEIPTS : has
```

## 1. Users Collection

MongoDB collection name: `users`

Mongoose model: `User`

### Fields

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Unique user identifier |
| `name` | String | Display name, 2–80 characters |
| `email` | String | Unique normalized email address |
| `password` | String | bcrypt password hash; excluded from normal queries |
| `role` | String | `user` or `admin` |
| `profileImageUrl` | String | Optional profile image address |
| `accountStatus` | String | `active`, `inactive`, or `deactivated` |
| `isOnline` | Boolean | Whether the user has an active real-time connection |
| `lastSeenAt` | Date or null | Last recorded disconnection time |
| `createdAt` | Date | Automatically created by Mongoose timestamps |
| `updatedAt` | Date | Automatically updated by Mongoose timestamps |

### Validation and Security

- A name and password are required.
- The password must contain at least eight characters before it is hashed.
- The email must match a valid email pattern.
- Email is lowercased and trimmed.
- Email has a unique index.
- Password values are hashed with bcrypt before a changed password is saved.
- `password` uses `select: false`, preventing it from appearing in normal queries.

### Relationships

- A user creates one or more conversations.
- A user participates in private and group conversations.
- A user sends messages.
- A user has one receipt for each message assigned to them.

## 2. Conversations Collection

MongoDB collection name: `conversations`

Mongoose model: `Conversation`

### Fields

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Unique conversation identifier |
| `type` | String | `private` or `group` |
| `name` | String | Group name; usually empty for private conversations |
| `participants` | ObjectId array | References to `User` documents |
| `creator` | ObjectId | References the user who created the conversation |
| `administrators` | ObjectId array | References users allowed to manage group membership |
| `lastMessage` | ObjectId or null | References the latest `Message` document |
| `lastActivityAt` | Date | Used to sort the latest conversation activity |
| `createdAt` | Date | Automatic creation timestamp |
| `updatedAt` | Date | Automatic update timestamp |

### Validation

- Private conversations must contain exactly two participants.
- Group conversations require a name.
- Group conversations must contain at least one participant.
- Participant, creator, and administrator values reference the `users` collection.

### Relationships

- `participants[]` references multiple `User` documents.
- `creator` references one `User` document.
- `administrators[]` references authorized `User` documents.
- `lastMessage` references one `Message` document.
- A conversation contains many message documents.
- A conversation has message receipts for message recipients.

### Indexes

- `participants: 1, lastActivityAt: -1`: lists and sorts conversations for a user.
- `name: text`: supports group-name text search.

## 3. Messages Collection

MongoDB collection name: `messages`

Mongoose model: `Message`

### Fields

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Unique message identifier |
| `conversation` | ObjectId | References the conversation containing the message |
| `sender` | ObjectId | References the user who sent the message |
| `content` | String | Message text, trimmed and limited to 5000 characters |
| `type` | String | `text`, `image`, `file`, or `system` |
| `isDeleted` | Boolean | Supports soft deletion |
| `editedAt` | Date or null | Records editing time when editing is implemented |
| `createdAt` | Date | Message creation time |
| `updatedAt` | Date | Message update time |

### Validation

- Conversation and sender references are required.
- Message content is required and cannot contain only whitespace.
- Message content cannot exceed 5000 characters.
- Message type must belong to the allowed enum.

### Relationships

- `conversation` belongs to one `Conversation` document.
- `sender` belongs to one `User` document.
- A message has one receipt record for each intended recipient.

### Indexes

- `conversation: 1, createdAt: -1`: retrieves and paginates message history newest-first.
- Separate indexes exist for `conversation` and `sender` fields.

## 4. Message Receipts Collection

MongoDB collection name: `messagereceipts`

Mongoose model: `MessageReceipt`

### Fields

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Unique receipt identifier |
| `message` | ObjectId | References the message being tracked |
| `conversation` | ObjectId | References the containing conversation |
| `user` | ObjectId | References the recipient user |
| `status` | String | `sent`, `delivered`, or `read` |
| `statusUpdatedAt` | Date | Time of the latest status change |
| `createdAt` | Date | Automatic creation timestamp |
| `updatedAt` | Date | Automatic update timestamp |

### Status Meaning

- `sent`: the server processed and saved the message.
- `delivered`: the recipient received it through an active connection.
- `read`: the recipient opened or marked it as read.

### Relationships

- `message` references one `Message` document.
- `conversation` references the relevant `Conversation` document.
- `user` references the intended recipient `User` document.

### Indexes

- Unique compound index on `message: 1, user: 1`: prevents duplicate receipts for the same message and recipient.
- Compound index on `conversation: 1, user: 1, status: 1`: efficiently calculates unread counts and filters receipts.

## Access and Consistency Rules

- Private message access is granted only to conversation participants.
- Group message access is granted only to current group participants.
- A group administrator can manage group members.
- A sender is identified from the authenticated user and not from a client-supplied sender ID.
- Read activity belongs to one receipt record for one user.
- One user's read status does not change another user's unread count.
- Soft-deleted messages remain in the database but are excluded by normal history queries.

## Cardinality Summary

| Relationship | Cardinality |
|---|---|
| User to created conversations | One-to-many |
| User to conversation participants | Many-to-many |
| Conversation to messages | One-to-many |
| User to sent messages | One-to-many |
| Message to receipts | One-to-many |
| User to receipts | One-to-many |
| Conversation to receipts | One-to-many |

## Data Lifecycle

### Messages

The design supports soft deletion with `isDeleted`. This keeps the database record for audit or recovery purposes while excluding deleted content from normal retrieval.

### Message Receipts

Receipt records should be removed or archived according to a defined retention policy if the application grows to a very large message history.

### Conversations

Conversation documents store `lastMessage` and `lastActivityAt` to make conversation list sorting and latest-message display efficient. The full message history remains in the `messages` collection.

## Future Improvements

- Add a dedicated `groupmemberships` collection if memberships need roles, join dates, mute settings, or removal history.
- Add a `sessions` collection if server-side JWT invalidation or refresh tokens are implemented.
- Add a reporting/moderation collection for inappropriate messages or users.
- Add TTL indexes if temporary messages or connection statistics need automatic expiration.
