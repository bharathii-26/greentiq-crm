# Greentiq CRM Dashboard

Advanced CRM dashboard built from the supplied task requirements using Next.js App Router, TypeScript, Tailwind CSS, shadcn-style UI components, TanStack Query, and dnd-kit.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Included

- Customer table with search, sorting, responsive layout and 10/25/50 pagination
- Advanced filter drawer: status, company, date range, phone, email
- Saved filters and pre-built templates
- Add/edit/delete customer with Zod + React Hook Form validation
- Customer details modal and notes
- TanStack Query fetching, caching and mutation refetching
- dnd-kit drag-and-drop customer reordering
- Bulk inactivate action
- CSV export of filtered customers
- Dark/light mode
- Debounced search and Cmd/Ctrl+K filter shortcut
- Loading/error states and toast feedback

Data is stored locally in `data/customers.json` for development/demo use.
