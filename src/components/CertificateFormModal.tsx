import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { AdminCertificateRecord, CertificateFormPayload } from '../types/certificate';
import {
  calculateInclusiveDuration,
  formatIsoToCertificateDate,
  parseCertificateDateToIso,
} from '../utils/certificates';

interface CertificateFormModalProps {
  mode: 'create' | 'edit';
  initialRecord?: AdminCertificateRecord | null;
  submitting: boolean;
  serverError: string;
  onClose: () => void;
  onSubmit: (payload: CertificateFormPayload) => Promise<void>;
}

export function CertificateFormModal({
  mode,
  initialRecord,
  submitting,
  serverError,
  onClose,
  onSubmit,
}: CertificateFormModalProps) {
  const [studentName, setStudentName] = useState(initialRecord?.studentName ?? '');
  const [courseName, setCourseName] = useState(initialRecord?.courseName ?? '');
  const [category, setCategory] = useState(initialRecord?.category ?? 'INTERNSHIP');
  const [companyName, setCompanyName] = useState(initialRecord?.companyName ?? 'CORIZO');
  const [certificateType, setCertificateType] = useState(
    initialRecord?.certificateType ?? 'Internship Certificate'
  );
  const [startDateIso, setStartDateIso] = useState(
    initialRecord ? parseCertificateDateToIso(initialRecord.startDate) : ''
  );
  const [endDateIso, setEndDateIso] = useState(
    initialRecord ? parseCertificateDateToIso(initialRecord.endDate) : ''
  );
  const [duration, setDuration] = useState(initialRecord?.duration ?? '');
  const [durationTouched, setDurationTouched] = useState(Boolean(initialRecord?.duration));
  const [localError, setLocalError] = useState('');

  // Auto-calculate inclusive duration whenever Start Date or End Date changes (unless manually customized)
  useEffect(() => {
    if (!startDateIso || !endDateIso) return;
    if (!durationTouched) {
      const computed = calculateInclusiveDuration(startDateIso, endDateIso);
      if (computed) {
        setDuration(computed);
      }
    }
  }, [startDateIso, endDateIso, durationTouched]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError('');

    const cleanStudent = studentName.trim();
    const cleanCourse = courseName.trim();
    const cleanCategory = category.trim();
    const cleanCompany = companyName.trim();
    const cleanType = certificateType.trim() || 'Internship Certificate';

    if (cleanStudent.length < 2) {
      setLocalError('Please enter the student name.');
      return;
    }
    if (cleanCourse.length < 2) {
      setLocalError('Please enter the course name.');
      return;
    }
    if (!cleanCategory) {
      setLocalError('Please enter the category.');
      return;
    }
    if (!cleanCompany) {
      setLocalError('Please enter the company name.');
      return;
    }
    if (!startDateIso || !endDateIso) {
      setLocalError('Please select both Start Date and End Date.');
      return;
    }
    if (Date.parse(endDateIso) < Date.parse(startDateIso)) {
      setLocalError('End Date cannot be earlier than Start Date.');
      return;
    }

    const formattedStart = formatIsoToCertificateDate(startDateIso);
    const formattedEnd = formatIsoToCertificateDate(endDateIso);
    const resolvedDuration =
      duration.trim() || calculateInclusiveDuration(startDateIso, endDateIso);

    if (!resolvedDuration) {
      setLocalError('Please enter the internship duration.');
      return;
    }

    await onSubmit({
      studentName: cleanStudent.toUpperCase(),
      courseName: cleanCourse.toUpperCase(),
      category: cleanCategory.toUpperCase(),
      companyName: cleanCompany.toUpperCase(),
      certificateType: cleanType,
      startDate: formattedStart,
      endDate: formattedEnd,
      duration: resolvedDuration,
    });
  };

  const displayError = localError || serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      className="fixed inset-0 z-50 bg-[#18132A]/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-white border border-[#E6E1F4] rounded-xl shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-5 border-b border-[#EFEBF8] flex items-center justify-between gap-4">
          <div>
            <h2 id="certificate-modal-title" className="text-lg font-bold text-[#18132A]">
              {mode === 'create'
                ? 'Register New Certificate'
                : `Edit Certificate ${initialRecord?.certificateId}`}
            </h2>
            <p className="mt-0.5 text-xs text-[#6E6587]">
              {mode === 'create'
                ? 'A unique Certificate ID and verification QR code will be generated automatically.'
                : 'Updates immediately reflect on the public verification page for this Certificate ID.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#6E6587] hover:text-[#18132A] hover:bg-[#F5F2FF] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="field-student-name" className="block text-xs font-semibold text-[#18132A]">
                Student Name
              </label>
              <input
                id="field-student-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g., MOHAMED IRSHAD S"
                maxLength={120}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-course-name" className="block text-xs font-semibold text-[#18132A]">
                Course Name
              </label>
              <input
                id="field-course-name"
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="e.g., DATA ANALYTICS"
                maxLength={140}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-category" className="block text-xs font-semibold text-[#18132A]">
                Category
              </label>
              <input
                id="field-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., INTERNSHIP"
                maxLength={80}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-company-name" className="block text-xs font-semibold text-[#18132A]">
                Company Name
              </label>
              <input
                id="field-company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="CORIZO"
                maxLength={100}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-certificate-type" className="block text-xs font-semibold text-[#18132A]">
                Certificate Type
              </label>
              <input
                id="field-certificate-type"
                type="text"
                value={certificateType}
                onChange={(e) => setCertificateType(e.target.value)}
                placeholder="Internship Certificate"
                maxLength={80}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-start-date" className="block text-xs font-semibold text-[#18132A]">
                Start Date
              </label>
              <input
                id="field-start-date"
                type="date"
                value={startDateIso}
                onChange={(e) => {
                  setStartDateIso(e.target.value);
                  setDurationTouched(false);
                }}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div>
              <label htmlFor="field-end-date" className="block text-xs font-semibold text-[#18132A]">
                End Date
              </label>
              <input
                id="field-end-date"
                type="date"
                value={endDateIso}
                onChange={(e) => {
                  setEndDateIso(e.target.value);
                  setDurationTouched(false);
                }}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="field-duration" className="block text-xs font-semibold text-[#18132A]">
                Internship Duration
              </label>
              <input
                id="field-duration"
                type="text"
                value={duration}
                onChange={(e) => {
                  setDuration(e.target.value);
                  setDurationTouched(true);
                }}
                placeholder="Auto-calculated from dates (e.g., 18 Days or 1 Month)"
                maxLength={60}
                required
                className="mt-1.5 w-full h-10 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20"
              />
            </div>
          </div>

          {displayError && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C]">
              {displayError}
            </p>
          )}

          <div className="pt-3 border-t border-[#EFEBF8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-[#5A5270] hover:text-[#18132A] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{mode === 'create' ? 'Register & Generate QR' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
