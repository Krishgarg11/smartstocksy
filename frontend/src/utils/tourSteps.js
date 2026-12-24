export const TOUR_STEPS = [
  {
    id: 'dashboard',
    route: '/dashboard',
    target: '[data-tour="kpi-grid"]',
    fallbackTarget: '[data-tour="nav-dashboard"]',
    title: 'Dashboard & Live Telemetry',
    description:
      'Your command center shows real-time KPIs, category distribution, Stock Health ratios, top products, and recent transactions.',
    actionHint: 'Tip: Click Next or explore any sidebar tab to continue.'
  },
  {
    id: 'products',
    route: '/products',
    target: '[data-tour="add-product-btn"]',
    fallbackTarget: '[data-tour="nav-products"]',
    title: 'Products Catalog',
    description:
      'Use "Add product" to create SKUs with purchase/selling prices and minimum stock thresholds, or search and edit items below.',
    actionHint: 'Try clicking "Add product" anytime to open the product modal.'
  },
  {
    id: 'categories',
    route: '/categories',
    target: '[data-tour="category-form"]',
    fallbackTarget: '[data-tour="nav-categories"]',
    title: 'Category Management',
    description:
      'Create and organize product categories here. Categories group your catalog and power Dashboard and Reports breakdowns.',
    actionHint: 'Categories with assigned products are protected from accidental deletion.'
  },
  {
    id: 'stock',
    route: '/stock',
    target: '[data-tour="stock-mode-toggle"]',
    fallbackTarget: '[data-tour="nav-stock"]',
    title: 'Stock Management (IN / OUT)',
    description:
      'Toggle between Stock IN and Stock OUT to record deliveries or deductions. SmartStocksy validates quantities to prevent negative stock.',
    actionHint: 'Every adjustment automatically logs an immutable transaction record.'
  },
  {
    id: 'transactions',
    route: '/transactions',
    target: '[data-tour="transactions-filters"]',
    fallbackTarget: '[data-tour="nav-transactions"]',
    title: 'Transaction History',
    description:
      'Filter your stock ledger by product, SKU, movement type (IN/OUT), or date range and inspect before/after stock balances.',
    actionHint: 'Click any row eye icon to inspect full transaction details.'
  },
  {
    id: 'suppliers',
    route: '/suppliers',
    target: '[data-tour="supplier-form"]',
    fallbackTarget: '[data-tour="nav-suppliers"]',
    title: 'Supplier Management',
    description:
      'Maintain your vendor directory with company info, contact details, addresses, and procurement notes.',
    actionHint: 'Suppliers link directly to your Purchase Orders.'
  },
  {
    id: 'purchase-orders',
    route: '/purchase-orders',
    target: '[data-tour="po-form"]',
    fallbackTarget: '[data-tour="nav-purchase-orders"]',
    title: 'Purchase Orders & Receiving',
    description:
      'Create multi-item supplier orders, mark them as ordered, and receive partial or full deliveries directly into inventory.',
    actionHint: 'Receiving stock automatically increments product quantities.'
  },
  {
    id: 'customers',
    route: '/customers',
    target: '[data-tour="customer-form"]',
    fallbackTarget: '[data-tour="nav-customers"]',
    title: 'Customer Directory',
    description:
      'Store customer contacts, companies, and delivery addresses so creating sales orders takes seconds.',
    actionHint: 'Search and edit customer records anytime from the directory.'
  },
  {
    id: 'sales-orders',
    route: '/sales-orders',
    target: '[data-tour="sales-form"]',
    fallbackTarget: '[data-tour="nav-sales-orders"]',
    title: 'Sales Orders & Fulfilment',
    description:
      'Create customer orders, confirm them, and fulfil quantities safely with real-time stock checks.',
    actionHint: 'Fulfilling an order deducts stock and logs a Stock OUT entry.'
  },
  {
    id: 'reports',
    route: '/reports',
    target: '[data-tour="reports-filters"]',
    fallbackTarget: '[data-tour="nav-reports"]',
    title: 'Reports & CSV Exports',
    description:
      'Filter inventory valuation, sales, purchases, and movement summaries by date range, then export CSV files with one click.',
    actionHint: 'You can restart this walkthrough anytime from Help / Restart Tour.'
  }
];
