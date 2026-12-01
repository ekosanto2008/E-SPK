/**
 * Mengambil seluruh baris dari query Supabase secara bertahap agar tidak terpotong
 * batas maksimal 1000 baris per permintaan bawaan PostgREST.
 * Pastikan query pemanggil menyertakan pengurutan deterministik (mis. ditambah `.order("id")`).
 */
export async function fetchAllRows<T = any>(
  buildQuery: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: any }>,
  pageSize = 1000
): Promise<T[]> {
  const allRows: T[] = [];
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await buildQuery(from, to);

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    allRows.push(...data);

    if (data.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return allRows;
}
