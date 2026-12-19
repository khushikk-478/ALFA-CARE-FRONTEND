import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, Boxes, Activity, Search, CirclePlus, Printer, Plus, Pencil, X, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/format';
import { useApp } from '../context/AppContext';
import DeleteButton from '../components/common/DeleteButton';
import DeleteAllButton from '../components/common/DeleteAllButton';
import TableExportActions from '../components/common/TableExportActions';
import GstRateSelect from '../components/common/GstRateSelect';

export default function Pathology({ initialTab = 'tests' }) {
  const navigate = useNavigate();
  const { setReceiptModal, addToast } = useApp();

  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [dbCategories, setDbCategories] = useState([]);
  const [counts, setCounts] = useState({ tests: 0, packages: 0, orders: 0 });
  const [tests, setTests] = useState([]);
  const [allTests, setAllTests] = useState([]);
  const [packages, setPackages] = useState([]);
  const [orders, setOrders] = useState([]);

  const [testModal, setTestModal] = useState({ open: false, item: null });
  const [testForm, setTestForm] = useState({
    code: '',
    name: '',
    parameters_desc: '',
    category: '',
    sample_type: 'Whole Blood (EDTA)',
    tat_hours: 6,
    price: 0,
    gst_rate: 0,
    status: 'ACTIVE',
  });

  const [pkgModal, setPkgModal] = useState({ open: false, item: null });
  const [pkgForm, setPkgForm] = useState({
    code: '',
    name: '',
    description: '',
    individual_total: 0,
    offer_price: 0,
    test_ids: [],
    gst_rate: 0,
    status: 'ACTIVE',
  });
  const [savingMaster, setSavingMaster] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!testModal.open && !pkgModal.open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTestModal({ open: false, item: null });
        setPkgModal({ open: false, item: null });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [testModal.open, pkgModal.open]);

  const loadAll = useCallback(async () => {
    try {
      const catParam = category === 'All Categories' ? 'all' : category;
      const [tRes, allTRes, pRes, oRes] = await Promise.all([
        api.get(`/pathology/tests?category=${encodeURIComponent(catParam)}&search=${encodeURIComponent(search)}`),
        api.get('/pathology/tests'),
        api.get(`/pathology/packages?search=${encodeURIComponent(search)}`),
        api.get(`/pathology/orders?search=${encodeURIComponent(search)}`),
      ]);
      setTests(tRes.data.items || []);
      setAllTests(allTRes.data.items || []);
      setDbCategories(tRes.data.categories || []);
      setPackages(pRes.data.items || []);
      setOrders(oRes.data.items || []);
      setCounts({
        tests: tRes.data.total_catalog_count ?? 0,
        packages: pRes.data.total_catalog_count ?? 0,
        orders: oRes.data.total_count ?? 0,
      });
    } catch {
      // ignore
    }
  }, [category, search]);

  const openTestModal = (item = null) => {
    if (item) {
      setTestForm({
        code: item.code,
        name: item.name,
        parameters_desc: item.parameters_desc || '',
        category: item.category,
        sample_type: item.sample_type,
        tat_hours: item.tat_hours,
        price: item.price,
        gst_rate: Number(item.gst_rate ?? 0),
        status: item.status || 'ACTIVE',
      });
    } else {
      setTestForm({
        code: '',
        name: '',
        parameters_desc: '',
        category: dbCategories[0] || '',
        sample_type: 'Whole Blood (EDTA)',
        tat_hours: 6,
        price: 350,
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setTestModal({ open: true, item });
  };

  const saveTest = async (e) => {
    e.preventDefault();
    const cat = testForm.category === '__new__' ? '' : testForm.category.trim();
    if (!cat) {
      addToast({ title: 'Category Required', message: 'Please select or enter a pathology category.', type: 'error' });
      return;
    }
    setSavingMaster(true);
    try {
      const payload = {
        ...testForm,
        category: cat,
        tat_hours: Number(testForm.tat_hours) || 6,
        price: Number(testForm.price) || 0,
        gst_rate: Number(testForm.gst_rate) || 0,
      };
      if (testModal.item) {
        await api.put(`/pathology/tests/${testModal.item.id}`, payload);
        addToast({ title: 'Test Updated', message: `${payload.name} updated in master.`, type: 'success' });
      } else {
        await api.post('/pathology/tests', payload);
        addToast({ title: 'Test Created', message: `${payload.name} added to Tests Master.`, type: 'success' });
      }
      setTestModal({ open: false, item: null });
      loadAll();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.detail || 'Check required test fields.', type: 'error' });
    } finally {
      setSavingMaster(false);
    }
  };

  const openPkgModal = (item = null) => {
    if (item) {
      setPkgForm({
        code: item.code,
        name: item.name,
        description: item.description || '',
        individual_total: item.individual_total,
        offer_price: item.offer_price,
        test_ids: item.test_ids || [],
        gst_rate: Number(item.gst_rate ?? 0),
        status: item.status || 'ACTIVE',
      });
    } else {
      setPkgForm({
        code: '',
        name: '',
        description: '',
        individual_total: 1500,
        offer_price: 999,
        test_ids: [],
        gst_rate: 0,
        status: 'ACTIVE',
      });
    }
    setPkgModal({ open: true, item });
  };

  const togglePkgTest = (tid) => {
    setPkgForm((prev) => {
      const exists = prev.test_ids.includes(tid);
      const nextIds = exists ? prev.test_ids.filter((id) => id !== tid) : [...prev.test_ids, tid];
      const computedSum = nextIds.reduce((sum, id) => {
        const found = allTests.find((t) => t.id === id);
        return sum + (found ? Number(found.price) : 0);
      }, 0);
      return {
        ...prev,
        test_ids: nextIds,
        individual_total: nextIds.length > 0 ? computedSum : prev.individual_total,
      };
    });
  };

  const savePkg = async (e) => {
    e.preventDefault();
    setSavingMaster(true);
    try {
      const payload = {
        ...pkgForm,
        individual_total: Number(pkgForm.individual_total) || 0,
        offer_price: Number(pkgForm.offer_price) || 0,
        gst_rate: Number(pkgForm.gst_rate) || 0,
      };
      if (pkgModal.item) {
        await api.put(`/pathology/packages/${pkgModal.item.id}`, payload);
        addToast({ title: 'Package Updated', message: `${payload.name} updated in master.`, type: 'success' });
      } else {
        await api.post('/pathology/packages', payload);
        addToast({ title: 'Package Created', message: `${payload.name} added to Test Packages.`, type: 'success' });
      }
      setPkgModal({ open: false, item: null });
      loadAll();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.detail || 'Check required package fields.', type: 'error' });
    } finally {
      setSavingMaster(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAdvanceStatus = async (orderId) => {
    try {
      const res = await api.patch(`/pathology/orders/${orderId}/advance`);
      addToast({ title: 'Order Status Updated', message: `${res.data.order_no} → ${res.data.status}`, type: 'success' });
      loadAll();
    } catch {
      addToast({ title: 'Error', message: 'Failed to advance status.', type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Diagnostic Pathology Management
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 text-[11px] font-bold">
              Laboratory Masters
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Maintain pathology test catalogue, discounted health checkup packages, and specimen order queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'tests' && (
            <button
              type="button"
              onClick={() => navigate('/masters')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-card text-xs font-semibold hover:bg-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Masters</span>
            </button>
          )}
          {tab === 'tests' && (
            <DeleteAllButton
              moduleName="Pathology Tests Master"
              count={counts.tests}
              endpoint="/pathology/tests"
              onDeleted={loadAll}
            />
          )}
          {tab === 'tests' && (
            <button
              type="button"
              onClick={() => openTestModal(null)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Test</span>
            </button>
          )}
          {tab === 'packages' && (
            <DeleteAllButton
              moduleName="Pathology Test Packages"
              count={counts.packages}
              endpoint="/pathology/packages"
              onDeleted={loadAll}
            />
          )}
          {tab === 'packages' && (
            <button
              type="button"
              onClick={() => openPkgModal(null)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/40 bg-primary/10 text-primary text-xs font-bold hover:bg-primary/15"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Package</span>
            </button>
          )}
          {tab === 'orders' && (
            <DeleteAllButton
              moduleName="Pathology Lab Orders Queue"
              count={counts.orders}
              endpoint="/pathology/orders"
              onDeleted={loadAll}
            />
          )}
          <button
            type="button"
            onClick={() => navigate('/billing/new?dept=pathology')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-xs font-bold shadow-sm hover:bg-primary/90"
          >
            <CirclePlus className="h-4 w-4" />
            <span>New Test Bill</span>
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {tab === 'tests' ? (
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Pathology Tests Master ({counts.tests})
          </div>
        ) : (
          <div className="inline-flex flex-wrap items-center rounded-lg bg-muted/60 p-1 border border-border/80">
            {[
              ['orders', '/pathology/orders', `Lab Orders Queue (${counts.orders})`, Activity],
              ['packages', '/pathology/packages', `Test Packages (${counts.packages})`, Boxes],
            ].map(([key, path, lbl, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  navigate(path);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md py-1.5 px-3.5 text-xs font-semibold transition-all ${
                  tab === key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        )}

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search test or package..."
            className="w-full h-9 rounded-md border border-input bg-card pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Tests Master */}
      {tab === 'tests' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All Categories', ...dbCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`h-7 px-3 rounded-md text-xs font-semibold border transition-all ${
                    category === cat
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <TableExportActions
              compact
              title="Pathology Tests Master"
              filterSummary={[
                category !== 'All Categories' ? `Category: ${category}` : '',
                search ? `Search: "${search}"` : '',
              ].filter(Boolean).join('  |  ')}
              columns={[
                { key: 'code', header: 'Code', kind: 'text', align: 'center' },
                { key: 'name', header: 'Test Name', kind: 'text', align: 'left' },
                { key: 'parameters_desc', header: 'Parameters', kind: 'wrap', align: 'left', wide: true },
                { key: 'category', header: 'Category', kind: 'text', align: 'left' },
                { key: 'sample_type', header: 'Sample Type', kind: 'text', align: 'left' },
                { key: 'tat_hours', header: 'TAT (Hrs)', kind: 'int', align: 'center' },
                { key: 'price', header: 'Standard Price', kind: 'currency', align: 'right', sum: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={tests}
              filenameBase="alfacare_pathology_tests"
            />
          </div>

          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4 text-left font-bold">CODE</th>
                    <th className="py-3 px-4 text-left font-bold">TEST NAME &amp; PARAMETERS</th>
                    <th className="py-3 px-4 text-left font-bold">CATEGORY</th>
                    <th className="py-3 px-4 text-left font-bold">SAMPLE TYPE</th>
                    <th className="py-3 px-4 text-center font-bold">TAT (HOURS)</th>
                    <th className="py-3 px-4 text-right font-bold">STANDARD PRICE</th>
                    <th className="py-3 px-4 text-center font-bold">STATUS</th>
                    <th className="py-3 px-4 text-right font-bold">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {tests.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/25">
                      <td className="py-3 px-4 font-mono font-bold text-foreground">{t.code}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">{t.name}</div>
                        <div className="text-[11px] text-muted-foreground">{t.parameters_desc}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[11px] font-semibold">
                          {t.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium">{t.sample_type}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold">{t.tat_hours} hrs</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(t.price)}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'INACTIVE'
                              ? 'bg-slate-500/10 text-slate-600'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          • {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openTestModal(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <DeleteButton
                            recordName={t.name}
                            recordDetails={`${t.code} • ${t.category} • ${formatINR(t.price)}`}
                            endpoint={`/pathology/tests/${t.id}`}
                            onDeleted={loadAll}
                            title="Delete test"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Test Packages */}
      {tab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="rounded-xl border border-border/80 border-t-2 border-t-purple-500 bg-card p-5 shadow-2xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-muted font-mono text-[10px] font-bold">{pkg.code}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                      Save {formatINR(pkg.savings)} ({pkg.discount_pct}% OFF)
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openPkgModal(pkg)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <DeleteButton
                      recordName={pkg.name}
                      recordDetails={`${pkg.code} • Offer ${formatINR(pkg.offer_price)}`}
                      endpoint={`/pathology/packages/${pkg.id}`}
                      onDeleted={loadAll}
                      title="Delete pathology package"
                    />
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-base text-foreground">{pkg.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{pkg.description}</p>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    INCLUDED TESTS ({pkg.included_tests.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pkg.included_tests.map((it) => (
                      <span
                        key={it.code}
                        className="px-2 py-0.5 rounded border border-border bg-muted/40 text-[10px] font-mono font-semibold"
                      >
                        {it.code} - {it.short_name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border/80 bg-muted/20 p-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-muted-foreground">Individual Tests Total:</div>
                  <div className="text-xs font-mono line-through text-muted-foreground">
                    {formatINR(pkg.individual_total)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold text-primary">Package Offer Price:</div>
                  <div className="text-lg font-black font-mono text-foreground">{formatINR(pkg.offer_price)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lab Orders Queue */}
      {tab === 'orders' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <TableExportActions
              compact
              title="Pathology Lab Orders Queue"
              filterSummary={search ? `Search: "${search}"` : ''}
              columns={[
                { key: 'order_no', header: 'Order #', kind: 'text', align: 'left' },
                { key: 'patient_code', header: 'Patient ID', kind: 'text', align: 'center' },
                { key: 'patient_name', header: 'Patient Name', kind: 'text', align: 'left' },
                { key: 'patient_mobile', header: 'Mobile', kind: 'text', align: 'center' },
                { key: 'order_date', header: 'Order Date', kind: 'date', align: 'center' },
                { key: 'doctor_name', header: 'Doctor Ref', kind: 'text', align: 'left' },
                { key: 'amount', header: 'Order Amount', kind: 'currency', align: 'right', sum: true },
                { key: 'status', header: 'Status', kind: 'status', align: 'center' },
              ]}
              rows={orders}
              filenameBase="alfacare_lab_orders"
            />
          </div>
          <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/30 border-b border-border/80 text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-3 px-4 text-left font-bold">ORDER #</th>
                  <th className="py-3 px-4 text-left font-bold">PATIENT NAME</th>
                  <th className="py-3 px-4 text-left font-bold">ORDER DATE</th>
                  <th className="py-3 px-4 text-left font-bold">DOCTOR REF</th>
                  <th className="py-3 px-4 text-right font-bold">ORDER AMOUNT</th>
                  <th className="py-3 px-4 text-center font-bold">STATUS</th>
                  <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/25">
                    <td className="py-3 px-4 font-mono font-bold text-foreground">{o.order_no}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-foreground">{o.patient_name}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {o.patient_code} • {o.patient_mobile}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{o.order_date}</td>
                    <td className="py-3 px-4 text-primary font-semibold">{o.doctor_name}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">{formatINR(o.amount)}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          o.status === 'READY'
                            ? 'bg-emerald-500/10 text-emerald-700'
                            : o.status === 'PROCESSING'
                            ? 'bg-amber-500/10 text-amber-700'
                            : 'bg-blue-500/10 text-blue-700'
                        }`}
                      >
                        • {o.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(o.id)}
                          disabled={o.status === 'READY'}
                          className="px-2.5 py-1 rounded border border-input bg-background hover:bg-accent text-[11px] font-semibold disabled:opacity-50"
                        >
                          Advance Status
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptModal({ open: true, invoiceId: o.invoice_id, paymentId: null })}
                          aria-label="Print Order Receipt"
                          className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        <DeleteButton
                          recordName={o.order_no}
                          recordDetails={`${o.patient_name} (${o.status})`}
                          endpoint={`/pathology/orders/${o.id}`}
                          onDeleted={loadAll}
                          title="Delete lab order"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* Add / Edit Pathology Test Modal */}
      {testModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={saveTest}
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">{testModal.item ? 'Edit Pathology Test' : 'Add Pathology Test'}</h3>
              <button type="button" onClick={() => setTestModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Test Code *</label>
                <input
                  required
                  value={testForm.code}
                  onChange={(e) => setTestForm({ ...testForm, code: e.target.value.toUpperCase() })}
                  placeholder="CBC-01"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Category *</label>
                {testForm.category === '__new__' || (testForm.category && !dbCategories.includes(testForm.category)) ? (
                  <div className="mt-1 flex gap-1.5">
                    <input
                      required
                      autoFocus
                      value={testForm.category === '__new__' ? '' : testForm.category}
                      onChange={(e) => setTestForm({ ...testForm, category: e.target.value || '__new__' })}
                      placeholder="Enter category name..."
                      className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-xs"
                    />
                    {dbCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTestForm({ ...testForm, category: dbCategories[0] })}
                        className="h-9 px-2 rounded-md border border-input bg-muted/40 text-[11px] font-semibold"
                      >
                        List
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    value={testForm.category}
                    onChange={(e) => setTestForm({ ...testForm, category: e.target.value })}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                  >
                    {dbCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="__new__">+ New Category...</option>
                  </select>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Test Name *</label>
                <input
                  required
                  value={testForm.name}
                  onChange={(e) => setTestForm({ ...testForm, name: e.target.value })}
                  placeholder="Complete Blood Count (CBC)"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Parameters Description</label>
                <input
                  value={testForm.parameters_desc}
                  onChange={(e) => setTestForm({ ...testForm, parameters_desc: e.target.value })}
                  placeholder="Hb, WBC, Platelets, RBC Indices"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Sample Type</label>
                <input
                  value={testForm.sample_type}
                  onChange={(e) => setTestForm({ ...testForm, sample_type: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">TAT (Hours)</label>
                <input
                  type="number"
                  min={1}
                  value={testForm.tat_hours}
                  onChange={(e) => setTestForm({ ...testForm, tat_hours: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Price (INR) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={testForm.price}
                  onChange={(e) => setTestForm({ ...testForm, price: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Status</label>
                <select
                  value={testForm.status}
                  onChange={(e) => setTestForm({ ...testForm, status: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <GstRateSelect
                className="sm:col-span-2"
                testId="pathology-test-gst-select"
                value={testForm.gst_rate}
                onChange={(v) => setTestForm({ ...testForm, gst_rate: v })}
              />
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setTestModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Save Test'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Pathology Package Modal */}
      {pkgModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={savePkg}
            className="bg-card text-card-foreground rounded-xl border border-border shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <h3 className="text-sm font-bold">{pkgModal.item ? 'Edit Test Package' : 'Add Test Package'}</h3>
              <button type="button" onClick={() => setPkgModal({ open: false, item: null })} className="p-1 rounded hover:bg-accent">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs max-h-[75vh] overflow-y-auto">
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Package Code *</label>
                <input
                  required
                  value={pkgForm.code}
                  onChange={(e) => setPkgForm({ ...pkgForm, code: e.target.value.toUpperCase() })}
                  placeholder="PKG-WELL"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Status</label>
                <select
                  value={pkgForm.status}
                  onChange={(e) => setPkgForm({ ...pkgForm, status: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Package Name *</label>
                <input
                  required
                  value={pkgForm.name}
                  onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                  placeholder="Executive Health Checkup"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Description</label>
                <input
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Individual Total (INR)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={pkgForm.individual_total}
                  onChange={(e) => setPkgForm({ ...pkgForm, individual_total: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-muted-foreground">Offer Price (INR) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={pkgForm.offer_price}
                  onChange={(e) => setPkgForm({ ...pkgForm, offer_price: e.target.value })}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 font-mono"
                />
              </div>
              <GstRateSelect
                className="sm:col-span-2"
                testId="pathology-pkg-gst-select"
                value={pkgForm.gst_rate}
                onChange={(v) => setPkgForm({ ...pkgForm, gst_rate: v })}
              />
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-muted-foreground block mb-1.5">
                  Included Tests ({pkgForm.test_ids.length} selected)
                </label>
                <div className="max-h-36 overflow-y-auto border border-input rounded-md p-2 space-y-1 bg-background">
                  {allTests.map((t) => (
                    <label key={t.id} className="flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-muted/50 cursor-pointer">
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={pkgForm.test_ids.includes(t.id)}
                          onChange={() => togglePkgTest(t.id)}
                          className="accent-primary"
                        />
                        <span className="font-mono text-[11px] font-bold">{t.code}</span>
                        <span className="truncate">{t.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground shrink-0">{formatINR(t.price)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/20">
              <button
                type="button"
                onClick={() => setPkgModal({ open: false, item: null })}
                className="h-8 px-3 rounded-md border border-input bg-background text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="h-8 px-4 rounded-md bg-primary text-primary-foreground text-xs font-bold disabled:opacity-60"
              >
                {savingMaster ? 'Saving...' : 'Save Package'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
