import type { ContentType, InvoiceStatus, Scope } from '../api/types';

// The API speaks in keys: scopes, permission keys, content types, invoice
// statuses. Those stay English because they are identifiers, and this file is
// the one place that turns them into the Arabic a person reads.

const SCOPES: Record<Scope, string> = {
  all: 'المدرسة كلها',
  classes: 'الفصول اللي بيدرّسها',
  self: 'بياناته هو بس',
  children: 'أولاده',
  assigned: 'الفصول المسندة له'
};

const PERMISSIONS: Record<string, string> = {
  '*': 'كل حاجة',
  'users.manage': 'إدارة الحسابات والأدوار',
  'academic.manage': 'الدراسة والجداول والتسجيل',
  'students.read': 'يشوف بيانات الطلاب',
  'children.read': 'يشوف أولاده',
  'classes.read': 'يشوف الفصول',
  'attendance.read': 'يشوف الحضور',
  'attendance.manage': 'يفتح حصص الحضور',
  'attendance.record': 'يكتب الحضور: حضوره وحضور الطلاب في نطاقه',
  'attendance.students.read': 'يشوف حضور الطلاب',
  'content.read': 'يشوف المواد',
  'content.manage': 'يضيف مواد ويعدلها',
  'invoices.read': 'يشوف المصروفات',
  'invoices.manage': 'يعمل مصروفات ويسجل مدفوعات',
  'fees.manage': 'يضبط الرسوم ويعمل الفواتير منها',
  'bus.manage': 'يدير اشتراكات الباص ورسومه',
  'reports.read': 'يشوف تقارير المدرسة',
  'audit.read': 'يشوف سجل التغييرات',
  'settings.manage': 'يظبط إعدادات المدرسة'
};

const CONTENT_TYPES: Record<ContentType, string> = {
  video: 'فيديو',
  document: 'ملف',
  assignment: 'واجب',
  link: 'رابط'
};

const INVOICE_STATUS: Record<InvoiceStatus, string> = {
  unpaid: 'متأخرة',
  partial: 'مدفوعة جزئيًا',
  paid: 'مدفوعة',
  void: 'ملغية'
};

const PAYMENT_METHODS: Record<string, string> = {
  cash: 'كاش',
  bank_transfer: 'تحويل بنكي',
  card: 'بطاقة',
  other: 'طريقة تانية'
};

const ENROLLMENT_STATUS: Record<string, string> = {
  active: 'مستمر',
  withdrawn: 'منسحب',
  completed: 'خلص'
};

export function scopeLabel(scope: Scope | undefined | null) {
  return scope ? SCOPES[scope] ?? scope : '-';
}

export function permissionLabel(key: string) {
  return PERMISSIONS[key] ?? key;
}

export function contentTypeLabel(type: ContentType) {
  return CONTENT_TYPES[type] ?? type;
}

export function invoiceStatusLabel(status: InvoiceStatus) {
  return INVOICE_STATUS[status] ?? status;
}

export function paymentMethodLabel(method: string) {
  return PAYMENT_METHODS[method] ?? method;
}

export function enrollmentStatusLabel(status: string) {
  return ENROLLMENT_STATUS[status] ?? status;
}
