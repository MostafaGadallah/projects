import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, RotateCcw } from 'lucide-react';
import { apiList, apiPost, errorMessage } from '../lib/api';
import { useResource } from '../lib/useResource';
import { useOpenSubscriptions } from '../lib/directories';
import type { Page, Payment, PaymentMethod, PaymentStatus, Subscription } from '../lib/types';
import { formatDate, formatDateTime, formatMoney, humanize, shortId, statusTone } from '../lib/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { DataTable, MobileCard, MobileCards, Td, Tr } from '../components/Table';
import {
  Badge,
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
  Select,
} from '../components/ui';

const STATUS_OPTIONS: Array<{ value: '' | PaymentStatus; label: string }> = [
  { value: '', label: 'All payments' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REFUNDED', label: 'Refunded' },
];

function RecordPaymentDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const { subscriptions, loading } = useOpenSubscriptions();
  const [subscriptionId, setSubscriptionId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = subscriptions.find((item) => item.id === subscriptionId);

  useEffect(() => {
    if (!open) return;
    setSubscriptionId('');
    setAmount('');
    setMethod('CASH');
    setError(null);
  }, [open]);

  useEffect(() => {
    // Prefill with the plan price, which is what the desk collects in practice.
    if (selected) setAmount((selected.plan.priceCents / 100).toString());
  }, [selected]);

  const submit = async () => {
    setError(null);
    if (!subscriptionId) {
      setError('Choose the membership this payment is for.');
      return;
    }
    const amountCents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setError('Enter the amount collected, in EGP.');
      return;
    }

    setBusy(true);
    try {
      await apiPost<Payment>('/payments', { subscriptionId, amountCents, method });
      toast.success('Payment recorded');
      onCreated();
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record a payment"
      description="This is a ledger entry: the desk takes the money and records it here."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Record payment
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

        <Field
          label="Membership"
          htmlFor="payment-subscription"
          hint={
            !loading && subscriptions.length === 0
              ? 'No open memberships to charge. Start one first.'
              : 'A membership that is already paid cannot take a second payment.'
          }
        >
          <Select
            id="payment-subscription"
            value={subscriptionId}
            onChange={(event) => setSubscriptionId(event.target.value)}
            disabled={loading || subscriptions.length === 0}
          >
            <option value="">{loading ? 'Loading memberships' : 'Choose a membership'}</option>
            {subscriptions.map((subscription) => (
              <option key={subscription.id} value={subscription.id}>
                {subscription.member.fullName} · {subscription.plan.name} ·{' '}
                {humanize(subscription.status)}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (EGP)" htmlFor="payment-amount" error={undefined}>
            <Input
              id="payment-amount"
              type="number"
              min="1"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </Field>
          <Field label="Method" htmlFor="payment-method">
            <Select
              id="payment-method"
              value={method}
              onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="TRANSFER">Transfer</option>
            </Select>
          </Field>
        </div>

        {selected ? (
          <p className="rounded-lg border border-surface-200 bg-surface-50 px-3 py-2 text-xs text-ink-600">
            {selected.member.fullName} is on the {selected.plan.name} plan at{' '}
            {formatMoney(selected.plan.priceCents)}. The membership ends{' '}
            {formatDate(selected.endDate)}.
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

export function PaymentsPage() {
  const toast = useToast();
  const [status, setStatus] = useState<'' | PaymentStatus>('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);

  const payments = useResource<Page<Payment>>(
    () => apiList<Payment>('/payments', { page, limit: 20, status: status || undefined }),
    [page, status]
  );

  // Payments carry a subscription id, not a name; the newest memberships page
  // is enough to put a name on every row in practice.
  const subscriptions = useResource<Subscription[]>(
    async () => (await apiList<Subscription>('/subscriptions', { limit: 100 })).items,
    []
  );

  const memberFor = (subscriptionId: string): string => {
    const match = subscriptions.data?.find((item) => item.id === subscriptionId);
    return match ? match.member.fullName : `Membership ${shortId(subscriptionId)}`;
  };

  const refund = async () => {
    if (!refundTarget) return;
    try {
      await apiPost<Payment>(`/payments/${refundTarget.id}/refund`);
      toast.success('Payment refunded and the membership cancelled');
      payments.reload();
      subscriptions.reload();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    }
  };

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Every payment taken at the desk, and every refund."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden className="size-4" />
            Record payment
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-surface-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="sm:w-48">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as '' | PaymentStatus);
                setPage(1);
              }}
              aria-label="Filter by payment status"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          {payments.data ? (
            <p className="text-xs text-ink-500">
              {payments.data.meta.total} {payments.data.meta.total === 1 ? 'payment' : 'payments'}
            </p>
          ) : null}
        </div>

        {payments.loading && !payments.data ? (
          <LoadingState label="Loading payments" />
        ) : payments.error ? (
          <ErrorState message={payments.error} onRetry={payments.reload} />
        ) : payments.data && payments.data.items.length === 0 ? (
          <EmptyState
            title="No payments recorded"
            description={
              status
                ? `Nothing has been ${status === 'PAID' ? 'paid' : 'refunded'} yet.`
                : 'Record the first payment against an open membership.'
            }
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus aria-hidden className="size-4" />
                Record payment
              </Button>
            }
          />
        ) : payments.data ? (
          <>
            <DataTable columns={['Reference', 'Member', 'Amount', 'Method', 'Status', 'Paid', '']}>
              {payments.data.items.map((payment) => (
                <Tr key={payment.id}>
                  <Td className="font-mono text-xs text-ink-600">{payment.reference}</Td>
                  <Td>{memberFor(payment.subscriptionId)}</Td>
                  <Td className="font-medium whitespace-nowrap text-ink-900">
                    {formatMoney(payment.amountCents)}
                  </Td>
                  <Td>{humanize(payment.method)}</Td>
                  <Td>
                    <Badge tone={statusTone(payment.status)}>{humanize(payment.status)}</Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-600">
                    {formatDate(payment.paidAt)}
                    {payment.refundedAt ? (
                      <span className="block text-xs text-ink-500">
                        Refunded {formatDate(payment.refundedAt)}
                      </span>
                    ) : null}
                  </Td>
                  <Td align="right">
                    {payment.status === 'PAID' ? (
                      <Button variant="ghost" onClick={() => setRefundTarget(payment)}>
                        <RotateCcw aria-hidden className="size-4" />
                        Refund
                      </Button>
                    ) : null}
                  </Td>
                </Tr>
              ))}
            </DataTable>

            <MobileCards>
              {payments.data.items.map((payment) => (
                <MobileCard key={payment.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {memberFor(payment.subscriptionId)}
                      </p>
                      <p className="font-mono text-xs text-ink-500">{payment.reference}</p>
                    </div>
                    <Badge tone={statusTone(payment.status)}>{humanize(payment.status)}</Badge>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-sm font-medium text-ink-900">
                      {formatMoney(payment.amountCents)}
                    </span>
                    <span className="text-xs text-ink-500">
                      {humanize(payment.method)} · {formatDate(payment.paidAt)}
                    </span>
                  </div>
                  {payment.status === 'PAID' ? (
                    <div className="mt-2">
                      <Button variant="secondary" onClick={() => setRefundTarget(payment)}>
                        <RotateCcw aria-hidden className="size-4" />
                        Refund
                      </Button>
                    </div>
                  ) : null}
                </MobileCard>
              ))}
            </MobileCards>

            <Pagination
              page={payments.data.meta.page}
              totalPages={payments.data.meta.totalPages}
              total={payments.data.meta.total}
              onPage={setPage}
            />
          </>
        ) : null}
      </Card>

      <RecordPaymentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          payments.reload();
          subscriptions.reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onConfirm={refund}
        title="Refund this payment?"
        description={
          refundTarget
            ? `${formatMoney(refundTarget.amountCents)} goes back to the member and the membership it paid for is cancelled, because the money is no longer there. This cannot be undone.`
            : undefined
        }
        confirmLabel="Refund payment"
        destructive
      >
        {refundTarget ? (
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">Reference</dt>
              <dd className="font-mono text-xs text-ink-800">{refundTarget.reference}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-500">Paid</dt>
              <dd className="text-ink-800">{formatDateTime(refundTarget.paidAt)}</dd>
            </div>
          </dl>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
