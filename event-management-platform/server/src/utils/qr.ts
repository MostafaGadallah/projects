import crypto from 'crypto';
import QRCode from 'qrcode';

export const generateTicketCode = (): string => {
  // Format: TKT-<random hex token> (16 bytes = 32 hex chars)
  const randomPart = crypto.randomBytes(16).toString('hex').toUpperCase();
  return `TKT-${randomPart}`;
};

export const generateQrCodeDataUrl = async (ticketCode: string): Promise<string> => {
  // Encode ONLY the secure ticket code token into the QR code
  // No sensitive PII (email, password, user name, etc.)
  return QRCode.toDataURL(ticketCode, {
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 300,
    color: {
      dark: '#1e293b',
      light: '#ffffff',
    },
  });
};
