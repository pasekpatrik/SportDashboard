## Table `bets`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `created_at` | `timestamptz` |  |
| `match` | `text` |  Nullable |
| `date` | `date` |  Nullable |
| `deposit` | `int8` |  Nullable |
| `odd` | `float8` |  Nullable |
| `id_user` | `int8` |  Nullable |
| `owner` | `text` |  Nullable |
| `status` | `text` |  |

## Table `users`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `created_at` | `timestamptz` |  |
| `email` | `text` |  Unique |
| `uuid` | `uuid` |  Nullable |

## RLS Policies

### `users`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `users_read_own_row` | SELECT | authenticated | PERMISSIVE | `(uuid = ( SELECT auth.uid() AS uid))` | — |

### `bets`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `bets_insert_own_rows` | INSERT | authenticated | PERMISSIVE | — | `(id_user IN ( SELECT users.id    FROM users   WHERE (users.uuid = ( SELECT auth.uid() AS uid))))` |
| `bets_read_own_rows` | SELECT | authenticated | PERMISSIVE | `(id_user IN ( SELECT users.id    FROM users   WHERE (users.uuid = ( SELECT auth.uid() AS uid))))` | — |
| `bets_update_own_rows` | UPDATE | authenticated | PERMISSIVE | `(id_user IN ( SELECT users.id    FROM users   WHERE (users.uuid = ( SELECT auth.uid() AS uid))))` | `(id_user IN ( SELECT users.id    FROM users   WHERE (users.uuid = ( SELECT auth.uid() AS uid))))` |

