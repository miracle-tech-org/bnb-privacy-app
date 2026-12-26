// Import Dependencies
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import PropTypes from "prop-types";
import clsx from "clsx";
import { useState } from "react";

// Local Imports
import { CollapsibleSearch } from "components/shared/CollapsibleSearch";
import { TableSortIcon } from "components/shared/table/TableSortIcon";
import { PaginationSection } from "components/shared/table/PaginationSection";
import { Card, Table, THead, TBody, Th, Tr, Td } from "components/ui";
import { fuzzyFilter } from "utils/react-table/fuzzyFilter";
import { useSkipper } from "utils/react-table/useSkipper";

// ----------------------------------------------------------------------

/**
 * The template's react-table layout (dashboards/crypto-1 ActivitiesTable): a toolbar with the title, a
 * collapsible search and optional actions, then the table in a card with sorting and pagination.
 */
export function DataTable({
  title,
  data,
  columns,
  testId,
  rowTestId,
  empty,
  toolbar,
  searchable = true,
  pageSize = 10,
  className,
  meta,
}) {
  const [autoResetPageIndex, skipAutoResetPageIndex] = useSkipper();
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    initialState: { pagination: { pageSize } },
    meta: { ...meta, skipAutoResetPageIndex },
    filterFns: { fuzzy: fuzzyFilter },
    getCoreRowModel: getCoreRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: fuzzyFilter,
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex,
  });

  const rows = table.getRowModel().rows;

  return (
    <div className={className} data-testid={testId}>
      <div className="table-toolbar flex items-center justify-between gap-3">
        <h2 className="dark:text-dark-100 truncate text-base font-medium tracking-wide text-gray-800">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {searchable && data.length > 0 && (
            <CollapsibleSearch
              placeholder="Search here..."
              value={globalFilter ?? ""}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
          )}
          {toolbar}
        </div>
      </div>
      <Card className="relative mt-3">
        <div className="table-wrapper min-w-full overflow-x-auto">
          <Table hoverable className="w-full text-left rtl:text-right">
            <THead>
              {table.getHeaderGroups().map((headerGroup) => (
                <Tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <Th
                      key={header.id}
                      className={clsx(
                        "dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase first:ltr:rounded-tl-lg last:ltr:rounded-tr-lg first:rtl:rounded-tr-lg last:rtl:rounded-tl-lg",
                        header.column.columnDef.meta?.align === "right" &&
                          "ltr:text-right rtl:text-left",
                      )}
                    >
                      {header.column.getCanSort() ? (
                        <div
                          className="flex cursor-pointer items-center space-x-3 select-none"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <span className="flex-1">
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </span>
                          <TableSortIcon sorted={header.column.getIsSorted()} />
                        </div>
                      ) : header.isPlaceholder ? null : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </Th>
                  ))}
                </Tr>
              ))}
            </THead>
            <TBody>
              {rows.map((row) => (
                <Tr
                  key={row.id}
                  data-testid={rowTestId}
                  className="dark:border-b-dark-500 relative border-y border-transparent border-b-gray-200"
                >
                  {row.getVisibleCells().map((cell) => (
                    <Td
                      key={cell.id}
                      className={clsx(
                        cell.column.columnDef.meta?.align === "right" &&
                          "ltr:text-right rtl:text-left",
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </Td>
                  ))}
                </Tr>
              ))}
            </TBody>
          </Table>
        </div>
        {data.length === 0 && (
          <div className="px-4 py-10 text-center sm:px-5">{empty}</div>
        )}
        {data.length > 0 && rows.length === 0 && (
          <div className="px-4 py-10 text-center sm:px-5">
            Nothing matches &ldquo;{globalFilter}&rdquo;.
          </div>
        )}
        {table.getPageCount() > 1 && (
          <div className="p-4 sm:px-5">
            <PaginationSection table={table} />
          </div>
        )}
      </Card>
    </div>
  );
}

DataTable.propTypes = {
  title: PropTypes.node,
  data: PropTypes.array.isRequired,
  columns: PropTypes.array.isRequired,
  testId: PropTypes.string,
  rowTestId: PropTypes.string,
  empty: PropTypes.node,
  toolbar: PropTypes.node,
  searchable: PropTypes.bool,
  pageSize: PropTypes.number,
  className: PropTypes.string,
  meta: PropTypes.object,
};
