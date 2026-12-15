"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, FilePlus2, LoaderCircle, Plus, Search, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import "./sales.css";

type Company = { id: string; name: string; base_currency: string };
type Branch = { id: string; name: string };
type Warehouse = { id: string; name: string };
type Contact = { id: string; name: string; code: string; phone: string | null };
type Item = { id: string; name: string; code: string; barcode: string | null; base_unit: string; sale_price: number; item_kind: string; tax_rate: number };
type Line = { item: Item; quantity: number; unit_price: number; discount: number; tax: number };

const money = (n: number) => new Intl.NumberFormat("ar-YE", { maximumFractionDigits: 2 }).format(n);

export default function SalesInvoicePage() {
  const supabase = getSupabaseBrowserClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [customers, setCustomers] = useState<Contact[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [paymentType, setPaymentType] = useState<"cash" | "credit">("cash");
  const [dueDate, setDueDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [invoiceNo, setInvoiceNo] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) { setNotice("إعدادات قاعدة البيانات غير موجودة."); setLoading(false); return; }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { setNotice("سجّل الدخول أولاً حتى نعرض شركاتك وأصنافك."); setLoading(false); return; }
      const { data, error } = await supabase.from("company_memberships")
        .select("company_id, companies(id,name,base_currency)")
        .eq("user_id", auth.user.id).eq("is_active", true);
      if (error) { setNotice("تعذر تحميل الشركات: " + error.message); setLoading(false); return; }
      const list = (data || []).map((r: any) => Array.isArray(r.companies) ? r.companies[0] : r.companies).filter(Boolean) as Company[];
      if (!alive) return;
      setCompanies(list);
      if (list.length) setCompanyId(list[0].id);
      else setNotice("لا توجد شركة مرتبطة بحسابك أو ليس لديك عضوية فعالة.");
      setLoading(false);
    }
    load();
    return () => { alive = false; };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !companyId) return;
    async function loadCompanyData() {
      const [b, w, c, i] = await Promise.all([
        supabase!.from("branches").select("id,name").eq("company_id", companyId).eq("is_active", true).order("name"),
        supabase!.from("warehouses").select("id,name").eq("company_id", companyId).eq("is_active", true).order("name"),
        supabase!.from("contacts").select("id,name,code,phone").eq("company_id", companyId).eq("is_active", true).in("contact_type", ["customer","both"]).order("name"),
        supabase!.from("items").select("id,name,code,barcode,base_unit,sale_price,item_kind,tax_rate").eq("company_id", companyId).eq("is_active", true).order("name").limit(1000)
      ]);
      if (b.error || w.error || c.error || i.error) {
        setNotice("تعذر تحميل بعض بيانات الفاتورة. تحقق من صلاحيات الشركة.");
        return;
      }
      setBranches((b.data || []) as Branch[]);
      setWarehouses((w.data || []) as Warehouse[]);
      setCustomers((c.data || []) as Contact[]);
      setItems((i.data || []) as Item[]);
      setBranchId(b.data?.[0]?.id || "");
      setWarehouseId(w.data?.[0]?.id || "");
    }
    loadCompanyData();
  }, [supabase, companyId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return [];
    return items.filter(x => [x.name, x.code, x.barcode || ""].some(v => v.toLocaleLowerCase().includes(q))).slice(0, 12);
  }, [items, search]);

  const subtotal = lines.reduce((s, l) => s + l.quantity * l.unit_price, 0);
  const discountTotal = lines.reduce((s, l) => s + l.discount, 0);
  const taxTotal = lines.reduce((s, l) => s + l.tax, 0);
  const total = subtotal - discountTotal + taxTotal;
  const needsWarehouse = lines.some(l => l.item.item_kind === "stock");

  function addItem(item: Item) {
    setLines(current => {
      const found = current.find(l => l.item.id === item.id);
      if (found) return current.map(l => l.item.id === item.id ? { ...l, quantity: l.quantity + 1, tax: (l.quantity + 1) * l.unit_price * Number(item.tax_rate || 0) / 100 } : l);
      const price = Number(item.sale_price || 0);
      return [...current, { item, quantity: 1, unit_price: price, discount: 0, tax: price * Number(item.tax_rate || 0) / 100 }];
    });
    setSearch("");
    setShowResults(false);
  }

  function updateLine(id: string, patch: Partial<Line>) {
    setLines(current => current.map(l => {
      if (l.item.id !== id) return l;
      const next = { ...l, ...patch };
      if (patch.quantity !== undefined || patch.unit_price !== undefined) next.tax = Math.max(0, next.quantity * next.unit_price * Number(next.item.tax_rate || 0) / 100);
      return next;
    }));
  }

  async function saveDraft() {
    if (!supabase || !companyId) return setNotice("لا توجد شركة محددة.");
    if (!branchId) return setNotice("اختر الفرع أولاً.");
    if (paymentType === "credit" && !customerId) return setNotice("اسم العميل إلزامي في الفاتورة الآجلة.");
    if (paymentType === "credit" && !dueDate) return setNotice("حدد تاريخ استحقاق الفاتورة الآجلة.");
    if (!lines.length) return setNotice("أضف صنفاً واحداً على الأقل.");
    if (lines.some(l => l.quantity <= 0 || l.unit_price < 0 || l.discount < 0 || l.discount > l.quantity * l.unit_price)) return setNotice("راجع الكميات والأسعار والخصومات.");
    if (needsWarehouse && !warehouseId) return setNotice("اختر المستودع للأصناف المخزنية.");
    setSaving(true); setNotice("");
    const kind = paymentType === "cash" ? "sale_cash" : "sale_credit";
    const reserved = await supabase.rpc("reserve_document_number", { p_company_id: companyId, p_invoice_type: kind });
    if (reserved.error || !reserved.data) {
      setNotice("تعذر حجز رقم الفاتورة: " + (reserved.error?.message || "لم يُرجع النظام رقماً."));
      setSaving(false); return;
    }
    const number = String(reserved.data);
    const { data: userData } = await supabase.auth.getUser();
    const header = await supabase.from("inventory_documents").insert({
      company_id: companyId, branch_id: branchId, warehouse_id: needsWarehouse ? warehouseId : null,
      document_no: number, document_type: "sale", document_date: invoiceDate,
      due_date: paymentType === "credit" ? dueDate : null,
      contact_id: customerId || null, payment_type: paymentType, invoice_type: kind,
      status: "draft", created_by: userData.user?.id || null, currency_code: companies.find(c => c.id === companyId)?.base_currency || "YER",
      subtotal, discount_total: discountTotal, tax_total: taxTotal, grand_total: total
    }).select("id").single();
    if (header.error || !header.data) {
      setNotice("تعذر حفظ رأس الفاتورة: " + (header.error?.message || "خطأ غير معروف"));
      setSaving(false); return;
    }
    const rows = lines.map((l, index) => ({
      company_id: companyId, document_id: header.data.id, line_no: index + 1, item_id: l.item.id,
      quantity: l.quantity, base_quantity: l.quantity, unit_price: l.unit_price,
      discount: l.discount, tax: l.tax, line_total: l.quantity * l.unit_price - l.discount + l.tax
    }));
    const savedLines = await supabase.from("inventory_document_lines").insert(rows);
    if (savedLines.error) {
      await supabase.from("inventory_documents").delete().eq("id", header.data.id).eq("status", "draft");
      setNotice("لم تُحفظ تفاصيل الفاتورة وتم التراجع عن المسودة: " + savedLines.error.message);
      setSaving(false); return;
    }
    setInvoiceNo(number);
    setLines([]);
    setCustomerId("");
    setDueDate("");
    setNotice("تم حفظ الفاتورة كمسودة بنجاح. لم يتم ترحيلها أو التأثير على المخزون.");
    setSaving(false);
  }

  if (loading) return <main className="sales-page"><div className="sales-loading"><LoaderCircle className="spin"/> جارٍ تحميل بيانات الشركة...</div></main>;

  return <main className="sales-page">
    <header className="sales-top"><Link href="/" className="back-link"><ArrowRight size={18}/> لوحة التحكم</Link><span>الفهد ERP</span></header>
    <div className="sales-wrap">
      <div className="sales-title"><div><p>المبيعات / فاتورة جديدة</p><h1>إنشاء فاتورة مبيعات</h1><span>حدد نوع الفاتورة، ثم أضف الأصناف بالاسم أو الكود.</span></div><div className="doc-number"><small>رقم الفاتورة</small><b>{invoiceNo || "يُنشأ تلقائياً عند الحفظ"}</b></div></div>
      {notice && <div className="sales-notice">{notice}</div>}
      {!companies.length ? <div className="sales-empty">لا يمكن إنشاء فاتورة قبل تسجيل الدخول وربط حسابك بشركة.</div> : <>
        <section className="sales-card">
          <h2>بيانات الفاتورة</h2>
          <div className="sales-fields">
            <label>الشركة<select value={companyId} onChange={e=>setCompanyId(e.target.value)}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>الفرع<select value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="">اختر الفرع</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
            <label>تاريخ الفاتورة<input type="date" value={invoiceDate} onChange={e=>setInvoiceDate(e.target.value)}/></label>
            <label>نوع الفاتورة<select value={paymentType} onChange={e=>{setPaymentType(e.target.value as "cash"|"credit");if(e.target.value==="cash"){setCustomerId("");setDueDate("");}}}><option value="cash">نقدية</option><option value="credit">آجلة</option></select></label>
            {paymentType === "credit" && <label className="required-field">اسم العميل <em>* إلزامي</em><select value={customerId} onChange={e=>setCustomerId(e.target.value)}><option value="">اختر العميل</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name} — {c.code}</option>)}</select></label>}
            {paymentType === "credit" && <label className="required-field">تاريخ الاستحقاق <em>* إلزامي</em><input type="date" min={invoiceDate} value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>}
            {needsWarehouse && <label>المستودع<select value={warehouseId} onChange={e=>setWarehouseId(e.target.value)}><option value="">اختر المستودع</option>{warehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>}
          </div>
        </section>
        <section className="sales-card">
          <div className="card-heading"><h2>أصناف الفاتورة</h2><span>{lines.length} صنف</span></div>
          <div className="item-search"><Search size={19}/><input value={search} onChange={e=>{setSearch(e.target.value);setShowResults(true);}} onFocus={()=>setShowResults(true)} placeholder="ابحث باسم الصنف أو الكود أو الباركود..."/><span>بحث موحّد</span>
            {showResults && search.trim() && <div className="item-results">{filteredItems.length ? filteredItems.map(item=><button key={item.id} onClick={()=>addItem(item)}><span><b>{item.name}</b><small>الكود: {item.code} {item.barcode ? " · الباركود: "+item.barcode : ""}</small></span><strong>{money(Number(item.sale_price))}</strong><Plus size={16}/></button>) : <p>لا توجد أصناف مطابقة.</p>}</div>}
          </div>
          <div className="invoice-table-wrap"><table className="invoice-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الخصم</th><th>الضريبة</th><th>الإجمالي</th><th></th></tr></thead><tbody>
            {lines.map(l=><tr key={l.item.id}><td><b>{l.item.name}</b><small>{l.item.code}</small></td><td><input type="number" min="0.001" step="any" value={l.quantity} onChange={e=>updateLine(l.item.id,{quantity:Number(e.target.value)})}/></td><td><input type="number" min="0" step="any" value={l.unit_price} onChange={e=>updateLine(l.item.id,{unit_price:Number(e.target.value)})}/></td><td><input type="number" min="0" step="any" value={l.discount} onChange={e=>updateLine(l.item.id,{discount:Number(e.target.value)})}/></td><td>{money(l.tax)}</td><td><b>{money(l.quantity*l.unit_price-l.discount+l.tax)}</b></td><td><button className="remove-line" onClick={()=>setLines(current=>current.filter(x=>x.item.id!==l.item.id))} aria-label="حذف الصنف"><Trash2 size={16}/></button></td></tr>)}
            {!lines.length && <tr><td colSpan={7} className="empty-lines">لم تتم إضافة أصناف بعد. اكتب اسم الصنف أو الكود في مربع البحث أعلاه.</td></tr>}
          </tbody></table></div>
        </section>
        <section className="sales-summary"><div><span>الإجمالي قبل الخصم</span><b>{money(subtotal)}</b></div><div><span>إجمالي الخصم</span><b>{money(discountTotal)}</b></div><div><span>إجمالي الضريبة</span><b>{money(taxTotal)}</b></div><div className="grand-total"><span>الصافي المستحق</span><strong>{money(total)} {companies.find(c=>c.id===companyId)?.base_currency || "YER"}</strong></div></section>
        <div className="sales-actions"><Link href="/" className="cancel-link">إلغاء والعودة</Link><button className="save-invoice" disabled={saving || !lines.length} onClick={saveDraft}>{saving ? <LoaderCircle className="spin"/> : <Check size={18}/>} حفظ الفاتورة كمسودة</button></div>
        <p className="draft-hint"><FilePlus2 size={15}/> الحفظ ينشئ مسودة فقط. اعتماد الفاتورة وترحيل المخزون والحسابات يتم في خطوة منفصلة.</p>
      </>}
    </div>
  </main>;
}
