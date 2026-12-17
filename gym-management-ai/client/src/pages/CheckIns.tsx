import { useState } from 'react';
import { AlertTriangle, CalendarPlus, UserCheck } from 'lucide-react';
import { apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import type { CheckIn, Member, Page } from '../lib/types';
import { formatDate, formatTime, toDayInput } from '../lib/format';
import { MemberPicker } from '../components/MemberPicker';
import { useToast } from '../components/Toast';
import { DataTable, MobileCard, MobileCards, Td, Tr } from '../components/Table';
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
} from '../components/ui';

function CheckInDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [member, setMember] = useState<Member | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setMember(null);
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!member) {
      setError('Choose the member who is checking in.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await apiPost<CheckIn>('/check-ins', { memberId: member.id });
      toast.success(`${member.fullName} checked in`);
      setMember(null);
      onCreated();
      onClose();
    } catch (cause) {
      // The API refuses a second visit on the same day, a frozen membership or
      // one with no running subscription; its message says which.
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Check in a member"
      description="A member needs an active membership, and can only check in once a day."
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Check in
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        <Field label="Member" htmlFor="checkin-member">
          <MemberPicker
            id="checkin-member"
            value={member}
            onChange={(next) => {
              setMember(next);
              setError(null);
            }}
          />
        </Field>
      </div>
    </Dialog>
  );
}

export function CheckInsPage() {
  const [date, setDate] = useState(toDayInput());
  const [allDates, setAllDates] = useState(false);
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const checkIns = useResource<Page<CheckIn>>(
    () =>
      apiList<CheckIn>('/check-ins', {
        page,
        limit: 20,
        date: allDates ? undefined : date,
      }),
    [page, date, allDates]
  );

  return (
    <div>
      <PageHeader
        title="Check-ins"
        description="Who came in, and when."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <CalendarPlus aria-hidden className="size-4" />
            Check in a member
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-end sm:justify-between sm:p-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-full sm:w-52">
              <Field label="Day" htmlFor="checkin-date">
                <Input
                  id="checkin-date"
                  type="date"
                  value={date}
                  disabled={allDates}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setPage(1);
                  }}
                />
              </Field>
            </div>
            <Button
              variant={allDates ? 'primary' : 'secondary'}
              onClick={() => {
                setAllDates((current) => !current);
                setPage(1);
              }}
              aria-pressed={allDates}
            >
              {allDates ? 'Showing every day' : 'Show every day'}
            </Button>
          </div>
          {checkIns.data ? (
            <p className="text-xs text-ink-500">
              {checkIns.data.meta.total} {checkIns.data.meta.total === 1 ? 'visit' : 'visits'}
              {allDates ? ' on record' : ` on ${formatDate(`${date}T12:00:00.000Z`)}`}
            </p>
          ) : null}
        </div>

        {checkIns.loading && !checkIns.data ? (
          <LoadingState label="Loading check-ins" />
        ) : checkIns.error ? (
          <ErrorState message={checkIns.error} onRetry={checkIns.reload} />
        ) : checkIns.data && checkIns.data.items.length === 0 ? (
          <EmptyState
            title={allDates ? 'No check-ins recorded' : 'Nobody checked in on this day'}
            description={
              allDates
                ? 'The first visit will show up here.'
                : 'Pick another day, or record a check-in now.'
            }
            action={
              <Button onClick={() => setDialogOpen(true)}>
                <CalendarPlus aria-hidden className="size-4" />
                Check in a member
              </Button>
            }
          />
        ) : checkIns.data ? (
          <>
            <DataTable columns={['Member', 'Date', 'Time']}>
              {checkIns.data.items.map((checkIn) => (
                <Tr key={checkIn.id}>
                  <Td>
                    <span className="flex items-center gap-2 font-medium text-ink-900">
                      <UserCheck aria-hidden className="size-4 text-brand-600" />
                      {checkIn.member?.fullName ?? 'Member'}
                    </span>
                  </Td>
                  <Td className="text-ink-600">{formatDate(checkIn.checkedInAt)}</Td>
                  <Td className="text-ink-600">{formatTime(checkIn.checkedInAt)}</Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {checkIns.data.items.map((checkIn) => (
                <MobileCard key={checkIn.id}>
                  <p className="text-sm font-medium text-ink-900">
                    {checkIn.member?.fullName ?? 'Member'}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {formatDate(checkIn.checkedInAt)} at {formatTime(checkIn.checkedInAt)}
                  </p>
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={checkIns.data.meta.page}
              totalPages={checkIns.data.meta.totalPages}
              total={checkIns.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <CheckInDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={checkIns.reload}
      />
    </div>
  );
}
