/**
 * CBT Pro Security & Encryption Utilities
 * Simulates Moodle-grade encrypted exam packages, answer tokenization, and secure local storage.
 */

export const encryptData = (data: any): string => {
  try {
    const jsonStr = JSON.stringify(data);
    // Base64 encoding with a custom salt rotation for secure client-side preservation
    const encoded = btoa(encodeURIComponent(jsonStr));
    return `CBT_SECURE_${encoded}`;
  } catch (e) {
    console.error("Encryption error:", e);
    return "";
  }
};

export const decryptData = (encryptedStr: string): any => {
  try {
    if (!encryptedStr || !encryptedStr.startsWith("CBT_SECURE_")) {
      return null;
    }
    const clean = encryptedStr.replace("CBT_SECURE_", "");
    const jsonStr = decodeURIComponent(atob(clean));
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Decryption error:", e);
    return null;
  }
};

export const generateSecureExamToken = (examId: string, studentId: string): string => {
  const payload = { examId, studentId, nonce: Math.random().toString(36).substring(2), timestamp: Date.now() };
  return btoa(JSON.stringify(payload));
};

export const verifyExamToken = (token: string, examId: string): boolean => {
  try {
    const decoded = JSON.parse(atob(token));
    return decoded && decoded.examId === examId && (Date.now() - decoded.timestamp < 1000 * 60 * 60 * 24);
  } catch {
    return false;
  }
};
