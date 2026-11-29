import tls from 'tls';

export function checkCertificate(hostname, port = 443, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host: hostname, port, servername: hostname, rejectUnauthorized: false, timeout }, () => {
      const cert = socket.getPeerCertificate();
      socket.destroy();
      if (!cert || !cert.valid_to) return reject(new Error('No certificate'));
      const validFrom = new Date(cert.valid_from);
      const validTo = new Date(cert.valid_to);
      const daysLeft = Math.floor((validTo - Date.now()) / 86400000);
      resolve({
        subject: cert.subject?.CN || hostname,
        issuer: cert.issuer?.O || cert.issuer?.CN || 'Unknown',
        validFrom: validFrom.toISOString(),
        validTo: validTo.toISOString(),
        daysLeft,
        expired: daysLeft < 0,
        warning: daysLeft >= 0 && daysLeft <= 30,
        serialNumber: cert.serialNumber,
        fingerprint: cert.fingerprint256 || cert.fingerprint
      });
    });
    socket.on('error', err => reject(err));
    socket.setTimeout(timeout, () => { socket.destroy(); reject(new Error('Timeout')); });
  });
}
