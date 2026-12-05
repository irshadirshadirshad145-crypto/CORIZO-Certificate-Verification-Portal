import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { CorizoLogo } from '../components/CorizoLogo';
import { AdminAuthGate } from '../components/AdminAuthGate';
import { CertificateFormModal } from '../components/CertificateFormModal';
import { AdminQrModal } from '../components/AdminQrModal';
import { useAdminAuth } from '../context/AdminAuthContext';
import { buildVerificationUrl } from '../utils/certificates';
import type {
  AdminCertificateRecord,
  CertificateFormPayload,
} from '../types/certificate';

type StatusFilter = 'ALL' | 'ACTIVE' | 'REVOKED';

function AdminPortalWorkspace() {
  const { token, setToken, logout } = useAdminAuth();

  const [certificates, setCertificates] = useState<AdminCertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [formModal, setFormModal] = useState<
    | { open: false }
    | { open: true; mode: 'create' }
    | { open: true; mode: 'edit'; record: AdminCertificateRecord }
  >({ open: false });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [qrModal, setQrModal] = useState<{
    certificate: AdminCertificateRecord;
    justCreated: boolean;
  } | null>(null);

  const [revokeTarget, setRevokeTarget] = useState<AdminCertificateRecord | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchCertificates = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setFetchError('');
    try {
      const res = await fetch('/api/admin/certificates', {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to load registered certificates.');
      }
      const data = (await res.json()) as { certificates: AdminCertificateRecord[] };
      setCertificates(data.certificates);
    } catch (err: unknown) {
      setFetchError(
        err instanceof Error ? err.message : 'Unable to load certificates.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, setToken]);

  useEffect(() => {
    void fetchCertificates();
  }, [fetchCertificates]);

  const counts = useMemo(() => {
    let active = 0;
    let revoked = 0;
    for (const item of certificates) {
      if (item.status === 'ACTIVE') active += 1;
      else revoked += 1;
    }
    return { total: certificates.length, active, revoked };
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.certificateId.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.courseName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q)
      );
    });
  }, [certificates, searchQuery, statusFilter]);

  const handleSaveCertificate = async (payload: CertificateFormPayload) => {
    if (!token || !formModal.open) return;
    setFormSubmitting(true);
    setFormError('');

    try {
      const isCreate = formModal.mode === 'create';
      const url = isCreate
        ? '/api/admin/certificates'
        : `/api/admin/certificates/${encodeURIComponent(formModal.record.certificateId)}`;

      const res = await fetch(url, {
        method: isCreate ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        setToken(null);
        return;
      }

      const data = (await res.json()) as {
        certificate?: AdminCertificateRecord;
        error?: string;
      };

      if (!res.ok || !data.certificate) {
        setFormError(data.error || 'Unable to save certificate.');
        return;
      }

      const saved = data.certificate;
      setCertificates((prev) => {
        if (isCreate) {
          return [saved, ...prev];
        }
        return prev.map((c) => (c.certificateId === saved.certificateId ? saved : c));
      });

      setFormModal({ open: false });
      if (isCreate) {
        setQrModal({ certificate: saved, justCreated: true });
      }
    } catch {
      setFormError('Network error while saving certificate.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleConfirmRevoke = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !revokeTarget) return;

    const targetId = revokeTarget.certificateId;
    setActionBusyId(targetId);

    try {
      const res = await fetch(
        `/api/admin/certificates/${encodeURIComponent(targetId)}/revoke`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: revokeReason }),
        }
      );

      if (res.status === 401) {
        setToken(null);
        return;
      }

      const data = (await res.json()) as { certificate?: AdminCertificateRecord };
      if (res.ok && data.certificate) {
        setCertificates((prev) =>
          prev.map((c) => (c.certificateId === targetId ? data.certificate! : c))
        );
        setRevokeTarget(null);
        setRevokeReason('');
      }
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReinstate = async (certificateId: string) => {
    if (!token) return;
    setActionBusyId(certificateId);
    try {
      const res = await fetch(
        `/api/admin/certificates/${encodeURIComponent(certificateId)}/reinstate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.status === 401) {
        setToken(null);
        return;
      }

      const data = (await res.json()) as { certificate?: AdminCertificateRecord };
      if (res.ok && data.certificate) {
        setCertificates((prev) =>
          prev.map((c) => (c.certificateId === certificateId ? data.certificate! : c))
        );
      }
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCopyUrl = async (certificateId: string) => {
    const url = buildVerificationUrl(certificateId);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(certificateId);
    window.setTimeout(() => setCopiedId((curr) => (curr === certificateId ? null : curr)), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7FC] text-[#18132A]">
      {/* TOP BAR */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E6E1F4]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2 rounded-md"
          >
            <CorizoLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A5270]">
            <Link
              to="/"
              className="hover:text-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
            >
              Public Verification
            </Link>
            <span className="text-[#18132A] font-semibold whitespace-nowrap shrink-0">
              Certificate Registration
            </span>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#5A5270] hover:text-[#18132A] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* PAGE TITLE & PRIMARY ACTION */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#5B21B6]">
              Private Administrator Console
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18132A]">
              Certificate Registration Registry
            </h1>
            <p className="mt-1 text-sm text-[#5A5270]">
              Issue unique Certificate IDs, download scannable QR codes, edit details, or revoke credentials.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError('');
              setFormModal({ open: true, mode: 'create' });
            }}
            className="h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Register Certificate</span>
          </button>
        </div>

        {/* SUMMARY METRICS STRIP */}
        <div className="bg-white border border-[#E6E1F4] rounded-xl grid grid-cols-3 divide-x divide-[#EFEBF8]">
          <div className="px-5 sm:px-6 py-4">
            <p className="text-xs font-medium text-[#6E6587]">Total Registered</p>
            <p className="mt-1 text-2xl font-bold text-[#18132A] tabular-nums">
              {counts.total}
            </p>
          </div>
          <div className="px-5 sm:px-6 py-4">
            <p className="text-xs font-medium text-[#6E6587]">Active / Valid</p>
            <p className="mt-1 text-2xl font-bold text-[#15803D] tabular-nums">
              {counts.active}
            </p>
          </div>
          <div className="px-5 sm:px-6 py-4">
            <p className="text-xs font-medium text-[#6E6587]">Revoked</p>
            <p className="mt-1 text-2xl font-bold text-[#B91C1C] tabular-nums">
              {counts.revoked}
            </p>
          </div>
        </div>

        {/* REGISTRY TABLE SURFACE */}
        <section className="bg-white border border-[#E6E1F4] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(24,19,42,0.04)]">
          {/* TOOLBAR: SEARCH & STATUS FILTER */}
          <div className="px-5 sm:px-6 py-4 border-b border-[#EFEBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#7E7499] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by ID, student name, or course…"
                aria-label="Search registered certificates"
                className="w-full h-10 pl-10 pr-4 bg-[#FAF9FE] border border-[#D4CCE8] focus:bg-white focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F5F2FF] rounded-lg self-start sm:self-auto">
              {(['ALL', 'ACTIVE', 'REVOKED'] as const).map((tab) => {
                const label =
                  tab === 'ALL' ? 'All' : tab === 'ACTIVE' ? 'Active' : 'Revoked';
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#4C1D95] shadow-xs'
                        : 'text-[#5A5270] hover:text-[#18132A]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {fetchError && (
            <div role="alert" className="px-6 py-4 bg-[#FEF2F2] text-sm text-[#991B1B] border-b border-[#FECACA]">
              {fetchError}
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#5A5270]">
              <Loader2 className="w-6 h-6 text-[#5B21B6] animate-spin" aria-hidden="true" />
              <span>Loading certificate registry…</span>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <p className="text-base font-semibold text-[#18132A]">
                {certificates.length === 0
                  ? 'No certificates registered yet'
                  : 'No matching certificates found'}
              </p>
              <p className="text-sm text-[#5A5270]">
                {certificates.length === 0
                  ? 'Register your first CORIZO internship certificate to generate a unique ID and QR code.'
                  : 'Try adjusting your search query or status filter.'}
              </p>
              {certificates.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setFormModal({ open: true, mode: 'create' });
                  }}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Register First Certificate</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEBF8] bg-[#FAF9FE] text-xs font-semibold text-[#5A5270]">
                    <th className="py-3.5 pl-6 pr-4 whitespace-nowrap">Certificate ID</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Student & Course</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Internship Period</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBF8] text-sm">
                  {filteredCertificates.map((record) => {
                    const isRevoked = record.status === 'REVOKED';
                    const isBusy = actionBusyId === record.certificateId;

                    return (
                      <tr
                        key={record.certificateId}
                        className="hover:bg-[#FAF9FE]/70 transition-colors"
                      >
                        <td className="py-4 pl-6 pr-4 align-top whitespace-nowrap">
                          <span className="font-mono text-xs sm:text-sm font-semibold text-[#4C1D95] tabular-nums">
                            {record.certificateId}
                          </span>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[#6E6587]">
                            <button
                              type="button"
                              onClick={() => void handleCopyUrl(record.certificateId)}
                              className="inline-flex items-center gap-1 hover:text-[#5B21B6] transition-colors cursor-pointer"
                            >
                              {copiedId === record.certificateId ? (
                                <>
                                  <Check className="w-3 h-3 text-[#16A34A]" aria-hidden="true" />
                                  <span className="text-[#15803D]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" aria-hidden="true" />
                                  <span>Copy URL</span>
                                </>
                              )}
                            </button>
                            <span aria-hidden="true">·</span>
                            <Link
                              to={`/verify/${encodeURIComponent(record.certificateId)}`}
                              className="inline-flex items-center gap-1 hover:text-[#5B21B6] transition-colors"
                            >
                              <span>Verify</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <p className="font-bold text-[#18132A]">{record.studentName}</p>
                          <p className="mt-0.5 text-xs text-[#5A5270]">
                            {record.courseName} · {record.category} · {record.companyName}
                          </p>
                        </td>

                        <td className="py-4 px-4 align-top whitespace-nowrap">
                          <p className="text-xs sm:text-sm font-medium text-[#18132A] tabular-nums">
                            {record.startDate} – {record.endDate}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6E6587] tabular-nums">
                            {record.duration}
                          </p>
                        </td>

                        <td className="py-4 px-4 align-top whitespace-nowrap">
                          {isRevoked ? (
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Revoked</span>
                              </span>
                              {record.revocationReason && (
                                <p className="mt-0.5 text-[11px] text-[#7F1D1D] max-w-[180px] truncate" title={record.revocationReason}>
                                  {record.revocationReason}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Active</span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 pl-4 pr-6 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setQrModal({ certificate: record, justCreated: false })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#4C1D95] bg-[#F5F2FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>QR Code</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setFormError('');
                                setFormModal({ open: true, mode: 'edit', record });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#18132A] bg-white hover:bg-[#FAF9FE] border border-[#D4CCE8] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Edit</span>
                            </button>

                            {isRevoked ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReinstate(record.certificateId)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Reinstate</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setRevokeReason('');
                                  setRevokeTarget(record);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Revoke</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* REGISTER / EDIT CERTIFICATE MODAL */}
      {formModal.open && (
        <CertificateFormModal
          mode={formModal.mode}
          initialRecord={formModal.mode === 'edit' ? formModal.record : null}
          submitting={formSubmitting}
          serverError={formError}
          onClose={() => setFormModal({ open: false })}
          onSubmit={handleSaveCertificate}
        />
      )}

      {/* QR CODE & VERIFICATION URL MODAL */}
      {qrModal && (
        <AdminQrModal
          certificate={qrModal.certificate}
          justCreated={qrModal.justCreated}
          onClose={() => setQrModal(null)}
        />
      )}

      {/* REVOKE CONFIRMATION MODAL */}
      {revokeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-modal-title"
          className="fixed inset-0 z-50 bg-[#18132A]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#FECACA] rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-5 bg-[#FEF2F2] border-b border-[#FECACA] flex items-start justify-between gap-4">
              <div>
                <h2 id="revoke-modal-title" className="text-base font-bold text-[#7F1D1D]">
                  Revoke Certificate {revokeTarget.certificateId}
                </h2>
                <p className="mt-1 text-xs text-[#991B1B]">
                  {revokeTarget.studentName} · {revokeTarget.courseName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                aria-label="Close revoke confirmation"
                className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmRevoke} className="p-6 space-y-4">
              <p className="text-sm text-[#5A5270] leading-relaxed">
                Once revoked, scanning this certificate&apos;s QR code or entering its ID on the public verification page will immediately show a red revoked/invalid warning and withhold student details.
              </p>

              <div>
                <label
                  htmlFor="revoke-reason-input"
                  className="block text-xs font-semibold text-[#18132A]"
                >
                  Revocation Reason (Optional, internal record only)
                </label>
                <input
                  id="revoke-reason-input"
                  type="text"
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="e.g., Issued in error or superseded"
                  maxLength={240}
                  className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#B91C1C] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRevokeTarget(null)}
                  className="px-4 py-2 text-sm font-semibold text-[#5A5270] bg-white hover:bg-[#FAF9FE] border border-[#D4CCE8] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusyId === revokeTarget.certificateId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Confirm Revocation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminPortalPage() {
  return (
    <AdminAuthGate>
      <AdminPortalWorkspace />
    </AdminAuthGate>
  );
}
