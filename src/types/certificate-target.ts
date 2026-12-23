/** Exact internal target: one TLS host, one port and fixed private IP addresses. */
export interface InternalCertificateTarget {
  hostname: string;
  port: number;
  addresses: string[];
}

/** Stored internal target with an ID for editing and deleting in the interface. */
export interface StoredCertificateTarget extends InternalCertificateTarget {
  id: string;
}
