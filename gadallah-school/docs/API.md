# API reference

Base URL: `http://localhost:4000/api` (change `PORT` in `.env`).

Every response is JSON in one of two shapes:

```json
{ "data": { ... } }
{ "error": { "message": "مش مسموح لك تشوف الفصل ده", "details": { ... } } }
```

Send the token from `POST /auth/login` as `Authorization: Bearer <token>`.

| Status | Meaning                                              |
| ------ | ---------------------------------------------------- |
| 200    | OK                                                   |
| 201    | Created                                              |
| 400    | The request is malformed or breaks a business rule   |
| 401    | No token, bad token, or wrong email/password         |
| 403    | Signed in, but this account may not do this          |
| 404    | No such record, or a record this account cannot see  |
| 409    | Conflict (duplicate, already checked in, class full) |
| 422    | Refused by a rule about the data (e.g. too far away) |
| 429    | Too many failed sign-ins                             |

Lists accept `?limit=` (max 100, default 20) and `?offset=`.

## Auth

| Method | Path                    | Who    | Notes                                     |
| ------ | ----------------------- | ------ | ----------------------------------------- |
| POST   | `/auth/login`           | anyone | `{ "email", "password" }` -> token + user |
| GET    | `/auth/me`              | any    | Own account, profile, plus `access: { role, role_name, scope, permissions[] }` |
| POST   | `/auth/change-password` | any    | `{ "current_password", "new_password" }`  |

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@gadallah.school","password":"Passw0rd!"}'
```

## Accounts and roles (permission `users.manage`)

| Method | Path                      | Notes                                       |
| ------ | ------------------------- | ------------------------------------------- |
| GET    | `/users`                  | `?role=&search=&is_active=`                 |
| POST   | `/users`                  | Creates the account and its profile block   |
| GET    | `/users/:id`              | Any signed-in person may read their own     |
| PATCH  | `/users/:id`              | `full_name`, `email`, `phone`, `role`       |
| POST   | `/users/:id/password`     | `{ "password" }` - office resets a password |
| POST   | `/users/:id/activate`     |                                             |
| POST   | `/users/:id/deactivate`   | Cannot disable yourself or the last admin   |
| PUT    | `/users/:id/assignments`  | `{ "class_ids": [1, 2] }` - the classes a floor supervisor follows |

`PATCH /users/:id` refuses a role change that would leave the account without
the profile its new scope needs (`student`, `teacher` or `parent` block), and
refuses to move or disable the last account that can still manage accounts.

### Roles

| Method | Path                      | Notes                                       |
| ------ | ------------------------- | ------------------------------------------- |
| GET    | `/roles`                  | Every role with its permissions and user count |
| GET    | `/roles/permissions`      | The permission catalogue                    |
| POST   | `/roles`                  | Add a role: `{ key, name, scope, permissions[] }` |
| GET    | `/roles/:id`              |                                             |
| PUT    | `/roles/:id/permissions`  | `{ "permissions": ["content.read", ...] }`  |

Creating a student, with enrolment in one call:

```json
{
  "role": "student",
  "full_name": "Yara Sameh",
  "email": "yara.sameh@student.gadallah.school",
  "password": "Passw0rd!",
  "phone": "+201000000099",
  "student": {
    "student_code": "GS-2026-009",
    "date_of_birth": "2010-06-06",
    "grade_level": 10,
    "class_id": 1
  }
}
```

A teacher uses `"teacher": { "employee_code": "T-006", "specialization": "Chemistry", "hired_on": "2026-09-01" }`,
and a parent uses `"parent": { "occupation": "Engineer", "children": [ { "student_id": 1, "relationship": "father", "is_primary_contact": true } ] }`.
The block is required when the role's scope needs it (`self` -> student, `classes` -> teacher, `children` -> parent).

## Academics

| Method | Path                               | Permission        | Notes                                     |
| ------ | ---------------------------------- | ----------------- | ----------------------------------------- |
| GET    | `/academic-years`                  | `classes.read`    |                                           |
| POST   | `/academic-years`                  | `academic.manage` | `{ name, starts_on, ends_on }`            |
| POST   | `/academic-years/:id/current`      | `academic.manage` | Marks one year current                    |
| GET    | `/subjects`                        | `classes.read`    |                                           |
| POST   | `/subjects`                        | `academic.manage` | `{ name, code, description }`             |
| PATCH  | `/subjects/:id`                    | `academic.manage` |                                           |
| DELETE | `/subjects/:id`                    | `academic.manage` |                                           |
| GET    | `/classes`                         | `classes.read`    | Scoped to the caller                      |
| POST   | `/classes`                         | `academic.manage` | `{ name, grade_level, room, homeroom_teacher_id, capacity }` |
| GET    | `/classes/:id`                     | `classes.read`    | Class plus its subjects and teachers      |
| PATCH  | `/classes/:id`                     | `academic.manage` |                                           |
| GET    | `/classes/:id/students`            | `students.read`   | Enrolments in that class                  |
| POST   | `/classes/:id/subjects`            | `academic.manage` | `{ subject_id, teacher_id, periods_per_week }` |
| DELETE | `/classes/:id/subjects/:subjectId` | `academic.manage` |                                           |
| POST   | `/classes/:id/enrollments`         | `academic.manage` | `{ student_id }`, seat limit enforced     |
| POST   | `/enrollments/:id/withdraw`        | `academic.manage` |                                           |

## People

| Method | Path            | Permission      | Notes                                     |
| ------ | --------------- | --------------- | ----------------------------------------- |
| GET    | `/students`     | `students.read` | `?class_id=&search=`; teachers see their classes only |
| GET    | `/students/:id` | `students.read` | Guardians are shown to the office and to that child's parent |
| GET    | `/teachers`     | `students.read` |                                           |
| GET    | `/teachers/:id` | any             | Self, or a role whose scope is `all`      |
| GET    | `/parents/:id`  | any             | Self, or a role whose scope is `all`      |
| GET    | `/me/children`  | `children.read` | A parent's own children                   |
| GET    | `/me/classes`   | `classes.read`  | A teacher's classes, or a student's class |

## Attendance

| Method | Path                                 | Permission          | Notes                          |
| ------ | ------------------------------------ | ------------------- | ------------------------------ |
| GET    | `/attendance/sessions`               | `attendance.read`   | `?date=&from=&to=&teacher_id=` |
| POST   | `/attendance/sessions`               | `attendance.manage` | Opens a window (see below)     |
| GET    | `/attendance/sessions/:id`           | `attendance.read`   |                                |
| POST   | `/attendance/sessions/:id/check-in`  | `attendance.record` | `{ latitude, longitude }`      |
| POST   | `/attendance/sessions/:id/check-out` | `attendance.record` | `{ latitude, longitude }`      |
| GET    | `/attendance/me`                     | `attendance.read`   | A teacher's own history        |
| GET    | `/attendance/summary`                | `attendance.read`   | Whole school; needs scope `all` |

The building the whole school sits in is a setting, not part of a session:

| Method | Path                 | Permission        | Notes                                 |
| ------ | -------------------- | ----------------- | ------------------------------------- |
| GET    | `/settings/building` | any signed-in     | `null` until the office sets it       |
| PUT    | `/settings/building` | `settings.manage` | `{ name?, latitude, longitude, radius_meters? }` |

Opening a session:

```json
{
  "teacher_id": 3,
  "session_date": "2026-12-05",
  "opens_at": "2026-12-05T05:30:00Z",
  "closes_at": "2026-12-05T12:00:00Z",
  "label": "يوم دراسي"
}
```

`check-in` and `check-out` answer `422` with
`{ "distance_meters": 4213, "radius_meters": 200 }` when the phone is outside the
building's radius, and the record keeps the distance it measured. The time on the
record always comes from the server clock; a time sent in the body is ignored.

## Student attendance

One row per student per session. `status` is `present`, `late`, `absent` or
`excused`.

| Method | Path                                       | Permission                  | Notes                                    |
| ------ | ------------------------------------------ | --------------------------- | ---------------------------------------- |
| GET    | `/attendance/sessions/:id/students`        | `attendance.students.read`  | The class roster: `class_size`, `recorded`, one row per student |
| PUT    | `/attendance/sessions/:id/students`        | `attendance.record`         | `{ records: [{ student_id, status, minutes_late?, note? }] }` |
| PUT    | `/attendance/sessions/:id/students/:studentId` | `attendance.record`     | One student, same body fields           |
| GET    | `/attendance/students/:studentId/attendance` | `attendance.students.read` | `?from=&to=`; a student's own record, or a parent's child |

`PUT .../students` writes the whole list in one transaction: if one student is
not enrolled in the session's class, nothing is saved and the answer is `400`.
The teacher records their own session; a floor supervisor corrects the classes
assigned to them; a role with scope `all` and `attendance.record` (the office,
شؤون الطلبة) can change anything. Each row comes back with `counts`, which is the
calendar's answer for that date.

## Timetable

| Method | Path                 | Permission        | Notes                                     |
| ------ | -------------------- | ----------------- | ----------------------------------------- |
| GET    | `/timetable`         | `classes.read`    | `?class_id=&teacher_id=&weekday=`         |
| POST   | `/timetable`         | `academic.manage` | `{ class_id, subject_id, teacher_id, weekday, starts_at, ends_at, room }`; a teacher cannot be in two places at once (`409`) |
| POST   | `/timetable/generate`| `academic.manage` | `{ from?, to? }` - fills sessions from the slots and skips what exists; defaults to this week |

Sessions are never typed by hand: `generate` is what puts them in the calendar.

## School calendar

| Method | Path                | Permission        | Notes                                       |
| ------ | ------------------- | ----------------- | ------------------------------------------- |
| GET    | `/calendar`         | `classes.read`    | `?from=&to=` - the year, the weekend rule and the days the office changed |
| PUT    | `/calendar/days/:day` | `academic.manage` | `{ kind: "closed" \| "open", note? }`      |
| DELETE | `/calendar/days/:day` | `academic.manage` | Back to the normal rule                   |

One module decides whether a date counts (`src/services/school-calendar.js`):
Friday and Saturday are the weekend, the current academic year has a start and an
end, and the office can close or re-open a single day. Attendance reads and
reports ask that module instead of repeating the rule.

## Content library

| Method | Path           | Permission       | Notes                                        |
| ------ | -------------- | ---------------- | -------------------------------------------- |
| GET    | `/content`     | `content.read`   | `?class_id=&subject_id=&type=&search=`       |
| POST   | `/content`     | `content.manage` | `{ title, type, url, class_id, subject_id, description, is_published }` |
| GET    | `/content/:id` | `content.read`   |                                              |
| PATCH  | `/content/:id` | `content.manage` | The teacher who added it, or the office      |
| DELETE | `/content/:id` | `content.manage` |                                              |

`type` is `video`, `document`, `link` or `assignment`. `url` must be http(s) -
the file itself lives wherever the school stores it.

## Fees (the rule)

| Method | Path                       | Permission        | Notes                                        |
| ------ | -------------------------- | ----------------- | -------------------------------------------- |
| GET    | `/fees`                    | `invoices.read`   | `?year_id=&target_kind=`; the bus supervisor sees only `bus` fees |
| GET    | `/fees/:id`                | `invoices.read`   |                                              |
| POST   | `/fees`                    | `fees.manage` (or `bus.manage` for a bus fee) | `{ title, amount_cents, due_date, target_kind, target_grade?, student_ids? }` |
| POST   | `/fees/:id/generate`       | `fees.manage` (or `bus.manage` for a bus fee) | Creates the invoices; `{ created, skipped }` |
| GET    | `/fees/:id/adjustments`    | `invoices.read`   |                                              |
| POST   | `/fees/:id/adjustments`    | `invoices.manage` | `{ student_id, kind: "amount" \| "percent", value, reason? }` |

`target_kind` is `grade` (needs `target_grade`), `bus` (the whole bus roster) or
`list` (needs `student_ids`). Generating twice bills nobody twice: the unique
index on `(fee_id, student_id)` skips what exists. An adjustment changes what one
student pays and keeps the original price in `base_amount_cents`; if that student
already has the invoice, the new price lands on it at once.

The bus fee bills each student at their own subscription price, not the fee's
amount.

## Bus roster

| Method | Path                | Permission   | Notes                                          |
| ------ | ------------------- | ------------ | ---------------------------------------------- |
| GET    | `/bus`              | `bus.manage` | Every subscription with the student and class  |
| POST   | `/bus`              | `bus.manage` | `{ student_id, amount_cents, starts_on }`; re-posting updates |
| DELETE | `/bus/:studentId`   | `bus.manage` | Marks the subscription inactive                |

## Invoices and payments

| Method | Path                            | Permission        | Notes                                   |
| ------ | ------------------------------- | ----------------- | --------------------------------------- |
| GET    | `/finance/invoices`             | `invoices.read`   | `?student_id=&status=&overdue=true`     |
| POST   | `/finance/invoices`             | `invoices.manage` | `{ student_id, title, amount_cents, due_date }` |
| GET    | `/finance/invoices/:id`         | `invoices.read`   | Includes the payments                   |
| POST   | `/finance/invoices/:id/payments`| `invoices.manage` | `{ amount_cents, method, paid_at, reference }` |
| POST   | `/finance/invoices/:id/void`    | `invoices.manage` | `{ reason }`; refused once a payment exists |
| GET    | `/finance/summary`              | `invoices.manage` | `?from=&to=` billed, collected, outstanding |

Amounts are integers in piastres (`amount_cents`); responses also carry
`amount`, `paid` and `balance` in pounds. `method` is `cash`, `bank_transfer`,
`card` or `other`. Paying more than the remaining balance is refused, and so
is voiding an invoice that already has a payment on it (there is no refund
flow, so the office settles that outside the system).

## Admin and health

| Method | Path                | Permission     | Notes                                      |
| ------ | ------------------- | -------------- | ------------------------------------------ |
| GET    | `/admin/stats`      | `reports.read` | Counts for the dashboard, outstanding fees |
| GET    | `/admin/audit-logs` | `audit.read`   | `?action=&entity=`                         |
| GET    | `/health`           | none           | `{ status, time, uptime_seconds }`         |
