import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "./button";

export function UnavailableListPage({ firstPage }: { firstPage: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/80 bg-card px-6 py-12 text-center">
      <h2 className="text-lg font-bold text-foreground">Trang này không có kết quả</h2>
      <p className="mt-2 text-sm text-muted-foreground">Quay về trang đầu để xem danh sách hiện tại.</p>
      <Button asChild variant="outline" className="mt-5">
        <Link href={firstPage}>Về trang 1</Link>
      </Button>
    </div>
  );
}

export function ListPagination({
  page,
  total,
  pageSize,
  maxPage = 999999,
  unit = "mục",
  label,
  hrefFor,
}: {
  page: number;
  total: number;
  pageSize: number;
  maxPage?: number;
  unit?: string;
  label: string;
  hrefFor: (page: number) => string;
}) {
  if (!total) return null;

  const lastPage = Math.min(maxPage, Math.ceil(total / pageSize));
  const pages = lastPage <= 5
    ? Array.from({ length: lastPage }, (_, index) => index + 1)
    : [...new Set([1, Math.max(2, page - 1), page, Math.min(lastPage - 1, page + 1), lastPage])].sort((a, b) => a - b);
  const summary = (
    <p className="text-sm text-muted-foreground">
      <span className="font-semibold text-foreground">Trang {page}/{lastPage}</span>
      <span aria-hidden="true"> · </span>
      <span>{total.toLocaleString("vi-VN")} {unit}</span>
    </p>
  );

  if (lastPage === 1) return <div className="mt-8 border-t border-border/60 pt-4">{summary}</div>;

  return (
    <nav aria-label={label} className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
      {summary}
      <div className="flex flex-wrap items-center gap-1.5">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page - 1)} prefetch={false} rel="prev">
              <ChevronLeft aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Trang trước</span>
            </Link>
          </Button>
        ) : (
          <Button disabled variant="outline" size="sm">
            <ChevronLeft aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Trang trước</span>
          </Button>
        )}
        <ul className="flex flex-wrap items-center gap-1">
          {pages.map((number, index) => (
            <li key={number} className="flex items-center gap-1">
              {index > 0 && number - pages[index - 1] > 1 && (
                <span aria-hidden="true" className="px-0.5 text-muted-foreground">…</span>
              )}
              {number === page ? (
                <span aria-current="page" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-primary px-2 text-xs font-bold text-primary-foreground">
                  <span className="sr-only">Trang </span>{number}
                </span>
              ) : (
                <Link
                  href={hrefFor(number)}
                  prefetch={false}
                  aria-label={`Trang ${number}`}
                  className={buttonVariants({ variant: "outline", size: "sm", className: "min-w-10 px-2" })}
                >
                  {number}
                </Link>
              )}
            </li>
          ))}
        </ul>
        {page < lastPage ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page + 1)} prefetch={false} rel="next">
              <span className="sr-only sm:not-sr-only">Trang sau</span>
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button disabled variant="outline" size="sm">
            <span className="sr-only sm:not-sr-only">Trang sau</span>
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </nav>
  );
}
