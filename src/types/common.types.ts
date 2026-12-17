export interface PaginationMeta {
  currentPage: number;
  nextPage: number | null;
  prevPage: number | null;
  totalPage: number;
  totalRecords: number;
}

export interface GlobalResponse<T> {
  message: string;
  data: T;
  pagination?: PaginationMeta | null;
  reqId: string;
  status: 'T' | 'F';
}

export interface ErrorResponse {
  message: string;
  data?: unknown;
  reqId?: string;
}
