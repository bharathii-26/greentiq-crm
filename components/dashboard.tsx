'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Search,
  Plus,
  SlidersHorizontal,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  GripVertical,
  Download,
  Sun,
  Moon,
  Users,
  Activity,
  Phone,
  CheckCircle2,
  X,
  Save,
  Command,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';

import type {
  Customer,
  CustomerInput,
  CustomerStatus,
} from '@/types/customer';

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  reorderCustomers,
} from '@/lib/api';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';

import CustomerForm from './customer-form';

const statuses: CustomerStatus[] = [
  'Active',
  'Inactive',
  'Prospect',
  'Lead',
  'Archived',
];

export default function Dashboard() {
  const qc = useQueryClient();

  const { theme, setTheme } = useTheme();

  // Fix for Next.js hydration mismatch
  const [mounted, setMounted] = useState(false);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [company, setCompany] = useState('All');

  // Keep the API order by default so drag-and-drop order is preserved.
  // Clicking a sortable column enables sorting; dragging clears the active sort.
  const [sort, setSort] = useState<{
    key: keyof Customer;
    dir: 'asc' | 'desc';
  } | null>(null);

  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [detail, setDetail] = useState<Customer>();
  const [editing, setEditing] = useState<Customer>();

  const [filter, setFilter] = useState({
    statuses: [] as CustomerStatus[],
    company: 'All',
    from: '',
    to: '',
    phone: '',
    email: '',
  });

  const [saved, setSaved] = useState<string[]>([
    'Active Customers',
    'Recent Contacts',
    'Inactive Leads',
  ]);

  const [selected, setSelected] = useState<string[]>([]);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Hydration fix
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);

    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault();
        setFiltersOpen(true);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const q = useQuery({
    queryKey: ['customers'],
    queryFn: getCustomers,
  });

  const create = useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer added');
      setFormOpen(false);
    },
  });

  const update = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: CustomerInput;
    }) => updateCustomer(id, input),

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer updated');
      setFormOpen(false);
      setEditing(undefined);
    },
  });

  const remove = useMutation({
    mutationFn: deleteCustomer,

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer deleted');
      setDetail(undefined);
    },
  });

  const reorder = useMutation({
    mutationFn: reorderCustomers,

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const companies = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set((q.data || []).map((c) => c.company))
      ),
    ],
    [q.data]
  );

  const filtered = useMemo(() => {
    let rows = [...(q.data || [])].filter((c) => {
      const text = debouncedSearch.toLowerCase();

      const searchOk =
        !text ||
        [c.name, c.email, c.phone, c.company].some((v) =>
          v.toLowerCase().includes(text)
        );

      const statusOk =
        status === 'All' || c.status === status;

      const companyOk =
        company === 'All' || c.company === company;

      const fs =
        filter.statuses.length === 0 ||
        filter.statuses.includes(c.status);

      const fc =
        filter.company === 'All' ||
        c.company === filter.company;

      const fromOk =
        !filter.from ||
        c.lastContactDate >= filter.from;

      const toOk =
        !filter.to ||
        c.lastContactDate <= filter.to;

      const phoneOk =
        !filter.phone ||
        c.phone
          .toLowerCase()
          .includes(filter.phone.toLowerCase());

      const emailOk =
        !filter.email ||
        c.email
          .toLowerCase()
          .includes(filter.email.toLowerCase());

      return (
        searchOk &&
        statusOk &&
        companyOk &&
        fs &&
        fc &&
        fromOk &&
        toOk &&
        phoneOk &&
        emailOk
      );
    });

    // Do not sort when no sort is selected. This is important because
    // the backend/API order is the persisted drag-and-drop order.
    if (sort) {
      rows.sort((a, b) => {
        const av = String(a[sort.key]);
        const bv = String(b[sort.key]);

        return (
          av.localeCompare(bv, undefined, {
            numeric: true,
          }) * (sort.dir === 'asc' ? 1 : -1)
        );
      });
    }

    return rows;
  }, [
    q.data,
    debouncedSearch,
    status,
    company,
    filter,
    sort,
  ]);

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  useEffect(() => {
    if (page > pages) {
      setPage(pages);
    }
  }, [page, pages]);

  const visible = filtered.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const activeFilterCount =
    (filter.statuses.length ? 1 : 0) +
    (filter.company !== 'All' ? 1 : 0) +
    (filter.from ? 1 : 0) +
    (filter.to ? 1 : 0) +
    (filter.phone ? 1 : 0) +
    (filter.email ? 1 : 0);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  function submit(v: CustomerInput) {
    if (editing) {
      update.mutate({
        id: editing.id,
        input: v,
      });
    } else {
      create.mutate(v);
    }
  }

  function toggleSort(key: keyof Customer) {
    setSort((s) => ({
      key,
      dir:
        s?.key === key && s.dir === 'asc'
          ? 'desc'
          : 'asc',
    }));
    setPage(1);
  }

  function clearFilters() {
    setFilter({
      statuses: [],
      company: 'All',
      from: '',
      to: '',
      phone: '',
      email: '',
    });

    setStatus('All');
    setCompany('All');
    setSearch('');
  }

  function exportCsv() {
    const headers = [
      'Name',
      'Email',
      'Phone',
      'Company',
      'Status',
      'Last Contact Date',
    ];

    const csv = [
      headers,
      ...filtered.map((c) =>
        headers.map((h) =>
          String(
            c[
              h.replaceAll(
                ' ',
                ''
              ) as keyof Customer
            ] ?? ''
          )
        )
      ),
    ]
      .map((r) =>
        r
          .map((v) =>
            `"${v.replaceAll('"', '""')}"`
          )
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv',
    });

    const a = document.createElement('a');

    a.href = URL.createObjectURL(blob);
    a.download = 'filtered-customers.csv';
    a.click();

    URL.revokeObjectURL(a.href);

    toast.success('CSV exported');
  }

  function applyTemplate(name: string) {
    if (name === 'Active Customers') {
      setFilter({
        ...filter,
        statuses: ['Active'],
      });
    }

    if (name === 'Recent Contacts') {
      setFilter({
        ...filter,
        from: new Date(
          Date.now() - 30 * 86400000
        )
          .toISOString()
          .slice(0, 10),
        to: new Date()
          .toISOString()
          .slice(0, 10),
      });
    }

    if (name === 'Inactive Leads') {
      setFilter({
        ...filter,
        statuses: ['Inactive', 'Lead'],
      });
    }

    toast.success(`${name} applied`);
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-4 px-4 lg:px-6">

          <div className="flex items-center gap-2 font-bold">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/20 text-primary">
              <Users className="h-5 w-5" />
            </div>

            <span>
              Greentiq{' '}
              <span className="text-slate-500">
                CRM
              </span>
            </span>
          </div>

          <div className="hidden flex-1 max-w-xl md:block">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />

              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search customers..."
                className="pl-9 pr-16"
              />

              <span className="absolute right-2 top-2 hidden rounded border px-1.5 py-0.5 text-[10px] text-slate-500 sm:block">
                ⌘ K
              </span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">

            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setTheme(
                  theme === 'dark'
                    ? 'light'
                    : 'dark'
                )
              }
              title="Toggle theme"
            >
              {mounted ? (
                theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() =>
                setFiltersOpen(true)
              }
              className="relative"
            >
              <SlidersHorizontal className="h-4 w-4" />

              {activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px]">
                  {activeFilterCount}
                </span>
              )}
            </Button>

            <Button
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />

              <span className="hidden sm:inline">
                Add Customer
              </span>
            </Button>

          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-6 lg:px-6">

        <section className="mb-6 grid gap-4 md:grid-cols-3">

          <Stat
            icon={<Users />}
            label="Total Customers"
            value={q.data?.length ?? 0}
            trend="All customers"
          />

          <Stat
            icon={<Activity />}
            label="Active Customers"
            value={
              (q.data || []).filter(
                (c) => c.status === 'Active'
              ).length
            }
            trend="Currently active"
          />

          <Stat
            icon={<Phone />}
            label="Contacted This Month"
            value={
              (q.data || []).filter((c) =>
                c.lastContactDate.startsWith(
                  new Date()
                    .toISOString()
                    .slice(0, 7)
                )
              ).length
            }
            trend="Based on last contact"
          />

        </section>

        <section className="glass rounded-xl overflow-hidden">

          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">

            <div>
              <h1 className="text-lg font-semibold">
                Customers
              </h1>

              <p className="text-xs text-slate-500">
                {filtered.length} matching customers
              </p>
            </div>

            <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">

              <div className="relative min-w-[220px] flex-1 md:max-w-xs md:hidden">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />

                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search customers..."
                  className="pl-9"
                />
              </div>

              <Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                {['All', ...statuses].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>

              <Select
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setPage(1);
                }}
              >
                {companies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>

              <Button
                variant="outline"
                onClick={() =>
                  setFiltersOpen(true)
                }
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters{' '}
                {activeFilterCount > 0 &&
                  `(${activeFilterCount})`}
              </Button>

              <Button
                variant="outline"
                onClick={exportCsv}
              >
                <Download className="h-4 w-4" />
                CSV
              </Button>

            </div>
          </div>

          {selected.length > 0 && (
            <div className="flex items-center gap-2 border-b bg-primary/5 px-4 py-2 text-sm">

              <span>
                {selected.length} selected
              </span>

              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  selected.forEach((id) => {
                    const c = q.data?.find(
                      (x) => x.id === id
                    );

                    if (c) {
                      update.mutate({
                        id,
                        input: {
                          ...c,
                          status: 'Inactive',
                        },
                      });
                    }
                  });

                  setSelected([]);
                }}
              >
                Bulk Inactivate
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setSelected([])
                }
              >
                Clear
              </Button>

            </div>
          )}

          {q.isLoading ? (
            <div className="p-12 text-center text-slate-400">
              Loading customers...
            </div>
          ) : q.isError ? (
            <div className="p-12 text-center text-red-400">
              Could not load customers. Refresh and try again.
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active, over }) => {
                if (
                  !over ||
                  active.id === over.id
                ) {
                  return;
                }

                // Reorder the complete API list, not the filtered list.
                // This keeps drag-and-drop persistence correct even when
                // search/filters/pagination are active.
                const current = q.data || [];
                const old = current.findIndex(
                  (c) => c.id === active.id
                );
                const nw = current.findIndex(
                  (c) => c.id === over.id
                );

                if (old < 0 || nw < 0) return;

                const ids = arrayMove(
                  current.map((c) => c.id),
                  old,
                  nw
                );

                // Optimistically update the visible order.
                qc.setQueryData<Customer[]>(
                  ['customers'],
                  (previous) =>
                    previous
                      ? arrayMove(previous, old, nw)
                      : previous
                );

                // Clear any active column sort so the saved drag order is shown.
                setSort(null);
                setPage(1);
                reorder.mutate(ids);
              }}
            >
              <SortableContext
                items={visible.map((c) => c.id)}
                strategy={
                  verticalListSortingStrategy
                }
              >
                <div className="overflow-x-auto">

                  <table className="w-full min-w-[950px] text-left text-sm">

                    <thead className="bg-slate-950/50 text-xs uppercase tracking-wide text-slate-500">

                      <tr>

                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={
                              visible.length > 0 &&
                              visible.every((c) =>
                                selected.includes(c.id)
                              )
                            }
                            onChange={(e) =>
                              setSelected(
                                e.target.checked
                                  ? [
                                      ...new Set([
                                        ...selected,
                                        ...visible.map(
                                          (c) => c.id
                                        ),
                                      ]),
                                    ]
                                  : selected.filter(
                                      (id) =>
                                        !visible.some(
                                          (c) =>
                                            c.id === id
                                        )
                                    )
                              )
                            }
                          />
                        </th>

                        <Th
                          label="Name"
                          sort={() =>
                            toggleSort('name')
                          }
                        />

                        <Th
                          label="Email"
                          sort={() =>
                            toggleSort('email')
                          }
                        />

                        <Th label="Phone" />
                        <Th label="Company" />
                        <Th label="Status" />

                        <Th
                          label="Last Contact"
                          sort={() =>
                            toggleSort(
                              'lastContactDate'
                            )
                          }
                        />

                        <th className="px-4 py-3">
                          Actions
                        </th>

                      </tr>

                    </thead>

                    <tbody>
                      {visible.map((c) => (
                        <CustomerRow
                          key={c.id}
                          customer={c}
                          selected={selected.includes(
                            c.id
                          )}
                          onSelect={(v) =>
                            setSelected((s) =>
                              v
                                ? [...s, c.id]
                                : s.filter(
                                    (id) =>
                                      id !== c.id
                                  )
                            )
                          }
                          onOpen={() =>
                            setDetail(c)
                          }
                          onEdit={() => {
                            setEditing(c);
                            setFormOpen(true);
                          }}
                          onDelete={() => {
                            if (
                              confirm(
                                `Delete ${c.name}?`
                              )
                            ) {
                              remove.mutate(c.id);
                            }
                          }}
                        />
                      ))}
                    </tbody>

                  </table>

                </div>
              </SortableContext>
            </DndContext>
          )}

          <div className="flex flex-col gap-3 border-t px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">

            <span>
              Showing{' '}
              {filtered.length
                ? (page - 1) * pageSize + 1
                : 0}{' '}
              to{' '}
              {Math.min(
                page * pageSize,
                filtered.length
              )}{' '}
              of {filtered.length} entries
            </span>

            <div className="flex items-center gap-2">

              <Select
                value={String(pageSize)}
                onChange={(e) => {
                  setPageSize(
                    Number(e.target.value)
                  );
                  setPage(1);
                }}
              >
                <option>10</option>
                <option>25</option>
                <option>50</option>
              </Select>

              <Button
                variant="outline"
                size="icon"
                disabled={page === 1}
                onClick={() =>
                  setPage((p) => p - 1)
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <span>
                Page {page} / {pages}
              </span>

              <Button
                variant="outline"
                size="icon"
                disabled={page === pages}
                onClick={() =>
                  setPage((p) => p + 1)
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>

            </div>
          </div>

        </section>
      </main>

      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
      >
        <DialogHeader>
          <DialogTitle>
            {editing
              ? 'Edit Customer'
              : 'Add Customer'}
          </DialogTitle>

          <DialogClose
            onClick={() =>
              setFormOpen(false)
            }
          />
        </DialogHeader>

        <DialogContent>
          <CustomerForm
            customer={editing}
            onSubmit={submit}
            onCancel={() =>
              setFormOpen(false)
            }
            saving={
              create.isPending ||
              update.isPending
            }
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!detail}
        onOpenChange={(v) =>
          !v && setDetail(undefined)
        }
      >
        {detail && (
          <>
            <DialogHeader>
              <DialogTitle>
                Customer Details
              </DialogTitle>

              <DialogClose
                onClick={() =>
                  setDetail(undefined)
                }
              />
            </DialogHeader>

            <DialogContent>

              <div className="flex items-start justify-between gap-4">

                <div>
                  <div className="mb-1 text-xl font-semibold">
                    {detail.name}
                  </div>

                  <div className="text-sm text-slate-400">
                    {detail.company}
                  </div>
                </div>

                <StatusBadge
                  status={detail.status}
                />

              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">

                <Info
                  label="Email"
                  value={detail.email}
                />

                <Info
                  label="Phone"
                  value={detail.phone}
                />

                <Info
                  label="Company"
                  value={detail.company}
                />

                <Info
                  label="Last Contact"
                  value={
                    detail.lastContactDate
                  }
                />

                <Info
                  label="Created"
                  value={detail.createdAt}
                />

                <Info
                  label="Updated"
                  value={detail.updatedAt}
                />

              </div>

              <div className="mt-6 rounded-lg border bg-slate-950/40 p-4">

                <div className="mb-2 text-xs font-semibold uppercase text-slate-500">
                  Notes & Interactions
                </div>

                <p className="text-sm leading-6 text-slate-300">
                  {detail.notes ||
                    'No notes added.'}
                </p>

              </div>

              <div className="mt-5 flex justify-end gap-2">

                <Button
                  variant="destructive"
                  onClick={() => {
                    if (
                      confirm(
                        `Delete ${detail.name}?`
                      )
                    ) {
                      remove.mutate(
                        detail.id
                      );
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>

                <Button
                  onClick={() => {
                    setEditing(detail);
                    setFormOpen(true);
                    setDetail(undefined);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit Customer
                </Button>

              </div>

            </DialogContent>
          </>
        )}
      </Dialog>

      <FilterPanel
        open={filtersOpen}
        onClose={() =>
          setFiltersOpen(false)
        }
        filter={filter}
        setFilter={setFilter}
        companies={companies}
        saved={saved}
        onSave={(n) => {
          if (n && !saved.includes(n)) {
            setSaved((s) => [...s, n]);
          }

          toast.success('Filter saved');
        }}
        onTemplate={applyTemplate}
        onClear={clearFilters}
      />
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  trend,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  trend: string;
}) {
  return (
    <div className="glass rounded-xl p-5">

      <div className="flex items-center justify-between">

        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>

        <CheckCircle2 className="h-4 w-4 text-emerald-400" />

      </div>

      <div className="mt-4 text-3xl font-bold">
        {value.toLocaleString()}
      </div>

      <div className="mt-1 text-sm text-slate-400">
        {label}
      </div>

      <div className="mt-2 text-xs text-emerald-400">
        {trend}
      </div>

    </div>
  );
}

function Th({
  label,
  sort,
}: {
  label: string;
  sort?: () => void;
}) {
  return (
    <th className="px-4 py-3">
      <button
        className="inline-flex items-center gap-1 hover:text-slate-200"
        onClick={sort}
      >
        {label}

        {sort && (
          <ArrowUpDown className="h-3 w-3" />
        )}
      </button>
    </th>
  );
}

function CustomerRow({
  customer,
  selected,
  onSelect,
  onOpen,
  onEdit,
  onDelete,
}: {
  customer: Customer;
  selected: boolean;
  onSelect: (v: boolean) => void;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: customer.id,
  });

  return (
    <tr
      ref={setNodeRef}
      style={{
        transform:
          CSS.Transform.toString(
            transform
          ),
        transition,
      }}
      className={`border-t border-white/5 hover:bg-white/[.03] ${
        isDragging ? 'opacity-60' : ''
      }`}
    >

      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) =>
            onSelect(e.target.checked)
          }
        />
      </td>

      <td className="px-4 py-3">

        <div className="flex items-center gap-2">

          <button
            {...attributes}
            {...listeners}
            className="text-slate-600 hover:text-slate-300"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <button
            className="text-left font-medium hover:text-primary"
            onClick={onOpen}
          >
            {customer.name}
          </button>

        </div>

      </td>

      <td className="px-4 py-3 text-slate-400">
        {customer.email}
      </td>

      <td className="px-4 py-3 text-slate-400">
        {customer.phone}
      </td>

      <td className="px-4 py-3">
        {customer.company}
      </td>

      <td className="px-4 py-3">
        <StatusBadge
          status={customer.status}
        />
      </td>

      <td className="px-4 py-3 text-slate-400">
        {customer.lastContactDate}
      </td>

      <td className="px-4 py-3">

        <div className="flex gap-1">

          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
          >
            <Pencil className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4 text-red-400" />
          </Button>

        </div>

      </td>

    </tr>
  );
}

function StatusBadge({
  status,
}: {
  status: CustomerStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-[11px] font-medium ${
        status === 'Active'
          ? 'bg-emerald-500/15 text-emerald-400'
          : status === 'Inactive'
          ? 'bg-slate-500/15 text-slate-400'
          : status === 'Prospect'
          ? 'bg-blue-500/15 text-blue-400'
          : status === 'Lead'
          ? 'bg-amber-500/15 text-amber-400'
          : 'bg-purple-500/15 text-purple-400'
      }`}
    >
      {status}
    </span>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>

      <div className="mt-1 text-sm">
        {value}
      </div>
    </div>
  );
}

function FilterPanel({
  open,
  onClose,
  filter,
  setFilter,
  companies,
  saved,
  onSave,
  onTemplate,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  filter: any;
  setFilter: (v: any) => void;
  companies: string[];
  saved: string[];
  onSave: (n: string) => void;
  onTemplate: (n: string) => void;
  onClear: () => void;
}) {
  const [name, setName] = useState('');

  return (
    <div
      className={`fixed inset-0 z-40 ${
        open
          ? 'pointer-events-auto'
          : 'pointer-events-none'
      }`}
    >

      <div
        className={`absolute inset-0 bg-black/60 transition-opacity ${
          open
            ? 'opacity-100'
            : 'opacity-0'
        }`}
        onClick={onClose}
      />

      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md border-l bg-slate-950 p-5 shadow-2xl transition-transform ${
          open
            ? 'translate-x-0'
            : 'translate-x-full'
        }`}
      >

        <div className="flex items-center justify-between">

          <div>
            <h2 className="text-lg font-semibold">
              Filters
            </h2>

            <p className="text-xs text-slate-500">
              Refine customers with multiple criteria
            </p>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>

        </div>

        <div className="mt-5 space-y-5 overflow-y-auto pb-24">

          <div>

            <div className="mb-2 flex items-center justify-between text-sm font-medium">
              <span>Status</span>

              <button
                className="text-xs text-primary"
                onClick={() =>
                  setFilter({
                    ...filter,
                    statuses: [],
                  })
                }
              >
                Clear
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">

              {statuses.map((s) => (
                <label
                  key={s}
                  className="flex items-center gap-2 rounded border p-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={filter.statuses.includes(
                      s
                    )}
                    onChange={(e) =>
                      setFilter({
                        ...filter,
                        statuses:
                          e.target.checked
                            ? [
                                ...filter.statuses,
                                s,
                              ]
                            : filter.statuses.filter(
                                (x: string) =>
                                  x !== s
                              ),
                      })
                    }
                  />

                  {s}
                </label>
              ))}

            </div>
          </div>

          <div>

            <label className="mb-2 block text-sm font-medium">
              Company
            </label>

            <Select
              className="w-full"
              value={filter.company}
              onChange={(e) =>
                setFilter({
                  ...filter,
                  company:
                    e.target.value,
                })
              }
            >
              {companies.map((c) => (
                <option key={c}>
                  {c}
                </option>
              ))}
            </Select>

          </div>

          <div>

            <label className="mb-2 block text-sm font-medium">
              Date Range (Last Contact)
            </label>

            <div className="grid grid-cols-2 gap-2">

              <Input
                type="date"
                value={filter.from}
                onChange={(e) =>
                  setFilter({
                    ...filter,
                    from: e.target.value,
                  })
                }
              />

              <Input
                type="date"
                value={filter.to}
                onChange={(e) =>
                  setFilter({
                    ...filter,
                    to: e.target.value,
                  })
                }
              />

            </div>
          </div>

          <div>

            <label className="mb-2 block text-sm font-medium">
              Phone Number
            </label>

            <Input
              placeholder="Search / partial match"
              value={filter.phone}
              onChange={(e) =>
                setFilter({
                  ...filter,
                  phone: e.target.value,
                })
              }
            />

          </div>

          <div>

            <label className="mb-2 block text-sm font-medium">
              Email Contains
            </label>

            <Input
              placeholder="e.g. @gmail.com"
              value={filter.email}
              onChange={(e) =>
                setFilter({
                  ...filter,
                  email: e.target.value,
                })
              }
            />

          </div>

          <div>

            <div className="mb-2 text-sm font-medium">
              Save Custom Filter
            </div>

            <div className="flex gap-2">

              <Input
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Filter name"
              />

              <Button
                onClick={() => {
                  onSave(name.trim());
                  setName('');
                }}
              >
                <Save className="h-4 w-4" />
              </Button>

            </div>
          </div>

          <div>

            <div className="mb-2 text-sm font-medium">
              Pre-built Filter Templates
            </div>

            <div className="space-y-2">

              {saved.map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    onTemplate(s)
                  }
                  className="block w-full rounded border p-2 text-left text-xs hover:bg-white/5"
                >
                  {s}
                </button>
              ))}

            </div>
          </div>

        </div>

        <div className="absolute bottom-0 left-0 right-0 flex gap-2 border-t bg-slate-950 p-4">

          <Button
            variant="outline"
            className="flex-1"
            onClick={onClear}
          >
            Clear All
          </Button>

          <Button
            className="flex-1"
            onClick={onClose}
          >
            Apply Filters
          </Button>

        </div>

      </aside>
    </div>
  );
}