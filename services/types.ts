/** Shapes shared by every API endpoint. */

/** Paginated list response. `nextPage: null` means "no more pages". */
export type Page<T> = {
  items: T[];
  nextPage: number | null;
  total: number;
};

/** Every error the API returns has this body. */
export type ApiErrorBody = {
  message: string;
  code?: string;
};
