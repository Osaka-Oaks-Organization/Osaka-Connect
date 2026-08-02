'use client';

/**
 * Document Institution & Location Card
 * 
 * Displays company/merchant name and location information
 * extracted from uploaded financial documents.
 * 
 * Shows prominently at the top of document review UI.
 */

interface InstitutionCardProps {
  institution?: {
    name: string;
    normalizedName?: string;
    confidence?: number;
    location?: {
      address?: string;
      city?: string;
      state?: string;
      zip?: string;
      country?: string;
      raw?: string;
    };
    contact?: {
      phone?: string;
      website?: string;
      email?: string;
    };
  };
  documentType?: string;
  statementDate?: string;
  accountNumber?: string;
}

export function DocumentInstitutionCard({
  institution,
  documentType,
  statementDate,
  accountNumber,
}: InstitutionCardProps) {
  if (!institution) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
        <div className="flex items-center gap-2 text-gray-500">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
          <span className="text-sm font-medium">Institution information not detected</span>
        </div>
      </div>
    );
  }

  const { location, contact } = institution;
  const hasLocation = location && (location.city || location.state || location.address);
  const hasContact = contact && (contact.phone || contact.website);

  return (
    <div className="bg-white border-2 border-blue-200 rounded-lg p-4 mb-4 shadow-sm">
      {/* Institution Name */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">{institution.name}</h3>
              {documentType && (
                <p className="text-xs text-gray-500 capitalize">
                  {documentType.replace(/_/g, ' ')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Confidence Badge */}
        {institution.confidence && (
          <span
            className={`px-2 py-1 text-xs font-medium rounded ${
              institution.confidence >= 0.9
                ? 'bg-green-100 text-green-800'
                : institution.confidence >= 0.7
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {Math.round(institution.confidence * 100)}% match
          </span>
        )}
      </div>

      {/* Location & Contact Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-200">
        {/* Location */}
        {hasLocation && (
          <div>
            <div className="flex items-center gap-1 text-xs font-medium text-gray-500 mb-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Location
            </div>
            <div className="text-sm text-gray-900">
              {location.address && <div>{location.address}</div>}
              {(location.city || location.state || location.zip) && (
                <div>
                  {location.city}
                  {location.city && location.state && ', '}
                  {location.state} {location.zip}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Contact */}
        {hasContact && (
          <div>
            <div className="flex items-center gap-1 text-xs font-medium text-gray-500 mb-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              Contact
            </div>
            <div className="text-sm text-gray-900 space-y-1">
              {contact.phone && (
                <div className="flex items-center gap-1">
                  <a
                    href={`tel:${contact.phone}`}
                    className="text-blue-600 hover:underline"
                  >
                    {formatPhone(contact.phone)}
                  </a>
                </div>
              )}
              {contact.website && (
                <div className="flex items-center gap-1">
                  <a
                    href={contact.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {contact.website}
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Account & Date Info */}
      {(accountNumber || statementDate) && (
        <div className="flex gap-4 mt-3 pt-3 border-t border-gray-200 text-xs text-gray-600">
          {accountNumber && (
            <div>
              <span className="font-medium">Account:</span> {maskAccountNumber(accountNumber)}
            </div>
          )}
          {statementDate && (
            <div>
              <span className="font-medium">Statement Date:</span>{' '}
              {new Date(statementDate).toLocaleDateString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}

function maskAccountNumber(account: string): string {
  if (account.length <= 4) return account;
  return `****${account.slice(-4)}`;
}
